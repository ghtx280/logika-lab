<script lang="ts">
	import { onMount, tick } from 'svelte';
	import * as THREE from 'three';
	import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
	import { clamp } from 'es-toolkit';
	import {
		addMerged,
		addMesh,
		extrudedProfileGeometry,
		mergeInstances,
		extrudedSlabGeometry,
		roundedRectPath,
		roundedRectShape,
		type MergePart
	} from './geometryUtils';
	import type { SessionUser } from '#lib/types';
	import type { PlantMood, PlantView, PlacedItem } from './model';
	import { itemById, type ItemDef } from './items';
	import { createItemModel, disposeItemModel } from './itemBuilders';
	import { createDoorModel } from './doorModel';
	import { createFirstPersonControls, type FirstPersonControls } from './firstPersonControls';
	import { createPlantTreeModel } from './plantTreeModel';
	import { acquireCursorScope, registerInteractionResumer, setCursorVisible } from './cursorMode';
	import { buildApartmentWings, CHAIR_PARTS, type WingWallFace } from './apartmentRooms';
	import { addOutlines, setOutlineViewport } from './outline';
	import { buildTestDistrict, type TestDistrictHandle, type TestFloorRect } from './testDistrict';
	import { preloadRoomAssets } from './roomAssets';
	import { preloadPackAssets } from './packAssets';
	import { PACK_ROOM_LAYOUTS } from './packRoomLayouts';
	import { GRAPHICS_EVENT, effectivePixelRatio, loadGraphicsSettings, saveGraphicsSettings, type GraphicsSettings } from './graphicsSettings';
	import {
		createContactShadowInstancedMesh,
		createRoomAOMesh,
		updateContactShadowInstancedMesh,
		type ContactShadowEntry
	} from './aoEffects';
	import {
		cloneLightingParams,
		DEFAULT_INSPECTOR_SETTINGS,
		DEFAULT_LIGHTING_PARAMS,
		LIGHTING_PRESET_LABELS,
		LIGHTING_PRESETS,
		sunDirectionFromAngles,
		type FreezeEntry,
		type InspectInfo,
		type InspectorSettings,
		type LightingParams,
		type LightingPresetId,
		type TestProgress,
		type TestStats
	} from './lightingParams';
	import TestToolsPanel from './TestToolsPanel.svelte';
	import { APARTMENT_ENTRY_INSIDE, APARTMENT_ENTRY_OUTSIDE, type DoorSlotId } from './apartment';
	import { preloadItemAssets } from './itemAssets';
	import { drawerStateFor, toggleDrawerAt, updateItemInteractions } from './itemInteractions';
	import type { TrophyContent } from './trophyContent';

	const DEV_TOOLS = import.meta.env.DEV;

	function formatBytes(value?: number): string {
		if (value === undefined) return '—';
		if (value >= 1024 * 1024) return (value / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
		return Math.max(1, Math.round(value / 1024)) + ' КБ';
	}

	type NearKind = 'door' | 'chair';
	type HoverTarget = 'computer' | 'plant' | null;
	type ItemSurfaces = {
		wall: string | null;
		floor: string | null;
		ceiling: string | null;
		window: string | null;
	};
	type PlacementRequest = { itemId: string; requestId: number };
	type PlacementPayload = Omit<PlacedItem, 'uid'>;
	type ColliderBox = { minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY?: number };
	type RoomDebugTarget = 'start' | 'door' | 'chair' | 'window' | 'desk';
	type RoomHandle = {
		startEntry: () => void;
		warmup: () => void;
		dispose: () => void;
		closeModal: () => void;
		resumeInteraction: () => void;
		setPaused: (paused: boolean) => void;
		setPlant: (view: PlantView | null) => void;
		setPlacedItems: (items: PlacedItem[]) => void;
		setSurfaces: (surfaces: ItemSurfaces | null) => void;
		setTrophyContents: (contents: Record<string, TrophyContent>) => void;
		setHasDoor: (value: boolean) => void;
		setDoors: (doors: Partial<Record<DoorSlotId, string>>) => void;
		startPlacement: (itemId: string) => void;
		debugTeleport: (target: RoomDebugTarget) => void;
		debugSeat: () => void;
		debugStand: () => void;
		setLighting: (params: LightingParams) => void;
		setInspector: (settings: InspectorSettings) => void;
		transitionLighting: (params: LightingParams, duration?: number) => void;
		setTestMode: (open: boolean) => void;
		setMoveMode: (enabled: boolean) => void;
		toggleNoClip: () => void;
		teleportToTest: () => void;
	};
	let {
		entryMode = false,
		entering = false,
		onEntered = undefined,
		onReady = undefined,
		user = null,
		onLogout = undefined,
		osOpen = false,
		onOpenComputer = undefined,
		onPlantClick = undefined,
		plant = null,
		placedItems = [],
		surfaces = null,
		trophyContents = {},
		placementRequest = null,
		onPlaceItem = undefined,
		onPlacementDone = undefined,
		apartment = false,
		spawn = null,
		hasDoor = false,
		onPortal = undefined,
		doors = {},
		onApartmentHint = undefined,
		testToolsOpen = false,
		testPanelOpen = true,
		onCloseTestTools = undefined,
		onOpenTestPanel = undefined
	}: {
		entryMode?: boolean;
		entering?: boolean;
		onEntered?: () => void;
		onReady?: () => void;
		user?: SessionUser | null;
		onLogout?: () => void | Promise<void>;
		osOpen?: boolean;
		onOpenComputer?: () => void;
		onPlantClick?: () => void;
		plant?: PlantView | null;
		placedItems?: PlacedItem[];
		surfaces?: ItemSurfaces | null;
		trophyContents?: Record<string, TrophyContent>;
		placementRequest?: PlacementRequest | null;
		onPlaceItem?: (placement: PlacementPayload) => void | Promise<void>;
		onPlacementDone?: (placed: boolean) => void;
		apartment?: boolean;
		spawn?: { x: number; z: number; yaw: number; pitch?: number } | null;
		hasDoor?: boolean;
		onPortal?: () => void;
		doors?: Partial<Record<DoorSlotId, string>>;
		onApartmentHint?: (text: string) => void;
		testToolsOpen?: boolean;
		testPanelOpen?: boolean;
		onCloseTestTools?: () => void;
		onOpenTestPanel?: () => void;
	} = $props();

	let mountEl = $state<HTMLDivElement | null>(null);
	let webglError = $state(false);
	let locked = $state(false);
	let entered = $state(false);
	let near = $state<NearKind | null>(null);
	let seated = $state(false);
	let hoverTarget = $state<HoverTarget>(null);
	let hoverDrawer = $state(false);
	let aptHint = $state('');
	let exitConfirm = $state(false);
	let exitBusy = $state(false);
	let cancelExitBtn = $state<HTMLButtonElement | null>(null);
	let noClip = $state(false);
	let moveMode = $state(false);
	let lighting = $state<LightingParams>(initialLightingParams());
	let inspectorSettings = $state<InspectorSettings>({ ...DEFAULT_INSPECTOR_SETTINGS });
	let inspectInfo = $state<InspectInfo | null>(null);
	let testProgress = $state<TestProgress | null>(null);
	let testStats = $state<TestStats | null>(null);
	let testEventLog = $state<string[]>([]);

	function logTestEvent(text: string) {
		const time = new Date().toLocaleTimeString('uk-UA', { hour12: false });
		testEventLog = [`${time} ${text}`, ...testEventLog].slice(0, 5);
	}

	type HudMetric = 'fps' | 'frame' | 'frameMax' | 'draw' | 'tris' | 'geo' | 'tex' | 'heap';
	function hudTone(metric: HudMetric, value: number): string {
		let tone: 'ok' | 'warn' | 'bad' = 'ok';
		switch (metric) {
			case 'fps':
				if (value < 30) tone = 'bad';
				else if (value < 55) tone = 'warn';
				break;
			case 'frame':
				if (value > 33.4) tone = 'bad';
				else if (value > 20) tone = 'warn';
				break;
			case 'frameMax':
				if (value > 60) tone = 'bad';
				else if (value > 34) tone = 'warn';
				break;
			case 'draw':
				if (value > 450) tone = 'bad';
				else if (value > 260) tone = 'warn';
				break;
			case 'tris':
				if (value > 500000) tone = 'bad';
				else if (value > 300000) tone = 'warn';
				break;
			case 'geo':
				if (value > 700) tone = 'bad';
				else if (value > 400) tone = 'warn';
				break;
			case 'tex':
				if (value > 140) tone = 'bad';
				else if (value > 90) tone = 'warn';
				break;
			case 'heap':
				if (value > 700) tone = 'bad';
				else if (value > 400) tone = 'warn';
				break;
		}
		return 'hud-' + tone;
	}

	function initialLightingParams(): LightingParams {
		const params = cloneLightingParams(DEFAULT_LIGHTING_PARAMS);
		try {
			const gfx = loadGraphicsSettings();
			params.sun.castShadow = gfx.shadows;
			params.sun.shadowMapSize = gfx.shadowMapSize;
			params.dust.visible = gfx.dust;
		} catch {
			/* SSR / приватний режим */
		}
		return params;
	}

	function patchLighting(next: LightingParams) {
		const nextState: LightingParams = { ...next, preset: 'custom' };
		lighting = nextState;
		roomHandle?.setLighting(cloneLightingParams(nextState));
		const gfx = loadGraphicsSettings();
		if (
			gfx.shadows !== next.sun.castShadow ||
			gfx.shadowMapSize !== next.sun.shadowMapSize ||
			gfx.dust !== next.dust.visible
		) {
			saveGraphicsSettings({
				...gfx,
				quality: 'custom',
				shadows: next.sun.castShadow,
				shadowMapSize: next.sun.shadowMapSize,
				dust: next.dust.visible
			});
		}
	}

	function patchInspector(next: InspectorSettings) {
		inspectorSettings = next;
		roomHandle?.setInspector({ ...next });
	}

	function applyLightingPreset(id: LightingPresetId) {
		const cur = lighting;
		const preset = cloneLightingParams(LIGHTING_PRESETS[id]);
		preset.sun.castShadow = cur.sun.castShadow;
		preset.sun.shadowMapSize = cur.sun.shadowMapSize;
		preset.sun.shadowBias = cur.sun.shadowBias;
		preset.sun.shadowNormalBias = cur.sun.shadowNormalBias;
		preset.sun.shadowRadius = cur.sun.shadowRadius;
		preset.dust.visible = cur.dust.visible;
		lighting = preset;
		roomHandle?.transitionLighting(preset, 1.1);
		logTestEvent('Preset: ' + LIGHTING_PRESET_LABELS[id]);
	}

	onMount(() => {
		const syncGraphics = (event: Event) => {
			const detail = (event as CustomEvent<GraphicsSettings>).detail;
			if (!detail) return;
			if (
				lighting.sun.castShadow === detail.shadows &&
				lighting.sun.shadowMapSize === detail.shadowMapSize &&
				lighting.dust.visible === detail.dust
			) {
				return;
			}
			lighting = {
				...lighting,
				sun: { ...lighting.sun, castShadow: detail.shadows, shadowMapSize: detail.shadowMapSize },
				dust: { ...lighting.dust, visible: detail.dust }
			};
			roomHandle?.setLighting(cloneLightingParams(lighting));
		};
		window.addEventListener(GRAPHICS_EVENT, syncGraphics);
		return () => window.removeEventListener(GRAPHICS_EVENT, syncGraphics);
	});

	let cleanup: (() => void) | null = null;
	let enterStartFn: (() => void) | null = null;
	let closeModalFn: (() => void) | null = null;
	let roomHandle: RoomHandle | null = null;
	let latestPlant: PlantView | null = null;

	onMount(() => {
		if (!mountEl) return;
		latestPlant = plant;
		entered = !entryMode;
		let disposed = false;
		void (async () => {
		const packIds = PACK_ROOM_LAYOUTS.living.props.filter((p) => p.source === 'pack').map((p) => p.asset);
		const preloadTasks: Promise<void>[] = [preloadRoomAssets(), preloadPackAssets(packIds)];
		if (!entryMode) preloadTasks.push(preloadItemAssets());
		await Promise.all(preloadTasks);
		if (disposed || !mountEl) return;
		try {
			const handle = createRoom(mountEl, {
				entryMode,
				onEntered: () => {
					entered = true;
					onEntered?.();
				},
				onNearChange: (value) => {
					near = value;
				},
				onSeatedChange: (value) => {
					seated = value;
				},
				onHoverTargetChange: (value) => {
					hoverTarget = value;
				},
				onDrawerHoverChange: (value) => {
					hoverDrawer = value;
				},
				onOpenExit: () => {
					exitConfirm = true;
					exitBusy = false;
					void tick().then(() => cancelExitBtn?.focus({ preventScroll: true }));
				},
				onOpenComputer: () => onOpenComputer?.(),
				onPlantClick: () => onPlantClick?.(),
				onPlaceItem: (placement) => onPlaceItem?.(placement),
				onPlacementDone: (placed) => onPlacementDone?.(placed),
				trophyContents,
				apartmentMode: apartment,
				spawn,
				hasDoor,
				onPortal,
				doors,
				devOverlay: DEV_TOOLS && testToolsOpen,
				onApartmentHint: (text: string) => {
					aptHint = text;
				},
				onNoClipChange: (value: boolean) => {
					if (noClip !== value) {
						noClip = value;
						logTestEvent(value ? 'NoClip ON' : 'NoClip OFF');
					}
				},
				onMoveModeChange: (value: boolean) => {
					moveMode = value;
				},
				onTestProgress: (value: TestProgress) => {
					testProgress = value;
				},
				onInspectInfo: (value: InspectInfo | null) => {
					inspectInfo = value;
				},
				onTestStats: (value: TestStats) => {
					testStats = value;
				}
			});
			roomHandle = handle;
			handle.setTestMode(DEV_TOOLS && testToolsOpen);
			(window as unknown as { __logikaRoom?: RoomHandle }).__logikaRoom = handle;
			enterStartFn = handle.startEntry;
			closeModalFn = handle.closeModal;
			cleanup = handle.dispose;
			handle.setPlant(latestPlant);
			handle.setPlacedItems(placedItems);
			handle.setSurfaces(surfaces);
			handle.setHasDoor(hasDoor);
			handle.setDoors(doors);
			handle.setTrophyContents(trophyContents);
			handle.setLighting(cloneLightingParams(lighting));
			handle.setInspector({ ...inspectorSettings });
			handle.setPaused(osOpen);
			handle.warmup();
			if (entering) enterStartFn?.();
			onReady?.();
		} catch (error) {
			console.error('[room3d]', error);
			webglError = true;
			onReady?.();
		}
		})();
		return () => {
			disposed = true;
			cleanup?.();
			cleanup = null;
			enterStartFn = null;
			closeModalFn = null;
			const w = window as unknown as { __logikaRoom?: RoomHandle };
			if (w.__logikaRoom === roomHandle) delete w.__logikaRoom;
			roomHandle = null;
		};
	});

	$effect(() => acquireCursorScope());

	$effect(() => {
		const visible = osOpen || exitConfirm || webglError;
		setCursorVisible('room3d-overlay', visible);
		return () => setCursorVisible('room3d-overlay', false);
	});

	$effect(() => {
		if (entering) enterStartFn?.();
	});

	$effect(() => {
		const next = plant;
		latestPlant = next;
		roomHandle?.setPlant(next);
	});

	$effect(() => {
		const next = osOpen;
		roomHandle?.setPaused(next);
	});

	$effect(() => {
		const next = placedItems;
		roomHandle?.setPlacedItems(next);
	});

	$effect(() => {
		const next = surfaces;
		roomHandle?.setSurfaces(next);
	});

	$effect(() => {
		const next = trophyContents;
		roomHandle?.setTrophyContents(next);
	});

	$effect(() => {
		const next = hasDoor;
		roomHandle?.setHasDoor(next);
	});

	$effect(() => {
		const next = doors;
		roomHandle?.setDoors(next);
	});

	$effect(() => {
		const req = placementRequest;
		if (req) roomHandle?.startPlacement(req.itemId);
	});

	$effect(() => {
		const open = DEV_TOOLS && testToolsOpen;
		if (roomHandle) roomHandle.setTestMode(open);
	});

	async function confirmExit() {
		if (exitBusy) return;
		exitBusy = true;
		try {
			await onLogout?.();
		} finally {
			exitBusy = false;
		}
	}

	function closeExitModal() {
		if (exitBusy) return;
		exitConfirm = false;
		closeModalFn?.();
	}

	function isTypingTarget(target: EventTarget | null): boolean {
		const el = target as HTMLElement | null;
		if (!el) return false;
		return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
	}

	function toggleMoveMode() {
		if (!DEV_TOOLS || !testToolsOpen || !apartment) return;
		const next = !moveMode;
		moveMode = next;
		roomHandle?.setMoveMode(next);
		logTestEvent('Move mode ' + (next ? 'ON' : 'OFF'));
	}

	function changeLighting(mutator: (next: LightingParams) => void, logText?: string) {
		const next = cloneLightingParams(lighting);
		mutator(next);
		patchLighting(next);
		if (logText) logTestEvent(logText);
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			if (exitConfirm) {
				event.preventDefault();
				closeExitModal();
			}
			return;
		}
		if (!testToolsOpen || !apartment || entryMode || osOpen || exitConfirm) return;
		if (isTypingTarget(event.target)) return;
		const code = event.code;

		// Плейн-клавіші тест-режиму: 1..4 — час доби, 0 — день; B/C/O/G/L — інспектор/тіні/лампи.
		if (!event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey) {
			const presetMatch = /^(?:Digit|Numpad)([0-4])$/.exec(code);
			if (presetMatch) {
				event.preventDefault();
				const presetIds: LightingPresetId[] = ['morning', 'day', 'evening', 'night'];
				const idx = Number(presetMatch[1]);
				if (idx === 0) applyLightingPreset('day');
				else applyLightingPreset(presetIds[idx - 1]);
				return;
			}
			if (code === 'KeyB') {
				event.preventDefault();
				const next = !inspectorSettings.showBounds;
				patchInspector({ ...inspectorSettings, showBounds: next });
				logTestEvent('Bounds ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyC') {
				event.preventDefault();
				const next = !inspectorSettings.showColliders;
				patchInspector({ ...inspectorSettings, showColliders: next });
				logTestEvent('Colliders ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyO') {
				event.preventDefault();
				const next = !inspectorSettings.highlightHovered;
				patchInspector({ ...inspectorSettings, highlightHovered: next });
				logTestEvent('Hover outline ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyG') {
				event.preventDefault();
				const next = !lighting.sun.castShadow;
				changeLighting((p) => {
					p.sun.castShadow = next;
				}, 'Shadows ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyL') {
				event.preventDefault();
				const lamps = lighting.lamps;
				const next = !(
					lamps.tableLamp.enabled &&
					lamps.floorLamp.enabled &&
					lamps.monitor.enabled &&
					lamps.kitchenCeiling.enabled
				);
				changeLighting((p) => {
					for (const id of ['tableLamp', 'floorLamp', 'monitor', 'kitchenCeiling'] as const) p.lamps[id].enabled = next;
				}, 'All lamps ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyM') {
				event.preventDefault();
				toggleMoveMode();
				return;
			}
		}
		if (!event.ctrlKey && !event.shiftKey) return;

		if (event.ctrlKey && event.shiftKey && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
			event.preventDefault();
			const presetIds: LightingPresetId[] = ['morning', 'day', 'evening', 'night'];
			const id = presetIds[Number(code.slice(-1)) - 1];
			if (id) applyLightingPreset(id);
			return;
		}
		if (event.shiftKey && !event.ctrlKey) {
			if (code === 'KeyB') {
				event.preventDefault();
				const next = !inspectorSettings.showBounds;
				patchInspector({ ...inspectorSettings, showBounds: next });
				logTestEvent('Bounds ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyC') {
				event.preventDefault();
				const next = !inspectorSettings.showColliders;
				patchInspector({ ...inspectorSettings, showColliders: next });
				logTestEvent('Colliders ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyO') {
				event.preventDefault();
				const next = !inspectorSettings.highlightHovered;
				patchInspector({ ...inspectorSettings, highlightHovered: next });
				logTestEvent('Hover outline ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyS') {
				event.preventDefault();
				const next = !inspectorSettings.showStats;
				patchInspector({ ...inspectorSettings, showStats: next });
				logTestEvent('HUD stats ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyT') {
				event.preventDefault();
				roomHandle?.teleportToTest();
				logTestEvent('Teleport → test stands');
				return;
			}
			if (code === 'KeyG') {
				event.preventDefault();
				const next = !lighting.sun.castShadow;
				changeLighting((p) => {
					p.sun.castShadow = next;
				}, 'Shadows ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyP') {
				event.preventDefault();
				const next = !lighting.dust.visible;
				changeLighting((p) => {
					p.dust.visible = next;
				}, 'Dust ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'KeyL') {
				event.preventDefault();
				const lamps = lighting.lamps;
				const next = !(
					lamps.tableLamp.enabled &&
					lamps.floorLamp.enabled &&
					lamps.monitor.enabled &&
					lamps.kitchenCeiling.enabled
				);
				changeLighting((p) => {
					for (const id of ['tableLamp', 'floorLamp', 'monitor', 'kitchenCeiling'] as const) p.lamps[id].enabled = next;
				}, 'All lamps ' + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
				event.preventDefault();
				const ids = ['tableLamp', 'floorLamp', 'monitor', 'kitchenCeiling'] as const;
				const id = ids[Number(code.slice(-1)) - 1];
				const next = !lighting.lamps[id].enabled;
				changeLighting((p) => {
					p.lamps[id].enabled = next;
				}, `Lamp ${id} ` + (next ? 'ON' : 'OFF'));
				return;
			}
			if (code === 'Digit0') {
				event.preventDefault();
				applyLightingPreset('day');
				return;
			}
		}
		if (event.ctrlKey && !event.shiftKey) {
			if (code === 'ArrowLeft' || code === 'ArrowRight') {
				event.preventDefault();
				const delta = code === 'ArrowRight' ? 0.2 : -0.2;
				changeLighting((p) => {
					p.sun.intensity = Math.max(0, Math.min(8, Number((p.sun.intensity + delta).toFixed(2))));
				}, `Window intensity ${(lighting.sun.intensity + delta).toFixed(1)}`);
				return;
			}
			if (code === 'ArrowUp' || code === 'ArrowDown') {
				event.preventDefault();
				const delta = code === 'ArrowUp' ? 0.05 : -0.05;
				changeLighting((p) => {
					p.exposure = Math.max(0.2, Math.min(2.5, Number((p.exposure + delta).toFixed(2))));
				}, `Exposure ${(lighting.exposure + delta).toFixed(2)}`);
				return;
			}
		}
	}

	function makeSkyTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 1024;
		canvas.height = 512;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const grad = ctx.createLinearGradient(0, 0, 0, 512);
			grad.addColorStop(0, '#8fd0f4');
			grad.addColorStop(0.5, '#cdeefc');
			grad.addColorStop(1, '#f7f2db');
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, 1024, 512);
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makeSunGlowTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 256;
		canvas.height = 256;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
			g.addColorStop(0, 'rgba(255,246,214,0.95)');
			g.addColorStop(0.32, 'rgba(255,226,170,0.5)');
			g.addColorStop(1, 'rgba(255,226,170,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 256, 256);
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makeCloudTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 256;
		canvas.height = 128;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			for (const [px, py, r] of [
				[72, 78, 42],
				[124, 62, 50],
				[178, 78, 38],
				[116, 84, 44]
			] as Array<[number, number, number]>) {
				const g = ctx.createRadialGradient(px, py, 4, px, py, r);
				g.addColorStop(0, 'rgba(255,255,255,0.96)');
				g.addColorStop(1, 'rgba(255,255,255,0)');
				ctx.fillStyle = g;
				ctx.fillRect(px - r, py - r, r * 2, r * 2);
			}
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makeFloorTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 1024;
		canvas.height = 1024;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const planks = 9;
			const rowH = 1024 / planks;
			const tones = ['#e8c398', '#e3b98c', '#eccb9f', '#e0b385', '#e9c69b'];
			for (let row = 0; row < planks; row++) {
				const y = row * rowH;
				const offset = (row % 2) * 300;
				for (let s = -1; s < 4; s++) {
					const x = offset + s * 342;
					ctx.fillStyle = tones[(row + s + 5) % tones.length];
					ctx.fillRect(x, y, 340, rowH - 2);
					ctx.strokeStyle = 'rgba(128, 84, 48, 0.2)';
					ctx.lineWidth = 3;
					ctx.strokeRect(x, y, 340, rowH - 2);
					ctx.strokeStyle = 'rgba(255, 248, 232, 0.28)';
					ctx.lineWidth = 1.5;
					for (let k = 0; k < 4; k++) {
						const gy = y + 18 + k * (rowH / 4.4);
						ctx.beginPath();
						ctx.moveTo(x + 20, gy);
						ctx.bezierCurveTo(x + 120, gy - 8, x + 230, gy + 10, x + 322, gy - 2);
						ctx.stroke();
					}
				}
			}
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = THREE.RepeatWrapping;
		tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(1.5, 1);
		tex.anisotropy = 4;
		return tex;
	}

	function makeDustTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 64;
		canvas.height = 64;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
			g.addColorStop(0, 'rgba(255,244,220,0.95)');
			g.addColorStop(0.4, 'rgba(255,236,200,0.36)');
			g.addColorStop(1, 'rgba(255,236,200,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 64, 64);
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makeComputerScreenTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 512;
		canvas.height = 320;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const g = ctx.createLinearGradient(0, 0, 512, 320);
			g.addColorStop(0, '#17213a');
			g.addColorStop(1, '#0c1222');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 512, 320);
			ctx.strokeStyle = 'rgba(126, 168, 255, 0.32)';
			ctx.lineWidth = 2;
			for (let x = 0; x < 512; x += 32) {
				ctx.beginPath();
				ctx.moveTo(x, 0);
				ctx.lineTo(x, 320);
				ctx.stroke();
			}
			for (let y = 0; y < 320; y += 32) {
				ctx.beginPath();
				ctx.moveTo(0, y);
				ctx.lineTo(512, y);
				ctx.stroke();
			}
			const glow = ctx.createRadialGradient(256, 160, 10, 256, 160, 220);
			glow.addColorStop(0, 'rgba(94,106,210,0.55)');
			glow.addColorStop(1, 'rgba(94,106,210,0)');
			ctx.fillStyle = glow;
			ctx.fillRect(0, 0, 512, 320);
			ctx.fillStyle = '#f7f8f8';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.font = '800 58px Inter, Arial, sans-serif';
			ctx.fillText('Logika Lab', 256, 146);
			ctx.font = '600 26px ui-monospace, monospace';
			ctx.fillStyle = '#9bb8ff';
			ctx.fillText('> натисни, щоб увійти', 256, 200);
			ctx.fillStyle = '#4cb782';
			ctx.beginPath();
			ctx.arc(228, 244, 6, 0, Math.PI * 2);
			ctx.fill();
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 4;
		return tex;
	}

	function createRoom(
		container: HTMLDivElement,
		opts: {
			entryMode: boolean;
			onEntered: () => void;
			onNearChange: (v: NearKind | null) => void;
			onSeatedChange: (v: boolean) => void;
			onHoverTargetChange: (v: HoverTarget) => void;
		onDrawerHoverChange?: (v: boolean) => void;
			onOpenExit: () => void;
			onOpenComputer: () => void;
			onPlantClick: () => void;
			onPlaceItem: (placement: PlacementPayload) => void | Promise<void>;
			onPlacementDone: (placed: boolean) => void;
			trophyContents?: Record<string, TrophyContent>;
			apartmentMode?: boolean;
			spawn?: { x: number; z: number; yaw: number; pitch?: number } | null;
			hasDoor?: boolean;
			onPortal?: () => void;
			doors?: Partial<Record<DoorSlotId, string>>;
			onApartmentHint?: (text: string) => void;
			devOverlay?: boolean;
			onNoClipChange?: (value: boolean) => void;
			onMoveModeChange?: (enabled: boolean) => void;
			onTestProgress?: (progress: TestProgress) => void;
			onInspectInfo?: (info: InspectInfo | null) => void;
			onTestStats?: (stats: TestStats) => void;
		}
	): RoomHandle {
		const ROOM_W = 5.8;
		const ROOM_D = 3.8;
		const ROOM_H = 2.7;
		const halfW = ROOM_W / 2;
		const halfD = ROOM_D / 2;
		const WIN = { z: -0.55, w: 1.78, bottom: 0.98, top: 2.34 };
		const DOOR = { z: 0.78, w: 0.94, h: 2.05, zMin: 0.31, zMax: 1.25, openAngle: 1.38 };
		const facadeX = halfW + 0.2;
		const GAME = { x: 2.05, z: 0.72, yaw: 1.08, pitch: -0.05, fov: 64, eye: 1.46 };
		const LOGIN = { x: facadeX + 1.25, z: DOOR.z, yaw: Math.PI / 2, pitch: 0.015, fov: 54, eye: 1.42 };
		// У квартирі вхід — з вулиці через справжні вхідні двері у вітальню, а не через кабінет.
		const entryStart = opts.apartmentMode
			? {
					x: APARTMENT_ENTRY_OUTSIDE.x,
					z: APARTMENT_ENTRY_OUTSIDE.z,
					yaw: APARTMENT_ENTRY_OUTSIDE.yaw,
					pitch: APARTMENT_ENTRY_OUTSIDE.pitch ?? LOGIN.pitch,
					eye: LOGIN.eye,
					fov: LOGIN.fov
				}
			: LOGIN;
		const entryEnd = opts.apartmentMode
			? {
					x: APARTMENT_ENTRY_INSIDE.x,
					z: APARTMENT_ENTRY_INSIDE.z,
					yaw: APARTMENT_ENTRY_INSIDE.yaw,
					pitch: APARTMENT_ENTRY_INSIDE.pitch ?? GAME.pitch,
					eye: GAME.eye,
					fov: GAME.fov
				}
			: GAME;
		let currentTrophyContents: Record<string, TrophyContent> = { ...(opts.trophyContents ?? {}) };
		let boundsDirty = true;
		let currentInspector: InspectorSettings = { ...DEFAULT_INSPECTOR_SETTINGS };
		let noClip = false;
		let devOverlayOpen = Boolean(opts.devOverlay);
		let moveModeActive = false;

		const scene = new THREE.Scene();
		scene.background = new THREE.Color(entryMode ? '#b9b3c2' : opts.apartmentMode ? '#d8cbbd' : '#9aa0a8');

		const camera = new THREE.PerspectiveCamera(entryMode ? entryStart.fov : GAME.fov, 1, 0.05, 320);
		camera.rotation.order = 'YXZ';

		let gfx: GraphicsSettings = loadGraphicsSettings();
		let currentDpr = effectivePixelRatio(gfx);
		const renderer = new THREE.WebGLRenderer({ antialias: gfx.antialias, alpha: false, powerPreference: 'high-performance' });
		renderer.setPixelRatio(currentDpr);
		renderer.shadowMap.enabled = gfx.shadows;
		renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		renderer.shadowMap.autoUpdate = false;
		renderer.shadowMap.needsUpdate = true;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.0;
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.domElement.className = 'room3d-canvas';
		renderer.domElement.setAttribute('aria-label', '3D-кімната');
		container.appendChild(renderer.domElement);

		const entryState = { started: false, done: false, startTime: 0 };
		let controlsEnabled = !entryMode;
		let paused = false;
		const aptSpawn = opts.apartmentMode ? (opts.spawn ?? APARTMENT_ENTRY_INSIDE) : null;
		const initialYaw = entryMode ? entryStart.yaw : aptSpawn ? aptSpawn.yaw : GAME.yaw;
		const initialPitch = entryMode ? entryStart.pitch : aptSpawn ? (aptSpawn.pitch ?? GAME.pitch) : GAME.pitch;
		const startPose = entryMode
			? entryStart
			: aptSpawn
				? { x: aptSpawn.x, z: aptSpawn.z, yaw: aptSpawn.yaw, pitch: initialPitch, eye: GAME.eye }
				: GAME;
		camera.position.set(startPose.x, startPose.eye, startPose.z);
		camera.rotation.set(initialPitch, initialYaw, 0);
		let controls!: FirstPersonControls;
		const requestLock = () => controls.requestLock();

		const size = () => {
			const w = container.clientWidth || window.innerWidth;
			const h = container.clientHeight || window.innerHeight;
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			renderer.setSize(w, h, false);
			const buf = renderer.getDrawingBufferSize(new THREE.Vector2());
			setOutlineViewport(buf.x, buf.y, currentDpr);
		};
		size();

		const skyTex = makeSkyTexture();
		const sunGlowTex = makeSunGlowTexture();
		const cloudTex = makeCloudTexture();
		const floorTex = makeFloorTexture();
		const dustTex = makeDustTexture();
		const screenTex = makeComputerScreenTexture();
		const textures: THREE.Texture[] = [skyTex, sunGlowTex, cloudTex, floorTex, dustTex, screenTex];

		// ----- Матеріали: порожня сіра кімната + тепле дерево -----
		const wallMat = new THREE.MeshStandardMaterial({ color: '#b8a79b', roughness: 0.95, metalness: 0 });
		const ceilingMat = new THREE.MeshStandardMaterial({ color: '#e2d5c5', roughness: 0.96, metalness: 0 });
		const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: '#ffffff', roughness: 0.82, metalness: 0 });
		const trimMat = new THREE.MeshStandardMaterial({ color: '#e7e4de', roughness: 0.72, metalness: 0 });
		const woodMat = new THREE.MeshStandardMaterial({ color: '#dda571', roughness: 0.68, metalness: 0 });
		const woodLightMat = new THREE.MeshStandardMaterial({ color: '#edbd8d', roughness: 0.7, metalness: 0 });
		const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#9e6a44', roughness: 0.74, metalness: 0 });
		const frameMat = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6, metalness: 0 });
		const glassMat = new THREE.MeshPhysicalMaterial({
			color: '#d8f1ff',
			transparent: true,
			opacity: 0.16,
			roughness: 0.06,
			metalness: 0,
			depthWrite: false
		});
		const chairMat = new THREE.MeshStandardMaterial({ color: '#6f7684', roughness: 0.86, metalness: 0 });
		const chairCushionMat = new THREE.MeshStandardMaterial({ color: '#8d95a5', roughness: 0.92, metalness: 0 });

		const addSolid = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
			const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
			mesh.position.set(x, y, z);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
			return mesh;
		};
		const addRounded = (
			w: number,
			h: number,
			d: number,
			mat: THREE.Material,
			x: number,
			y: number,
			z: number,
			radius = 0.04,
			segments = 2,
			parent: THREE.Object3D = scene
		) => {
			const mesh = new THREE.Mesh(
				new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)),
				mat
			);
			mesh.position.set(x, y, z);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			parent.add(mesh);
			return mesh;
		};

		// ----- Оболонка кімнати: сірі стіни, сіра стеля, дерево, плінтуси й багети -----
		const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W + 0.02, ROOM_D + 0.02), floorMat);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = 0.003;
		floor.receiveShadow = true;
		scene.add(floor);

		if (opts.apartmentMode) {
			// У квартирі стеля кабінету — площина, як і в решті кімнат: знизу видима, зверху (NoClip) відсікається backface-калінгом.
			const officeCeiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W + 0.3, ROOM_D + 0.3), ceilingMat);
			officeCeiling.rotation.x = Math.PI / 2;
			officeCeiling.position.set(0, ROOM_H, 0);
			officeCeiling.castShadow = true;
			officeCeiling.receiveShadow = true;
			scene.add(officeCeiling);
		} else {
			addSolid(ROOM_W + 0.3, 0.14, ROOM_D + 0.3, ceilingMat, 0, ROOM_H + 0.07, 0);
		}
		addSolid(ROOM_W + 0.3, ROOM_H + 0.04, 0.14, wallMat, 0, ROOM_H / 2, -halfD - 0.07);
		addSolid(ROOM_W + 0.3, ROOM_H + 0.04, 0.14, wallMat, 0, ROOM_H / 2, halfD + 0.07);

		const leftX = -halfW - 0.07;
		const winH = WIN.top - WIN.bottom;
		const winY = (WIN.top + WIN.bottom) / 2;
		addSolid(0.14, WIN.bottom, ROOM_D + 0.14, wallMat, leftX, WIN.bottom / 2, 0);
		addSolid(0.14, ROOM_H - WIN.top, ROOM_D + 0.14, wallMat, leftX, WIN.top + (ROOM_H - WIN.top) / 2, 0);
		const leftBackEnd = WIN.z - WIN.w / 2;
		const leftBackLen = leftBackEnd + halfD;
		addSolid(0.14, winH, leftBackLen, wallMat, leftX, winY, -halfD + leftBackLen / 2);
		const leftFrontStart = WIN.z + WIN.w / 2;
		const leftFrontLen = halfD - leftFrontStart;
		addSolid(0.14, winH, leftFrontLen, wallMat, leftX, winY, leftFrontStart + leftFrontLen / 2);

		const rightX = halfW + 0.07;
		const rightBackLen = DOOR.zMin + halfD;
		addSolid(0.14, ROOM_H, rightBackLen, wallMat, rightX, ROOM_H / 2, -halfD + rightBackLen / 2);
		const rightFrontLen = halfD - DOOR.zMax;
		addSolid(0.14, ROOM_H, rightFrontLen, wallMat, rightX, ROOM_H / 2, DOOR.zMax + rightFrontLen / 2);
		const doorLintelH = ROOM_H - DOOR.h;
		addSolid(0.14, doorLintelH, DOOR.w + 0.02, wallMat, rightX, DOOR.h + doorLintelH / 2, DOOR.z);

		if (!opts.apartmentMode) {
		// Фасад і коридор за дверима (для входу через двері)
		const facadeZBack = -2.8;
		const facadeZFront = 4.3;
		const facadeBackLen = DOOR.zMin - facadeZBack;
		addSolid(0.12, ROOM_H, facadeBackLen, wallMat, facadeX, ROOM_H / 2, facadeZBack + facadeBackLen / 2);
		const facadeFrontLen = facadeZFront - DOOR.zMax;
		addSolid(0.12, ROOM_H, facadeFrontLen, wallMat, facadeX, ROOM_H / 2, DOOR.zMax + facadeFrontLen / 2);
		addSolid(0.12, doorLintelH, DOOR.w + 0.02, wallMat, facadeX, DOOR.h + doorLintelH / 2, DOOR.z);

		const hallFloorMat = new THREE.MeshStandardMaterial({ color: '#a3a7ad', roughness: 0.9 });
		const hallCenterX = facadeX + 2.13;
		const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.16, 7.3), hallFloorMat);
		hallFloor.position.set(hallCenterX, -0.078, 0.75);
		hallFloor.receiveShadow = true;
		hallFloor.castShadow = false;
		scene.add(hallFloor);
		addSolid(4.26, 0.14, 7.3, ceilingMat, hallCenterX, ROOM_H + 0.07, 0.75);
		addSolid(4.26, ROOM_H, 0.14, wallMat, hallCenterX, ROOM_H / 2, facadeZBack);
		addSolid(4.26, ROOM_H, 0.14, wallMat, hallCenterX, ROOM_H / 2, facadeZFront);

		}

		// Багети (стельовий карниз) — одна об’єднана геометрія
		addMerged(
			scene,
			[
				{ geo: new RoundedBoxGeometry(ROOM_W, 0.075, 0.065, 2, 0.025), pos: [0, ROOM_H - 0.0375, -halfD + 0.0325] },
				{ geo: new RoundedBoxGeometry(ROOM_W, 0.075, 0.065, 2, 0.025), pos: [0, ROOM_H - 0.0375, halfD - 0.0325] },
				{ geo: new RoundedBoxGeometry(0.065, 0.075, ROOM_D, 2, 0.025), pos: [-halfW + 0.0325, ROOM_H - 0.0375, 0] },
				{ geo: new RoundedBoxGeometry(0.065, 0.075, ROOM_D, 2, 0.025), pos: [halfW - 0.0325, ROOM_H - 0.0375, 0] }
			],
			trimMat
		);

		// Плінтуси — одна об’єднана геометрія
		addMerged(
			scene,
			[
				{ geo: new RoundedBoxGeometry(ROOM_W, 0.13, 0.045, 2, 0.02), pos: [0, 0.065, -halfD + 0.03] },
				{ geo: new RoundedBoxGeometry(ROOM_W, 0.13, 0.045, 2, 0.02), pos: [0, 0.065, halfD - 0.03] },
				{ geo: new RoundedBoxGeometry(0.045, 0.13, ROOM_D, 2, 0.02), pos: [-halfW + 0.03, 0.065, 0] },
				{ geo: new RoundedBoxGeometry(0.045, 0.13, rightBackLen, 2, 0.02), pos: [halfW - 0.03, 0.065, -halfD + rightBackLen / 2] },
				{ geo: new RoundedBoxGeometry(0.045, 0.13, rightFrontLen, 2, 0.02), pos: [halfW - 0.03, 0.065, DOOR.zMax + rightFrontLen / 2] }
			],
			trimMat
		);

		// Поріг дверей
		if (!opts.apartmentMode) addRounded(0.22, 0.035, DOOR.w, woodDarkMat, facadeX - 0.12, 0.018, DOOR.z, 0.015);

		// ----- Вікно: цільна екструдована рама в товщі стіни, майже не випирає в кімнату -----
		const frameOuterW = WIN.w + 0.14;
		const frameOuterH = winH + 0.11;
		const frameBorder = 0.075;
		const mullion = 0.065;
		const frameShape = new THREE.Shape();
		const fhw = frameOuterW / 2;
		const fhh = frameOuterH / 2;
		frameShape.moveTo(-fhw, -fhh);
		frameShape.lineTo(fhw, -fhh);
		frameShape.lineTo(fhw, fhh);
		frameShape.lineTo(-fhw, fhh);
		frameShape.closePath();
		const innerHalfW = fhw - frameBorder;
		const innerHalfH = fhh - frameBorder;
		const paneW = (innerHalfW * 2 - mullion) / 2;
		const paneH = (innerHalfH * 2 - mullion) / 2;
		for (let col = 0; col < 2; col++) {
			for (let row = 0; row < 2; row++) {
				const x1 = -innerHalfW + col * (paneW + mullion);
				const x2 = x1 + paneW;
				const y1 = -innerHalfH + row * (paneH + mullion);
				const y2 = y1 + paneH;
				const hole = new THREE.Path();
				hole.moveTo(x1, y1);
				hole.lineTo(x1, y2);
				hole.lineTo(x2, y2);
				hole.lineTo(x2, y1);
				hole.closePath();
				frameShape.holes.push(hole);
			}
		}
		const frameGeo = extrudedProfileGeometry(frameShape, 0.13, 0.015);
		const windowFrame = new THREE.Mesh(frameGeo, frameMat);
		windowFrame.rotation.y = Math.PI / 2;
		windowFrame.position.set(-halfW - 0.07, winY, WIN.z);
		windowFrame.castShadow = true;
		windowFrame.receiveShadow = true;
		scene.add(windowFrame);
		addOutlines(windowFrame);
		// Підвіконня — один м’який екструдований виступ, не нижче рами
		const windowSill = addMesh(
			scene,
			extrudedSlabGeometry(0.24, WIN.w + 0.26, 0.07, 0.05, 0.014),
			frameMat,
			-halfW + 0.055,
			WIN.bottom - 0.035,
			WIN.z
		);
		addOutlines(windowSill);

		const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w - 0.04, winH - 0.04), glassMat);
		glass.rotation.y = Math.PI / 2;
		glass.position.set(-halfW - 0.035, winY, WIN.z);
		glass.castShadow = false;
		glass.receiveShadow = false;
		scene.add(glass);

		// ----- Пейзаж за вікном (зсунутий лівіше, бо кімнату збільшено) -----
		const LANDSCAPE_X = -0.7;
		const skyDome = new THREE.Mesh(
			new THREE.SphereGeometry(38, 24, 12),
			new THREE.MeshBasicMaterial({
				map: skyTex,
				side: THREE.BackSide,
				depthWrite: false,
				depthTest: false,
				fog: false,
				toneMapped: false
			})
		);
		skyDome.position.set(-1.6 + LANDSCAPE_X, 1.0, WIN.z);
		skyDome.renderOrder = -100;
		if (opts.apartmentMode) skyDome.visible = false;
		scene.add(skyDome);

		const outsideGeo = new THREE.SphereGeometry(1, 18, 12);
		const outsideGlowMats: Array<{ mat: THREE.MeshStandardMaterial; base: number }> = [];
		const makeOutsideMat = (color: string, emissiveIntensity = 0.2) => {
			const mat = new THREE.MeshStandardMaterial({
				color,
				roughness: 0.96,
				metalness: 0,
				emissive: new THREE.Color(color),
				emissiveIntensity
			});
			outsideGlowMats.push({ mat, base: emissiveIntensity });
			return mat;
		};
		const addHill = (mat: THREE.Material, x: number, y: number, z: number, r: number, sy: number, sz: number) => {
			const hill = new THREE.Mesh(outsideGeo, mat);
			hill.position.set(x + LANDSCAPE_X, y, z);
			hill.scale.set(r, r * sy, r * sz);
			hill.castShadow = false;
			hill.receiveShadow = false;
			scene.add(hill);
			addOutlines(hill);
		};
		const farHillMat = makeOutsideMat('#c3e8d0', 0.28);
		const midHillMat = makeOutsideMat('#9fd9b2', 0.22);
		const nearHillMat = makeOutsideMat('#87cb9c', 0.18);
		addHill(farHillMat, -9.6, 0.15, -4.4, 3.0, 0.48, 1.15);
		addHill(farHillMat, -10.2, 0.35, -0.9, 3.3, 0.5, 1.2);
		addHill(farHillMat, -9.2, 0.1, 2.8, 2.8, 0.46, 1.15);
		addHill(midHillMat, -6.5, -0.05, -3.2, 2.3, 0.52, 1.2);
		addHill(midHillMat, -6.8, 0.05, 0.1, 2.5, 0.5, 1.25);
		addHill(midHillMat, -6.3, -0.1, 2.9, 2.2, 0.55, 1.15);
		addHill(nearHillMat, -4.35, -0.12, 0.75, 1.65, 0.58, 1.2);
		addHill(nearHillMat, -4.55, -0.18, -1.95, 1.6, 0.55, 1.15);

		const outsideGround = new THREE.Mesh(new THREE.CircleGeometry(26, 32), makeOutsideMat('#8fcf9f', 0.2));
		outsideGround.rotation.x = -Math.PI / 2;
		outsideGround.position.set(-10 + LANDSCAPE_X, -1.1, 0);
		outsideGround.castShadow = false;
		outsideGround.receiveShadow = false;
		scene.add(outsideGround);

		const treeTrunkMat = new THREE.MeshStandardMaterial({
			color: '#977356',
			roughness: 0.95,
			metalness: 0,
			emissive: new THREE.Color('#977356'),
			emissiveIntensity: 0.12
		});
		outsideGlowMats.push({ mat: treeTrunkMat, base: 0.12 });
		const treeLeafMats = [makeOutsideMat('#6fbc88', 0.2), makeOutsideMat('#80ca96', 0.2), makeOutsideMat('#5fae7c', 0.18)];
		const addOutsideTree = (x: number, baseY: number, z: number, scale: number) => {
			const tree = new THREE.Group();
			tree.position.set(x + LANDSCAPE_X, baseY, z);
			tree.scale.setScalar(scale);
			const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 8), treeTrunkMat);
			trunk.position.y = 0.21;
			tree.add(trunk);
			for (const [px, py, pz, pr, mi] of [
				[0, 0.62, 0, 0.28, 0],
				[-0.18, 0.5, 0.05, 0.21, 1],
				[0.17, 0.52, -0.04, 0.2, 2],
				[0.02, 0.8, 0.02, 0.19, 1]
			] as Array<[number, number, number, number, number]>) {
				const puff = new THREE.Mesh(outsideGeo, treeLeafMats[mi]);
				puff.position.set(px, py, pz);
				puff.scale.set(pr, pr * 0.95, pr);
				tree.add(puff);
			}
			scene.add(tree);
			addOutlines(tree);
		};
		addOutsideTree(-4.65, 0.58, 1.15, 1.0);
		addOutsideTree(-5.55, 0.72, -1.55, 1.15);
		addOutsideTree(-6.9, 0.78, 1.75, 1.0);
		addOutsideTree(-4.95, 0.6, -2.25, 0.85);

		const sunPosition = new THREE.Vector3(-15 + LANDSCAPE_X, 6.4, 2.2);
		const sunDisc = new THREE.Mesh(
			new THREE.SphereGeometry(0.85, 20, 14),
			new THREE.MeshBasicMaterial({ color: '#fff7d6', toneMapped: false, fog: false })
		);
		sunDisc.position.copy(sunPosition);
		scene.add(sunDisc);
		const sunGlow = new THREE.Sprite(
			new THREE.SpriteMaterial({
				map: sunGlowTex,
				transparent: true,
				opacity: 0.95,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				toneMapped: false,
				fog: false
			})
		);
		sunGlow.position.copy(sunPosition);
		sunGlow.scale.set(7.5, 7.5, 1);
		scene.add(sunGlow);

		const cloudMats: Array<{ mat: THREE.SpriteMaterial; base: number }> = [];
		const addCloud = (x: number, y: number, z: number, w: number, h: number, opacity = 0.85) => {
			const sp = new THREE.Sprite(
				new THREE.SpriteMaterial({
					map: cloudTex,
					transparent: true,
					opacity,
					depthWrite: false,
					toneMapped: false,
					fog: false
				})
			);
			cloudMats.push({ mat: sp.material as THREE.SpriteMaterial, base: opacity });
			sp.position.set(x + LANDSCAPE_X, y, z);
			sp.scale.set(w, h, 1);
			scene.add(sp);
		};
		addCloud(-15.5, 7.3, -3.4, 6.2, 3.0, 0.9);
		addCloud(-13.8, 6.1, 4.6, 5.2, 2.5, 0.8);
		addCloud(-9.8, 5.1, -1.7, 4.2, 2.0, 0.78);
		addCloud(-11.2, 5.7, 1.9, 4.6, 2.2, 0.8);
		addCloud(-16.5, 5.2, 1.0, 4.8, 2.3, 0.7);

		// ----- Стіл: екструдована стільниця + об’єднаний каркас ніжок і царг -----
		const deskX = -1.55;
		const deskZ = -1.42;
		const deskW = 2.0;
		const deskD = 0.74;
		const deskTopY = 0.8;
		const deskSurface = deskTopY + 0.0375;
		const desk = new THREE.Group();
		desk.position.set(deskX, 0, deskZ);
		scene.add(desk);
		addMesh(desk, extrudedSlabGeometry(deskW, deskD, 0.075, 0.085, 0.016), woodMat, 0, deskTopY, 0);
		const legH = deskTopY - 0.0375;
		const deskFrameParts: MergePart[] = [];
		const legPositions: Array<[number, number]> = [
			[-deskW / 2 + 0.14, -deskD / 2 + 0.12],
			[deskW / 2 - 0.14, -deskD / 2 + 0.12],
			[-deskW / 2 + 0.14, deskD / 2 - 0.12],
			[deskW / 2 - 0.14, deskD / 2 - 0.12]
		];
		for (const [lx, lz] of legPositions) {
			deskFrameParts.push({
				geo: new THREE.CylinderGeometry(0.042, 0.052, legH, 12),
				pos: [lx, legH / 2, lz]
			});
			deskFrameParts.push({
				geo: new THREE.SphereGeometry(0.055, 12, 8),
				pos: [lx, 0.024, lz],
				scale: [1, 0.4, 1]
			});
		}
		const apronH = 0.085;
		const apronT = 0.035;
		const apronY = deskTopY - 0.0375 - apronH / 2 - 0.004;
		deskFrameParts.push({
			geo: new THREE.BoxGeometry(deskW - 0.28, apronH, apronT),
			pos: [0, apronY, deskD / 2 - 0.1]
		});
		deskFrameParts.push({
			geo: new THREE.BoxGeometry(deskW - 0.28, apronH, apronT),
			pos: [0, apronY, -deskD / 2 + 0.1]
		});
		deskFrameParts.push({
			geo: new THREE.BoxGeometry(apronT, apronH, deskD - 0.2),
			pos: [deskW / 2 - 0.12, apronY, 0]
		});
		deskFrameParts.push({
			geo: new THREE.BoxGeometry(apronT, apronH, deskD - 0.2),
			pos: [-deskW / 2 + 0.12, apronY, 0]
		});
		addMerged(desk, deskFrameParts, woodDarkMat);

		// ----- Стілець: сидіння, спинка на стійках, ніжки з царгами -----
		const chairX = deskX;
		const chairZ = -0.47;
		const chair = new THREE.Group();
		chair.position.set(chairX, 0, chairZ);
		scene.add(chair);
		addRounded(0.5, 0.095, 0.5, chairMat, 0, 0.46, 0, 0.075, 3, chair);
		addRounded(0.42, 0.05, 0.42, chairCushionMat, 0, 0.525, 0, 0.04, 2, chair);
		const chairBack = addRounded(0.5, 0.54, 0.1, chairMat, 0, 0.85, 0.235, 0.07, 3, chair);
		chairBack.rotation.x = 0.08;
		const chairBackPad = addRounded(0.36, 0.28, 0.03, chairCushionMat, 0, 0.86, 0.185, 0.025, 2, chair);
		chairBackPad.rotation.x = 0.08;
		const chairFrameParts: MergePart[] = [];
		for (const [lx, lz] of [
			[-0.19, -0.19],
			[0.19, -0.19],
			[-0.19, 0.19],
			[0.19, 0.19]
		] as const) {
			chairFrameParts.push({
				geo: new THREE.CylinderGeometry(0.033, 0.024, 0.42, 12),
				pos: [lx, 0.21, lz]
			});
		}
		// царги під сидінням з’єднують ніжки
		chairFrameParts.push({ geo: new THREE.BoxGeometry(0.34, 0.045, 0.04), pos: [0, 0.395, 0.19] });
		chairFrameParts.push({ geo: new THREE.BoxGeometry(0.34, 0.045, 0.04), pos: [0, 0.395, -0.19] });
		chairFrameParts.push({ geo: new THREE.BoxGeometry(0.04, 0.045, 0.34), pos: [0.19, 0.395, 0] });
		chairFrameParts.push({ geo: new THREE.BoxGeometry(0.04, 0.045, 0.34), pos: [-0.19, 0.395, 0] });
		// стійки спинки, прикріплені до сидіння
		for (const sx of [-0.17, 0.17]) {
			chairFrameParts.push({
				geo: new THREE.CylinderGeometry(0.024, 0.03, 0.4, 10),
				pos: [sx, 0.68, 0.205],
				rot: [0.06, 0, 0]
			});
		}
		addMerged(chair, chairFrameParts, woodDarkMat);

		// ----- Комп'ютер на столі (по центру) -----
		const pcMat = new THREE.MeshStandardMaterial({ color: '#d9d3c8', roughness: 0.72, metalness: 0 });
		const pcDarkMat = new THREE.MeshStandardMaterial({ color: '#3a3f4b', roughness: 0.6, metalness: 0 });
		const pcKeyMat = new THREE.MeshStandardMaterial({ color: '#4a4f5c', roughness: 0.65, metalness: 0 });
		const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
		const computerGroup = new THREE.Group();
		computerGroup.position.set(deskX, deskSurface, deskZ - 0.02);
		scene.add(computerGroup);
		// монітор
		addRounded(0.64, 0.4, 0.055, pcMat, 0, 0.3, 0, 0.045, 4, computerGroup);
		addRounded(0.56, 0.33, 0.012, pcDarkMat, 0, 0.3, 0.03, 0.012, 2, computerGroup);
		const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.305), screenMat);
		screen.position.set(0, 0.3, 0.037);
		computerGroup.add(screen);
		// підставка
		addRounded(0.07, 0.14, 0.05, pcMat, 0, 0.07, -0.01, 0.02, 2, computerGroup);
		addRounded(0.24, 0.028, 0.15, pcMat, 0, 0.014, 0.0, 0.02, 2, computerGroup);
		// клавіатура: одна основа + об’єднані клавіші
		addRounded(0.46, 0.028, 0.16, pcMat, 0, 0.018, 0.25, 0.02, 3, computerGroup);
		const keyParts: MergePart[] = [];
		for (let row = 0; row < 3; row++) {
			for (let col = 0; col < 9; col++) {
				keyParts.push({
					geo: new RoundedBoxGeometry(0.038, 0.012, 0.03, 1, 0.005),
					pos: [-0.176 + col * 0.044, 0.037, 0.2 + row * 0.04]
				});
			}
		}
		keyParts.push({
			geo: new RoundedBoxGeometry(0.18, 0.012, 0.02, 1, 0.005),
			pos: [0, 0.037, 0.309]
		});
		addMerged(computerGroup, keyParts, pcKeyMat);
		// миша
		const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10), pcMat);
		mouse.scale.set(0.72, 0.42, 1.05);
		mouse.position.set(0.36, 0.022, 0.25);
		mouse.castShadow = true;
		computerGroup.add(mouse);

		// ----- Деревце в горщику (окрема модель, спільна з тестовою сценою) -----
		const plantModel = createPlantTreeModel();
		const plantGroup = plantModel.group;
		const plantFoliage = plantModel.foliage;
		const plantX = deskX - deskW / 2 + 0.19;
		const plantZ = deskZ - deskD / 2 + 0.17;
		plantGroup.position.set(plantX, deskSurface, plantZ);
		scene.add(plantGroup);
		addOutlines(desk);
		addOutlines(chair);
		addOutlines(computerGroup);
		addOutlines(plantGroup);
		let currentPlantView: PlantView | null = null;
		plantModel.update(null);

		// ----- Двері: окрема модель (та сама, що й на тестовому стенді) -----
		const doorModel = createDoorModel();
		if (opts.apartmentMode) {
			doorModel.group.visible = false;
		} else {
			doorModel.group.position.set(facadeX - 0.14, 0, DOOR.z);
			doorModel.group.rotation.y = Math.PI / 2;
		}
		scene.add(doorModel.group);
		addOutlines(doorModel.group);
		const wings = opts.apartmentMode ? buildApartmentWings(scene, opts.doors ?? {}, renderer) : null;
		const testDistrict: TestDistrictHandle | null = opts.apartmentMode && DEV_TOOLS
			? buildTestDistrict(scene, renderer, {
					onProgress: (progress) => opts.onTestProgress?.(progress),
					onBoundsDirty: () => {
						boundsDirty = true;
					}
				})
			: null;
		const setHasDoor = (_present: boolean) => {};
		const setDoors = (next: Partial<Record<DoorSlotId, string>>) => wings?.setDoors(next ?? {});
		const activateOfficeDoor = () => {
			if (wings && !opts.apartmentMode) return;
		};

		// Світильники на фасаді
		if (!opts.apartmentMode) {
			const bulbMat = new THREE.MeshStandardMaterial({
				color: '#ffe0a0',
				emissive: '#ffc36b',
				emissiveIntensity: 1.4,
				roughness: 0.4
			});
			for (const side of [-1, 1]) {
				const sz = DOOR.z + side * 0.82;
				addRounded(0.035, 0.26, 0.18, woodDarkMat, facadeX + 0.08, 2.22, sz, 0.02);
				const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), bulbMat);
				bulb.position.set(facadeX + 0.23, 2.1, sz);
				scene.add(bulb);
			}
		}

		// Дешеве статичне AO для кабінету: кути, стики стін/підлоги/стелі (1 draw call)
		const officeAOMesh = createRoomAOMesh({
			minX: -halfW,
			maxX: halfW,
			minZ: -halfD,
			maxZ: halfD,
			height: ROOM_H,
			openings: [{ side: 'right', start: DOOR.zMin, end: DOOR.zMax }]
		});
		if (officeAOMesh) scene.add(officeAOMesh);

		// ----- Освітлення (чиста схема) -----
		// 1) HemisphereLight — лише м'яке денне заповнення, уночі майже вимкнене.
		// 2) ОДНЕ спільне сонце DirectionalLight для всіх кімнат — світить крізь отвори вікон,
		//    стіни/рами/меблі самі відкидають тіні. Вночі сонце вимкнене.
		// 3) Локальні лампи: кухонна стельова — широкий SpotLight; настільна/підлогова — PointLight на всі боки.
		// Жодного scene.environment/PMREM чи окремих «сонць» у кожній кімнаті.
		const fill = new THREE.HemisphereLight('#eef5ff', '#b89a7a', 0.5);
		scene.add(fill);

		const sunLight = new THREE.DirectionalLight('#fff2d9', 3.5);
		sunLight.visible = false;
		sunLight.castShadow = true;
		scene.add(sunLight);
		scene.add(sunLight.target);
		const sunCenter = opts.apartmentMode ? new THREE.Vector3(5.5, 1.0, -2.2) : new THREE.Vector3(0, 1.0, 0);
		const sunShadowBounds = opts.apartmentMode ? 12.5 : 7;

		const monitorLight = new THREE.PointLight('#9fd0ff', 0, 3.2, 2);
		monitorLight.position.set(0, 0.32, 0.24);
		monitorLight.visible = false;
		monitorLight.castShadow = false;
		computerGroup.add(monitorLight);

		const dustBeamDir = new THREE.Vector3(1.0, -0.3, 0.1).normalize();
		const beamLen = 3.7;
		const dustCount = 36;
		const dustBase = new Float32Array(dustCount * 3);
		const dustPhase = new Float32Array(dustCount);
		const dustPos = new Float32Array(dustCount * 3);
		for (let i = 0; i < dustCount; i++) {
			const u = Math.random();
			const h = Math.random();
			const startZ = WIN.z - WIN.w / 2 + u * WIN.w;
			const startY = WIN.bottom + h * winH;
			const t = Math.pow(Math.random(), 0.85) * beamLen * 0.82;
			dustBase[i * 3] = -halfW + 0.05 + dustBeamDir.x * t + (Math.random() - 0.5) * 0.28;
			dustBase[i * 3 + 1] = Math.max(0.08, startY + dustBeamDir.y * t + (Math.random() - 0.5) * 0.25);
			dustBase[i * 3 + 2] = startZ + dustBeamDir.z * t + (Math.random() - 0.5) * 0.28;
			dustPhase[i] = Math.random() * Math.PI * 2;
		}
		dustPos.set(dustBase);
		const dustGeo = new THREE.BufferGeometry();
		dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
		const dustMat = new THREE.PointsMaterial({
			color: '#ffe4ac',
			size: 0.034,
			map: dustTex,
			transparent: true,
			opacity: 0.32,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			sizeAttenuation: true,
			toneMapped: false
		});
		const dust = new THREE.Points(dustGeo, dustMat);
		dust.visible = false;
		dust.renderOrder = 3;
		scene.add(dust);

		let currentLighting: LightingParams = (() => {
			const p = cloneLightingParams(DEFAULT_LIGHTING_PARAMS);
			p.sun.castShadow = gfx.shadows;
			p.sun.shadowMapSize = gfx.shadowMapSize;
			p.dust.visible = gfx.dust;
			return p;
		})();
		let placedLampLight: THREE.PointLight | null = null;
		let placedLampGlow: THREE.MeshStandardMaterial[] = [];

		const resizeShadowMap = (light: THREE.SpotLight | THREE.PointLight | THREE.DirectionalLight, size: number) => {
			if (light.shadow.mapSize.x === size) return;
			light.shadow.map?.dispose();
			light.shadow.map = null;
			light.shadow.mapSize.set(size, size);
		};

		const applySunLight = (state: LightingParams['sun']) => {
			const active = state.enabled && state.intensity > 0.001;
			sunLight.visible = active;
			sunLight.color.set(state.color);
			sunLight.intensity = active ? state.intensity : 0;
			const wantShadow = active && state.castShadow;
			if (wantShadow && !sunLight.castShadow) renderer.shadowMap.needsUpdate = true;
			sunLight.castShadow = wantShadow;
			if (!active) return;
			const [dx, dy, dz] = sunDirectionFromAngles(state.azimuth, state.elevation);
			const dist = 34;
			sunLight.position.set(sunCenter.x + dx * dist, sunCenter.y + dy * dist, sunCenter.z + dz * dist);
			sunLight.target.position.copy(sunCenter);
			sunLight.target.updateMatrixWorld();
			resizeShadowMap(sunLight, state.shadowMapSize);
			sunLight.shadow.bias = state.shadowBias;
			sunLight.shadow.normalBias = state.shadowNormalBias;
			sunLight.shadow.radius = state.shadowRadius;
			const cam = sunLight.shadow.camera;
			cam.left = -sunShadowBounds;
			cam.right = sunShadowBounds;
			cam.top = sunShadowBounds;
			cam.bottom = -sunShadowBounds;
			cam.near = 0.5;
			cam.far = dist + sunShadowBounds * 2 + 20;
			cam.updateProjectionMatrix();
		};

		const applyLamp = (
			light: THREE.PointLight | THREE.SpotLight | null | undefined,
			state: LightingParams['lamps']['tableLamp'],
			glowMats?: THREE.MeshStandardMaterial[],
			allowShadow = true
		) => {
			const active = state.enabled && state.intensity > 0.005;
			if (light) {
				light.visible = active;
				light.color.set(state.color);
				light.intensity = active ? state.intensity : 0;
				light.distance = state.distance;
				if ((light as THREE.SpotLight).isSpotLight) {
					const spot = light as THREE.SpotLight;
					const wantShadow = active && allowShadow && currentLighting.sun.castShadow;
					if (wantShadow && !spot.castShadow) renderer.shadowMap.needsUpdate = true;
					spot.castShadow = wantShadow;
					if (active) {
						resizeShadowMap(spot, Math.min(1024, currentLighting.sun.shadowMapSize));
						spot.shadow.bias = -0.0008;
						spot.shadow.normalBias = 0.03;
						spot.shadow.camera.far = Math.max(2, state.distance + 1);
						spot.shadow.camera.updateProjectionMatrix();
					}
				} else if ((light as THREE.PointLight).isPointLight) {
					const point = light as THREE.PointLight;
					const wantShadow = active && allowShadow && currentLighting.sun.castShadow;
					if (wantShadow && !point.castShadow) renderer.shadowMap.needsUpdate = true;
					point.castShadow = wantShadow;
					if (active) {
						resizeShadowMap(point, 256);
						point.shadow.bias = -0.001;
						point.shadow.normalBias = 0.04;
						point.shadow.radius = 1.5;
						point.shadow.camera.near = 0.08;
						point.shadow.camera.far = Math.max(2, state.distance + 1);
						point.shadow.camera.updateProjectionMatrix();
					}
				}
			}
			if (glowMats) {
				for (const mat of glowMats) {
					const scale = typeof mat.userData.lampGlowScale === 'number' ? mat.userData.lampGlowScale : 1;
					mat.emissive.set(state.color);
					mat.emissiveIntensity = active ? Math.min(1.0, 0.32 + state.intensity * 0.09) * scale : 0;
				}
			}
		};

		const applyLighting = (next: LightingParams, markShadow = true, allowLampShadows = true) => {
			const prev = currentLighting;
			currentLighting = cloneLightingParams(next);
			const sky = Math.max(0, Math.min(1, currentLighting.skyBrightness));
			fill.visible = currentLighting.fill.enabled && currentLighting.fill.intensity > 0.001;
			fill.color.set(currentLighting.fill.sky);
			fill.groundColor.set(currentLighting.fill.ground);
			fill.intensity = currentLighting.fill.intensity;
			renderer.toneMappingExposure = currentLighting.exposure;
			scene.environment = null;
			scene.environmentIntensity = 0;
			if (scene.background && (scene.background as THREE.Texture).isTexture) {
				scene.backgroundIntensity = 0.02 + 0.98 * sky;
			}

			applySunLight(currentLighting.sun);

			const outsideBrightness = Math.max(0.03, sky);
			if (sunDisc.material instanceof THREE.MeshBasicMaterial) {
				sunDisc.visible = !opts.apartmentMode && sky > 0.25;
				sunDisc.material.color.set(currentLighting.sun.color);
			}
			sunGlow.visible = !opts.apartmentMode && sky > 0.25;
			sunGlow.material.opacity = 0.95 * sky;
			sunGlow.material.color.set(currentLighting.sun.color);
			for (const entry of outsideGlowMats) {
				entry.mat.emissiveIntensity = entry.base * (0.04 + 0.96 * outsideBrightness);
			}
			for (const entry of cloudMats) {
				entry.mat.opacity = entry.base * (0.08 + 0.92 * outsideBrightness);
			}

			applyLamp(wings?.lamps.tableLamp, currentLighting.lamps.tableLamp, wings?.lampGlow.tableLamp, allowLampShadows);
			applyLamp(wings?.lamps.floorLamp, currentLighting.lamps.floorLamp, wings?.lampGlow.floorLamp, allowLampShadows);
			applyLamp(wings?.lamps.kitchenCeiling, currentLighting.lamps.kitchenCeiling, wings?.lampGlow.kitchenCeiling, allowLampShadows);
			applyLamp(monitorLight, currentLighting.lamps.monitor, undefined, false);
			if (placedLampLight) {
				applyLamp(
					placedLampLight,
					{
						...currentLighting.lamps.floorLamp,
						intensity: currentLighting.lamps.floorLamp.intensity * 0.9,
						distance: currentLighting.lamps.floorLamp.distance * 0.9
					},
					placedLampGlow,
					allowLampShadows
				);
			}

			dust.visible = !opts.apartmentMode && currentLighting.dust.visible;
			dustMat.opacity = currentLighting.dust.opacity;

			renderer.shadowMap.enabled = currentLighting.sun.castShadow;
			if (
				prev.sun.castShadow !== currentLighting.sun.castShadow ||
				prev.sun.shadowMapSize !== currentLighting.sun.shadowMapSize
			) {
				scene.traverse((obj) => {
					const mesh = obj as THREE.Mesh;
					if (!mesh.isMesh) return;
					const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
					for (const m of mats) if (m) m.needsUpdate = true;
				});
			}
			if (markShadow && currentLighting.sun.castShadow) renderer.shadowMap.needsUpdate = true;
			if (paused) renderer.render(scene, camera);
		};
		applyLighting(currentLighting);

		interface LightingTransition {
			from: LightingParams;
			to: LightingParams;
			elapsed: number;
			duration: number;
			lastShadowAt: number;
		}
		let lightingTransition: LightingTransition | null = null;
		const lerpColor = (a: string, b: string, t: number): string => {
			const ca = new THREE.Color(a);
			const cb = new THREE.Color(b);
			return '#' + ca.lerp(cb, t).getHexString();
		};
		const lerpLightingParams = (from: LightingParams, to: LightingParams, t: number): LightingParams => {
			const out = cloneLightingParams(from);
			out.preset = to.preset;
			out.fill.enabled = from.fill.enabled || to.fill.enabled;
			out.fill.sky = lerpColor(from.fill.sky, to.fill.sky, t);
			out.fill.ground = lerpColor(from.fill.ground, to.fill.ground, t);
			out.fill.intensity = from.fill.intensity + (to.fill.intensity - from.fill.intensity) * t;
			out.sun.enabled = from.sun.enabled || to.sun.enabled;
			out.sun.intensity = from.sun.intensity + (to.sun.intensity - from.sun.intensity) * t;
			out.sun.color = lerpColor(from.sun.color, to.sun.color, t);
			const azDelta = ((((to.sun.azimuth - from.sun.azimuth + 180) % 360) + 360) % 360) - 180;
			out.sun.azimuth = from.sun.azimuth + azDelta * t;
			out.sun.elevation = from.sun.elevation + (to.sun.elevation - from.sun.elevation) * t;
			out.skyBrightness = from.skyBrightness + (to.skyBrightness - from.skyBrightness) * t;
			out.exposure = from.exposure + (to.exposure - from.exposure) * t;
			out.dust.opacity = from.dust.opacity + (to.dust.opacity - from.dust.opacity) * t;
			out.dust.visible = t > 0.5 ? to.dust.visible : from.dust.visible;
			const lampIds = ['tableLamp', 'floorLamp', 'monitor', 'kitchenCeiling'] as const;
			for (const id of lampIds) {
				const a = from.lamps[id];
				const b = to.lamps[id];
				const l = out.lamps[id];
				l.enabled = a.enabled || b.enabled;
				l.intensity = a.intensity + (b.intensity - a.intensity) * t;
				l.color = lerpColor(a.color, b.color, t);
				l.distance = a.distance + (b.distance - a.distance) * t;
			}
			return out;
		};
		const transitionLighting = (to: LightingParams, duration = 1.1) => {
			lightingTransition = {
				from: cloneLightingParams(currentLighting),
				to: cloneLightingParams(to),
				elapsed: 0,
				duration: Math.max(0.05, duration),
				lastShadowAt: -1
			};
		};

		// ----- Колізії -----
		const applyRootCollider = (root: THREE.Object3D, collider: ColliderBox) => {
			root.updateMatrixWorld(true);
			const box = new THREE.Box3().setFromObject(root);
			if (box.isEmpty()) return;
			collider.minX = box.min.x;
			collider.maxX = box.max.x;
			collider.minZ = box.min.z;
			collider.maxZ = box.max.z;
			collider.minY = box.min.y;
			collider.maxY = box.max.y;
		};
		const deskCollider: ColliderBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
		const chairCollider: ColliderBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
		applyRootCollider(desk, deskCollider);
		applyRootCollider(chair, chairCollider);
		const colliders: ColliderBox[] = [deskCollider, chairCollider];
		let officeChairSupport: { minX: number; maxX: number; minZ: number; maxZ: number; topY: number; label?: string } | null = null;
		const syncOfficeChairSupport = () => {
			if (!officeChairSupport) return;
			chair.updateMatrixWorld(true);
			const box = new THREE.Box3(
				new THREE.Vector3(-0.21, 0.55, -0.21),
				new THREE.Vector3(0.21, 0.551, 0.21)
			).applyMatrix4(chair.matrixWorld);
			officeChairSupport.minX = box.min.x;
			officeChairSupport.maxX = box.max.x;
			officeChairSupport.minZ = box.min.z;
			officeChairSupport.maxZ = box.max.z;
			officeChairSupport.topY = box.max.y;
		};
		if (wings) {
			officeChairSupport = {
				minX: chairX - 0.21,
				maxX: chairX + 0.21,
				minZ: chairZ - 0.21,
				maxZ: chairZ + 0.21,
				topY: 0.55,
				label: 'Стілець'
			};
			wings.supports.push(officeChairSupport);
		}
		const syncMovedCollider = (root: THREE.Object3D) => {
			if (root === desk) applyRootCollider(desk, deskCollider);
			else if (root === chair) {
				applyRootCollider(chair, chairCollider);
				syncOfficeChairSupport();
			}
			wings?.syncObject(root);
			syncContactShadowForRoot(root);
		};
		const PLAYER_R = 0.26;
		function resolveCollisions(pos: THREE.Vector3) {
			for (let pass = 0; pass < 2; pass++) {
				for (const c of colliders) {
					const minX = c.minX - PLAYER_R;
					const maxX = c.maxX + PLAYER_R;
					const minZ = c.minZ - PLAYER_R;
					const maxZ = c.maxZ + PLAYER_R;
					if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
						const dl = pos.x - minX;
						const dr = maxX - pos.x;
						const df = maxZ - pos.z;
						const db = pos.z - minZ;
						const m = Math.min(dl, dr, df, db);
						if (m === dl) pos.x = minX;
						else if (m === dr) pos.x = maxX;
						else if (m === df) pos.z = maxZ;
						else pos.z = minZ;
					}
				}
			}
		}

		// ----- Анімації й керування -----
		const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
		const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
		const smoothstep = (a: number, b: number, x: number) => {
			const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
			return t * t * (3 - 2 * t);
		};
		const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
		const lerpAngle = (from: number, to: number, t: number) => {
			const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
			return from + delta * t;
		};

		const startEntry = () => {
			if (!entryMode || entryState.started || entryState.done) return;
			entryState.started = true;
			entryState.startTime = performance.now();
			controlsEnabled = false;
		};

		// Планувальник кадрів: VSync (requestAnimationFrame) або незалежний таймер
		// (для зняття обмеження 60 FPS) з опційним лімітом FPS.
		let frameRaf = 0;
		let frameTimer: ReturnType<typeof setTimeout> | null = null;
		let loopRunning = false;
		let lastRenderedAt = performance.now();

		function clearFrameHandle() {
			if (frameRaf) {
				cancelAnimationFrame(frameRaf);
				frameRaf = 0;
			}
			if (frameTimer !== null) {
				clearTimeout(frameTimer);
				frameTimer = null;
			}
		}

		function scheduleFrame() {
			if (!loopRunning || frameRaf || frameTimer !== null) return;
			if (gfx.vsync) {
				frameRaf = requestAnimationFrame(animate);
			} else {
				const limit = gfx.fpsLimit | 0;
				const delay =
					limit > 0 ? Math.max(0, 1000 / limit - (performance.now() - lastRenderedAt)) : 0;
				frameTimer = setTimeout(() => {
					frameTimer = null;
					animate();
				}, delay);
			}
		}

		function stopLoop() {
			loopRunning = false;
			clearFrameHandle();
		}

		let cameraMode: 'free' | 'sitting' | 'seated' | 'standingUp' = 'free';
		let sitStart = 0;
		let standStart = 0;
		const sitFromPos = new THREE.Vector3();
		const standFromPos = new THREE.Vector3();
		const storedStandPos = new THREE.Vector3();
		let sitFromYaw = 0;
		let sitFromPitch = 0;
		let standFromYaw = 0;
		let standFromPitch = 0;
		let storedStandYaw = 0;
		let storedStandPitch = 0;
		const SEATED_POS = new THREE.Vector3(deskX + 0.02, 1.27, -0.76);
		const SEATED_YAW = 0.18;
		const SEATED_PITCH = -0.24;
		const SEATED_YAW_LEFT = 2.0;
		const SEATED_YAW_RIGHT = 1.6;
		const SEATED_PITCH_DOWN = 0.62;
		const SEATED_PITCH_UP = 0.5;
		let modalOpen = false;
		let exitPending = false;
		let exitModalAt = 0;
		let seatedLockAttemptedAt = 0;
		let lastNear: NearKind | null = null;
		const raycaster = new THREE.Raycaster();
		const rayPointer = new THREE.Vector2();
		let lastHoverTarget: HoverTarget = null;

		const setNear = (kind: NearKind | null) => {
			if (lastNear === kind) return;
			lastNear = kind;
			opts.onNearChange?.(kind);
		};
		const setHoverTarget = (target: HoverTarget) => {
			if (lastHoverTarget === target) return;
			lastHoverTarget = target;
			opts.onHoverTargetChange?.(target);
		};

		// ----- Розстановка предметів у кімнаті -----
		const placedLayer = new THREE.Group();
		scene.add(placedLayer);
		const contactShadowMesh = createContactShadowInstancedMesh([], 80);
		contactShadowMesh.name = 'contact-shadows';
		scene.add(contactShadowMesh);
		const officeContactEntries: ContactShadowEntry[] = [
			{ x: deskX, y: 0.014, z: deskZ, width: deskW * 0.95, depth: deskD * 0.95 },
			{ x: chairX, y: 0.014, z: chairZ, width: 0.52, depth: 0.52 }
		];
		const officeContactBindings = [
			{ root: desk, entry: officeContactEntries[0], factor: 0.95 },
			{ root: chair, entry: officeContactEntries[1], factor: 0.95 }
		];
		let placedContactEntries: ContactShadowEntry[] = [];
		const placedContactBindings: Array<{ root: THREE.Object3D; entry: ContactShadowEntry }> = [];
		const rebuildContactShadows = () => {
			updateContactShadowInstancedMesh(contactShadowMesh, [...officeContactEntries, ...placedContactEntries]);
		};
		const syncContactShadowForRoot = (root: THREE.Object3D) => {
			let changed = false;
			const update = (binding: { root: THREE.Object3D; entry: ContactShadowEntry }, factor: number) => {
				if (binding.root !== root) return;
				root.updateMatrixWorld(true);
				const box = new THREE.Box3().setFromObject(root);
				if (box.isEmpty()) return;
				const size = box.getSize(new THREE.Vector3());
				const center = box.getCenter(new THREE.Vector3());
				binding.entry.x = center.x;
				binding.entry.z = center.z;
				binding.entry.y = box.min.y + 0.014;
				binding.entry.width = size.x * factor;
				binding.entry.depth = size.z * factor;
				changed = true;
			};
			for (const binding of officeContactBindings) update(binding, binding.factor);
			for (const binding of placedContactBindings) update(binding, 1);
			if (changed) rebuildContactShadows();
		};
		rebuildContactShadows();
		let currentPlaced: PlacedItem[] = [];
		let placement: {
			itemId: string;
			def: ItemDef;
			ghost: THREE.Group;
			helper: THREE.BoxHelper;
			rot: number;
			surface: 'floor' | 'desk' | 'wall' | 'shelf';
			x: number;
			y: number;
			z: number;
			minY: number;
			valid: boolean;
		} | null = null;
		const wallNormalVec = new THREE.Vector3();
		const tmpVec = new THREE.Vector3();
		const wallCheckVec = new THREE.Vector3();
		const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
		const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -deskSurface);

		function disposePlacementGhost() {
			if (!placement) return;
			scene.remove(placement.ghost);
			scene.remove(placement.helper);
			disposeItemModel(placement.ghost);
			placement.helper.geometry.dispose();
			(placement.helper.material as THREE.Material).dispose();
			placement = null;
		}

		function setPlacedItems(items: PlacedItem[]) {
			currentPlaced = Array.isArray(items) ? items : [];
			placedContactEntries = [];
			placedContactBindings.length = 0;
			placedLampLight = null;
			placedLampGlow = [];
			for (const child of [...placedLayer.children]) {
				placedLayer.remove(child);
				disposeItemModel(child);
			}
			for (const item of currentPlaced) {
				const def = itemById(item.itemId);
				const model = createItemModel(item.itemId, currentTrophyContents[item.itemId] ?? null);
				if (!model) continue;
				model.userData.placedUid = item.uid;
				model.userData.itemId = item.itemId;
				model.userData.mountSurface = item.surface === 'wall' ? 'wall' : 'floor';
				model.userData.inspectMeta = {
					name: def?.title ?? item.itemId,
					kind: 'Розміщений предмет',
					group: 'Квартира',
					id: item.itemId,
					interactive: item.itemId === 'nightstand'
				};
				model.position.set(item.x, item.y, item.z);
				model.rotation.y = item.rot;
				placedLayer.add(model);
				addOutlines(model);
				if (item.surface === 'floor') {
					model.updateMatrixWorld(true);
					const floorBox = new THREE.Box3().setFromObject(model);
					if (!floorBox.isEmpty() && floorBox.min.y < 0.0045) {
						model.position.y += 0.005 - floorBox.min.y;
					}
				}
				if (item.itemId === 'floor-lamp') {
					const lampLight = new THREE.PointLight('#ffd8a0', 0, 4.2, 2);
					lampLight.position.set(0, 1.24, 0);
					lampLight.visible = false;
					lampLight.castShadow = true;
					lampLight.shadow.mapSize.set(256, 256);
					lampLight.shadow.camera.near = 0.08;
					lampLight.shadow.camera.far = 5.5;
					lampLight.shadow.bias = -0.001;
					lampLight.shadow.normalBias = 0.04;
					lampLight.shadow.radius = 1.5;
					model.add(lampLight);
					placedLampLight = lampLight;
					model.traverse((o) => {
						const m = o as THREE.Mesh;
						if (m.isMesh && !m.userData.isOutline) m.castShadow = false;
					});
					const glow: THREE.MeshStandardMaterial[] = [];
					model.traverse((o) => {
						const mesh = o as THREE.Mesh;
						if (!mesh.isMesh) return;
						const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
						for (const mat of mats) {
							const sm = mat as THREE.MeshStandardMaterial;
							if (sm && sm.isMeshStandardMaterial && sm.emissive && sm.emissive.getHex() !== 0) glow.push(sm);
						}
					});
					placedLampGlow = glow;
				}
				if (item.surface !== 'wall' && def?.placement !== 'wall' && item.itemId !== 'rug-round') {
					model.updateMatrixWorld(true);
					const b = new THREE.Box3().setFromObject(model);
					const sz = b.getSize(new THREE.Vector3());
					if (sz.x > 0.1 && sz.z > 0.1 && sz.y > 0.07) {
						const c = b.getCenter(new THREE.Vector3());
						const entry: ContactShadowEntry = {
							x: c.x,
							y: b.min.y + 0.014,
							z: c.z,
							width: Math.min(sz.x, 1.7),
							depth: Math.min(sz.z, 1.7)
						};
						placedContactEntries.push(entry);
						placedContactBindings.push({ root: model, entry });
					}
				}
			}
			rebuildContactShadows();
			if (placedLampLight) {
				applyLamp(
					placedLampLight,
					{
						...currentLighting.lamps.floorLamp,
						intensity: currentLighting.lamps.floorLamp.intensity * 0.9,
						distance: currentLighting.lamps.floorLamp.distance * 0.9
					},
					placedLampGlow
				);
			}
			syncPlacedVisibility();
			boundsDirty = true;
			renderer.shadowMap.needsUpdate = true;
		}

		function syncPlacedVisibility(hideItemId: string | null = placement?.itemId ?? null) {
			for (const child of placedLayer.children) {
				child.visible = !hideItemId || child.userData.itemId !== hideItemId;
			}
			renderer.shadowMap.needsUpdate = true;
		}

		function setTrophyContents(next: Record<string, TrophyContent>) {
			currentTrophyContents = { ...(next ?? {}) };
			setPlacedItems(currentPlaced);
		}

		function setSurfaces(next: { wall: string | null; floor: string | null; ceiling: string | null; window: string | null } | null) {
			wallMat.color.set(next?.wall ?? '#b8a79b');
			ceilingMat.color.set(next?.ceiling ?? '#e2d5c5');
			floorMat.color.set(next?.floor ?? '#ffffff');
			frameMat.color.set(next?.window ?? '#f4f1ea');
			renderer.shadowMap.needsUpdate = true;
		}

		function rayFromViewCenter(): THREE.Ray {
			camera.updateMatrixWorld(true);
			rayPointer.set(0, 0);
			raycaster.setFromCamera(rayPointer, camera);
			return raycaster.ray;
		}

		function pickDrawerAtCenter(): THREE.Object3D | null {
			camera.updateMatrixWorld(true);
			rayPointer.set(0, 0);
			raycaster.setFromCamera(rayPointer, camera);
			const hits = raycaster.intersectObject(placedLayer, true);
			const first = hits[0];
			if (!first) return null;
			let obj: THREE.Object3D | null = first.object;
			while (obj) {
				if (drawerStateFor(obj)) return obj;
				obj = obj.parent;
			}
			return null;
		}

		function floorCollision(x: number, z: number, itemId: string, def: ItemDef): boolean {
			const size = def.size ?? { w: 0.3, d: 0.3 };
			const hw = size.w / 2;
			const hd = size.d / 2;
			if (wings) {
				if (!wings.insideFloor(x, z, 0.07)) return true;
			} else if (x < -halfW + 0.26 || x > halfW - 0.26 || z < -halfD + 0.26 || z > halfD - 0.26) {
				return true;
			}
			if (itemId !== 'rug-round') {
				const allColliders = wings ? [...colliders, ...wings.colliders] : colliders;
				for (const c of allColliders) {
					if (x + hw > c.minX - 0.06 && x - hw < c.maxX + 0.06 && z + hd > c.minZ - 0.06 && z - hd < c.maxZ + 0.06) {
						return true;
					}
				}
				for (const other of currentPlaced) {
					if (other.itemId === itemId || other.surface !== 'floor') continue;
					const otherDef = itemById(other.itemId);
					const os = otherDef?.size ?? { w: 0.3, d: 0.3 };
					if (
						Math.abs(x - other.x) < hw + os.w / 2 + 0.03 &&
						Math.abs(z - other.z) < hd + os.d / 2 + 0.03
					) {
						return true;
					}
				}
			}
			return false;
		}

		function deskCollision(x: number, z: number, itemId: string, def: ItemDef): boolean {
			const size = def.size ?? { w: 0.2, d: 0.2 };
			const hw = size.w / 2;
			const hd = size.d / 2;
			const minX = deskX - deskW / 2 + 0.1;
			const maxX = deskX + deskW / 2 - 0.1;
			const minZ = deskZ - deskD / 2 + 0.08;
			const maxZ = deskZ + deskD / 2 - 0.08;
			if (x - hw < minX || x + hw > maxX || z - hd < minZ || z + hd > maxZ) return true;
			// комп'ютер і рослинка
			if (x > deskX - 0.36 && x < deskX + 0.36 && z > deskZ - 0.34 && z < deskZ + 0.32) return true;
			if (Math.hypot(x - plantX, z - plantZ) < 0.11 + Math.max(hw, hd)) return true;
			for (const other of currentPlaced) {
				if (other.itemId === itemId || other.surface !== 'desk') continue;
				const otherDef = itemById(other.itemId);
				const os = otherDef?.size ?? { w: 0.2, d: 0.2 };
				if (
					Math.abs(x - other.x) < hw + os.w / 2 + 0.02 &&
					Math.abs(z - other.z) < hd + os.d / 2 + 0.02
				) {
					return true;
				}
			}
			return false;
		}

		const officeWallFaces: WingWallFace[] = [
			{ axis: 'z', coord: -halfD, normalX: 0, normalZ: 1, planeRot: 0, minAlong: -halfW, maxAlong: halfW, height: ROOM_H, holes: [] },
			{ axis: 'z', coord: halfD, normalX: 0, normalZ: -1, planeRot: Math.PI, minAlong: -halfW, maxAlong: halfW, height: ROOM_H, holes: [] },
			{
				axis: 'x',
				coord: -halfW,
				normalX: 1,
				normalZ: 0,
				planeRot: Math.PI / 2,
				minAlong: -halfD,
				maxAlong: halfD,
				height: ROOM_H,
				holes: [{ minAlong: WIN.z - WIN.w / 2, maxAlong: WIN.z + WIN.w / 2, minY: WIN.bottom, maxY: WIN.top }]
			},
			{
				axis: 'x',
				coord: halfW,
				normalX: -1,
				normalZ: 0,
				planeRot: -Math.PI / 2,
				minAlong: -halfD,
				maxAlong: halfD,
				height: ROOM_H,
				holes: [{ minAlong: DOOR.zMin, maxAlong: DOOR.zMax, minY: 0, maxY: DOOR.h }]
			}
		];

		function segmentHitsWall(origin: THREE.Vector3, target: THREE.Vector3): boolean {
			if (!wings) return false;
			const dx = target.x - origin.x;
			const dy = target.y - origin.y;
			const dz = target.z - origin.z;
			const faces = officeWallFaces.concat(wings.wallFaces);
			for (const face of faces) {
				const dir = face.axis === 'x' ? dx : dz;
				if (Math.abs(dir) < 1e-6) continue;
				const start = face.axis === 'x' ? origin.x : origin.z;
				const t = (face.coord - start) / dir;
				if (t <= 0.002 || t >= 0.998) continue;
				const py = origin.y + dy * t;
				if (py < 0.01 || py > face.height - 0.01) continue;
				const along = face.axis === 'x' ? origin.z + dz * t : origin.x + dx * t;
				if (along < face.minAlong - 0.01 || along > face.maxAlong + 0.01) continue;
				let inHole = false;
				for (const h of face.holes) {
					if (along > h.minAlong + 0.005 && along < h.maxAlong - 0.005 && py > h.minY + 0.005 && py < h.maxY - 0.005) {
						inHole = true;
						break;
					}
				}
				if (!inHole) return true;
			}
			return false;
		}

		function updatePlacementGhost() {
			if (!placement) return;
			const ray = rayFromViewCenter();
			const def = placement.def;
			const isWallItem = def.placement === 'wall';
			const itemSize = def.size ?? { w: 0.2, d: 0.2 };
			const ihw = itemSize.w / 2;
			const ihd = itemSize.d / 2;
			const rot = placement.rot;
			type Cand = {
				x: number;
				y: number;
				z: number;
				surface: 'floor' | 'desk' | 'shelf' | 'wall';
				rot: number;
				t: number;
				valid: boolean;
			};
			let best: Cand | null = null;
			const consider = (candidate: Cand) => {
				if (!best || candidate.t < best.t) best = candidate;
			};

			// Найближча поверхня: підлога, стіл, тумби/полички/меблі, стіни
			if (!isWallItem) {
				const floorHit = ray.intersectPlane(floorPlane, tmpVec);
				if (floorHit) {
					const fx = floorHit.x;
					const fz = floorHit.z;
					const blocked = segmentHitsWall(ray.origin, wallCheckVec.set(fx, 0.02, fz));
					if (!blocked) {
						consider({
							x: fx,
							y: -placement.minY + 0.005,
							z: fz,
							surface: 'floor',
							rot,
							t: floorHit.distanceTo(ray.origin),
							valid: !floorCollision(fx, fz, placement.itemId, def)
						});
					}
				}

				const deskHit = ray.intersectPlane(deskPlane, tmpVec);
				if (deskHit) {
					const dx = deskHit.x;
					const dz = deskHit.z;
					if (
						dx > deskX - deskW / 2 && dx < deskX + deskW / 2 &&
						dz > deskZ - deskD / 2 && dz < deskZ + deskD / 2 &&
						!segmentHitsWall(ray.origin, wallCheckVec.set(dx, deskSurface, dz))
					) {
						consider({
							x: dx,
							y: deskSurface - placement.minY + 0.002,
							z: dz,
							surface: 'desk',
							rot,
							t: deskHit.distanceTo(ray.origin),
							valid: !deskCollision(dx, dz, placement.itemId, def)
						});
					}
				}

				// Верхівки стаціонарних меблів у вітальні, кухні та ванній
				if (wings) {
					for (const sup of wings.supports) {
						const sw = sup.maxX - sup.minX;
						const sd = sup.maxZ - sup.minZ;
						if (sw < 0.14 || sd < 0.14) continue;
						const topPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -sup.topY);
						const hitTop = ray.intersectPlane(topPlane, tmpVec);
						if (!hitTop) continue;
						if (hitTop.x < sup.minX - 0.04 || hitTop.x > sup.maxX + 0.04 || hitTop.z < sup.minZ - 0.04 || hitTop.z > sup.maxZ + 0.04) continue;
						if (hitTop.distanceTo(ray.origin) > 6.5) continue;
						if (segmentHitsWall(ray.origin, wallCheckVec.set(hitTop.x, sup.topY, hitTop.z))) continue;
						const candidateY = sup.topY - placement.minY + 0.002;
						let free = true;
						for (const placedOther of currentPlaced) {
							if (placedOther.itemId === placement.itemId) continue;
							const otherSize = itemById(placedOther.itemId)?.size ?? { w: 0.2, d: 0.2 };
							if (
								Math.abs(placedOther.x - hitTop.x) < Math.max(0.1, ihw + otherSize.w / 2 + 0.02) &&
								Math.abs(placedOther.z - hitTop.z) < Math.max(0.1, ihd + otherSize.d / 2 + 0.02) &&
								Math.abs(placedOther.y - candidateY) < 0.16
							) {
								free = false;
								break;
							}
						}
						consider({
							x: hitTop.x,
							y: candidateY,
							z: hitTop.z,
							surface: 'shelf',
							rot,
							t: hitTop.distanceTo(ray.origin),
							valid: free
						});
					}
				}
			}

			if (!isWallItem) for (const other of currentPlaced) {
				if (other.itemId === placement.itemId) continue;
				const furnDef = itemById(other.itemId);
				if (!furnDef?.horizTops?.length) continue;
				const cos = Math.cos(-other.rot);
				const sin = Math.sin(-other.rot);
				for (const top of furnDef.horizTops) {
					const worldY = other.y + top.y;
					const topPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -worldY);
					const hitTop = ray.intersectPlane(topPlane, tmpVec);
					if (!hitTop) continue;
					const hx = hitTop.x;
					const hz = hitTop.z;
					const dx = hx - other.x;
					const dz = hz - other.z;
					const lx = dx * cos - dz * sin;
					const lz = dx * sin + dz * cos;
					if (Math.abs(lx) > top.w / 2 - ihw || Math.abs(lz) > top.d / 2 - ihd) continue;
					if (segmentHitsWall(ray.origin, wallCheckVec.set(hx, worldY, hz))) continue;
					const candidateY = worldY - placement.minY + 0.002;
					let free = true;
					for (const placedOther of currentPlaced) {
						if (placedOther.itemId === placement.itemId) continue;
						const otherSize = itemById(placedOther.itemId)?.size ?? { w: 0.2, d: 0.2 };
						if (
							Math.abs(placedOther.x - hx) < Math.max(0.1, ihw + otherSize.w / 2 + 0.02) &&
							Math.abs(placedOther.z - hz) < Math.max(0.1, ihd + otherSize.d / 2 + 0.02) &&
							Math.abs(placedOther.y - candidateY) < 0.16
						) {
							free = false;
							break;
						}
					}
					consider({
						x: hx,
						y: candidateY,
						z: hz,
						surface: 'shelf',
						rot,
						t: hitTop.distanceTo(ray.origin),
						valid: free
					});
				}
			}

			if (isWallItem) {
				const margin = 0.22;
				const minY = 0.35;
				const maxY = ROOM_H - 0.28;
				const o = ray.origin;
				const d = ray.direction;
				const addPlane = (
					axis: 'x' | 'z',
					coord: number,
					planeRot: number,
					nx: number,
					nz: number,
					check: (p: THREE.Vector3) => boolean
				) => {
					const dir = axis === 'x' ? d.x : d.z;
					if (Math.abs(dir) < 1e-5) return;
					const t = (coord - (axis === 'x' ? o.x : o.z)) / dir;
					if (t <= 0.05) return;
					const p = o.clone().addScaledVector(d, t);
					if (p.y < minY || p.y > maxY) return;
					if (!check(p)) return;
					consider({
						x: p.x + nx * 0.03,
						y: p.y,
						z: p.z + nz * 0.03,
						surface: 'wall',
						rot: planeRot,
						t,
						valid: true
					});
				};
				addPlane('z', -halfD, 0, 0, 1, (p) => p.x > -halfW + margin && p.x < halfW - margin);
				addPlane('z', halfD, Math.PI, 0, -1, (p) => p.x > -halfW + margin && p.x < halfW - margin);
				addPlane(
					'x',
					-halfW,
					Math.PI / 2,
					1,
					0,
					(p) =>
						p.z > -halfD + margin &&
						p.z < halfD - margin &&
						!(
							p.z > WIN.z - WIN.w / 2 - 0.18 &&
							p.z < WIN.z + WIN.w / 2 + 0.18 &&
							p.y > WIN.bottom - 0.18 &&
							p.y < WIN.top + 0.18
						)
				);
				addPlane(
					'x',
					halfW,
					-Math.PI / 2,
					-1,
					0,
					(p) =>
						p.z > -halfD + margin &&
						p.z < halfD - margin &&
						!(p.z > DOOR.zMin - 0.2 && p.z < DOOR.zMax + 0.2 && p.y < DOOR.h + 0.2)
				);
				if (wings) {
					for (const face of wings.wallFaces) {
						const dir = face.axis === 'x' ? d.x : d.z;
						if (Math.abs(dir) < 1e-5) continue;
						if (d.x * face.normalX + d.z * face.normalZ >= -0.001) continue;
						const t = (face.coord - (face.axis === 'x' ? o.x : o.z)) / dir;
						if (t <= 0.05) continue;
						const p = o.clone().addScaledVector(d, t);
						if (p.y < minY || p.y > face.height - 0.28) continue;
						const along = face.axis === 'x' ? p.z : p.x;
						if (along < face.minAlong + margin || along > face.maxAlong - margin) continue;
						let inHole = false;
						for (const h of face.holes) {
							if (along > h.minAlong - 0.16 && along < h.maxAlong + 0.16 && p.y > h.minY - 0.12 && p.y < h.maxY + 0.12) {
								inHole = true;
								break;
							}
						}
						if (inHole) continue;
						const wallPointX = p.x + face.normalX * 0.03;
						const wallPointZ = p.z + face.normalZ * 0.03;
						if (segmentHitsWall(o, wallCheckVec.set(wallPointX, p.y, wallPointZ))) continue;
						consider({
							x: wallPointX,
							y: p.y,
							z: wallPointZ,
							surface: 'wall',
							rot: face.planeRot,
							t,
							valid: true
						});
					}
				}
			}

			const hasPoint = Boolean(best);
			if (best) {
				const chosen = best as Cand;
				placement.x = chosen.x;
				placement.y = chosen.y;
				placement.z = chosen.z;
				placement.surface = chosen.surface;
				placement.rot = chosen.rot;
				placement.valid = chosen.valid;
			} else {
				placement.valid = false;
			}
			placement.ghost.visible = hasPoint;
			placement.helper.visible = hasPoint;
			if (hasPoint && best) {
				const placedValid = placement.valid;
				placement.ghost.position.set(placement.x, placement.y, placement.z);
				placement.ghost.rotation.y = placement.rot;
				placement.helper.setFromObject(placement.ghost);
				(placement.helper.material as THREE.LineBasicMaterial).color.set(placedValid ? '#4cb782' : '#eb5757');
				placement.ghost.traverse((obj) => {
					const mesh = obj as THREE.Mesh;
					if (!mesh.isMesh) return;
					const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
					for (const m of mats) {
						if (m && 'opacity' in m) (m as THREE.Material).opacity = placedValid ? 0.82 : 0.45;
					}
				});
			}
		}

		function cleanupPlacement(placed: boolean) {
			if (!placement) return;
			const movedItemId = placement.itemId;
			disposePlacementGhost();
			// Після підтвердження старий екземпляр лишається прихованим, поки не прийде новий список
			syncPlacedVisibility(placed ? movedItemId : null);
			controls.clearInput();
			opts.onPlacementDone(placed);
			if (cameraMode === 'free' && !paused && !modalOpen && controlsEnabled) requestLock();
		}

		function startPlacement(itemId: string) {
			const def = itemById(itemId);
			if (!def || def.placement === 'none' || !def.placement) return;
			if (moveDrag) cancelMoveDrag();
			disposePlacementGhost();
			syncPlacedVisibility(null);
			wings?.openInternalDoors(camera);
			const wasFree = cameraMode === 'free';
			if (!wasFree) {
				cameraMode = 'free';
				opts.onSeatedChange?.(false);
				camera.position.set(chairX, GAME.eye, chairZ + 0.95);
				controls.setLook(0, -0.12);
			}
			controls.setFov(GAME.fov);
			modalOpen = false;
			controls.clearInput();
			setNear(null);
			setHoverTarget(null);
			const model = createItemModel(itemId, currentTrophyContents[itemId] ?? null);
			if (!model) return;
			model.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (!mesh.isMesh) return;
				const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
				for (const m of mats) {
					if (!m) continue;
					m.transparent = true;
					m.opacity = 0.72;
					m.depthWrite = false;
				}
			});
			const helper = new THREE.BoxHelper(model, 0x4cb782);
			helper.material.depthTest = false;
			helper.renderOrder = 20;
			scene.add(model);
			scene.add(helper);
			model.position.set(0, 0, 0);
			model.rotation.set(0, 0, 0);
			model.updateMatrixWorld(true);
			const modelBounds = new THREE.Box3().setFromObject(model);
			placement = {
				itemId,
				def,
				ghost: model,
				helper: helper as THREE.BoxHelper,
				rot: 0,
				surface: def.placement === 'wall' ? 'wall' : def.placement === 'desk' ? 'desk' : 'floor',
				x: 0,
				y: 0,
				z: 0,
				minY: modelBounds.min.y,
				valid: false
			};
			syncPlacedVisibility(itemId);
			updatePlacementGhost();
			if (!paused) startLoop();
			if (controlsEnabled && !modalOpen && !paused) requestLock();
		}

		function confirmPlacement() {
			if (!placement || !placement.valid) return;
			const payload: PlacementPayload = {
				itemId: placement.itemId,
				surface: placement.surface,
				x: placement.x,
				y: placement.y,
				z: placement.z,
				rot: placement.rot
			};
			void opts.onPlaceItem(payload);
			cleanupPlacement(true);
		}

		function onPlacementWheel(event: WheelEvent) {
			if (moveDrag) {
				event.preventDefault();
				if (!moveDrag.wallMounted) {
					moveDrag.rot += event.deltaY > 0 ? Math.PI / 12 : -Math.PI / 12;
					updateMoveDrag();
				}
				return;
			}
			if (!placement) return;
			event.preventDefault();
			placement.rot += event.deltaY > 0 ? Math.PI / 12 : -Math.PI / 12;
			updatePlacementGhost();
		}

		// ---------- Режим переміщення будь-яких об'єктів (dev/test, клавіша M) ----------
		type MoveDragState = {
			root: THREE.Object3D;
			originalPos: THREE.Vector3;
			originalRotY: number;
			bottomOffset: number;
			rot: number;
			localSize: THREE.Vector3;
			localCenter: THREE.Vector3;
			wallMounted: boolean;
			inTestDistrict: boolean;
			helper: THREE.BoxHelper;
			lastShadowAt: number;
		};
		let moveDrag: MoveDragState | null = null;
		let moveTopBoxes: THREE.Box3[] = [];
		const movePickRaycaster = new THREE.Raycaster();
		movePickRaycaster.far = 16;
		const moveCenterNdc = new THREE.Vector2(0, 0);

		function collectMovableRoots(): THREE.Object3D[] {
			const roots: THREE.Object3D[] = [];
			const seen = new Set<THREE.Object3D>();
			const add = (root: THREE.Object3D | null | undefined) => {
				if (!root || seen.has(root) || root.userData.isOutline) return;
				seen.add(root);
				roots.push(root);
			};
			if (wings) for (const root of wings.inspectables) add(root);
			for (const child of placedLayer.children) add(child);
			if (testDistrict) for (const root of testDistrict.getVisibleRoots()) add(root);
			add(desk);
			add(chair);
			add(computerGroup);
			add(plantGroup);
			return roots;
		}

		function pickMovableRootAt(event: MouseEvent | undefined, pointerLocked: boolean): THREE.Object3D | null {
			camera.updateMatrixWorld(true);
			if (!pointerLocked && event) {
				const rect = canvas.getBoundingClientRect();
				if (rect.width > 0 && rect.height > 0) {
					moveCenterNdc.set(
						((event.clientX - rect.left) / rect.width) * 2 - 1,
						-((event.clientY - rect.top) / rect.height) * 2 + 1
					);
				} else {
					moveCenterNdc.set(0, 0);
				}
			} else {
				moveCenterNdc.set(0, 0);
			}
			movePickRaycaster.setFromCamera(moveCenterNdc, camera);
			const roots = collectMovableRoots().filter((root) => root.visible);
			if (!roots.length) return null;
			const rootSet = new Set(roots);
			const hits = movePickRaycaster.intersectObjects(roots, true);
			for (const hit of hits) {
				let cur: THREE.Object3D | null = hit.object;
				while (cur) {
					if (rootSet.has(cur)) return cur;
					cur = cur.parent;
				}
			}
			return null;
		}

		function disposeMoveHelper(helper: THREE.BoxHelper) {
			scene.remove(helper);
			helper.geometry.dispose();
			const mat = helper.material;
			if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
			else mat.dispose();
		}

		const moveAxisY = new THREE.Vector3(0, 1, 0);
		const chairSeatLocalCache = new WeakMap<THREE.Object3D, THREE.Box3 | null>();

		function localChairBoxFromConfig(local: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }): THREE.Box3 {
			return new THREE.Box3(
				new THREE.Vector3(local.minX, local.minY, local.minZ),
				new THREE.Vector3(local.maxX, local.maxY, local.maxZ)
			);
		}

		function detectChairSeatLocalBox(root: THREE.Object3D): THREE.Box3 | null {
			root.updateMatrixWorld(true);
			const inverseRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
			const rootWorldBox = new THREE.Box3().setFromObject(root);
			if (rootWorldBox.isEmpty()) return null;
			const localBox = rootWorldBox.clone().applyMatrix4(inverseRoot);
			if (localBox.max.y - localBox.min.y < 0.2) return null;
			type Band = { area: number; minX: number; maxX: number; minZ: number; maxZ: number; ySum: number; count: number };
			const bands = new Map<number, Band>();
			const a = new THREE.Vector3();
			const b = new THREE.Vector3();
			const c = new THREE.Vector3();
			const ab = new THREE.Vector3();
			const ac = new THREE.Vector3();
			const n = new THREE.Vector3();
			const meshMatrix = new THREE.Matrix4();
			root.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (!mesh.isMesh || mesh.userData.isOutline) return;
				const geo = mesh.geometry as THREE.BufferGeometry;
				const pos = geo.getAttribute('position');
				if (!pos) return;
				meshMatrix.multiplyMatrices(inverseRoot, mesh.matrixWorld);
				const index = geo.index;
				const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
				for (let t = 0; t < triCount; t++) {
					const i0 = index ? index.getX(t * 3) : t * 3;
					const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
					const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
					a.fromBufferAttribute(pos, i0).applyMatrix4(meshMatrix);
					b.fromBufferAttribute(pos, i1).applyMatrix4(meshMatrix);
					c.fromBufferAttribute(pos, i2).applyMatrix4(meshMatrix);
					ab.subVectors(b, a);
					ac.subVectors(c, a);
					n.crossVectors(ab, ac);
					const len = n.length();
					if (len < 1e-8) continue;
					const area = len * 0.5;
					n.divideScalar(len);
					if (n.y < 0.6) continue;
					if (Math.abs(a.y - b.y) > 0.04 || Math.abs(a.y - c.y) > 0.04) continue;
					const yAvg = (a.y + b.y + c.y) / 3;
					const key = Math.round(yAvg / 0.04);
					let band = bands.get(key);
					if (!band) {
						band = { area: 0, minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, ySum: 0, count: 0 };
						bands.set(key, band);
					}
					band.area += area;
					band.ySum += yAvg * area;
					band.count += area;
					band.minX = Math.min(band.minX, a.x, b.x, c.x);
					band.maxX = Math.max(band.maxX, a.x, b.x, c.x);
					band.minZ = Math.min(band.minZ, a.z, b.z, c.z);
					band.maxZ = Math.max(band.maxZ, a.z, b.z, c.z);
				}
			});
			let best: Band | null = null;
			for (const band of bands.values()) {
				if (!best || band.area > best.area) best = band;
			}
			if (!best || best.area < 0.01 || best.maxX - best.minX < 0.08 || best.maxZ - best.minZ < 0.08) return null;
			const y = best.count > 0 ? best.ySum / best.count : 0;
			return new THREE.Box3(
				new THREE.Vector3(best.minX, y, best.minZ),
				new THREE.Vector3(best.maxX, y + 0.001, best.maxZ)
			);
		}

		function getChairSeatLocalBox(root: THREE.Object3D): THREE.Box3 | null {
			if (root === chair) {
				return new THREE.Box3(new THREE.Vector3(-0.21, 0.55, -0.21), new THREE.Vector3(0.21, 0.551, 0.21));
			}
			const id = String(root.userData.inspectMeta?.id ?? '');
			const label = String(root.userData.propLabel ?? root.userData.inspectMeta?.name ?? root.name ?? '');
			const looksLikeChair = /chair|stool|стілець|стілец/i.test(id + ' ' + label) || Boolean(CHAIR_PARTS[id]);
			if (!looksLikeChair) return null;
			if (chairSeatLocalCache.has(root)) return chairSeatLocalCache.get(root) ?? null;
			const local = CHAIR_PARTS[id] ? localChairBoxFromConfig(CHAIR_PARTS[id].seat) : detectChairSeatLocalBox(root);
			chairSeatLocalCache.set(root, local);
			return local;
		}

		function getChairSeatWorldBox(root: THREE.Object3D): THREE.Box3 | null {
			const local = getChairSeatLocalBox(root);
			if (!local) return null;
			root.updateMatrixWorld(true);
			return local.clone().applyMatrix4(root.matrixWorld);
		}

		function footprintInsideRects(
			rects: TestFloorRect[],
			x: number,
			z: number,
			halfX: number,
			halfZ: number
		) {
			if (!rects.length) return false;
			const pointInside = (px: number, pz: number) => {
				for (const r of rects) {
					if (px >= r.minX && px <= r.maxX && pz >= r.minZ && pz <= r.maxZ) return true;
				}
				return false;
			};
			const spanX = Math.max(0, halfX) * 2;
			const spanZ = Math.max(0, halfZ) * 2;
			const nx = Math.max(2, Math.min(32, Math.ceil(spanX / 0.06)));
			const nz = Math.max(2, Math.min(32, Math.ceil(spanZ / 0.06)));
			for (let ix = 0; ix <= nx; ix++) {
				const px = x - halfX + (spanX * ix) / nx;
				for (let iz = 0; iz <= nz; iz++) {
					const pz = z - halfZ + (spanZ * iz) / nz;
					if (!pointInside(px, pz)) return false;
				}
			}
			return true;
		}

		function clampAxisMovement(
			fromX: number,
			fromZ: number,
			toX: number,
			toZ: number,
			valid: (x: number, z: number) => boolean
		) {
			if (!valid(fromX, fromZ)) return { x: fromX, z: fromZ };
			const dist = Math.hypot(toX - fromX, toZ - fromZ);
			if (dist < 1e-6) return { x: fromX, z: fromZ };
			const steps = Math.max(2, Math.min(400, Math.ceil(dist / 0.04)));
			let lastValidT = 0;
			for (let i = 1; i <= steps; i++) {
				const t = i / steps;
				const x = fromX + (toX - fromX) * t;
				const z = fromZ + (toZ - fromZ) * t;
				if (valid(x, z)) {
					lastValidT = t;
					continue;
				}
				// Перша ж невалідна точка: зупиняємось саме перед нею, не перестрибуючи стіну.
				let lo = lastValidT;
				let hi = t;
				for (let k = 0; k < 18; k++) {
					const mid = (lo + hi) / 2;
					const mx = fromX + (toX - fromX) * mid;
					const mz = fromZ + (toZ - fromZ) * mid;
					if (valid(mx, mz)) lo = mid;
					else hi = mid;
				}
				return {
					x: fromX + (toX - fromX) * lo,
					z: fromZ + (toZ - fromZ) * lo
				};
			}
			return { x: toX, z: toZ };
		}

		function findWallMountPose(
			origin: THREE.Vector3,
			dir: THREE.Vector3,
			localSize: THREE.Vector3,
			localCenter: THREE.Vector3
		): { x: number; y: number; z: number; rot: number; t: number } | null {
			const faces = wings ? officeWallFaces.concat(wings.wallFaces) : officeWallFaces;
			const halfW = localSize.x / 2;
			const halfH = localSize.y / 2;
			const halfD = localSize.z / 2;
			const edgeMargin = 0.015;
			// Не «прилипаємо» до стіни, якщо промінь спершу впирається в підлогу/стелю.
			let limitT = 11;
			if (dir.y < -1e-4) {
				const tFloor = (0.002 - origin.y) / dir.y;
				if (tFloor > 0) limitT = Math.min(limitT, tFloor);
			} else if (dir.y > 1e-4) {
				const tCeil = (ROOM_H - origin.y) / dir.y;
				if (tCeil > 0) limitT = Math.min(limitT, tCeil);
			}
			const blockedBefore = (tWall: number) => {
				for (const face of faces) {
					const axisDir = face.axis === 'x' ? dir.x : dir.z;
					if (Math.abs(axisDir) < 1e-5) continue;
					const axisOrigin = face.axis === 'x' ? origin.x : origin.z;
					const tf = (face.coord - axisOrigin) / axisDir;
					if (tf <= 0.05 || tf >= tWall - 0.05) continue;
					const p = origin.clone().addScaledVector(dir, tf);
					if (p.y < 0 || p.y > face.height) continue;
					const along = face.axis === 'x' ? p.z : p.x;
					if (along < face.minAlong || along > face.maxAlong) continue;
					return true;
				}
				return false;
			};
			let best: { x: number; y: number; z: number; rot: number; t: number } | null = null;
			for (const face of faces) {
				if (dir.x * face.normalX + dir.z * face.normalZ >= -0.001) continue;
				const axisOrigin = face.axis === 'x' ? origin.x : origin.z;
				const axisDir = face.axis === 'x' ? dir.x : dir.z;
				if (Math.abs(axisDir) < 1e-5) continue;
				const t = (face.coord - axisOrigin) / axisDir;
				if (t <= 0.05 || t >= limitT || (best && t >= best.t)) continue;
				const hit = origin.clone().addScaledVector(dir, t);
				if (hit.y < 0 || hit.y > face.height) continue;
				// Камера має бути з внутрішнього боку стіни.
				if ((origin.x - hit.x) * face.normalX + (origin.z - hit.z) * face.normalZ <= 0.01) continue;
				if (blockedBefore(t)) continue;
				const alongMin = face.minAlong + halfW + edgeMargin;
				const alongMax = face.maxAlong - halfW - edgeMargin;
				if (alongMin > alongMax) continue;
				const hitAlong = face.axis === 'x' ? hit.z : hit.x;
				const along = clamp(hitAlong, alongMin, alongMax);
				const yMin = 0.05 + halfH;
				const yMax = face.height - 0.05 - halfH;
				if (yMin > yMax) continue;
				const centerY = clamp(hit.y, yMin, yMax);
				let overlapsHole = false;
				for (const h of face.holes) {
					if (
						along + halfW > h.minAlong - 0.04 &&
						along - halfW < h.maxAlong + 0.04 &&
						centerY + halfH > h.minY - 0.04 &&
						centerY - halfH < h.maxY + 0.04
					) {
						overlapsHole = true;
						break;
					}
				}
				if (overlapsHole) continue;
				const center = new THREE.Vector3(
					face.axis === 'x' ? face.coord : along,
					centerY,
					face.axis === 'x' ? along : face.coord
				).addScaledVector(new THREE.Vector3(face.normalX, 0, face.normalZ), halfD + 0.012);
				const offset = localCenter.clone().applyAxisAngle(moveAxisY, face.planeRot);
				center.sub(offset);
				best = { x: center.x, y: center.y, z: center.z, rot: face.planeRot, t };
			}
			return best;
		}

		function beginMoveDrag(root: THREE.Object3D) {
			if (moveDrag || placement) return;
			root.updateMatrixWorld(true);
			const box = new THREE.Box3().setFromObject(root);
			if (box.isEmpty()) return;
			const inverseRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
			const localBox = box.clone().applyMatrix4(inverseRoot);
			const localSize = localBox.getSize(new THREE.Vector3());
			const localCenter = localBox.getCenter(new THREE.Vector3());
			const wallMounted = root.userData.mountSurface === 'wall';
			let inTestDistrict = false;
			if (testDistrict) {
				let p: THREE.Object3D | null = root;
				while (p) {
					if (p === testDistrict.group) {
						inTestDistrict = true;
						break;
					}
					p = p.parent;
				}
			}
			const bottomOffset = root.position.y - box.min.y;
			const helper = new THREE.BoxHelper(root, 0x4cb782);
			const helperMat = helper.material as THREE.LineBasicMaterial;
			helperMat.depthTest = false;
			helperMat.transparent = true;
			helper.renderOrder = 96;
			scene.add(helper);
			moveTopBoxes = [];
			const position = new THREE.Vector3();
			for (const other of collectMovableRoots()) {
				if (other === root) continue;
				// Не пропонуємо як опору контейнер, у якому лежить сам об'єкт.
				let nested = false;
				let p: THREE.Object3D | null = root.parent;
				while (p) {
					if (p === other) { nested = true; break; }
					p = p.parent;
				}
				if (nested) continue;
				other.updateMatrixWorld(true);
				const otherBox = getChairSeatWorldBox(other) ?? new THREE.Box3().setFromObject(other);
				if (otherBox.isEmpty()) continue;
				const size = otherBox.getSize(position);
				if (size.x < 0.08 || size.z < 0.08) continue;
				moveTopBoxes.push(otherBox);
			}
			moveDrag = {
				root,
				originalPos: root.position.clone(),
				originalRotY: root.rotation.y,
				bottomOffset,
				rot: root.rotation.y,
				localSize,
				localCenter,
				wallMounted,
				inTestDistrict,
				helper,
				lastShadowAt: -1
			};
			updateMoveDrag();
			logTestEvent('Move: ' + String(root.userData.inspectMeta?.name ?? root.userData.propLabel ?? 'об’єкт'));
		}

		function updateMoveDrag() {
			if (!moveDrag) return;
			const ray = rayFromViewCenter();
			const origin = ray.origin;
			const dir = ray.direction;
			let moved = false;
			if (moveDrag.wallMounted) {
				const pose = findWallMountPose(origin, dir, moveDrag.localSize, moveDrag.localCenter);
				if (pose) {
					moveDrag.rot = pose.rot;
					moveDrag.root.position.set(pose.x, pose.y, pose.z);
					const parent = moveDrag.root.parent;
					if (parent) parent.worldToLocal(moveDrag.root.position);
					moved = true;
				}
			} else {
				let best: { x: number; y: number; z: number; t: number } | null = null;
				const floorY = moveDrag.inTestDistrict ? (testDistrict?.getFloorY() ?? 0.032) : 0.005;
				if (dir.y < -1e-4) {
					// Підлога: ціль може бути й за стіною — нижче обмежимо її межами кімнат.
					const tFloor = (floorY - origin.y) / dir.y;
					if (tFloor > 0.05 && tFloor < movePickRaycaster.far) {
						best = {
							x: origin.x + dir.x * tFloor,
							y: floorY,
							z: origin.z + dir.z * tFloor,
							t: tFloor
						};
					}
					// Верхівки будь-яких інших об'єктів (столи, тумби, полиці, підлогові/поставлені об'єкти)
					for (const box of moveTopBoxes) {
						const topY = box.max.y;
						if (origin.y <= topY + 0.005) continue;
						const t = (topY - origin.y) / dir.y;
						if (t <= 0.05 || t > movePickRaycaster.far) continue;
						if (best && t >= best.t) continue;
						const hx = origin.x + dir.x * t;
						const hz = origin.z + dir.z * t;
						if (hx < box.min.x - 0.02 || hx > box.max.x + 0.02 || hz < box.min.z - 0.02 || hz > box.max.z + 0.02) continue;
						best = { x: hx, y: topY + 0.002, z: hz, t };
					}
				}
				if (best) {
					const cos = Math.abs(Math.cos(moveDrag.rot));
					const sin = Math.abs(Math.sin(moveDrag.rot));
					const halfX = (cos * moveDrag.localSize.x + sin * moveDrag.localSize.z) / 2 + 0.01;
					const halfZ = (sin * moveDrag.localSize.x + cos * moveDrag.localSize.z) / 2 + 0.01;
					const testRects = moveDrag.inTestDistrict && testDistrict ? testDistrict.getFloorRects() : null;
					const valid = (x: number, z: number) => {
						if (testRects) return footprintInsideRects(testRects, x, z, halfX, halfZ);
						if (wings) return wings.footprintInside(x, z, halfX, halfZ);
						return x >= -halfW + halfX && x <= halfW - halfX && z >= -halfD + halfZ && z <= halfD - halfZ;
					};
					const currentWorld = moveDrag.root.getWorldPosition(new THREE.Vector3());
					const startX = currentWorld.x;
					const startZ = currentWorld.z;
					if (valid(startX, startZ)) {
						const stepX = clampAxisMovement(startX, startZ, best.x, startZ, valid);
						const stepZ = clampAxisMovement(stepX.x, startZ, stepX.x, best.z, valid);
						best.x = stepZ.x;
						best.z = stepZ.z;
					} else if (!valid(best.x, best.z)) {
						best.x = startX;
						best.z = startZ;
					}
					moveDrag.root.position.set(best.x, best.y + moveDrag.bottomOffset, best.z);
					const parent = moveDrag.root.parent;
					if (parent) parent.worldToLocal(moveDrag.root.position);
					moved = true;
				}
			}
			moveDrag.root.rotation.y = moveDrag.rot;
			moveDrag.root.updateMatrixWorld(true);
			moveDrag.helper.setFromObject(moveDrag.root);
			syncMovedCollider(moveDrag.root);
			boundsDirty = true;
			(moveDrag.helper.material as THREE.LineBasicMaterial).color.set(moved ? '#4cb782' : '#f6c343');
			const now = performance.now();
			if (now - moveDrag.lastShadowAt > 80) {
				renderer.shadowMap.needsUpdate = true;
				moveDrag.lastShadowAt = now;
			}
		}

		function finishMoveDrag() {
			if (!moveDrag) return;
			const root = moveDrag.root;
			disposeMoveHelper(moveDrag.helper);
			moveDrag = null;
			moveTopBoxes = [];
			syncMovedCollider(root);
			renderer.shadowMap.needsUpdate = true;
			boundsDirty = true;
		}

		function cancelMoveDrag() {
			if (!moveDrag) return;
			const { root, originalPos, originalRotY, helper } = moveDrag;
			root.position.copy(originalPos);
			root.rotation.y = originalRotY;
			root.updateMatrixWorld(true);
			syncMovedCollider(root);
			disposeMoveHelper(helper);
			moveDrag = null;
			moveTopBoxes = [];
			renderer.shadowMap.needsUpdate = true;
			boundsDirty = true;
		}

		function setMoveMode(enabled: boolean) {
			const next = Boolean(enabled && DEV_TOOLS && opts.apartmentMode && devOverlayOpen);
			if (moveModeActive === next) return;
			moveModeActive = next;
			if (!next) cancelMoveDrag();
			opts.onMoveModeChange?.(next);
		}

		const startSit = () => {
			if (cameraMode !== 'free') return;
			const look = controls.getLook();
			storedStandPos.copy(camera.position);
			storedStandPos.y = GAME.eye;
			storedStandYaw = look.yaw;
			storedStandPitch = look.pitch;
			sitFromPos.copy(camera.position);
			sitFromYaw = look.yaw;
			sitFromPitch = look.pitch;
			sitStart = performance.now();
			cameraMode = 'sitting';
			controls.clearInput();
			seatedLockAttemptedAt = 0;
			setNear(null);
			setHoverTarget(null);
			opts.onSeatedChange?.(true);
			if (!controls.isLocked()) requestLock();
		};

		const startStand = () => {
			if (cameraMode !== 'seated') return;
			const look = controls.getLook();
			standFromPos.copy(camera.position);
			standFromYaw = look.yaw;
			standFromPitch = look.pitch;
			standStart = performance.now();
			cameraMode = 'standingUp';
			controls.clearInput();
			setHoverTarget(null);
			opts.onSeatedChange?.(false);
		};

		const openExitModal = () => {
			exitPending = false;
			exitModalAt = 0;
			modalOpen = true;
			controls.clearInput();
			setNear(null);
			setHoverTarget(null);
			stopLoop();
			controls.exitLock();
			locked = false;
			opts.onOpenExit?.();
		};

		const closeModal = () => {
			if (!modalOpen) return;
			exitPending = false;
			exitModalAt = 0;
			wings?.closeEntranceDoor();
			modalOpen = false;
			if (!paused) startLoop();
			if ((cameraMode === 'free' || cameraMode === 'seated') && !paused) requestLock();
		};

		const handleSpaceAction = () => {
			if (!controlsEnabled || modalOpen || paused) return;
			if (cameraMode === 'seated') {
				startStand();
				return;
			}
			if (cameraMode !== 'free') return;
			if (lastNear === 'door') {
				if (!opts.apartmentMode) openExitModal();
			} else if (lastNear === 'chair') startSit();
		};

		const hitTargetAt = (): HoverTarget => {
			if (cameraMode !== 'seated') return null;
			const rect = renderer.domElement.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return null;
			camera.updateMatrixWorld(true);
			rayPointer.set(0, 0);
			raycaster.setFromCamera(rayPointer, camera);
			const computerHits = raycaster.intersectObject(computerGroup, true);
			if (computerHits.length) return 'computer';
			const plantHits = raycaster.intersectObject(plantGroup, true);
			if (plantHits.length) return 'plant';
			return null;
		};

		const activateAt = () => {
			const target = hitTargetAt();
			if (target === 'computer') opts.onOpenComputer?.();
			else if (target === 'plant') opts.onPlantClick?.();
		};

		const canvas = renderer.domElement;
		const onResize = () => size();
		controls = createFirstPersonControls({
			camera,
			canvas,
			eyeHeight: GAME.eye,
			initialYaw,
			initialPitch,
			fov: entryMode ? entryStart.fov : GAME.fov,
			walkSpeed: 1.65,
			crouch: { height: 0.9, speedMultiplier: 0.58 },
			noClip: { enabled: () => noClip, speed: 5.2, gravity: 18 },
			zoom: {
				enabled: true,
				min: 24,
				max: 78,
				step: 3,
				canUse: () => Boolean(DEV_TOOLS && devOverlayOpen && !placement && !moveDrag)
			},
			enabled: () => controlsEnabled && !modalOpen && !paused,
			canLook: () => cameraMode === 'free' || cameraMode === 'seated',
			canWalk: () => cameraMode === 'free',
			clampLook: (angles) => {
				if (cameraMode === 'seated') {
					return {
						yaw: clamp(angles.yaw, SEATED_YAW - SEATED_YAW_RIGHT, SEATED_YAW + SEATED_YAW_LEFT),
						pitch: clamp(
							angles.pitch,
							SEATED_PITCH - SEATED_PITCH_UP,
							SEATED_PITCH + SEATED_PITCH_DOWN
						)
					};
				}
				return angles;
			},
			clampPosition: (x, z) => {
				if (opts.apartmentMode && wings) {
					const inApartmentArea = (px: number, pz: number) =>
						(px >= -3.1 && px <= 2.95 && pz >= -2.05 && pz <= 2.05) ||
						(px >= 2.95 && px <= 9.0 && pz >= -2.45 && pz <= 2.45) ||
						(px >= 2.6 && px <= 9.3 && pz >= -6.95 && pz <= -2.35) ||
						(px >= 8.9 && px <= 13.95 && pz >= -2.05 && pz <= 2.05);
					const curX = camera.position.x;
					const curZ = camera.position.z;
					if (!inApartmentArea(curX, curZ) && !wings.walkable(curX, curZ)) {
						if (inApartmentArea(x, z)) return { x: curX, z: curZ };
						return { x: clamp(x, -40, 320), z: clamp(z, -80, 180) };
					}
					const tryPos = (nx: number, nz: number) => {
						if (!wings.walkable(nx, nz)) return null;
						const pushed = wings.resolveCollisions(nx, nz);
						if (!wings.walkable(pushed.x, pushed.z)) return null;
						const v = new THREE.Vector3(pushed.x, GAME.eye, pushed.z);
						resolveCollisions(v);
						if (!wings.walkable(v.x, v.z)) return null;
						return { x: v.x, z: v.z };
					};
					return tryPos(x, z) ?? tryPos(x, curZ) ?? tryPos(curX, z) ?? { x: curX, z: curZ };
				}
				const next = new THREE.Vector3(
					clamp(x, -halfW + 0.32, halfW - 0.32),
					GAME.eye,
					clamp(z, -halfD + 0.3, halfD - 0.3)
				);
				resolveCollisions(next);
				return { x: next.x, z: next.z };
			},
			onLockChange: (value) => {
				locked = value;
			},
			onLockRequest: () => {
				if (cameraMode === 'seated') seatedLockAttemptedAt = performance.now();
			},
			onClick: ({ event, dragDistance, pointerLocked }) => {
				if (!controlsEnabled || modalOpen || paused) return;
				if (placement) {
					if (dragDistance > 8) return;
					if (!pointerLocked) requestLock();
					confirmPlacement();
					return;
				}
				if (moveModeActive) {
					if (dragDistance > 8) return;
					if (moveDrag) finishMoveDrag();
					else {
						const picked = pickMovableRootAt(event, pointerLocked);
						if (picked) beginMoveDrag(picked);
					}
					return;
				}
				if (cameraMode === 'seated') {
					if (!pointerLocked) {
						const now = performance.now();
						if (seatedLockAttemptedAt === 0 || now - seatedLockAttemptedAt < 700) {
							requestLock();
							return;
						}
						if (dragDistance > 8) return;
						activateAt();
						return;
					}
					if (dragDistance > 8) return;
					activateAt();
					return;
				}
				if (cameraMode === 'free' && pointerLocked && dragDistance <= 8) {
					if (wings) {
						const doorRes = wings.tryToggleDoorAtCenter(camera);
						if (doorRes.handled) {
							if (doorRes.entrance) {
								exitPending = doorRes.exitRequested;
								if (!exitPending) exitModalAt = 0;
							}
							return;
						}
					}
					if (testDistrict?.tryInteractAtCenter(camera)) return;
					const drawer = pickDrawerAtCenter();
					if (drawer) toggleDrawerAt(drawer);
				}
			},
			onSecondaryClick: () => {
				if (moveDrag) {
					cancelMoveDrag();
					return;
				}
				if (placement) cleanupPlacement(false);
			},
			onKeyDown: (event) => {
				if (event.code === 'KeyN' && !event.repeat && opts.apartmentMode && DEV_TOOLS && devOverlayOpen) {
					event.preventDefault();
					setNoClip(!noClip);
					return true;
				}
				if (event.code === 'KeyQ' || event.code === 'KeyE') return false;
				if (moveDrag) {
					if (event.code === 'Escape') {
						event.preventDefault();
						cancelMoveDrag();
						return true;
					}
					if (event.code === 'KeyR') {
						event.preventDefault();
						if (!moveDrag.wallMounted) {
							moveDrag.rot += Math.PI / 12;
							updateMoveDrag();
						}
						return true;
					}
					if (event.code === 'Enter' || event.code === 'NumpadEnter') {
						event.preventDefault();
						finishMoveDrag();
						return true;
					}
				}
				if (placement) {
					if (event.code === 'Escape') {
						event.preventDefault();
						cleanupPlacement(false);
						return true;
					}
					if (event.code === 'KeyR') {
						event.preventDefault();
						if (placement.def.placement !== 'wall') {
							placement.rot += Math.PI / 12;
							updatePlacementGhost();
						}
						return true;
					}
					if (event.code === 'Enter' || event.code === 'NumpadEnter') {
						event.preventDefault();
						confirmPlacement();
						return true;
					}
					if (!controls.isLocked()) requestLock();
					return false;
				}
				if (event.code === 'Space') {
					event.preventDefault();
					if (!event.repeat) handleSpaceAction();
					return true;
				}
				if (!controls.isLocked() && cameraMode === 'free') requestLock();
				return false;
			}
		});

		// ---------- Тестовий інспектор, рамки, колайдери, No Clip ----------
		const inspectRootOutline = new THREE.LineSegments(
			new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
			new THREE.LineBasicMaterial({ color: '#ff6b57', depthTest: false, transparent: true, opacity: 0.95 })
		);
		inspectRootOutline.visible = false;
		inspectRootOutline.renderOrder = 90;
		inspectRootOutline.frustumCulled = false;
		scene.add(inspectRootOutline);

		let boundsOverlay: THREE.LineSegments | null = null;
		let colliderOverlay: THREE.LineSegments | null = null;
		const inspectStatsCache = new WeakMap<
			THREE.Object3D,
			{ triangles: number; meshes: number; materials: number; textures: number; geomBytes: number }
		>();
		const inspectRaycaster = new THREE.Raycaster();
		inspectRaycaster.far = 90;
		const inspectNdc = new THREE.Vector2();
		const inspectPointerNdc = new THREE.Vector2();
		let inspectPointerOnCanvas = false;
		let nextInspectAt = 0;
		let nextTestStatsAt = 0;
		let lastInspectJson = '';

		const BOX_EDGES: Array<[number, number]> = [
			[0, 1], [1, 3], [3, 2], [2, 0],
			[4, 5], [5, 7], [7, 6], [6, 4],
			[0, 4], [1, 5], [2, 6], [3, 7]
		];

		const makeBoxesGeometry = (boxes: THREE.Box3[]) => {
			const positions: number[] = [];
			for (const box of boxes) {
				const { min, max } = box;
				const c = [
					[min.x, min.y, min.z], [max.x, min.y, min.z],
					[min.x, min.y, max.z], [max.x, min.y, max.z],
					[min.x, max.y, min.z], [max.x, max.y, min.z],
					[min.x, max.y, max.z], [max.x, max.y, max.z]
				];
				for (const [a, b] of BOX_EDGES) {
					positions.push(c[a][0], c[a][1], c[a][2], c[b][0], c[b][1], c[b][2]);
				}
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
			return geo;
		};

		const disposeOverlay = (overlay: THREE.LineSegments | null) => {
			if (!overlay) return;
			overlay.removeFromParent();
			overlay.geometry.dispose();
			(overlay.material as THREE.Material).dispose();
		};

		const collectInspectRoots = (): THREE.Object3D[] => {
			const roots: THREE.Object3D[] = [];
			if (wings) for (const root of wings.inspectables) roots.push(root);
			for (const child of placedLayer.children) {
				if (child.userData.inspectMeta) roots.push(child);
			}
			if (testDistrict) for (const root of testDistrict.getVisibleRoots()) roots.push(root);
			return roots;
		};

		const collectAllInspectRoots = (): THREE.Object3D[] => {
			const roots: THREE.Object3D[] = [];
			if (wings) for (const root of wings.inspectables) roots.push(root);
			for (const child of placedLayer.children) {
				if (child.userData.inspectMeta) roots.push(child);
			}
			if (testDistrict) for (const root of testDistrict.getAllRoots()) roots.push(root);
			return roots;
		};

		const isShownInScene = (root: THREE.Object3D) => {
			let cur: THREE.Object3D | null = root;
			while (cur) {
				if (!cur.visible) return false;
				cur = cur.parent;
			}
			return true;
		};

		const refreshDebugOverlays = () => {
			boundsDirty = false;
			if (!devOverlayOpen) {
				if (boundsOverlay) { disposeOverlay(boundsOverlay); boundsOverlay = null; }
				if (colliderOverlay) { disposeOverlay(colliderOverlay); colliderOverlay = null; }
				return;
			}
			if (currentInspector.showBounds) {
				const boxes = collectAllInspectRoots()
					.filter((root) => isShownInScene(root) || root.userData.inspectMeta)
					.map((root) => new THREE.Box3().setFromObject(root));
				if (boundsOverlay) disposeOverlay(boundsOverlay);
				boundsOverlay = new THREE.LineSegments(
					makeBoxesGeometry(boxes),
					new THREE.LineBasicMaterial({ color: '#ffc54d', depthTest: false, transparent: true, opacity: 0.9 })
				);
				boundsOverlay.renderOrder = 80;
				boundsOverlay.frustumCulled = false;
				scene.add(boundsOverlay);
			} else if (boundsOverlay) {
				disposeOverlay(boundsOverlay);
				boundsOverlay = null;
			}

			if (currentInspector.showColliders) {
				const boxes: THREE.Box3[] = [];
				const toBox = (c: ColliderBox) =>
					new THREE.Box3(
						new THREE.Vector3(c.minX, c.minY ?? 0, c.minZ),
						new THREE.Vector3(c.maxX, c.maxY ?? 1.1, c.maxZ)
					);
				for (const c of colliders) boxes.push(toBox(c));
				if (wings) {
					for (const c of wings.colliders) boxes.push(toBox(c));
				}
				if (colliderOverlay) disposeOverlay(colliderOverlay);
				colliderOverlay = new THREE.LineSegments(
					makeBoxesGeometry(boxes),
					new THREE.LineBasicMaterial({ color: '#ef4444', depthTest: false, transparent: true, opacity: 0.95 })
				);
				colliderOverlay.renderOrder = 85;
				colliderOverlay.frustumCulled = false;
				scene.add(colliderOverlay);
			} else if (colliderOverlay) {
				disposeOverlay(colliderOverlay);
				colliderOverlay = null;
			}
		};

		const readInspectStats = (root: THREE.Object3D) => {
			const cached = inspectStatsCache.get(root);
			if (cached) return cached;
			let triangles = 0;
			let meshes = 0;
			let geomBytes = 0;
			const materials = new Set<THREE.Material>();
			const geometries = new Set<THREE.BufferGeometry>();
			const textures = new Set<THREE.Texture>();
			root.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (!mesh.isMesh || !mesh.geometry || mesh.userData.isOutline) return;
				meshes++;
				const geo = mesh.geometry as THREE.BufferGeometry;
				if (!geometries.has(geo)) {
					geometries.add(geo);
					const index = geo.index;
					const pos = geo.attributes.position;
					triangles += Math.round((index ? index.count : pos ? pos.count : 0) / 3);
					for (const attr of Object.values(geo.attributes)) {
						const a = attr as THREE.BufferAttribute;
						geomBytes += (a.array as ArrayBufferView).byteLength ?? 0;
					}
					if (index) geomBytes += (index.array as ArrayBufferView).byteLength ?? 0;
				}
				const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
				for (const m of mats) {
					if (!m) continue;
					materials.add(m);
					const mm = m as THREE.MeshStandardMaterial;
					if (mm.map) textures.add(mm.map);
					if (mm.emissiveMap) textures.add(mm.emissiveMap);
					if (mm.normalMap) textures.add(mm.normalMap);
					if (mm.roughnessMap) textures.add(mm.roughnessMap);
				}
			});
			const stats = { triangles, meshes, materials: materials.size, textures: textures.size, geomBytes };
			inspectStatsCache.set(root, stats);
			return stats;
		};

		const updateInspectInfo = (now: number) => {
			if (!devOverlayOpen) {
				if (inspectRootOutline.visible) inspectRootOutline.visible = false;
				return;
			}
			if (now < nextInspectAt) return;
			nextInspectAt = now + 90;
			let ndcX = 0;
			let ndcY = 0;
			if (!controls.isLocked()) {
				if (!inspectPointerOnCanvas) {
					if (lastInspectJson !== 'null') {
						lastInspectJson = 'null';
						opts.onInspectInfo?.(null);
					}
					inspectRootOutline.visible = false;
					return;
				}
				ndcX = inspectPointerNdc.x;
				ndcY = inspectPointerNdc.y;
			}
			camera.updateMatrixWorld(true);
			inspectRaycaster.setFromCamera(inspectNdc.set(ndcX, ndcY), camera);
			const roots = collectInspectRoots();
			const hits = roots.length ? inspectRaycaster.intersectObjects(roots, true) : [];
			let foundRoot: THREE.Object3D | null = null;
			let meta: Record<string, unknown> | null = null;
			let hitDistance = 0;
			for (const hit of hits) {
				let cur: THREE.Object3D | null = hit.object;
				while (cur) {
					const m = cur.userData.inspectMeta as Record<string, unknown> | undefined;
					if (m) {
						foundRoot = cur;
						meta = m;
						hitDistance = hit.distance;
						break;
					}
					cur = cur.parent;
				}
				if (foundRoot) break;
			}
			if (foundRoot && meta) {
				const box = new THREE.Box3().setFromObject(foundRoot);
				const size = box.getSize(new THREE.Vector3());
				const worldPos = foundRoot.getWorldPosition(new THREE.Vector3());
				const worldScale = foundRoot.getWorldScale(new THREE.Vector3());
				const q = foundRoot.getWorldQuaternion(new THREE.Quaternion());
				const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
				const st = readInspectStats(foundRoot);
				const info: InspectInfo = {
					name: String(meta.name ?? foundRoot.name ?? 'Об’єкт'),
					kind: String(meta.kind ?? '3D-об’єкт'),
					group: typeof meta.group === 'string' ? meta.group : undefined,
					id: typeof meta.id === 'string' ? meta.id : undefined,
					position: [
						Number(worldPos.x.toFixed(2)),
						Number(worldPos.y.toFixed(2)),
						Number(worldPos.z.toFixed(2))
					],
					size: [
						Number(size.x.toFixed(2)),
						Number(size.y.toFixed(2)),
						Number(size.z.toFixed(2))
					],
					rotationY: Number(e.y.toFixed(2)),
					scale: [
						Number(worldScale.x.toFixed(2)),
						Number(worldScale.y.toFixed(2)),
						Number(worldScale.z.toFixed(2))
					],
					triangles: st.triangles,
					meshes: st.meshes,
					materials: st.materials,
					textures: st.textures,
					bytes: typeof meta.bytes === 'number' ? meta.bytes : st.geomBytes,
					distance: Number(hitDistance.toFixed(2)),
					interactive: Boolean(meta.interactive)
				};
				if (currentInspector.highlightHovered) {
					const center = box.getCenter(new THREE.Vector3());
					inspectRootOutline.position.copy(center);
					inspectRootOutline.scale.set(size.x + 0.06, size.y + 0.06, size.z + 0.06);
					inspectRootOutline.visible = true;
				} else {
					inspectRootOutline.visible = false;
				}
				const json = JSON.stringify(info);
				if (json !== lastInspectJson) {
					lastInspectJson = json;
					opts.onInspectInfo?.(info);
				}
			} else {
				inspectRootOutline.visible = false;
				if (lastInspectJson !== 'null') {
					lastInspectJson = 'null';
					opts.onInspectInfo?.(null);
				}
			}
		};

		const updateTestStats = (now: number) => {
			if (now < nextTestStatsAt) return;
			nextTestStatsAt = now + 180;
			const look = controls.getLook();
			const px = camera.position.x;
			const py = camera.position.y;
			const pz = camera.position.z;
			const culling = testDistrict?.getCullingStats();
			const inBooth = testDistrict?.nearestFloorPoint(px, pz)?.inside ?? false;
			const zone = inBooth
				? 'TEST-STAND'
				: px > -3.2 && px < 14.1 && pz > -7.1 && pz < 2.6
					? 'APARTMENT'
					: 'OUTSIDE';
			const mem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory?.usedJSHeapSize;
			opts.onTestStats?.({
				fps: fpsValue,
				frameMs: Number(frameMsSmooth.toFixed(1)),
				frameAvgMs: Number(frameMsSmooth.toFixed(1)),
				frameMaxMs: Number(frameMsMax.toFixed(1)),
				drawCalls: renderer.info.render.calls,
				triangles: renderer.info.render.triangles,
				geometries: renderer.info.memory.geometries,
				textures: renderer.info.memory.textures,
				x: Number(px.toFixed(2)),
				y: Number(py.toFixed(2)),
				z: Number(pz.toFixed(2)),
				yaw: Number(look.yaw.toFixed(3)),
				pitch: Number(look.pitch.toFixed(3)),
				mode: cameraMode,
				locked: controls.isLocked(),
				noClip,
				falling: controls.isFalling(),
				zone,
				near: lastNear ?? '-',
				hoverTarget: lastHoverTarget ?? '-',
				placement: placement ? `${placement.itemId}:${placement.valid ? 'ok' : 'blocked'}` : '-',
				boothsVisible: culling?.boothsVisible ?? 0,
				boothsTotal: culling?.boothsTotal ?? 0,
				rootsVisible: culling?.rootsVisible ?? 0,
				rootsTotal: culling?.rootsTotal ?? 0,
				memoryMB: typeof mem === 'number' ? Number((mem / 1048576).toFixed(1)) : null,
				freezeLog: [...frameFreezeLog]
			});
		};

		const onInspectPointerMove = (event: PointerEvent) => {
			if (document.pointerLockElement === canvas) return;
			const rect = canvas.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			inspectPointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
			inspectPointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
			inspectPointerOnCanvas = true;
		};
		const onInspectPointerLeave = () => {
			inspectPointerOnCanvas = false;
		};
		canvas.addEventListener('pointermove', onInspectPointerMove);
		canvas.addEventListener('pointerleave', onInspectPointerLeave);

		function setNoClip(next: boolean) {
			if (!opts.apartmentMode || !DEV_TOOLS || !devOverlayOpen) return;
			if (next) {
				if (cameraMode !== 'free') return;
				if (placement) cleanupPlacement(false);
				noClip = true;
				controls.clearInput();
				opts.onNoClipChange?.(true);
				return;
			}
			if (!noClip) return;
			noClip = false;
			controls.clearInput();
			opts.onNoClipChange?.(false);
		}

		const teleportToTest = () => {
			if (!opts.apartmentMode || !DEV_TOOLS || !devOverlayOpen) return;
			if (moveDrag) cancelMoveDrag();
			if (placement) cleanupPlacement(false);
			modalOpen = false;
			controls.clearInput();
			if (cameraMode !== 'free') {
				cameraMode = 'free';
				opts.onSeatedChange?.(false);
			}
			setNear(null);
			setHoverTarget(null);
			const spawnPoint = testDistrict?.getSpawnPoint() ?? { x: 42, y: 9, z: 34, yaw: 0, pitch: -0.3 };
			camera.position.set(spawnPoint.x, spawnPoint.y, spawnPoint.z);
			controls.setLook(spawnPoint.yaw, spawnPoint.pitch);
			controls.setFov(GAME.fov);
			if (!noClip) setNoClip(true);
			renderer.shadowMap.needsUpdate = true;
		};

		const onPlacementContextCancel = (event: MouseEvent | PointerEvent) => {
			if (!placement && !moveDrag) return;
			if ('button' in event && event.button !== 2) return;
			event.preventDefault();
			if (moveDrag) cancelMoveDrag();
			if (placement) cleanupPlacement(false);
		};
		window.addEventListener('wheel', onPlacementWheel, { passive: false });
		window.addEventListener('resize', onResize);
		window.addEventListener('pointerdown', onPlacementContextCancel, true);
		window.addEventListener('contextmenu', onPlacementContextCancel);

		let lastTime = performance.now();
		const startTime = lastTime;
		let fpsFrames = 0;
		let fpsLast = performance.now();
		let fpsValue = 60;
		let perfFrames = 0;
		let perfWindowStart = performance.now();
		let lowFpsStreak = 0;
		let nextHoverCheckAt = 0;
		let aptHintLast = '';
		let frameMsSmooth = 16.7;
		let frameMsMax = 0;
		let frameMaxResetAt = performance.now();
		let framesSeen = 0;
		const frameFreezeLog: FreezeEntry[] = [];
		const applyGraphics = (next: GraphicsSettings) => {
			const schedulerChanged =
				gfx.vsync !== next.vsync || gfx.fpsLimit !== next.fpsLimit;
			gfx = next;
			lightingTransition = null;
			currentDpr = effectivePixelRatio(gfx);
			renderer.setPixelRatio(currentDpr);
			size();
			const merged = cloneLightingParams(currentLighting);
			merged.sun.castShadow = next.shadows;
			merged.sun.shadowMapSize = next.shadowMapSize;
			merged.dust.visible = next.dust;
			applyLighting(merged);
			if (schedulerChanged && loopRunning) {
				clearFrameHandle();
				lastRenderedAt = performance.now();
				lastTime = lastRenderedAt;
				scheduleFrame();
			}
		};
		const onGraphicsEvent = (event: Event) => {
			const detail = (event as CustomEvent<GraphicsSettings>).detail;
			if (detail) applyGraphics(detail);
		};
		window.addEventListener(GRAPHICS_EVENT, onGraphicsEvent);

		function startLoop() {
			if (paused || modalOpen || loopRunning) return;
			lastTime = performance.now();
			lastRenderedAt = lastTime;
			loopRunning = true;
			scheduleFrame();
		}

		function animate() {
			frameRaf = 0;
			frameTimer = null;
			if (paused || modalOpen || !loopRunning) {
				stopLoop();
				return;
			}
			const now = performance.now();
			if (gfx.vsync && gfx.fpsLimit > 0) {
				const minMs = 1000 / gfx.fpsLimit;
				if (now - lastRenderedAt < minMs - 1) {
					scheduleFrame();
					return;
				}
			}
			const rawFrameMs = Math.max(0, now - lastTime);
			const dt = Math.min(rawFrameMs / 1000, 0.05);
			lastTime = now;
			framesSeen++;
			if (framesSeen > 5) {
				if (rawFrameMs > 55) {
					frameFreezeLog.unshift({
						ms: Math.round(rawFrameMs),
						time: new Date(now).toLocaleTimeString('uk-UA', { hour12: false })
					});
					if (frameFreezeLog.length > 5) frameFreezeLog.pop();
				}
				frameMsSmooth += (rawFrameMs - frameMsSmooth) * 0.12;
				if (rawFrameMs > frameMsMax) frameMsMax = rawFrameMs;
				if (now - frameMaxResetAt >= 2000) {
					frameMaxResetAt = now;
					frameMsMax = rawFrameMs;
				}
			}
			fpsFrames++;
			if (now - fpsLast >= 500) {
				fpsValue = Math.round((fpsFrames * 1000) / (now - fpsLast));
				fpsFrames = 0;
				fpsLast = now;
			}
			perfFrames++;
			if (now - perfWindowStart >= 1600) {
				const measuredFps = (perfFrames * 1000) / (now - perfWindowStart);
				perfFrames = 0;
				perfWindowStart = now;
				if (measuredFps < 44) lowFpsStreak++;
				else lowFpsStreak = 0;
				if (lowFpsStreak >= 2 && currentDpr > Math.max(0.52, effectivePixelRatio(gfx) * 0.7)) {
					currentDpr = Math.max(0.5, currentDpr - 0.1);
					renderer.setPixelRatio(currentDpr);
					size();
					lowFpsStreak = 0;
				}
			}
			if (lightingTransition) {
				const tr = lightingTransition;
				tr.elapsed += dt;
				const raw = Math.min(1, tr.elapsed / tr.duration);
				const ease = raw * raw * (3 - 2 * raw);
				if (raw >= 1) {
					applyLighting(tr.to, true, true);
					lightingTransition = null;
				} else {
					// Сонце рухається плавно; тіні оновлюємо ~14 разів/с, а тіні ламп
					// тимчасово призупиняємо на час переходу, щоб не гальмувати кадри.
					const shadowDue = tr.lastShadowAt < 0 || now - tr.lastShadowAt >= 70;
					applyLighting(lerpLightingParams(tr.from, tr.to, ease), shadowDue, false);
					if (shadowDue) tr.lastShadowAt = now;
				}
			}
			const elapsed = (now - startTime) / 1000;

			if (entryMode && entryState.started && !entryState.done) {
				renderer.shadowMap.needsUpdate = true;
				const e = (now - entryState.startTime) / 1000;
				const openP = clamp(e / 0.55, 0, 1);
				const doorOpen = easeOutCubic(openP);
				if (wings) wings.setEntranceOpen(doorOpen);
				else doorModel.setOpen(doorOpen);
				const pre = 0.55;
				const dur = 2.35;
				const p = clamp((e - pre) / dur, 0, 1);
				if (p > 0) {
					const pe = easeInOutCubic(p);
					camera.position.x = lerp(entryStart.x, entryEnd.x, pe);
					camera.position.z = lerp(entryStart.z, entryEnd.z, pe);
					camera.position.y = lerp(entryStart.eye, entryEnd.eye, p);
					controls.setLook(
						lerp(entryStart.yaw, entryEnd.yaw, smoothstep(0.64, 1, p)),
						lerp(entryStart.pitch, entryEnd.pitch, smoothstep(0.12, 1, p))
					);
					controls.setFov(lerp(entryStart.fov, entryEnd.fov, smoothstep(0.15, 1, p)));
					if (p > 0.8) {
						if (wings) wings.setEntranceOpen(0);
						else doorModel.setOpen(0);
					}
					if (p >= 1) {
						entryState.done = true;
						renderer.shadowMap.needsUpdate = true;
						controlsEnabled = true;
						if (wings) wings.setEntranceOpen(0);
						else doorModel.setOpen(0);
						camera.position.set(entryEnd.x, entryEnd.eye, entryEnd.z);
						controls.setLook(entryEnd.yaw, entryEnd.pitch);
						controls.setFov(entryEnd.fov);
						opts.onEntered();
					}
				}
			}

			if (cameraMode === 'sitting') {
				const t = clamp((now - sitStart) / 780, 0, 1);
				const e = easeInOutCubic(t);
				camera.position.lerpVectors(sitFromPos, SEATED_POS, e);
				controls.setLook(lerpAngle(sitFromYaw, SEATED_YAW, e), lerp(sitFromPitch, SEATED_PITCH, e));
				if (t >= 1) {
					cameraMode = 'seated';
					camera.position.copy(SEATED_POS);
					controls.setLook(SEATED_YAW, SEATED_PITCH);
					if (!controls.isLocked() && !paused && !modalOpen) requestLock();
				}
			} else if (cameraMode === 'standingUp') {
				const t = clamp((now - standStart) / 680, 0, 1);
				const e = easeInOutCubic(t);
				camera.position.lerpVectors(standFromPos, storedStandPos, e);
				controls.setLook(
					lerpAngle(standFromYaw, storedStandYaw, e),
					lerp(standFromPitch, storedStandPitch, e)
				);
				if (t >= 1) {
					cameraMode = 'free';
					camera.position.copy(storedStandPos);
					controls.setLook(storedStandYaw, storedStandPitch);
					opts.onSeatedChange?.(false);
					if (!controls.isLocked()) requestLock();
				}
			}

			// Приціл у центрі екрана: комп'ютер/рослинка за столом, шухляди меблів пішки
			if (controlsEnabled && !modalOpen && !paused && !placement) {
				if (now >= nextHoverCheckAt) {
					nextHoverCheckAt = now + 70;
					if (cameraMode === 'seated') {
						setHoverTarget(hitTargetAt());
						opts.onDrawerHoverChange?.(false);
					} else if (cameraMode === 'free') {
						setHoverTarget(null);
						opts.onDrawerHoverChange?.(Boolean(pickDrawerAtCenter()));
					} else {
						setHoverTarget(null);
						opts.onDrawerHoverChange?.(false);
					}
				}
			} else {
				setHoverTarget(null);
				opts.onDrawerHoverChange?.(false);
				nextHoverCheckAt = 0;
			}
			const hoverEase = 1 - Math.exp(-dt * 10);
			const targetScale = lastHoverTarget === 'computer' ? 1.025 : 1;
			computerGroup.scale.setScalar(computerGroup.scale.x + (targetScale - computerGroup.scale.x) * hoverEase);
			const plantTargetScale = lastHoverTarget === 'plant' ? 1.03 : 1;
			plantGroup.scale.setScalar(plantGroup.scale.x + (plantTargetScale - plantGroup.scale.x) * hoverEase);

			// Легке погойдування рослинки
			const mood = currentPlantView?.mood ?? 'pod';
			if (mood !== 'dead' && mood !== 'brown') {
				plantFoliage.rotation.z = Math.sin(elapsed * 0.85) * 0.014;
				plantFoliage.rotation.x = Math.cos(elapsed * 0.62) * 0.008;
			} else {
				plantFoliage.rotation.z *= 0.92;
				plantFoliage.rotation.x *= 0.92;
			}

			controls.update(dt);
			let currentApartmentHint = '';
			if (wings && controlsEnabled && !modalOpen && !paused) {
				const wingInfo = wings.update(dt, camera);
				if (wingInfo.doorMoved) renderer.shadowMap.needsUpdate = true;
				currentApartmentHint = wingInfo.hint;
				if (wingInfo.entranceOpened && exitPending) exitModalAt = now + 120;
			}
			if (testDistrict) {
				if (!devOverlayOpen) {
					if (testDistrict.group.visible) {
						testDistrict.group.visible = false;
						boundsDirty = true;
						renderer.shadowMap.needsUpdate = true;
					}
				} else {
				// Коли гравець у квартирі, тестові стенди за стінами не рендеримо й не оновлюємо
				const viewerInsideApartment =
					camera.position.x > -3.2 &&
					camera.position.x < 14.1 &&
					camera.position.z > -7.2 &&
					camera.position.z < 2.6;
				if (viewerInsideApartment) {
					if (testDistrict.group.visible) {
						testDistrict.group.visible = false;
						boundsDirty = true;
						renderer.shadowMap.needsUpdate = true;
					}
				} else {
					if (!testDistrict.group.visible) {
						testDistrict.group.visible = true;
						boundsDirty = true;
						renderer.shadowMap.needsUpdate = true;
					}
					if (controlsEnabled && !modalOpen && !paused) {
						const districtInfo = testDistrict.update(dt, camera, now);
						if (districtInfo.hint) currentApartmentHint = districtInfo.hint;
					}
				}
				}
			}
			if (currentApartmentHint !== aptHintLast) {
				aptHintLast = currentApartmentHint;
				opts.onApartmentHint?.(currentApartmentHint);
			}
			if (opts.apartmentMode && DEV_TOOLS && devOverlayOpen) {
				if (boundsDirty) refreshDebugOverlays();
				updateInspectInfo(now);
				updateTestStats(now);
			}
			if (exitPending && exitModalAt > 0 && now >= exitModalAt && !modalOpen && !paused) {
				openExitModal();
			}
			if (controlsEnabled && !modalOpen && !paused && cameraMode === 'free') {
				const pos = camera.position;
				const dDoor = Math.hypot(pos.x - halfW, pos.z - DOOR.z);
				const dChair = Math.hypot(pos.x - chairX, pos.z - chairZ);
				let nextNear: NearKind | null = null;
				if (!opts.apartmentMode && dDoor < 0.7) nextNear = 'door';
				else if (dChair < 1.05) nextNear = 'chair';
				setNear(nextNear);
			} else if (cameraMode !== 'free' || modalOpen || paused) {
				setNear(null);
			}

			if (placement && controlsEnabled && !modalOpen && !paused) updatePlacementGhost();
			if (moveDrag && controlsEnabled && !modalOpen && !paused) updateMoveDrag();

			for (let i = 0; i < dustCount; i++) {
				const ph = dustPhase[i];
				dustPos[i * 3] = dustBase[i * 3] + Math.sin(elapsed * 0.22 + ph) * 0.065;
				dustPos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(elapsed * 0.34 + ph * 1.7) * 0.05;
				dustPos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(elapsed * 0.19 + ph) * 0.065;
			}
			dustGeo.attributes.position.needsUpdate = true;
			for (const child of placedLayer.children) updateItemInteractions(child, dt);

			renderer.render(scene, camera);
			lastRenderedAt = performance.now();
			scheduleFrame();
		}

		// Готуємо сцену до входу: актуальне освітлення/сонце, тіні та шейдери.
		const warmup = () => {
			renderer.shadowMap.needsUpdate = true;
			renderer.compile(scene, camera);
			renderer.render(scene, camera);
		};

		startLoop();

		const dispose = () => {
			stopLoop();
			unregisterInteractionResumer();
			paused = true;
			controls.dispose();
			window.removeEventListener(GRAPHICS_EVENT, onGraphicsEvent);
			window.removeEventListener('wheel', onPlacementWheel);
			window.removeEventListener('pointerdown', onPlacementContextCancel, true);
			window.removeEventListener('contextmenu', onPlacementContextCancel);
			canvas.removeEventListener('pointermove', onInspectPointerMove);
			canvas.removeEventListener('pointerleave', onInspectPointerLeave);
			testDistrict?.dispose();
			disposeOverlay(boundsOverlay);
			disposeOverlay(colliderOverlay);
			inspectRootOutline.removeFromParent();
			inspectRootOutline.geometry.dispose();
			(inspectRootOutline.material as THREE.Material).dispose();
			if (moveDrag) cancelMoveDrag();
			disposePlacementGhost();
			window.removeEventListener('resize', onResize);
			if (document.pointerLockElement === canvas) document.exitPointerLock?.();
			doorModel.dispose();
			plantModel.dispose();
			renderer.dispose();
			scene.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
				const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
				else mat?.dispose();
			});
			textures.forEach((t) => t.dispose());
			if (canvas.parentElement === container) container.removeChild(canvas);
		};

		const setPaused = (next: boolean) => {
			if (paused === next) return;
			paused = next;
			if (paused) {
				stopLoop();
				controls.clearInput();
				controls.exitLock();
				locked = false;
				setHoverTarget(null);
				// Один статичний кадр під оверлеєм (напр. екран входу), далі цикл не працює
				renderer.render(scene, camera);
			} else {
				startLoop();
				if (controlsEnabled && !modalOpen && (cameraMode === 'free' || cameraMode === 'seated')) {
					requestLock();
				}
			}
		};

		const resumeInteraction = () => {
			if (paused) {
				setPaused(false);
				return;
			}
			if (controlsEnabled && !modalOpen && (cameraMode === 'free' || cameraMode === 'seated')) {
				requestLock();
			}
		};
		const unregisterInteractionResumer = registerInteractionResumer(resumeInteraction);

		const setPlant = (view: PlantView | null) => {
			currentPlantView = view;
			plantModel.update(view);
			renderer.shadowMap.needsUpdate = true;
		};

		const debugTeleport = (target: RoomDebugTarget) => {
			if (placement) cleanupPlacement(false);
			modalOpen = false;
			controls.clearInput();
			if (cameraMode !== 'free') {
				cameraMode = 'free';
				opts.onSeatedChange?.(false);
			}
			setNear(null);
			setHoverTarget(null);
			const poses: Record<RoomDebugTarget, { x: number; z: number; yaw: number; pitch: number }> = {
				start: { x: GAME.x, z: GAME.z, yaw: GAME.yaw, pitch: GAME.pitch },
				door: { x: halfW - 0.66, z: DOOR.z, yaw: -Math.PI / 2, pitch: 0 },
				chair: { x: chairX, z: chairZ + 0.9, yaw: 0, pitch: -0.08 },
				window: { x: 0.55, z: WIN.z, yaw: Math.PI / 2, pitch: 0.16 },
				desk: { x: deskX + 0.9, z: -0.55, yaw: 0.84, pitch: -0.16 }
			};
			const pose = poses[target] ?? poses.start;
			camera.position.set(pose.x, GAME.eye, pose.z);
			controls.setLook(pose.yaw, pose.pitch);
			controls.setFov(GAME.fov);
			renderer.shadowMap.needsUpdate = true;
		};

		const debugSeat = () => {
			if (cameraMode === 'free') startSit();
		};

		const debugStand = () => {
			if (cameraMode === 'seated') startStand();
		};

		if (import.meta.env.DEV) {
			(window as unknown as { __logikaPlacement?: () => unknown }).__logikaPlacement = () =>
				placement
					? {
							itemId: placement.itemId,
							valid: placement.valid,
							x: Number(placement.x.toFixed(2)),
							y: Number(placement.y.toFixed(2)),
							z: Number(placement.z.toFixed(2)),
							surface: placement.surface,
							rot: Number(placement.rot.toFixed(2))
						}
					: null;
		}
		return {
			startEntry,
			warmup,
			dispose,
			closeModal,
			resumeInteraction,
			setPaused,
			setPlant,
			setPlacedItems,
			setSurfaces,
			setTrophyContents,
			setHasDoor,
			setDoors,
			startPlacement,
			setMoveMode,
			debugTeleport,
			debugSeat,
			debugStand,
			setLighting: (params: LightingParams) => {
				lightingTransition = null;
				applyLighting(params);
			},
			transitionLighting: (params: LightingParams, duration?: number) => transitionLighting(params, duration),
			setTestMode: (open: boolean) => {
				if (devOverlayOpen === open) return;
				devOverlayOpen = open;
				boundsDirty = true;
				if (!open) {
					if (noClip) setNoClip(false);
					setMoveMode(false);
					inspectRootOutline.visible = false;
					if (boundsOverlay) { disposeOverlay(boundsOverlay); boundsOverlay = null; }
					if (colliderOverlay) { disposeOverlay(colliderOverlay); colliderOverlay = null; }
					if (testDistrict) testDistrict.group.visible = false;
					lastInspectJson = 'null';
					opts.onInspectInfo?.(null);
				}
			},
			setInspector: (settings: InspectorSettings) => {
				currentInspector = { ...settings };
				boundsDirty = true;
				if (!settings.highlightHovered) inspectRootOutline.visible = false;
				refreshDebugOverlays();
			},
			toggleNoClip: () => setNoClip(!noClip),
			teleportToTest
		};
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div
	class={'fixed inset-0 overflow-hidden bg-[#9aa0a8] font-sans text-ink ' +
		(locked ? 'locked ' : '') +
		(seated ? 'room-seated ' : '') +
		(entered && !seated ? 'room-playing' : '')}
