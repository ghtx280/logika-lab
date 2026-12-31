export type GraphicsQuality = 'low' | 'medium' | 'high' | 'custom';

export type GraphicsSettings = {
	quality: GraphicsQuality;
	/** Множник внутрішньої роздільної здатності рендера (0.5–1). */
	renderScale: number;
	/** Максимальний devicePixelRatio (1–2). */
	pixelCap: number;
	shadows: boolean;
	shadowMapSize: 512 | 1024 | 2048;
	dust: boolean;
	/** MSAA-згладжування (потребує перезапуску рендера). */
	antialias: boolean;
	/** Синхронізація кадрів з екраном через requestAnimationFrame. */
	vsync: boolean;
	/** Обмеження FPS; 0 — без обмежень. */
	fpsLimit: number;
};

export const GRAPHICS_KEY = 'logika-lab-graphics-v1';
export const GRAPHICS_EVENT = 'logika-lab:graphics';
export const FPS_LIMIT_OPTIONS = [0, 30, 60, 90, 120, 144, 240] as const;

export const GRAPHICS_PRESETS: Record<'low' | 'medium' | 'high', GraphicsSettings> = {
	low: {
		quality: 'low',
		renderScale: 0.65,
		pixelCap: 1,
		shadows: false,
		shadowMapSize: 512,
		dust: false,
		antialias: false,
		vsync: false,
		fpsLimit: 0
	},
	medium: {
		quality: 'medium',
		renderScale: 0.85,
		pixelCap: 1.25,
		shadows: true,
		shadowMapSize: 1024,
		dust: true,
		antialias: true,
		vsync: false,
		fpsLimit: 0
	},
	high: {
		quality: 'high',
		renderScale: 1,
		pixelCap: 1.5,
		shadows: true,
		shadowMapSize: 2048,
		dust: true,
		antialias: true,
		vsync: false,
		fpsLimit: 0
	}
};

function sanitize(raw: unknown): GraphicsSettings {
	if (!raw || typeof raw !== 'object') return { ...GRAPHICS_PRESETS.high };
	const obj = raw as Record<string, unknown>;
	const q = obj.quality;
	const base: GraphicsSettings =
		q === 'low' || q === 'medium' || q === 'high'
			? { ...GRAPHICS_PRESETS[q] }
			: { ...GRAPHICS_PRESETS.high, quality: 'custom' };
	if (Number.isFinite(Number(obj.renderScale))) base.renderScale = Math.min(1, Math.max(0.5, Number(obj.renderScale)));
	if (Number.isFinite(Number(obj.pixelCap))) base.pixelCap = Math.min(2, Math.max(1, Number(obj.pixelCap)));
	if (typeof obj.shadows === 'boolean') base.shadows = obj.shadows;
	const sm = Number(obj.shadowMapSize);
	if (sm === 512 || sm === 1024 || sm === 2048) base.shadowMapSize = sm;
	if (typeof obj.dust === 'boolean') base.dust = obj.dust;
	if (typeof obj.antialias === 'boolean') base.antialias = obj.antialias;
	if (typeof obj.vsync === 'boolean') base.vsync = obj.vsync;
	const fl = Number(obj.fpsLimit);
	if ((FPS_LIMIT_OPTIONS as readonly number[]).includes(fl)) base.fpsLimit = fl;
	return base;
}

export function loadGraphicsSettings(): GraphicsSettings {
	if (typeof localStorage === 'undefined') return { ...GRAPHICS_PRESETS.high };
	try {
		const raw = localStorage.getItem(GRAPHICS_KEY);
		if (!raw) return { ...GRAPHICS_PRESETS.high };
		return sanitize(JSON.parse(raw));
	} catch {
		return { ...GRAPHICS_PRESETS.high };
	}
}

export function saveGraphicsSettings(settings: GraphicsSettings): GraphicsSettings {
	const clean = sanitize(settings);
	if (typeof localStorage !== 'undefined') {
		try {
			localStorage.setItem(GRAPHICS_KEY, JSON.stringify(clean));
		} catch {
			/* ignore */
		}
	}
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent(GRAPHICS_EVENT, { detail: clean }));
	}
	return clean;
}

export function effectivePixelRatio(settings: GraphicsSettings): number {
	const device = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
	return Math.max(0.5, Math.min(device, settings.pixelCap) * settings.renderScale);
}