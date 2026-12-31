export type LightingPresetId = 'morning' | 'day' | 'evening' | 'night';
export type LightingPresetState = LightingPresetId | 'custom';

export type LampId = 'tableLamp' | 'floorLamp' | 'monitor' | 'kitchenCeiling';

export type ToggleLightState = {
	enabled: boolean;
	intensity: number;
	color: string;
};

export type PointLightState = ToggleLightState & {
	distance: number;
};

export type SunLightState = {
	enabled: boolean;
	intensity: number;
	color: string;
	/** Азимут у градусах: 0 — спереду (+Z), 90 — справа (+X), -90 — зліва (-X), 180 — ззаду (-Z). */
	azimuth: number;
	/** Висота над горизонтом у градусах. */
	elevation: number;
	castShadow: boolean;
	shadowMapSize: 512 | 1024 | 2048;
	shadowBias: number;
	shadowNormalBias: number;
	shadowRadius: number;
};

export type FillLightState = {
	enabled: boolean;
	sky: string;
	ground: string;
	intensity: number;
};

export type LightingParams = {
	preset: LightingPresetState;
	/** М'яке загальне заповнення приміщень (HemisphereLight). Уночі 0 — світять лише лампи. */
	fill: FillLightState;
	/** Одне спільне сонце для всіх кімнат (DirectionalLight). Вночі вимкнене. */
	sun: SunLightState;
	/** Яскравість фону/неба за вікном (0 — ніч). */
	skyBrightness: number;
	exposure: number;
	dust: {
		visible: boolean;
		opacity: number;
	};
	lamps: Record<LampId, PointLightState>;
};

function lamp(enabled: boolean, intensity: number, color: string, distance: number): PointLightState {
	return { enabled, intensity, color, distance };
}

const SUN_BASE = {
	enabled: true,
	castShadow: true,
	shadowMapSize: 2048 as const,
	shadowBias: -0.0005,
	shadowNormalBias: 0.03,
	shadowRadius: 2.5
};

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingParams> = {
	morning: {
		preset: 'morning',
		fill: { enabled: true, sky: '#fff6e8', ground: '#e3d0ba', intensity: 0.95 },
		// Ранок: сонце справа-збоку — крізь вікно кабінету (умовно, заради краси).
		sun: { ...SUN_BASE, intensity: 2.6, color: '#ffd8a8', azimuth: -90, elevation: 26 },
		skyBrightness: 0.85,
		exposure: 1,
		dust: { visible: true, opacity: 0.3 },
		lamps: {
			tableLamp: lamp(false, 0.55, '#ffd29a', 3.4),
			floorLamp: lamp(false, 0.85, '#ffcb85', 4.2),
			monitor: lamp(false, 0.25, '#a6d4ff', 3.0),
			kitchenCeiling: lamp(false, 7, '#ffd29a', 9)
		}
	},
	day: {
		preset: 'day',
		fill: { enabled: true, sky: '#f7faff', ground: '#e6d7c4', intensity: 0.95 },
		// День: сонце ззаду — крізь вікно кухні.
		sun: { ...SUN_BASE, intensity: 4.0, color: '#ffedcf', azimuth: 180, elevation: 52 },
		skyBrightness: 1,
		exposure: 1,
		dust: { visible: true, opacity: 0.32 },
		lamps: {
			tableLamp: lamp(false, 0.55, '#ffd29a', 3.4),
			floorLamp: lamp(false, 0.85, '#ffcb85', 4.2),
			monitor: lamp(false, 0.25, '#a6d4ff', 3.0),
			kitchenCeiling: lamp(false, 7, '#ffd29a', 9)
		}
	},
	evening: {
		preset: 'evening',
		fill: { enabled: true, sky: '#e3cdd5', ground: '#bfa18b', intensity: 0.48 },
		// Вечір: низьке сонце спереду — крізь вікно вітальні; лампи вже увімкнені.
		sun: { ...SUN_BASE, intensity: 1.6, color: '#ffb266', azimuth: 0, elevation: 16 },
		skyBrightness: 0.5,
		exposure: 1.02,
		dust: { visible: true, opacity: 0.26 },
		lamps: {
			tableLamp: lamp(true, 0.55, '#ffcf94', 3.4),
			floorLamp: lamp(true, 0.85, '#ffc682', 4.2),
			monitor: lamp(true, 0.25, '#a6d4ff', 3.0),
			kitchenCeiling: lamp(true, 6.5, '#ffd29a', 9)
		}
	},
	night: {
		preset: 'night',
		fill: { enabled: true, sky: '#5a6078', ground: '#5a473d', intensity: 0.4 },
		sun: { ...SUN_BASE, enabled: false, intensity: 0, color: '#9fb9e8', azimuth: -90, elevation: 26 },
		skyBrightness: 0.025,
		exposure: 1.05,
		dust: { visible: false, opacity: 0.18 },
		lamps: {
			tableLamp: lamp(true, 0.55, '#ffcf94', 3.4),
			floorLamp: lamp(true, 0.85, '#ffc682', 4.2),
			monitor: lamp(true, 0.3, '#a6d4ff', 3.0),
			kitchenCeiling: lamp(true, 9.0, '#ffd29a', 9)
		}
	}
};

export const LIGHTING_PRESET_LABELS: Record<LightingPresetId, string> = {
	morning: 'Ранок',
	day: 'День',
	evening: 'Вечір',
	night: 'Ніч'
};

export const DEFAULT_LIGHTING_PARAMS: LightingParams = LIGHTING_PRESETS.day;

export function cloneLightingParams(source: LightingParams = DEFAULT_LIGHTING_PARAMS): LightingParams {
	return JSON.parse(JSON.stringify(source)) as LightingParams;
}

export function sunDirectionFromAngles(azimuthDeg: number, elevationDeg: number): [number, number, number] {
	const az = (azimuthDeg * Math.PI) / 180;
	const el = (elevationDeg * Math.PI) / 180;
	const cosEl = Math.cos(el);
	return [cosEl * Math.sin(az), Math.sin(el), cosEl * Math.cos(az)];
}

export type InspectorSettings = {
	showBounds: boolean;
	showColliders: boolean;
	highlightHovered: boolean;
	showStats: boolean;
};

export const DEFAULT_INSPECTOR_SETTINGS: InspectorSettings = {
	showBounds: false,
	showColliders: false,
	highlightHovered: true,
	showStats: true
};

export type InspectInfo = {
	name: string;
	kind: string;
	group?: string;
	id?: string;
	position: [number, number, number];
	size: [number, number, number];
	rotationY: number;
	scale: [number, number, number];
	triangles: number;
	meshes: number;
	materials: number;
	textures: number;
	bytes?: number;
	distance: number;
	interactive?: boolean;
};

export type TestProgress = {
	loaded: number;
	total: number;
	failed: number;
	label: string;
	done: boolean;
};

export type FreezeEntry = {
	ms: number;
	time: string;
};

export type TestStats = {
	fps: number;
	frameMs: number;
	frameAvgMs: number;
	frameMaxMs: number;
	drawCalls: number;
	triangles: number;
	geometries: number;
	textures: number;
	x: number;
	y: number;
	z: number;
	yaw: number;
	pitch: number;
	mode: string;
	locked: boolean;
	noClip: boolean;
	falling: boolean;
	zone: string;
	near: string;
	hoverTarget: string;
	placement: string;
	boothsVisible: number;
	boothsTotal: number;
	rootsVisible: number;
	rootsTotal: number;
	memoryMB: number | null;
	freezeLog: FreezeEntry[];
};