>
	<div class="room-canvas-host absolute inset-0" bind:this={mountEl}></div>

	{#if webglError}
		<div class="absolute inset-0 grid place-content-center gap-2.5 bg-cream p-6 text-center text-ink" role="alert">
			<h2 class="m-0 font-display text-2xl font-bold">Не вдалося запустити 3D-кімнату</h2>
			<p class="mx-auto m-0 max-w-[44ch] text-sm font-semibold text-cocoa">
				Схоже, WebGL недоступний у цьому вікні. Спробуй перезапустити застосунок або оновити графічні драйвери.
			</p>
		</div>
	{/if}

	{#if !webglError && entered && !entryMode && !osOpen && !exitConfirm && (seated || placementRequest || moveMode || (DEV_TOOLS && testToolsOpen))}
		<div class="pointer-events-none absolute inset-0 z-[3] grid place-items-center" aria-hidden="true">
			<span
				class={`block h-2 w-2 rounded-full bg-stone-500/80 shadow-[0_0_0_1px_rgba(255,255,255,0.55),0_1px_4px_rgba(0,0,0,0.3)] transition-transform duration-150 ease-out ${(seated && hoverTarget) || hoverDrawer ? 'scale-[1.65]' : 'scale-100'}`}
			></span>
		</div>
	{/if}

	{#if !webglError && entered && !entryMode && !osOpen}
		{#if !apartment}
			<header class="pointer-events-none absolute inset-x-4 top-4 z-[4] flex items-center justify-between gap-3">
				<div class="inline-flex items-center gap-2 rounded-full border-2 border-white/60 bg-paper/95 px-3 py-1.5 text-sm font-extrabold text-ink shadow-chip">
					<span class="grid h-6 w-6 place-items-center rounded-lg bg-peach text-xs font-extrabold text-peach-ink shadow-chip" aria-hidden="true">L</span>
					<span>Logika Lab</span>
				</div>
				{#if user}
					<span class="inline-flex items-center gap-2 rounded-full border-2 border-white/60 bg-paper/95 px-3 py-1.5 text-sm font-extrabold text-ink shadow-chip">
						Привіт, <b class="text-peach-shadow">{user.firstName ?? user.fullName}</b>
					</span>
				{/if}
			</header>
		{/if}

		{#if !exitConfirm && !placementRequest && aptHint}
			<div class="pointer-events-none absolute bottom-24 left-1/2 z-[6] max-w-[calc(100vw_-_2rem)] -translate-x-1/2 rounded-full border-2 border-peach bg-lemon px-4 py-2 text-center text-sm font-extrabold text-peach-ink shadow-card" role="status">
				{aptHint}
			</div>
		{/if}
		{#if !exitConfirm && !placementRequest}
			<div class="pointer-events-none absolute bottom-14 left-1/2 z-[5] -translate-x-1/2">
				{#if seated && hoverTarget === 'computer'}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-white/60 bg-paper/95 px-4 py-2 text-sm font-extrabold text-ink shadow-card" role="status">
						Клік — увійти в комп'ютер
					</div>
				{:else if seated && hoverTarget === 'plant'}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-mint-ink/20 bg-mint px-4 py-2 text-sm font-extrabold text-mint-ink shadow-card" role="status">
						Клік — деревце
					</div>
				{:else if seated}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-white/60 bg-paper/95 px-4 py-2 text-sm font-extrabold text-ink shadow-card" role="status">
						<span>Ти за столом</span>
						<span class="opacity-50" aria-hidden="true">·</span>
						<kbd class="inline-grid min-w-6 place-items-center rounded-lg border-2 border-crust bg-cream-tint px-2 py-0.5 text-xs font-extrabold text-ink">Пробіл</kbd>
						<span>щоб встати</span>
					</div>
				{:else if hoverDrawer}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-peach/70 bg-lemon px-4 py-2 text-sm font-extrabold text-peach-ink shadow-card" role="status">
						ЛКМ — відкрити / закрити шухляду
					</div>
				{:else if near === 'door'}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-white/60 bg-paper/95 px-4 py-2 text-sm font-extrabold text-ink shadow-card" role="status">
						{#if apartment}
							{#if hasDoor}
								<span>Натисни</span>
								<kbd class="inline-grid min-w-6 place-items-center rounded-lg border-2 border-crust bg-cream-tint px-2 py-0.5 text-xs font-extrabold text-ink">Пробіл</kbd>
								<span>— відчинити двері у вітальню</span>
							{:else}
								<span>Пройом до вітальні — просто йди</span>
							{/if}
						{:else}
							<span>Натисни</span>
							<kbd class="inline-grid min-w-6 place-items-center rounded-lg border-2 border-crust bg-cream-tint px-2 py-0.5 text-xs font-extrabold text-ink">Пробіл</kbd>
							<span>щоб вийти з акаунта</span>
						{/if}
					</div>
				{:else if near === 'chair'}
					<div class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-white/60 bg-paper/95 px-4 py-2 text-sm font-extrabold text-ink shadow-card" role="status">
						<span>Натисни</span>
						<kbd class="inline-grid min-w-6 place-items-center rounded-lg border-2 border-crust bg-cream-tint px-2 py-0.5 text-xs font-extrabold text-ink">Пробіл</kbd>
						<span>щоб сісти на стілець</span>
					</div>
				{/if}
			</div>
		{/if}

		{#if placementRequest}
			<div class="pointer-events-none absolute bottom-5 left-1/2 z-[6] flex max-w-[min(780px,calc(100%_-_32px))] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3.5 gap-y-2 rounded-panel border-2 border-white/60 bg-paper/95 px-4 py-2.5 text-sm font-bold text-ink shadow-card" role="status">
				<span><b>WASD</b> — ходити</span>
				<span><b>Миша</b> — огляд, предмет за прицілом</span>
				<span><kbd class="inline-grid min-w-5 place-items-center rounded-md border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-xs font-extrabold">R</kbd> / колесо — обернути</span>
				<span><kbd class="inline-grid min-w-5 place-items-center rounded-md border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-xs font-extrabold">ЛКМ</kbd> / <kbd class="inline-grid min-w-5 place-items-center rounded-md border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-xs font-extrabold">Enter</kbd> — поставити</span>
				<span><kbd class="inline-grid min-w-5 place-items-center rounded-md border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-xs font-extrabold">Esc</kbd> / <kbd class="inline-grid min-w-5 place-items-center rounded-md border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-xs font-extrabold">ПКМ</kbd> — скасувати</span>
			</div>
		{:else}
			<div class="pointer-events-none absolute bottom-4 right-4 z-[4] rounded-full border-2 border-white/60 bg-paper/85 px-3 py-1.5 text-xs font-bold text-cocoa shadow-chip max-sm:hidden" role="status">
				{#if seated}
					{#if locked}Миша — огляд · ЛКМ — взаємодія · Пробіл — встати{:else}Клік — захопити мишу · Пробіл — встати{/if}
				{:else if locked}
					Миша — огляд · WASD — ходити · Ctrl — присісти · Esc — вихід з огляду
				{:else}
					Клік — захопити мишу · WASD — ходити
				{/if}
			</div>
		{/if}
	{/if}

	{#if DEV_TOOLS && noClip && apartment && !osOpen && !exitConfirm && !placementRequest}
		<div class={'pointer-events-none absolute left-1/2 z-[18] -translate-x-1/2 rounded-full border-2 border-mint-ink/30 bg-mint px-4 py-1.5 text-center text-xs font-extrabold text-mint-ink shadow-card ' + (moveMode ? 'top-16' : 'top-4')} role="status">
			✈ No Clip · <kbd class="rounded bg-white/60 px-1">N</kbd> вимкнути · <kbd class="rounded bg-white/60 px-1">Q</kbd>/<kbd class="rounded bg-white/60 px-1">E</kbd> вниз/вгору · <kbd class="rounded bg-white/60 px-1">Shift</kbd> швидше · <kbd class="rounded bg-white/60 px-1">Ctrl</kbd> дуже швидко
		</div>
	{/if}

	{#if DEV_TOOLS && testToolsOpen && moveMode && apartment && !osOpen && !exitConfirm && !placementRequest}
		<div class="pointer-events-none absolute left-1/2 top-4 z-[19] max-w-[calc(100vw_-_2rem)] -translate-x-1/2 rounded-full border-2 border-peach bg-lemon px-4 py-1.5 text-center text-xs font-extrabold text-peach-ink shadow-card" role="status">
			✋ Переміщення: наведись і <kbd class="rounded bg-white/60 px-1">ЛКМ</kbd> — взяти / поставити · <kbd class="rounded bg-white/60 px-1">R</kbd>/колесо — обернути · <kbd class="rounded bg-white/60 px-1">Esc</kbd> — скасувати · <kbd class="rounded bg-white/60 px-1">M</kbd> — вимкнути
		</div>
	{/if}

	{#if DEV_TOOLS && testToolsOpen && apartment && !entryMode && !osOpen && !exitConfirm}
		<div class="debug-hud-text pointer-events-none absolute left-4 top-[4.35rem] z-[16] max-w-[min(760px,calc(100vw_-_420px))]" aria-hidden="true">
			{#if testStats}
				<div><span class={hudTone('fps', testStats.fps)}>FPS {testStats.fps}</span> · <span class={hudTone('frame', testStats.frameMs)}>{testStats.frameMs}ms avg</span> · <span class={hudTone('frameMax', testStats.frameMaxMs)}>max {testStats.frameMaxMs}ms</span></div>
				<div><span class={hudTone('draw', testStats.drawCalls)}>DRAW {testStats.drawCalls}</span> · <span class={hudTone('tris', testStats.triangles)}>TRIS {testStats.triangles.toLocaleString('uk-UA')}</span> · <span class={hudTone('geo', testStats.geometries)}>GEO {testStats.geometries}</span> · <span class={hudTone('tex', testStats.textures)}>TEX {testStats.textures}</span>{#if testStats.memoryMB !== null} · <span class={hudTone('heap', testStats.memoryMB)}>HEAP {testStats.memoryMB}MB</span>{/if}</div>
				<div>CAM x{testStats.x.toFixed(2)} y{testStats.y.toFixed(2)} z{testStats.z.toFixed(2)} · yaw {testStats.yaw.toFixed(2)} · pitch {testStats.pitch.toFixed(2)}</div>
				<div>STATE {testStats.mode} · {testStats.noClip ? 'NOCLIP' : 'WALK'}{#if testStats.falling} · FALLING{/if} · {testStats.locked ? 'LOCKED' : 'CURSOR'} · {testStats.zone}</div>
				<div>NEAR {testStats.near} · TARGET {testStats.hoverTarget} · PLACE {testStats.placement} · BOOTHS {testStats.boothsVisible}/{testStats.boothsTotal} · ROOTS {testStats.rootsVisible}/{testStats.rootsTotal}</div>
				<div>ASSETS {testProgress?.loaded ?? 0}/{testProgress?.total ?? 0}{testProgress?.failed ? ' · FAIL ' + testProgress.failed : ''} · PRESET {lighting.preset} · SUN {lighting.sun.enabled ? lighting.sun.intensity.toFixed(2) + ' az ' + lighting.sun.azimuth.toFixed(0) + '° el ' + lighting.sun.elevation.toFixed(0) + '°' : 'OFF'} · FILL {lighting.fill.intensity.toFixed(2)} · {lighting.sun.castShadow ? 'SHADOWS' : 'NO-SHADOW'} · EXP {lighting.exposure.toFixed(2)} · SKY {lighting.skyBrightness.toFixed(2)}</div>
				<div>INSPECT bounds {inspectorSettings.showBounds ? 'ON' : 'OFF'} · colliders {inspectorSettings.showColliders ? 'ON' : 'OFF'} · outline {inspectorSettings.highlightHovered ? 'ON' : 'OFF'} · stats {inspectorSettings.showStats ? 'ON' : 'OFF'} · LAMPS {lighting.lamps.tableLamp.enabled ? 'T' : '-'}{lighting.lamps.floorLamp.enabled ? 'F' : '-'}{lighting.lamps.monitor.enabled ? 'M' : '-'}{lighting.lamps.kitchenCeiling.enabled ? 'K' : '-'} · DUST {lighting.dust.visible ? 'ON' : 'OFF'}</div>
				{#if inspectInfo}
					<div>OBJ {inspectInfo.name}{inspectInfo.id ? ' · ' + inspectInfo.id : ''} · {inspectInfo.kind} · pos {inspectInfo.position[0].toFixed(2)} {inspectInfo.position[1].toFixed(2)} {inspectInfo.position[2].toFixed(2)} · size {inspectInfo.size[0].toFixed(2)}×{inspectInfo.size[1].toFixed(2)}×{inspectInfo.size[2].toFixed(2)} · tris {inspectInfo.triangles.toLocaleString('uk-UA')} · dist {inspectInfo.distance.toFixed(2)}</div>
				{/if}
			{:else}
				<div>FPS -- · WAITING RENDER STATS...</div>
			{/if}
		</div>
		<div class="debug-hud-text pointer-events-none absolute bottom-14 left-4 z-[16] max-w-[min(680px,calc(100vw_-_440px))]" aria-hidden="true">
			<div>QA FREEZE LOG (&gt;55ms){testStats ? ' · ' : ''}{#if testStats}<span class={testStats.freezeLog.length === 0 ? 'hud-ok' : testStats.freezeLog.length < 3 ? 'hud-warn' : 'hud-bad'}>{testStats.freezeLog.length}</span>{/if}</div>
			{#if testStats && testStats.freezeLog.length}
				{#each testStats.freezeLog as f}<div>&nbsp;&nbsp;{f.time}&nbsp;&nbsp;+{f.ms}ms</div>{/each}
			{:else}
				<div>&nbsp;&nbsp;— no frame hitches</div>
			{/if}
			<div>EVENTS</div>
			{#if testEventLog.length}
				{#each testEventLog as line}<div>&nbsp;&nbsp;{line}</div>{/each}
			{:else}
				<div>&nbsp;&nbsp;— no events</div>
			{/if}
			<div class="text-mint-ink">H — усі шорткати (окреме вікно довідки)</div>
		</div>
		{#if inspectInfo}
			<div
				class="pointer-events-none absolute bottom-14 left-1/2 z-[17] w-[min(720px,calc(100vw_-_820px))] -translate-x-1/2 rounded-panel border-2 border-crust bg-paper/95 px-4 py-3 font-sans text-ink shadow-card backdrop-blur-sm max-lg:w-[min(560px,calc(100vw_-_2rem))]"
				role="status"
				aria-live="polite"
			>
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<div class="truncate font-display text-[1.05rem] font-bold leading-tight text-ink">{inspectInfo.name}</div>
						<div class="mt-1 flex flex-wrap items-center gap-1.5 text-[0.68rem] font-extrabold">
							<span class="rounded-full bg-lemon px-2 py-0.5 text-peach-ink">{inspectInfo.kind}</span>
							{#if inspectInfo.group}
								<span class="rounded-full bg-cream-tint px-2 py-0.5 text-cocoa">{inspectInfo.group}</span>
							{/if}
							{#if inspectInfo.interactive}
								<span class="rounded-full bg-mint px-2 py-0.5 text-mint-ink">інтерактивний</span>
							{/if}
							{#if inspectInfo.id}
								<span class="rounded-full border border-crust/70 bg-paper px-2 py-0.5 font-mono text-[0.65rem] text-cocoa">{inspectInfo.id}</span>
							{/if}
						</div>
					</div>
					<span class="shrink-0 rounded-full border border-crust/70 bg-cream-tint px-2.5 py-1 text-xs font-extrabold tabular-nums text-cocoa">
						{inspectInfo.distance.toFixed(2)} м
					</span>
				</div>
				<div class="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-bold text-cocoa tabular-nums lg:grid-cols-4">
					<div class="min-w-0">
						<div class="text-[0.625rem] font-extrabold uppercase tracking-[0.08em] text-cocoa/65">Позиція</div>
						<div class="mt-0.5 break-words">
							x {inspectInfo.position[0].toFixed(2)} · y {inspectInfo.position[1].toFixed(2)} · z {inspectInfo.position[2].toFixed(2)}
						</div>
					</div>
					<div class="min-w-0">
						<div class="text-[0.625rem] font-extrabold uppercase tracking-[0.08em] text-cocoa/65">Розмір</div>
						<div class="mt-0.5 break-words">
							{inspectInfo.size[0].toFixed(2)} × {inspectInfo.size[1].toFixed(2)} × {inspectInfo.size[2].toFixed(2)} м
						</div>
					</div>
					<div class="min-w-0">
						<div class="text-[0.625rem] font-extrabold uppercase tracking-[0.08em] text-cocoa/65">Геометрія</div>
						<div class="mt-0.5 break-words">
							{inspectInfo.triangles.toLocaleString('uk-UA')} трик. · {inspectInfo.meshes} меш.
						</div>
					</div>
					<div class="min-w-0">
						<div class="text-[0.625rem] font-extrabold uppercase tracking-[0.08em] text-cocoa/65">Матеріали</div>
						<div class="mt-0.5 break-words">
							{inspectInfo.materials} мат. · {inspectInfo.textures} текст. · {formatBytes(inspectInfo.bytes)}
						</div>
					</div>
				</div>
				<div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] font-bold text-cocoa/75 tabular-nums">
					<span>Поворот Y: {inspectInfo.rotationY.toFixed(2)}</span>
					<span>
						Масштаб: {inspectInfo.scale[0].toFixed(2)} / {inspectInfo.scale[1].toFixed(2)} / {inspectInfo.scale[2].toFixed(2)}
					</span>
				</div>
			</div>
		{/if}
		{#if testPanelOpen}
			<TestToolsPanel
				open={true}
				{lighting}
				onLighting={patchLighting}
				onPreset={applyLightingPreset}
				inspector={inspectorSettings}
				onInspector={patchInspector}
				info={inspectInfo}
				progress={testProgress}
				stats={testStats}
				{noClip}
				{moveMode}
				onToggleNoClip={() => roomHandle?.toggleNoClip()}
				onToggleMove={toggleMoveMode}
				onTeleportTest={() => {
					roomHandle?.teleportToTest();
					logTestEvent('Teleport → test stands');
				}}
				onClose={() => onCloseTestTools?.()}
			/>
		{:else if apartment && !entryMode && !osOpen && !exitConfirm}
			<button
				type="button"
				class="pointer-events-auto fixed right-3 top-[4.7rem] z-[30] inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-peach bg-lemon px-3.5 text-xs font-extrabold text-peach-ink shadow-card transition hover:bg-peach-light active:translate-y-px"
				onclick={() => onOpenTestPanel?.()}
				title="Відкрити панель тестування (P) — тест-режим залишається увімкненим"
			>
				<span aria-hidden="true">☰</span>
				<span>Панель тесту <kbd class="rounded bg-white/50 px-1 text-[10px]">P</kbd></span>
			</button>
		{/if}
	{/if}

	{#if exitConfirm && !osOpen}
		<div
			class="absolute inset-0 z-20 grid place-items-center bg-[rgba(82,51,33,0.35)] p-6 backdrop-blur-sm"
			role="presentation"
			onclick={(event) => {
				if (event.target === event.currentTarget) closeExitModal();
			}}
		>
			<div
				class="w-[min(420px,100%)] rounded-card border-2 border-crust bg-paper p-6 font-sans text-ink-soft shadow-plush"
				role="dialog"
				aria-modal="true"
				aria-labelledby="exit-title"
				aria-describedby="exit-desc"
			>
				<h2 id="exit-title" class="m-0 mb-2 font-display text-2xl font-bold leading-tight text-ink">Вийти з кімнати?</h2>
				<p id="exit-desc" class="m-0 mb-5 text-sm font-semibold leading-relaxed text-cocoa">
					Двері зачиняться, а кімната почекає на тебе. Наступного разу знову відчиниш їх логіном і паролем.
				</p>
				<div class="flex justify-end gap-2.5">
					<button
						type="button"
						class="inline-flex min-h-10 items-center gap-2 rounded-control border-2 border-crust bg-paper px-4 text-sm font-extrabold text-ink transition hover:border-peach active:translate-y-px disabled:opacity-50"
						bind:this={cancelExitBtn}
						onclick={closeExitModal}
						disabled={exitBusy}
					>
						Залишитися
					</button>
					<button
						type="button"
						class="inline-flex min-h-10 items-center gap-2 rounded-control bg-peach px-4 text-sm font-extrabold text-peach-ink shadow-btn-sm transition hover:bg-peach-light active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:shadow-none"
						onclick={confirmExit}
						disabled={exitBusy}
					>
						{#if exitBusy}
							<span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-peach-ink/30 border-t-peach-ink" aria-hidden="true"></span>
							<span>Виходимо…</span>
						{:else}
							<span>Вийти</span>
						{/if}
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>
