<script lang="ts">
	import { onMount, tick } from 'svelte';
	import * as THREE from 'three';
	import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
	import { apiFetch } from '#lib/api';
	import type { CourseSummary, SessionGroup, SessionUser } from '#lib/types';
	import { themeForModule, type GameState, type ModuleTheme } from './model';
	import { loadGameState } from './store';
	import { createPcModel, disposeObject3D } from './pcModels';
	import PcViewer from './PcViewer.svelte';

	type NearKind = 'door' | 'chair';
	type ShelfModuleState = 'locked' | 'open' | 'built';
	type ShelfModuleSync = {
		moduleId: number;
		moduleIndex: number;
		name: string;
		state: ShelfModuleState;
		theme: ModuleTheme;
		completedLessons: number;
		lessonCount: number;
	};
	type HoveredPc = { moduleId: number; moduleIndex: number };
	type HoveredOpenBox = {
		moduleId: number;
		moduleIndex: number;
		name: string;
		completedLessons: number;
		lessonCount: number;
		accent: string;
	};
	type ShelfModuleData = ShelfModuleSync & {
		name: string;
		autoState: ShelfModuleState;
		override: ShelfModuleState | null;
		completedLessons: number;
		lessonCount: number;
	};
	type PcModalData = { moduleId: number; moduleIndex: number; theme: ModuleTheme; hasNext: boolean };
	type DebugInfo = {
		fps: number;
		x: number;
		z: number;
		yaw: number;
		pitch: number;
		mode: string;
		calls: number;
		triangles: number;
	};
	type RoomHandle = {
		startEntry: () => void;
		dispose: () => void;
		closeModal: () => void;
		openModalForUi: () => void;
		syncModules: (modules: ShelfModuleSync[]) => void;
		teleport: (target: 'chair' | 'door' | 'center') => void;
		setShadows: (enabled: boolean) => void;
		getDebugInfo: () => DebugInfo;
	};

	const DEBUG_STATE_OPTIONS: Array<{ value: ShelfModuleState | 'auto'; label: string }> = [
		{ value: 'auto', label: 'Авто' },
		{ value: 'locked', label: 'Коробка' },
		{ value: 'open', label: 'Відкрита' },
		{ value: 'built', label: 'Комп’ютер' }
	];
	const DEBUG_OVERRIDES_KEY = 'logika-lab-debug-modules-v1';
	const DEBUG_SETTINGS_KEY = 'logika-lab-debug-settings-v1';

	let {
		user = null,
		groups = [],
		selectedGroupId = null,
		course = null,
		onChooseGroup = undefined,
		onLogout = undefined,
		entryMode = false,
		entering = false,
		onEntered = undefined
	}: {
		user?: SessionUser | null;
		groups?: SessionGroup[];
		selectedGroupId?: number | null;
		course?: CourseSummary | null;
		onChooseGroup?: (group: SessionGroup) => void;
		onLogout?: () => void | Promise<void>;
		entryMode?: boolean;
		entering?: boolean;
		onEntered?: () => void;
	} = $props();

	let mountEl = $state<HTMLDivElement | null>(null);
	let webglError = $state(false);
	let locked = $state(false);
	let entered = $state(false);
	let near = $state<NearKind | null>(null);
	let seated = $state(false);
	let exitConfirm = $state(false);
	let exitBusy = $state(false);
	let cancelExitBtn = $state<HTMLButtonElement | null>(null);
	let plantAlert = $state(false);
	let plantAlertBtn = $state<HTMLButtonElement | null>(null);
	let pcModal = $state<PcModalData | null>(null);
	let hoveredPc = $state<HoveredPc | null>(null);
	let hoveredOpen = $state<HoveredOpenBox | null>(null);
	const PROGRESS_RING_CIRC = 2 * Math.PI * 19;

	function modulePercent(item: HoveredOpenBox): number {
		if (item.lessonCount <= 0) return 0;
		return Math.max(0, Math.min(100, Math.round((item.completedLessons / item.lessonCount) * 100)));
	}

	function moduleRemainingText(remaining: number): string {
		if (remaining <= 0) return 'Усі уроки пройдено';
		if (remaining === 1) return 'Залишився 1 урок';
		const mod10 = remaining % 10;
		const mod100 = remaining % 100;
		const word =
			mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'уроки' : 'уроків';
		return 'Залишилось ' + remaining + ' ' + word;
	}

	let hoveredOpenPct = $derived(hoveredOpen ? modulePercent(hoveredOpen) : 0);
	let hoveredOpenRemaining = $derived(hoveredOpen ? Math.max(0, hoveredOpen.lessonCount - hoveredOpen.completedLessons) : 0);
	let pcCloseBtn = $state<HTMLButtonElement | null>(null);
	let debugOpen = $state(false);
	let debugCloseBtn = $state<HTMLButtonElement | null>(null);
	let debugOverrides = $state<Record<string, ShelfModuleState>>({});
	let debugShadows = $state(true);
	let debugInfo = $state<DebugInfo | null>(null);
	let gameState = $state<GameState | null>(null);
	let scheduleStarts = $state<Record<string, number>>({});
	let scheduleLoaded = $state(false);
	let scheduleHasEntries = $state(false);
	let shelfReady = $state(false);
	let scheduleKey = '';

	let cleanup: (() => void) | null = null;
	let enterStartFn: (() => void) | null = null;
	let closeModalFn: (() => void) | null = null;
	let roomHandle: RoomHandle | null = null;
	let debugTimer: ReturnType<typeof setInterval> | null = null;

	const moduleList = $derived.by<ShelfModuleData[]>(() => {
		const modules = course?.modules ?? [];
		const state = gameState;
		const now = Date.now();
		return modules.map((mod, index) => {
			const theme = themeForModule(index);
			const completedLessons = mod.lessons.filter((l) => Boolean(state?.lessons[String(l.id)]?.partEarned)).length;
			const allDone =
				Boolean(state?.modules[String(mod.id)]?.completedAt) ||
				(mod.lessons.length > 0 && mod.lessons.every((l) => Boolean(state?.lessons[String(l.id)]?.partEarned)));
			const anyProgress = mod.lessons.some((l) => Boolean(state?.lessons[String(l.id)]?.partEarned));
			const scheduledStarted = mod.lessons.some((l) => (scheduleStarts[String(l.id)] ?? Infinity) <= now);
			let autoState: ShelfModuleState = allDone ? 'built' : anyProgress || scheduledStarted ? 'open' : 'locked';
			if (autoState === 'locked' && scheduleLoaded && !scheduleHasEntries && index === 0) autoState = 'open';
			const override = debugOverrides[String(mod.id)] ?? null;
			return {
				moduleId: mod.id,
				moduleIndex: index,
				name: mod.name,
				theme,
				state: override ?? autoState,
				autoState,
				override,
				completedLessons,
				lessonCount: mod.lessons.length
			};
		});
	});

	function shelfSyncPayload(list: ShelfModuleData[]): ShelfModuleSync[] {
		return list.map(({ moduleId, moduleIndex, name, state, theme, completedLessons, lessonCount }) => ({
			moduleId,
			moduleIndex,
			name,
			state,
			theme,
			completedLessons,
			lessonCount
		}));
	}

	function readDebugOverrides(): Record<string, ShelfModuleState> {
		if (typeof window === 'undefined') return {};
		try {
			const parsed: unknown = JSON.parse(window.localStorage.getItem(DEBUG_OVERRIDES_KEY) ?? '{}');
			const out: Record<string, ShelfModuleState> = {};
			if (parsed && typeof parsed === 'object') {
				for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
					if (v === 'locked' || v === 'open' || v === 'built') out[k] = v;
				}
			}
			return out;
		} catch {
			return {};
		}
	}

	function persistDebugOverrides(next: Record<string, ShelfModuleState>) {
		debugOverrides = next;
		try {
			window.localStorage.setItem(DEBUG_OVERRIDES_KEY, JSON.stringify(next));
		} catch {
			/* ignore */
		}
	}

	function setModuleOverride(moduleId: number, value: ShelfModuleState | 'auto') {
		const next = { ...debugOverrides };
		if (value === 'auto') delete next[String(moduleId)];
		else next[String(moduleId)] = value;
		persistDebugOverrides(next);
	}

	function applyAllOverrides(value: ShelfModuleState | 'auto') {
		const next: Record<string, ShelfModuleState> = {};
		if (value !== 'auto') {
			for (const mod of moduleList) next[String(mod.moduleId)] = value;
		}
		persistDebugOverrides(next);
	}

	function readShadowsSetting(): boolean {
		if (typeof window === 'undefined') return true;
		try {
			const parsed: unknown = JSON.parse(window.localStorage.getItem(DEBUG_SETTINGS_KEY) ?? '{}');
			if (parsed && typeof parsed === 'object' && typeof (parsed as { shadows?: unknown }).shadows === 'boolean') {
				return (parsed as { shadows: boolean }).shadows;
			}
		} catch {
			/* ignore */
		}
		return true;
	}

	function toggleShadows() {
		debugShadows = !debugShadows;
		roomHandle?.setShadows(debugShadows);
		try {
			window.localStorage.setItem(DEBUG_SETTINGS_KEY, JSON.stringify({ shadows: debugShadows }));
		} catch {
			/* ignore */
		}
	}

	async function refreshGameState() {
		if (!user || entryMode) return;
		try {
			gameState = await loadGameState(user.id);
		} catch {
			/* локальний стан залишається */
		}
	}

	async function loadSchedule(courseId: number, groupId: number) {
		const key = courseId + ':' + groupId;
		if (scheduleKey === key) return;
		scheduleKey = key;
		scheduleLoaded = false;
		scheduleHasEntries = false;
		scheduleStarts = {};
		try {
			const res = await apiFetch<{ lessons?: Array<{ lessonId: number; start: string }> }>(
				'/api/logika/schedule?groupId=' + groupId + '&courseId=' + courseId
			);
			const map: Record<string, number> = {};
			for (const entry of res.lessons ?? []) {
				const ts = Date.parse(entry.start);
				if (Number.isFinite(ts)) map[String(entry.lessonId)] = ts;
			}
			scheduleStarts = map;
			scheduleHasEntries = Object.keys(map).length > 0;
		} catch {
			scheduleStarts = {};
			scheduleHasEntries = false;
		} finally {
			scheduleLoaded = true;
		}
	}

	function startDebugPolling() {
		if (debugTimer) clearInterval(debugTimer);
		debugInfo = roomHandle?.getDebugInfo() ?? null;
		debugTimer = setInterval(() => {
			debugInfo = roomHandle?.getDebugInfo() ?? null;
		}, 250);
	}

	function stopDebugPolling() {
		if (debugTimer) {
			clearInterval(debugTimer);
			debugTimer = null;
		}
	}

	onMount(() => {
		if (!mountEl) return;
		entered = !entryMode;
		debugOverrides = readDebugOverrides();
		debugShadows = readShadowsSetting();
		const onGameUpdated = () => void refreshGameState();
		if (!entryMode) window.addEventListener('logika-lab:game-updated', onGameUpdated);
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
				onOpenExit: () => {
					exitConfirm = true;
					exitBusy = false;
					void tick().then(() => cancelExitBtn?.focus({ preventScroll: true }));
				},
				onPlantClick: () => {
					plantAlert = true;
					void tick().then(() => plantAlertBtn?.focus({ preventScroll: true }));
				},
				onHoverPcChange: (hit) => {
					hoveredPc = hit;
				},
				onHoverOpenChange: (hit) => {
					hoveredOpen = hit;
				},
				onPcClick: (payload) => {
					pcModal = {
						moduleId: payload.moduleId,
						moduleIndex: payload.moduleIndex,
						theme: themeForModule(payload.moduleIndex),
						hasNext: moduleList.some((m) => m.moduleIndex > payload.moduleIndex)
					};
					void tick().then(() => pcCloseBtn?.focus({ preventScroll: true }));
				}
			});
			roomHandle = handle;
			enterStartFn = handle.startEntry;
			closeModalFn = handle.closeModal;
			cleanup = handle.dispose;
			handle.syncModules(shelfSyncPayload(moduleList));
			handle.setShadows(debugShadows);
			shelfReady = true;
			if (user && !entryMode) void refreshGameState();
			if (entering) enterStartFn?.();
		} catch (error) {
			console.error('[room3d]', error);
			webglError = true;
		}
		return () => {
			stopDebugPolling();
			window.removeEventListener('logika-lab:game-updated', onGameUpdated);
			cleanup?.();
			cleanup = null;
			enterStartFn = null;
			closeModalFn = null;
			roomHandle = null;
			shelfReady = false;
		};
	});

	$effect(() => {
		if (entering) enterStartFn?.();
	});

	$effect(() => {
		const payload = shelfSyncPayload(moduleList);
		if (shelfReady) roomHandle?.syncModules(payload);
	});

	$effect(() => {
		if (course && selectedGroupId) void loadSchedule(course.id, selectedGroupId);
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

	function closePlantAlert() {
		if (!plantAlert) return;
		plantAlert = false;
		closeModalFn?.();
	}

	function closePcModal() {
		if (!pcModal) return;
		pcModal = null;
		closeModalFn?.();
	}

	function openPcFromDebug(mod: ShelfModuleData) {
		if (!debugOpen) return;
		debugOpen = false;
		stopDebugPolling();
		pcModal = {
			moduleId: mod.moduleId,
			moduleIndex: mod.moduleIndex,
			theme: mod.theme,
			hasNext: moduleList.some((m) => m.moduleIndex > mod.moduleIndex)
		};
		void tick().then(() => pcCloseBtn?.focus({ preventScroll: true }));
	}

	function openDebug() {
		if (!entered || webglError || exitConfirm || plantAlert || pcModal) return;
		debugOpen = true;
		roomHandle?.openModalForUi();
		startDebugPolling();
		void tick().then(() => debugCloseBtn?.focus({ preventScroll: true }));
	}

	function closeDebug() {
		if (!debugOpen) return;
		debugOpen = false;
		stopDebugPolling();
		closeModalFn?.();
	}

	function teleportDebug(target: 'chair' | 'door' | 'center') {
		debugOpen = false;
		stopDebugPolling();
		roomHandle?.teleport(target);
		closeModalFn?.();
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.code === 'F2' || event.code === 'Backquote') {
			if (!entered || webglError) return;
			event.preventDefault();
			if (debugOpen) closeDebug();
			else openDebug();
			return;
		}
		if (event.key !== 'Escape') return;
		if (debugOpen) {
			event.preventDefault();
			closeDebug();
			return;
		}
		if (pcModal) {
			event.preventDefault();
			closePcModal();
			return;
		}
		if (plantAlert) {
			event.preventDefault();
			closePlantAlert();
			return;
		}
		if (exitConfirm) {
			event.preventDefault();
			closeExitModal();
		}
	}


	function makeSkyTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 16;
		canvas.height = 512;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const grad = ctx.createLinearGradient(0, 0, 0, 512);
			grad.addColorStop(0, '#4ea7ef');
			grad.addColorStop(0.32, '#85ceff');
			grad.addColorStop(0.52, '#c2e9ff');
			grad.addColorStop(0.62, '#fff1d2');
			grad.addColorStop(0.78, '#ffe2b0');
			grad.addColorStop(1, '#f2ce98');
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, 16, 512);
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
			g.addColorStop(0, 'rgba(255,252,228,1)');
			g.addColorStop(0.2, 'rgba(255,240,180,0.78)');
			g.addColorStop(0.52, 'rgba(255,222,135,0.28)');
			g.addColorStop(1, 'rgba(255,215,120,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 256, 256);
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makeCloudTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 512;
		canvas.height = 256;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			for (const [px, py, r] of [
				[135, 150, 78],
				[215, 118, 98],
				[308, 126, 102],
				[390, 152, 80],
				[255, 172, 84],
				[340, 178, 70],
				[90, 174, 48],
				[432, 182, 44]
			]) {
				const g = ctx.createRadialGradient(px, py, 4, px, py, r);
				g.addColorStop(0, 'rgba(255,255,255,0.96)');
				g.addColorStop(0.55, 'rgba(255,251,244,0.62)');
				g.addColorStop(1, 'rgba(255,248,236,0)');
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
			ctx.fillStyle = '#e6bf93';
			ctx.fillRect(0, 0, 1024, 1024);
			const planks = 9;
			const rowH = 1024 / planks;
			const tones = ['#e8c398', '#e3b98c', '#eccb9f', '#e0b385', '#e9c69b'];
			for (let row = 0; row < planks; row++) {
				const y = row * rowH;
				const offset = (row % 2) * 300;
				ctx.fillStyle = tones[row % tones.length];
				ctx.fillRect(0, y, 1024, rowH);
				ctx.globalAlpha = 0.12;
				ctx.strokeStyle = '#b98458';
				ctx.lineWidth = 3;
				for (let k = 0; k < 4; k++) {
					ctx.beginPath();
					const gy = y + 18 + k * (rowH / 4.4);
					ctx.moveTo(0, gy);
					ctx.bezierCurveTo(260, gy - 8, 620, gy + 10, 1024, gy - 2);
					ctx.stroke();
				}
				ctx.globalAlpha = 1;
				ctx.fillStyle = 'rgba(156, 108, 70, 0.55)';
				ctx.fillRect(0, y, 1024, 4);
				for (let x = offset; x < 1024; x += 620) {
					ctx.fillRect(x, y, 4, rowH);
				}
				ctx.fillStyle = 'rgba(255, 245, 225, 0.16)';
				ctx.fillRect(0, y + 6, 1024, 7);
			}
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = THREE.RepeatWrapping;
		tex.wrapT = THREE.RepeatWrapping;
		tex.anisotropy = 4;
		return tex;
	}

	function makeTileTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 512;
		canvas.height = 512;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			ctx.fillStyle = '#d3c3df';
			ctx.fillRect(0, 0, 512, 512);
			const n = 4;
			const s = 512 / n;
			for (let i = 0; i < n; i++) {
				for (let j = 0; j < n; j++) {
					ctx.fillStyle = (i + j) % 2 === 0 ? '#dfd2e8' : '#c8b5d6';
					ctx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
					ctx.fillStyle = 'rgba(255,255,255,0.14)';
					ctx.fillRect(i * s + 6, j * s + 6, s - 12, 5);
				}
			}
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = THREE.RepeatWrapping;
		tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(2, 2);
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
			g.addColorStop(0, 'rgba(255,245,214,0.95)');
			g.addColorStop(0.45, 'rgba(255,232,175,0.45)');
			g.addColorStop(1, 'rgba(255,232,175,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, 64, 64);
		}
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}

	function makePlaqueTexture(): THREE.CanvasTexture {
		const canvas = document.createElement('canvas');
		canvas.width = 512;
		canvas.height = 256;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const r = 46;
			ctx.beginPath();
			ctx.moveTo(18 + r, 18);
			ctx.lineTo(494 - r, 18);
			ctx.quadraticCurveTo(494, 18, 494, 18 + r);
			ctx.lineTo(494, 238 - r);
			ctx.quadraticCurveTo(494, 238, 494 - r, 238);
			ctx.lineTo(18 + r, 238);
			ctx.quadraticCurveTo(18, 238, 18, 238 - r);
			ctx.lineTo(18, 18 + r);
			ctx.quadraticCurveTo(18, 18, 18 + r, 18);
			ctx.closePath();
			ctx.fillStyle = '#fff1d6';
			ctx.fill();
			ctx.lineWidth = 14;
			ctx.strokeStyle = '#c98d61';
			ctx.stroke();
			ctx.fillStyle = '#5a3824';
			ctx.font = '800 82px Inter, Arial, sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText('Logika Lab', 256, 112);
			ctx.fillStyle = '#a2674a';
			ctx.font = '700 30px Inter, Arial, sans-serif';
			ctx.fillText('3D ROOM', 256, 186);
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
			onNearChange?: (near: NearKind | null) => void;
			onSeatedChange?: (seated: boolean) => void;
			onOpenExit?: () => void;
			onPlantClick?: () => void;
			onPcClick?: (hit: { moduleId: number; moduleIndex: number }) => void;
			onHoverPcChange?: (hit: { moduleId: number; moduleIndex: number } | null) => void;
			onHoverOpenChange?: (hit: HoveredOpenBox | null) => void;
		}
	): {
		startEntry: () => void;
		dispose: () => void;
		closeModal: () => void;
		openModalForUi: () => void;
		syncModules: (modules: ShelfModuleSync[]) => void;
		teleport: (target: 'chair' | 'door' | 'center') => void;
		setShadows: (enabled: boolean) => void;
		getDebugInfo: () => DebugInfo;
	} {
		const entryMode = opts.entryMode;

		// ----- Розміри маленької кімнати за планом -----
		const ROOM_W = 5.2;
		const ROOM_D = 3.4;
		const ROOM_H = 2.65;
		const halfW = ROOM_W / 2;
		const halfD = ROOM_D / 2;
		const WIN = { z: -0.55, w: 1.78, bottom: 0.98, top: 2.34 };
		const DOOR = { z: 0.78, w: 0.94, h: 2.05, zMin: 0.31, zMax: 1.25, openAngle: 1.38 };
		const GAME = { x: 1.9, z: 1.02, yaw: 1.1, pitch: -0.06, fov: 64, eye: 1.46 };
		const LOGIN = { x: 4.02, z: DOOR.z, yaw: Math.PI / 2, pitch: 0.015, fov: 54, eye: 1.42 };

		const scene = new THREE.Scene();
		scene.background = new THREE.Color(entryMode ? '#d7c5d6' : '#f1e4d5');

		const camera = new THREE.PerspectiveCamera(entryMode ? LOGIN.fov : GAME.fov, 1, 0.05, 60);
		camera.rotation.order = 'YXZ';

		const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
		let currentDpr = maxDpr;
		const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
		renderer.setPixelRatio(currentDpr);
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFShadowMap;
		renderer.shadowMap.autoUpdate = false;
		renderer.shadowMap.needsUpdate = true;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.03;
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.domElement.className = 'room3d-canvas';
		renderer.domElement.setAttribute('aria-label', '3D-кімната програміста');
		container.appendChild(renderer.domElement);

		const entryState = { started: false, done: false, startTime: 0 };
		let controlsEnabled = !entryMode;
		let yaw = entryMode ? LOGIN.yaw : GAME.yaw;
		let pitch = entryMode ? LOGIN.pitch : GAME.pitch;
		const startPose = entryMode ? LOGIN : GAME;
		camera.position.set(startPose.x, startPose.eye, startPose.z);
		const updateCamera = () => {
			camera.rotation.set(pitch, yaw, 0);
		};
		updateCamera();

		const size = () => {
			const w = container.clientWidth || window.innerWidth;
			const h = container.clientHeight || window.innerHeight;
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			renderer.setSize(w, h, false);
		};
		size();

		const skyTex = makeSkyTexture();
		const sunGlowTex = makeSunGlowTexture();
		const cloudTex = makeCloudTexture();
		const floorTex = makeFloorTexture();
		const tileTex = makeTileTexture();
		const dustTex = makeDustTexture();
		const plaqueTex = makePlaqueTexture();
		const textures: THREE.Texture[] = [skyTex, sunGlowTex, cloudTex, floorTex, tileTex, dustTex, plaqueTex];

		// ----- Матеріали: тепла іграшкова палітра за кольорами плану -----
		const wallMat = new THREE.MeshStandardMaterial({ color: '#fbe7d3', roughness: 0.95, metalness: 0 });
		const wallWarmMat = new THREE.MeshStandardMaterial({ color: '#f5dbc2', roughness: 0.95, metalness: 0 });
		const facadeMat = new THREE.MeshStandardMaterial({ color: '#e8bfa4', roughness: 0.95, metalness: 0 });
		const ceilingMat = new THREE.MeshStandardMaterial({ color: '#fff6ea', roughness: 0.96, metalness: 0 });
		const hallCeilMat = new THREE.MeshStandardMaterial({ color: '#ecdfd4', roughness: 0.96, metalness: 0 });
		const floorSlabMat = new THREE.MeshStandardMaterial({ color: '#d3a578', roughness: 0.9 });
		const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: '#ffffff', roughness: 0.82, metalness: 0 });
		const hallFloorMat = new THREE.MeshStandardMaterial({ map: tileTex, color: '#ffffff', roughness: 0.85, metalness: 0 });
		const woodMat = new THREE.MeshStandardMaterial({ color: '#dda571', roughness: 0.68, metalness: 0 });
		const woodLightMat = new THREE.MeshStandardMaterial({ color: '#edbd8d', roughness: 0.7, metalness: 0 });
		const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#b57b51', roughness: 0.74, metalness: 0 });
		const walnutMat = new THREE.MeshStandardMaterial({ color: '#9c6a47', roughness: 0.74, metalness: 0 });
		const frameMat = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.6, metalness: 0 });
		const curtainMat = new THREE.MeshStandardMaterial({ color: '#f8c9ab', roughness: 0.96, metalness: 0 });
		const curtainFoldMat = new THREE.MeshStandardMaterial({ color: '#ffdfc8', roughness: 0.96 });
		const rugMat = new THREE.MeshStandardMaterial({ color: '#b7e7d9', roughness: 0.98, metalness: 0 });
		const rugTrimMat = new THREE.MeshStandardMaterial({ color: '#fff0d9', roughness: 0.98, metalness: 0 });
		const wardrobeMat = new THREE.MeshStandardMaterial({ color: '#e7a391', roughness: 0.82, metalness: 0 });
		const wardrobePanelMat = new THREE.MeshStandardMaterial({ color: '#f1b5a3', roughness: 0.82, metalness: 0 });
		const wardrobeInsetMat = new THREE.MeshStandardMaterial({ color: '#f7c7b7', roughness: 0.84, metalness: 0 });
		const wardrobeTrimMat = new THREE.MeshStandardMaterial({ color: '#f5c3b2', roughness: 0.78, metalness: 0 });
		const blanketMat = new THREE.MeshStandardMaterial({ color: '#b4e1ce', roughness: 0.96, metalness: 0 });
		const blanketFoldMat = new THREE.MeshStandardMaterial({ color: '#f5d98d', roughness: 0.96, metalness: 0 });
		const pillowMat = new THREE.MeshStandardMaterial({ color: '#fff7ea', roughness: 0.98, metalness: 0 });
		const sheetMat = new THREE.MeshStandardMaterial({ color: '#fff1de', roughness: 0.96, metalness: 0 });
		const chairMat = new THREE.MeshStandardMaterial({ color: '#b8b2cd', roughness: 0.86, metalness: 0 });
		const chairCushionMat = new THREE.MeshStandardMaterial({ color: '#d8d3e7', roughness: 0.92, metalness: 0 });
		const nightstandMat = new THREE.MeshStandardMaterial({ color: '#b98058', roughness: 0.76, metalness: 0 });
		const nightstandDrawerMat = new THREE.MeshStandardMaterial({ color: '#d19b70', roughness: 0.76, metalness: 0 });
		const doorMat = new THREE.MeshStandardMaterial({ color: '#f3cf7e', roughness: 0.7, metalness: 0 });
		const doorPanelMat = new THREE.MeshStandardMaterial({ color: '#f8dc99', roughness: 0.72, metalness: 0 });
		const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#fff4df', roughness: 0.62, metalness: 0 });
		const knobMat = new THREE.MeshStandardMaterial({ color: '#ffcf66', roughness: 0.36, metalness: 0.18 });
		const clockRimMat = new THREE.MeshStandardMaterial({ color: '#8fcbb5', roughness: 0.55, metalness: 0 });
		const darkMat = new THREE.MeshStandardMaterial({ color: '#5a3824', roughness: 0.8 });
		const glassMat = new THREE.MeshPhysicalMaterial({
			color: '#d8f1ff',
			transparent: true,
			opacity: 0.18,
			roughness: 0.06,
			metalness: 0,
			depthWrite: false
		});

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

		// ----- Оболонка кімнати (прості BoxGeometry, щоб не було щілин і просвітів світла) -----
		addSolid(ROOM_W + 0.3, 0.16, ROOM_D + 0.3, floorSlabMat, 0, -0.08, 0).castShadow = false;
		const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W + 0.02, ROOM_D + 0.02), floorMat);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = 0.003;
		floor.receiveShadow = true;
		scene.add(floor);

		addSolid(ROOM_W + 0.3, 0.14, ROOM_D + 0.3, ceilingMat, 0, ROOM_H + 0.07, 0);

		addSolid(ROOM_W + 0.3, ROOM_H + 0.04, 0.14, wallMat, 0, ROOM_H / 2, -halfD - 0.07);
		addSolid(ROOM_W + 0.3, ROOM_H + 0.04, 0.14, wallMat, 0, ROOM_H / 2, halfD + 0.07);

		// Ліва стіна з вікном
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

		// Права стіна з дверним прорізом
		const rightX = halfW + 0.07;
		const rightBackLen = DOOR.zMin + halfD;
		addSolid(0.14, ROOM_H, rightBackLen, wallMat, rightX, ROOM_H / 2, -halfD + rightBackLen / 2);
		const rightFrontLen = halfD - DOOR.zMax;
		addSolid(0.14, ROOM_H, rightFrontLen, wallMat, rightX, ROOM_H / 2, DOOR.zMax + rightFrontLen / 2);
		const doorLintelH = ROOM_H - DOOR.h;
		addSolid(0.14, doorLintelH, DOOR.w + 0.02, wallMat, rightX, DOOR.h + doorLintelH / 2, DOOR.z);

		// Зовнішній фасад і коридор перед дверима
		const facadeX = 2.8;
		const facadeZBack = -2.6;
		const facadeZFront = 4.15;
		const facadeBackLen = DOOR.zMin - facadeZBack;
		addSolid(0.12, ROOM_H, facadeBackLen, facadeMat, facadeX, ROOM_H / 2, facadeZBack + facadeBackLen / 2);
		const facadeFrontLen = facadeZFront - DOOR.zMax;
		addSolid(0.12, ROOM_H, facadeFrontLen, facadeMat, facadeX, ROOM_H / 2, DOOR.zMax + facadeFrontLen / 2);
		addSolid(0.12, doorLintelH, DOOR.w + 0.02, facadeMat, facadeX, DOOR.h + doorLintelH / 2, DOOR.z);

		const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.16, 7.2), hallFloorMat);
		hallFloor.position.set(4.87, -0.078, 0.725);
		hallFloor.receiveShadow = true;
		hallFloor.castShadow = false;
		scene.add(hallFloor);
		addSolid(4.26, 0.14, 7.2, hallCeilMat, 4.87, ROOM_H + 0.07, 0.725);
		addSolid(4.26, ROOM_H, 0.14, facadeMat, 4.87, ROOM_H / 2, -2.8);
		addSolid(4.26, ROOM_H, 0.14, facadeMat, 4.87, ROOM_H / 2, 4.25);

		// Плінтуси фасаду
		addRounded(0.035, 0.14, facadeBackLen, frameMat, 2.875, 0.07, facadeZBack + facadeBackLen / 2, 0.02);
		addRounded(0.035, 0.14, facadeFrontLen, frameMat, 2.875, 0.07, DOOR.zMax + facadeFrontLen / 2, 0.02);

		// Стельовий карниз — закриває стики стін зі стелею
		addRounded(ROOM_W, 0.075, 0.065, frameMat, 0, ROOM_H - 0.0375, -halfD + 0.0325, 0.025);
		addRounded(ROOM_W, 0.075, 0.065, frameMat, 0, ROOM_H - 0.0375, halfD - 0.0325, 0.025);
		addRounded(0.065, 0.075, ROOM_D, frameMat, -halfW + 0.0325, ROOM_H - 0.0375, 0, 0.025);
		addRounded(0.065, 0.075, ROOM_D, frameMat, halfW - 0.0325, ROOM_H - 0.0375, 0, 0.025);

		// Плінтуси кімнати
		addRounded(ROOM_W, 0.13, 0.045, frameMat, 0, 0.065, -halfD + 0.03, 0.02);
		addRounded(ROOM_W, 0.13, 0.045, frameMat, 0, 0.065, halfD - 0.03, 0.02);
		addRounded(0.045, 0.13, ROOM_D, frameMat, -halfW + 0.03, 0.065, 0, 0.02);
		addRounded(0.045, 0.13, rightBackLen, frameMat, halfW - 0.03, 0.065, -halfD + rightBackLen / 2, 0.02);
		addRounded(0.045, 0.13, rightFrontLen, frameMat, halfW - 0.03, 0.065, DOOR.zMax + rightFrontLen / 2, 0.02);

		// Поріг дверей
		addRounded(0.22, 0.035, DOOR.w, woodDarkMat, 2.68, 0.018, DOOR.z, 0.015);

		// Вікно
		const winFrameX = -halfW;
		const frameT = 0.11;
		addRounded(0.18, frameT, WIN.w + frameT, frameMat, winFrameX, WIN.top + frameT / 2, WIN.z, 0.04);
		addRounded(0.18, frameT, WIN.w + frameT, frameMat, winFrameX, WIN.bottom - frameT / 2, WIN.z, 0.04);
		addRounded(0.18, winH + frameT, frameT, frameMat, winFrameX, winY, WIN.z - WIN.w / 2 - frameT / 2, 0.04);
		addRounded(0.18, winH + frameT, frameT, frameMat, winFrameX, winY, WIN.z + WIN.w / 2 + frameT / 2, 0.04);
		addRounded(0.15, winH, 0.075, frameMat, winFrameX, winY, WIN.z, 0.03);
		addRounded(0.15, 0.075, WIN.w, frameMat, winFrameX, winY, WIN.z, 0.03);
		addRounded(0.32, 0.1, WIN.w + 0.38, frameMat, -halfW + 0.1, WIN.bottom - 0.05, WIN.z, 0.045);

		// Карниз і фіранки
		const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, WIN.w + 0.95, 12), woodDarkMat);
		rod.rotation.x = Math.PI / 2;
		rod.position.set(-halfW + 0.13, WIN.top + 0.23, WIN.z);
		rod.castShadow = true;
		scene.add(rod);
		for (const side of [-1, 1]) {
			const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), woodMat);
			cap.position.set(-halfW + 0.13, WIN.top + 0.23, WIN.z + side * (WIN.w / 2 + 0.48));
			cap.castShadow = true;
			scene.add(cap);
			addRounded(0.07, 1.3, 0.28, curtainMat, -halfW + 0.09, WIN.top - 0.42, WIN.z + side * (WIN.w / 2 + 0.17), 0.06);
			addRounded(0.04, 1.26, 0.14, curtainFoldMat, -halfW + 0.15, WIN.top - 0.44, WIN.z + side * (WIN.w / 2 + 0.17), 0.045);
		}

		// Скло і краєвид
		const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w - 0.04, winH - 0.04), glassMat);
		glass.rotation.y = Math.PI / 2;
		glass.position.set(-halfW - 0.055, winY, WIN.z);
		glass.castShadow = false;
		glass.receiveShadow = false;
		scene.add(glass);

		// ----- Пейзаж за вікном: небо-купол + об'ємні пагорби, дерева, сонце, хмари -----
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
		skyDome.position.set(-1.6, 1.0, WIN.z);
		skyDome.renderOrder = -100;
		scene.add(skyDome);

		const outsideGeo = new THREE.SphereGeometry(1, 18, 12);
		const makeOutsideMat = (color: string, emissiveIntensity = 0.2) =>
			new THREE.MeshStandardMaterial({
				color,
				roughness: 0.96,
				metalness: 0,
				emissive: new THREE.Color(color),
				emissiveIntensity
			});
		const addHill = (mat: THREE.Material, x: number, y: number, z: number, r: number, sy: number, sz: number) => {
			const hill = new THREE.Mesh(outsideGeo, mat);
			hill.position.set(x, y, z);
			hill.scale.set(r, r * sy, r * sz);
			hill.castShadow = false;
			hill.receiveShadow = false;
			scene.add(hill);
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
		outsideGround.position.set(-10, -0.55, 0);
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
		const treeLeafMats = [makeOutsideMat('#6fbc88', 0.2), makeOutsideMat('#80ca96', 0.2), makeOutsideMat('#5fae7c', 0.18)];
		const addOutsideTree = (x: number, baseY: number, z: number, scale: number) => {
			const tree = new THREE.Group();
			tree.position.set(x, baseY, z);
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
		};
		addOutsideTree(-4.65, 0.58, 1.15, 1.0);
		addOutsideTree(-5.55, 0.72, -1.55, 1.15);
		addOutsideTree(-6.9, 0.78, 1.75, 1.0);
		addOutsideTree(-4.95, 0.6, -2.25, 0.85);

		const sunPosition = new THREE.Vector3(-15, 6.4, 2.2);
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
			sp.position.set(x, y, z);
			sp.scale.set(w, h, 1);
			scene.add(sp);
		};
		addCloud(-15.5, 7.3, -3.4, 6.2, 3.0, 0.9);
		addCloud(-13.8, 6.1, 4.6, 5.2, 2.5, 0.8);
		addCloud(-9.8, 5.1, -1.7, 4.2, 2.0, 0.78);
		addCloud(-11.2, 5.7, 1.9, 4.6, 2.2, 0.8);
		addCloud(-16.5, 5.2, 1.0, 4.8, 2.3, 0.7);

		// Килим у центрі кімнати
		const rug = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.024, 56), rugMat);
		rug.position.set(0.25, 0.015, -0.05);
		rug.receiveShadow = true;
		rug.castShadow = false;
		scene.add(rug);
		const rugRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.8, 56), rugTrimMat);
		rugRing.rotation.x = -Math.PI / 2;
		rugRing.position.set(0.25, 0.029, -0.05);
		rugRing.receiveShadow = true;
		scene.add(rugRing);

		// ----- Стіл біля вікна (лівий верхній кут) -----
		const deskX = -1.64;
		const deskZ = -1.33;
		const deskW = 1.85;
		const deskD = 0.7;
		const deskTopY = 0.8;
		const desk = new THREE.Group();
		desk.position.set(deskX, 0, deskZ);
		scene.add(desk);
		addRounded(deskW, 0.09, deskD, woodMat, 0, deskTopY, 0, 0.075, 4, desk);
		addRounded(deskW * 0.94, 0.035, deskD * 0.9, woodLightMat, 0, deskTopY - 0.06, 0, 0.025, 2, desk);
		const deskLegH = deskTopY - 0.075;
		const deskLegGeo = new THREE.CylinderGeometry(0.05, 0.065, deskLegH, 16);
		for (const [lx, lz] of [
			[-deskW / 2 + 0.16, -deskD / 2 + 0.13],
			[deskW / 2 - 0.16, -deskD / 2 + 0.13],
			[-deskW / 2 + 0.16, deskD / 2 - 0.13],
			[deskW / 2 - 0.16, deskD / 2 - 0.13]
		]) {
			const leg = new THREE.Mesh(deskLegGeo, woodDarkMat);
			leg.position.set(lx, deskLegH / 2, lz);
			leg.castShadow = true;
			leg.receiveShadow = true;
			desk.add(leg);
			const foot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 10), woodDarkMat);
			foot.scale.y = 0.42;
			foot.position.set(lx, 0.022, lz);
			desk.add(foot);
		}
		addRounded(deskW - 0.38, 0.115, 0.055, woodDarkMat, 0, deskTopY - 0.14, deskD / 2 - 0.15, 0.026, 2, desk);
		addRounded(deskW - 0.38, 0.115, 0.055, woodDarkMat, 0, deskTopY - 0.14, -deskD / 2 + 0.15, 0.026, 2, desk);
		addRounded(0.055, 0.115, deskD - 0.38, woodDarkMat, -deskW / 2 + 0.17, deskTopY - 0.14, 0, 0.026, 2, desk);
		addRounded(0.055, 0.115, deskD - 0.38, woodDarkMat, deskW / 2 - 0.17, deskTopY - 0.14, 0, 0.026, 2, desk);
		addRounded(0.92, 0.145, 0.065, woodLightMat, 0, deskTopY - 0.165, deskD / 2 - 0.095, 0.035, 2, desk);
		const deskKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 12), knobMat);
		deskKnob.position.set(0, deskTopY - 0.165, deskD / 2 - 0.045);
		deskKnob.castShadow = true;
		desk.add(deskKnob);

		// ----- Стілець перед столом -----
		const chair = new THREE.Group();
		chair.position.set(-1.42, 0, -0.36);
		scene.add(chair);
		addRounded(0.52, 0.1, 0.52, chairMat, 0, 0.46, 0, 0.075, 3, chair);
		addRounded(0.43, 0.05, 0.43, chairCushionMat, 0, 0.525, 0, 0.04, 2, chair);
		const chairBack = addRounded(0.52, 0.58, 0.11, chairMat, 0, 0.86, 0.24, 0.07, 3, chair);
		chairBack.rotation.x = 0.1;
		const chairLegGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.41, 12);
		for (const [lx, lz] of [
			[-0.19, -0.19],
			[0.19, -0.19],
			[-0.19, 0.19],
			[0.19, 0.19]
		]) {
			const leg = new THREE.Mesh(chairLegGeo, woodDarkMat);
			leg.position.set(lx, 0.205, lz);
			leg.castShadow = true;
			chair.add(leg);
		}

		// ----- Відкрита шафа з поличками вздовж задньої стіни праворуч -----
		const wardrobe = new THREE.Group();
		wardrobe.position.set(0.95, 0, -1.38);
		scene.add(wardrobe);
		const wbW = 3.02;
		const wbD = 0.62;
		const wbBodyH = 2.18;
		const wbShelfYs = [0.18, 0.68, 1.18, 1.68];
		const wbBackMat = new THREE.MeshStandardMaterial({ color: '#f8eadb', roughness: 0.92, metalness: 0 });
		addRounded(wbW + 0.04, 0.1, wbD + 0.04, woodDarkMat, 0, 0.05, 0, 0.03, 2, wardrobe);
		addRounded(wbW - 0.06, 2.08, 0.045, wbBackMat, 0, 1.2, -wbD / 2 + 0.055, 0.018, 2, wardrobe);
		addRounded(0.075, wbBodyH, wbD, wardrobeMat, -(wbW / 2 - 0.04), 1.18, 0, 0.03, 3, wardrobe);
		addRounded(0.075, wbBodyH, wbD, wardrobeMat, wbW / 2 - 0.04, 1.18, 0, 0.03, 3, wardrobe);
		addRounded(wbW - 0.1, 0.08, wbD - 0.04, wardrobeMat, 0, 0.14, 0, 0.022, 2, wardrobe);
		for (const y of wbShelfYs.slice(1)) {
			addRounded(wbW - 0.1, 0.06, wbD - 0.05, woodLightMat, 0, y - 0.03, 0.012, 0.022, 2, wardrobe);
		}
		for (const x of [-0.475, 0.475]) {
			addRounded(0.05, 2.02, wbD - 0.09, wardrobeMat, x, 1.19, 0.012, 0.02, 2, wardrobe);
		}
		for (const y of wbShelfYs) {
			addRounded(wbW - 0.12, 0.024, 0.024, woodDarkMat, 0, y - 0.018, wbD / 2 - 0.026, 0.01, 2, wardrobe);
		}
		addRounded(wbW - 0.06, 0.06, wbD - 0.04, wardrobeMat, 0, 2.24, 0, 0.022, 2, wardrobe);
		addRounded(wbW + 0.08, 0.1, wbD + 0.07, wardrobeTrimMat, 0, 2.32, 0, 0.04, 3, wardrobe);

		// Полички для модулів: 3 колонки × 4 ряди (12 місць із запасом)
		const shelfContent = new THREE.Group();
		shelfContent.position.set(0.95, 0, -1.38);
		scene.add(shelfContent);
		const WB_SLOT_Z = 0.03;
		const WB_COLS = [-0.97, 0, 0.97];
		const WB_ROW_ORDER = [1.18, 0.68, 1.68, 0.18];
		const WB_SLOTS: Array<{ x: number; y: number; z: number }> = [];
		for (const rowY of WB_ROW_ORDER) {
			for (const colX of WB_COLS) WB_SLOTS.push({ x: colX, y: rowY, z: WB_SLOT_Z });
		}
		const BOX_COLORS = ['#d8b18a', '#cbb6df', '#b5d6e7', '#eccb9f', '#e8b3ae', '#b8dfcf', '#c2c7e7'];
		const shelfLabelTextures: THREE.Texture[] = [];
		const moduleVisuals = new Map<
			number,
			{ locked: THREE.Group; open: THREE.Group; built: THREE.Group; moduleIndex: number; moduleId: number }
		>();
		type BuiltTarget = { moduleId: number; moduleIndex: number; root: THREE.Group; haloMat: THREE.MeshBasicMaterial };
		type OpenTarget = {
			moduleId: number;
			moduleIndex: number;
			name: string;
			completedLessons: number;
			lessonCount: number;
			accent: string;
			root: THREE.Group;
			haloMat: THREE.MeshBasicMaterial;
		};
		const builtTargets: BuiltTarget[] = [];
		const openTargets: OpenTarget[] = [];
		let hoveredPcTarget: BuiltTarget | null = null;
		let hoveredOpenTarget: OpenTarget | null = null;
		let lastHoverPcId: number | null = null;
		let lastHoverOpenId: number | null = null;
		let nextHoverCheckAt = 0;
		const haloCanvas = document.createElement('canvas');
		haloCanvas.width = 128;
		haloCanvas.height = 128;
		const haloCtx = haloCanvas.getContext('2d');
		if (haloCtx) {
			const grad = haloCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
			grad.addColorStop(0, 'rgba(255,255,255,0.95)');
			grad.addColorStop(0.5, 'rgba(255,255,255,0.42)');
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			haloCtx.fillStyle = grad;
			haloCtx.fillRect(0, 0, 128, 128);
		}
		const haloTexture = new THREE.CanvasTexture(haloCanvas);
		haloTexture.colorSpace = THREE.SRGBColorSpace;
		textures.push(haloTexture);

		const makeShelfLabelTexture = (moduleName: string, accent: string): THREE.CanvasTexture => {
			const canvas = document.createElement('canvas');
			canvas.width = 512;
			canvas.height = 256;
			const ctx = canvas.getContext('2d');
			if (ctx) {
				const r = 40;
				ctx.beginPath();
				ctx.moveTo(12 + r, 12);
				ctx.lineTo(500 - r, 12);
				ctx.quadraticCurveTo(500, 12, 500, 12 + r);
				ctx.lineTo(500, 244 - r);
				ctx.quadraticCurveTo(500, 244, 500 - r, 244);
				ctx.lineTo(12 + r, 244);
				ctx.quadraticCurveTo(12, 244, 12, 244 - r);
				ctx.lineTo(12, 12 + r);
				ctx.quadraticCurveTo(12, 12, 12 + r, 12);
				ctx.closePath();
				ctx.fillStyle = '#fff6e6';
				ctx.fill();
				ctx.lineWidth = 10;
				ctx.strokeStyle = accent;
				ctx.stroke();
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				const clean = moduleName.replace(/\s+/g, ' ').trim();
				const codeMatch = clean.match(/^(М\d+)\s*(.*)$/i);
				const code = codeMatch ? codeMatch[1] : '';
				const title = codeMatch ? codeMatch[2] : clean;
				const wrap = (text: string, maxWidth: number): string[] => {
					const words = text.split(' ').filter(Boolean);
					const out: string[] = [];
					let line = '';
					for (const word of words) {
						const next = line ? line + ' ' + word : word;
						if (ctx.measureText(next).width > maxWidth && line) {
							out.push(line);
							line = word;
						} else {
							line = next;
						}
					}
					if (line) out.push(line);
					return out.slice(0, 3);
				};
				if (code) {
					ctx.fillStyle = '#523321';
					ctx.font = '800 60px Inter, Arial, sans-serif';
					ctx.fillText(code, 256, 62);
					ctx.font = '700 36px Inter, Arial, sans-serif';
					ctx.fillStyle = '#7a5a48';
					const lines = wrap(title, 448);
					const startY = lines.length <= 1 ? 160 : lines.length === 2 ? 132 : 118;
					const lineH = 42;
					lines.forEach((line, i) => ctx.fillText(line, 256, startY + i * lineH));
				} else {
					ctx.font = '700 44px Inter, Arial, sans-serif';
					ctx.fillStyle = '#523321';
					const lines = wrap(clean, 450);
					const startY = lines.length <= 1 ? 128 : lines.length === 2 ? 100 : 82;
					const lineH = 46;
					lines.forEach((line, i) => ctx.fillText(line, 256, startY + i * lineH));
				}
			}
			const tex = new THREE.CanvasTexture(canvas);
			tex.colorSpace = THREE.SRGBColorSpace;
			tex.anisotropy = 4;
			shelfLabelTextures.push(tex);
			return tex;
		};

		const shelfMesh = (parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
			mesh.position.set(x, y, z);
			mesh.rotation.set(rx, ry, rz);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			parent.add(mesh);
			return mesh;
		};
		const shelfBox = (w: number, h: number, d: number, mat: THREE.Material, radius = 0.025, seg = 3) =>
			new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), mat);

		const buildLockedBox = (module: ShelfModuleSync, labelTex: THREE.Texture): THREE.Group => {
			const g = new THREE.Group();
			const baseHex = BOX_COLORS[module.moduleIndex % BOX_COLORS.length];
			const baseColor = new THREE.Color(baseHex);
			const lidColor = baseColor.clone().lerp(new THREE.Color('#fff8ee'), 0.34);
			const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.86, metalness: 0 });
			const lidMat = new THREE.MeshStandardMaterial({ color: lidColor, roughness: 0.82, metalness: 0 });
			const ribbonMat = new THREE.MeshStandardMaterial({ color: module.theme.accent, roughness: 0.7, metalness: 0 });
			const lockMat = new THREE.MeshStandardMaterial({ color: '#ffcf66', roughness: 0.34, metalness: 0.18 });
			shelfMesh(g, shelfBox(0.42, 0.28, 0.34, bodyMat, 0.04, 4), 0, 0.14, 0);
			shelfMesh(g, shelfBox(0.45, 0.052, 0.37, lidMat, 0.026, 3), 0, 0.304, 0);
			shelfMesh(g, shelfBox(0.055, 0.336, 0.352, ribbonMat, 0.015, 2), -0.135, 0.168, 0);
			const label = new THREE.Mesh(
				new THREE.PlaneGeometry(0.26, 0.13),
				new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, toneMapped: false })
			);
			shelfMesh(g, label, 0.045, 0.108, 0.1715);
			const lockBody = shelfMesh(g, shelfBox(0.076, 0.062, 0.024, lockMat, 0.012, 3), 0.045, 0.232, 0.176);
			lockBody.castShadow = true;
			const shackle = shelfMesh(g, new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 8, 16, Math.PI), lockMat), 0.045, 0.265, 0.176);
			shackle.castShadow = true;
			shelfMesh(g, new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.028, 8), new THREE.MeshStandardMaterial({ color: '#7a5a32', roughness: 0.6 })), 0.045, 0.232, 0.188, Math.PI / 2);
			return g;
		};

		const makeOpenPart = (name: string, theme: ModuleTheme, idx: number): THREE.Group => {
			const g = new THREE.Group();
			const n = name.toLowerCase();
			const dark = new THREE.MeshStandardMaterial({ color: '#4b4a5d', roughness: 0.6 });
			const light = new THREE.MeshStandardMaterial({ color: '#f6ead8', roughness: 0.75 });
			const green = new THREE.MeshStandardMaterial({ color: '#6fbf8b', roughness: 0.7 });
			const gold = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.4, metalness: 0.15 });
			const accent = new THREE.MeshStandardMaterial({
				color: theme.accent,
				emissive: theme.accent,
				emissiveIntensity: 0.35,
				roughness: 0.5
			});
			if (/клавіатур/.test(n)) {
				shelfMesh(g, shelfBox(0.2, 0.02, 0.095, light, 0.018, 3), 0, 0, 0);
				for (let i = 0; i < 3; i++) shelfMesh(g, new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.006, 0.011), dark), 0, 0.013, -0.025 + i * 0.025);
			} else if (/екран|монітор|голограм/.test(n)) {
				shelfMesh(g, shelfBox(0.19, 0.03, 0.13, dark, 0.02, 3), 0, 0, 0);
				shelfMesh(g, shelfBox(0.16, 0.014, 0.1, accent, 0.012, 2), 0, 0.022, 0);
			} else if (/миша|геймпад|стилус/.test(n)) {
				const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), light);
				m.scale.set(0.8, 0.45, 1.2);
				shelfMesh(g, m, 0, 0.015, 0);
				shelfMesh(g, new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.05), dark), 0, 0.038, -0.01);
			} else if (/кулер/.test(n)) {
				const fan = shelfMesh(g, new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 18), dark), 0, 0.015, 0);
				fan.rotation.x = 0.35;
				const hub = shelfMesh(g, new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.036, 14), accent), 0, 0.018, 0);
				hub.rotation.x = 0.35;
			} else if (/живлен|бж|батаре|енерго/.test(n)) {
				shelfMesh(g, shelfBox(0.14, 0.055, 0.09, dark, 0.02, 3), 0, 0.03, 0);
				shelfMesh(g, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 14), accent), 0, 0.063, 0.015);
			} else if (/кабел/.test(n)) {
				const cable = shelfMesh(g, new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20, Math.PI * 1.3), accent), 0, 0.02, 0);
				cable.rotation.x = Math.PI / 2;
			} else if (/rgb/.test(n)) {
				shelfMesh(g, shelfBox(0.16, 0.035, 0.045, dark, 0.016, 2), 0, 0.018, 0);
				shelfMesh(g, shelfBox(0.135, 0.012, 0.02, accent, 0.006, 2), 0, 0.04, 0);
			} else if (/ram|пам|gpu|відео/.test(n)) {
				shelfMesh(g, shelfBox(0.17, 0.022, 0.075, idx % 2 === 0 ? green : dark, 0.014, 2), 0, 0.014, 0);
				shelfMesh(g, shelfBox(0.115, 0.012, 0.04, accent, 0.008, 2), 0.005, 0.03, 0);
				shelfMesh(g, shelfBox(0.15, 0.026, 0.02, gold, 0.008, 2), 0, 0.012, 0.052);
			} else if (/процесор|cpu|ядро/.test(n)) {
				shelfMesh(g, shelfBox(0.09, 0.024, 0.09, green, 0.014, 2), 0, 0.015, 0);
				shelfMesh(g, shelfBox(0.056, 0.018, 0.056, gold, 0.01, 2), 0, 0.032, 0);
			} else {
				shelfMesh(g, shelfBox(0.17, 0.028, 0.115, green, 0.018, 3), 0, 0.016, 0);
				shelfMesh(g, shelfBox(0.058, 0.02, 0.058, dark, 0.012, 2), -0.035, 0.038, 0.01);
				shelfMesh(g, shelfBox(0.04, 0.018, 0.04, gold, 0.01, 2), 0.045, 0.036, -0.02);
				shelfMesh(g, new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.012, 0.08), accent), 0.055, 0.034, 0.02);
			}
			return g;
		};

		const buildOpenBox = (module: ShelfModuleSync, labelTex: THREE.Texture): THREE.Group => {
			const g = new THREE.Group();
			const baseHex = BOX_COLORS[module.moduleIndex % BOX_COLORS.length];
			const baseColor = new THREE.Color(baseHex);
			const lidColor = baseColor.clone().lerp(new THREE.Color('#fff8ee'), 0.34);
			const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.86, metalness: 0 });
			const lidMat = new THREE.MeshStandardMaterial({ color: lidColor, roughness: 0.82, metalness: 0 });
			shelfMesh(g, shelfBox(0.42, 0.12, 0.34, bodyMat, 0.035, 4), 0, 0.06, 0);
			const label = new THREE.Mesh(
				new THREE.PlaneGeometry(0.245, 0.1225),
				new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, toneMapped: false })
			);
			shelfMesh(g, label, 0, 0.06, 0.1715);
			const addFlap = (w: number, d: number, px: number, py: number, pz: number, lx: number, lz: number, rx: number, rz: number) => {
				const pivot = new THREE.Group();
				pivot.position.set(px, py, pz);
				pivot.rotation.set(rx, 0, rz);
				shelfMesh(pivot, shelfBox(w, 0.018, d, lidMat, 0.01, 2), lx, 0, lz);
				g.add(pivot);
			};
			addFlap(0.42, 0.115, 0, 0.12, 0.17, 0, 0.0575, 0.95, 0);
			addFlap(0.42, 0.105, 0, 0.12, -0.17, 0, -0.0525, -0.95, 0);
			addFlap(0.115, 0.34, -0.21, 0.12, 0, -0.0575, 0, 0, 0.95);
			addFlap(0.115, 0.34, 0.21, 0.12, 0, 0.0575, 0, 0, -0.95);
			const partNames = module.theme.parts.slice(0, 7);
			const parts = partNames.map((name, i) => makeOpenPart(name, module.theme, i));
			const spots = [
				{ x: -0.105, z: 0.02, y: 0.145, rx: 0.12, ry: 0.28, rz: 0.14 },
				{ x: 0.075, z: -0.025, y: 0.15, rx: -0.16, ry: -0.36, rz: -0.08 },
				{ x: -0.03, z: 0.085, y: 0.16, rx: 0.22, ry: 0.65, rz: 0.2 },
				{ x: 0.125, z: 0.06, y: 0.15, rx: 0.3, ry: 0.9, rz: -0.12 },
				{ x: -0.125, z: -0.08, y: 0.165, rx: -0.28, ry: -0.2, rz: 0.18 },
				{ x: 0.03, z: -0.09, y: 0.175, rx: -0.18, ry: 0.35, rz: 0.24 },
				{ x: 0.085, z: 0.02, y: 0.19, rx: 0.1, ry: -0.55, rz: -0.2 }
			];
			const shift = parts.length ? (module.moduleIndex * 2) % parts.length : 0;
			parts.forEach((partObj, i) => {
				const spot = spots[(i + shift) % spots.length];
				partObj.position.set(spot.x, spot.y + (((i * 3 + module.moduleIndex) % 3) * 0.012), spot.z);
				partObj.rotation.set(spot.rx + ((i + module.moduleIndex) % 3) * 0.12, spot.ry + module.moduleIndex * 0.35, spot.rz);
				g.add(partObj);
			});
			return g;
		};

		const syncModules = (modules: ShelfModuleSync[]) => {
			for (const child of [...shelfContent.children]) {
				shelfContent.remove(child);
				disposeObject3D(child);
			}
			for (const tex of shelfLabelTextures) tex.dispose();
			shelfLabelTextures.length = 0;
			moduleVisuals.clear();
			builtTargets.length = 0;
			openTargets.length = 0;
			hoveredPcTarget = null;
			hoveredOpenTarget = null;
			if (lastHoverPcId !== null) {
				lastHoverPcId = null;
				opts.onHoverPcChange?.(null);
			}
			if (lastHoverOpenId !== null) {
				lastHoverOpenId = null;
				opts.onHoverOpenChange?.(null);
			}
			modules.slice(0, WB_SLOTS.length).forEach((module, slotIndex) => {
				const slot = WB_SLOTS[slotIndex];
				const labelTex = makeShelfLabelTexture(module.name || 'Модуль ' + (module.moduleIndex + 1), module.theme.accent);
				const locked = buildLockedBox(module, labelTex);
				locked.position.set(slot.x, slot.y, slot.z);
				shelfContent.add(locked);
				const open = new THREE.Group();
				open.position.set(slot.x, slot.y, slot.z);
				const openHaloMat = new THREE.MeshBasicMaterial({
					map: haloTexture,
					color: module.theme.accent,
					transparent: true,
					opacity: 0,
					depthWrite: false,
					toneMapped: false
				});
				const openHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), openHaloMat);
				openHalo.position.set(0, 0.18, -0.075);
				openHalo.raycast = () => {};
				open.add(openHalo);
				open.add(buildOpenBox(module, labelTex));
				shelfContent.add(open);
				openTargets.push({
					moduleId: module.moduleId,
					moduleIndex: module.moduleIndex,
					name: module.name,
					completedLessons: module.completedLessons,
					lessonCount: module.lessonCount,
					accent: module.theme.accent,
					root: open,
					haloMat: openHaloMat
				});
				const built = new THREE.Group();
				built.position.set(slot.x, slot.y, slot.z);
				const haloMat = new THREE.MeshBasicMaterial({
					map: haloTexture,
					color: module.theme.accent,
					transparent: true,
					opacity: 0,
					depthWrite: false,
					toneMapped: false
				});
				const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.44), haloMat);
				halo.position.set(0, 0.19, -0.08);
				halo.raycast = () => {};
				built.add(halo);
				built.add(createPcModel(module.moduleIndex, module.theme));
				shelfContent.add(built);
				moduleVisuals.set(module.moduleId, { locked, open, built, moduleIndex: module.moduleIndex, moduleId: module.moduleId });
				builtTargets.push({ moduleId: module.moduleId, moduleIndex: module.moduleIndex, root: built, haloMat });
				locked.visible = module.state === 'locked';
				open.visible = module.state === 'open';
				built.visible = module.state === 'built';
			});
			renderer.shadowMap.needsUpdate = true;
		};

		// ----- Ліжко вздовж передньої стіни ліворуч -----
		const bed = new THREE.Group();
		bed.position.set(-1.42, 0, 1.21);
		scene.add(bed);
		addRounded(2.18, 0.22, 0.9, woodMat, 0, 0.22, 0, 0.08, 4, bed);
		addRounded(0.11, 0.78, 0.9, woodMat, -1.06, 0.5, 0, 0.05, 3, bed);
		addRounded(0.09, 0.44, 0.9, woodMat, 1.057, 0.32, 0, 0.045, 3, bed);
		addRounded(2.02, 0.2, 0.84, sheetMat, 0, 0.43, 0, 0.09, 4, bed);
		addRounded(1.4, 0.11, 0.89, blanketMat, 0.34, 0.54, 0, 0.06, 4, bed);
		addRounded(0.26, 0.115, 0.895, blanketFoldMat, 0.87, 0.548, 0, 0.05, 3, bed);
		addRounded(0.52, 0.14, 0.62, pillowMat, -0.72, 0.57, 0, 0.07, 3, bed);
		addRounded(0.26, 0.05, 0.84, sheetMat, -0.98, 0.53, 0, 0.025, 2, bed);

		// ----- Тумбочка біля ліжка -----
		const nightstand = new THREE.Group();
		nightstand.position.set(0.38, 0, 1.33);
		scene.add(nightstand);
		addRounded(0.58, 0.5, 0.6, nightstandMat, 0, 0.31, 0, 0.055, 4, nightstand);
		addRounded(0.64, 0.06, 0.66, woodLightMat, 0, 0.59, 0, 0.03, 3, nightstand);
		addRounded(0.42, 0.2, 0.045, nightstandDrawerMat, 0, 0.38, 0.3, 0.03, 2, nightstand);
		const nsKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), knobMat);
		nsKnob.position.set(0, 0.38, 0.345);
		nsKnob.castShadow = true;
		nightstand.add(nsKnob);
		for (const [fx, fz] of [
			[-0.23, -0.24],
			[0.23, -0.24],
			[-0.23, 0.24],
			[0.23, 0.24]
		]) {
			addRounded(0.08, 0.07, 0.08, woodDarkMat, fx, 0.035, fz, 0.02, 2, nightstand);
		}
		// Будильник на тумбочці
		const clock = new THREE.Group();
		clock.position.set(0.38, 0.725, 1.15);
		scene.add(clock);
		const clockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 24), frameMat);
		clockBody.rotation.x = Math.PI / 2;
		clockBody.castShadow = true;
		clock.add(clockBody);
		const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.022, 10, 28), clockRimMat);
		clockRim.position.z = -0.032;
		clockRim.castShadow = true;
		clock.add(clockRim);
		const clockHand1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.075, 0.012), darkMat);
		clockHand1.position.set(0, 0.03, -0.037);
		clock.add(clockHand1);
		const clockHand2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.012), darkMat);
		clockHand2.position.set(0.02, 0, -0.039);
		clock.add(clockHand2);

		// ----- Горщик із рослинкою на краю столу (клікабельний тест) -----
		const plantGroup = new THREE.Group();
		plantGroup.position.set(-2.3, 0.845, -1.4);
		scene.add(plantGroup);
		const potMat = new THREE.MeshStandardMaterial({ color: '#e39a77', roughness: 0.84, metalness: 0 });
		const potRimMat = new THREE.MeshStandardMaterial({ color: '#f0b092', roughness: 0.8, metalness: 0 });
		const soilMat = new THREE.MeshStandardMaterial({ color: '#6b4a3a', roughness: 0.96, metalness: 0 });
		const stemMat = new THREE.MeshStandardMaterial({ color: '#4f9a74', roughness: 0.8, metalness: 0 });
		const leafMatA = new THREE.MeshStandardMaterial({ color: '#7fcaa0', roughness: 0.76, metalness: 0 });
		const leafMatB = new THREE.MeshStandardMaterial({ color: '#a4dcb8', roughness: 0.76, metalness: 0 });
		const addPlantPart = (mesh: THREE.Mesh) => {
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			plantGroup.add(mesh);
			return mesh;
		};
		const potBody = addPlantPart(new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.058, 0.155, 20), potMat));
		potBody.position.y = 0.0775;
		const potRim = addPlantPart(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.083, 0.032, 20), potRimMat));
		potRim.position.y = 0.158;
		const soil = addPlantPart(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 18), soilMat));
		soil.position.y = 0.175;
		const plantLeafGeo = new THREE.SphereGeometry(1, 12, 8);
		const plantStemBase = new THREE.Vector3(0, 0.17, 0);
		const plantLeafSpecs: Array<{
			angle: number;
			reach: number;
			height: number;
			tilt: number;
			width: number;
			length: number;
			mat: THREE.Material;
		}> = [
			{ angle: 0.2, reach: 0.085, height: 0.31, tilt: -0.32, width: 0.055, length: 0.1, mat: leafMatA },
			{ angle: 1.25, reach: 0.095, height: 0.37, tilt: -0.42, width: 0.06, length: 0.11, mat: leafMatB },
			{ angle: 2.35, reach: 0.08, height: 0.3, tilt: -0.26, width: 0.052, length: 0.095, mat: leafMatA },
			{ angle: 3.4, reach: 0.09, height: 0.34, tilt: -0.36, width: 0.058, length: 0.105, mat: leafMatB },
			{ angle: 4.45, reach: 0.095, height: 0.41, tilt: -0.5, width: 0.062, length: 0.115, mat: leafMatA },
			{ angle: 5.5, reach: 0.075, height: 0.28, tilt: -0.22, width: 0.05, length: 0.09, mat: leafMatB },
			{ angle: 1.8, reach: 0.03, height: 0.44, tilt: -0.85, width: 0.055, length: 0.13, mat: leafMatA }
		];
		for (const spec of plantLeafSpecs) {
			const tip = new THREE.Vector3(
				Math.sin(spec.angle) * spec.reach,
				spec.height,
				Math.cos(spec.angle) * spec.reach
			);
			const dir = tip.clone().sub(plantStemBase);
			const stemLen = dir.length();
			const stem = addPlantPart(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, stemLen, 8), stemMat));
			stem.position.copy(plantStemBase).addScaledVector(dir, 0.5);
			stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
			const leaf = addPlantPart(new THREE.Mesh(plantLeafGeo, spec.mat));
			leaf.scale.set(spec.width, 0.018, spec.length);
			leaf.position.copy(tip);
			leaf.rotation.order = 'YXZ';
			leaf.rotation.y = spec.angle;
			leaf.rotation.x = spec.tilt;
		}

		// ----- Двері: коробка, полотно, фурнітура -----
		const doorCenterX = 2.67;
		addRounded(0.3, 0.085, DOOR.w + 0.14, doorFrameMat, doorCenterX, DOOR.h + 0.028, DOOR.z, 0.03, 3);
		addRounded(0.3, DOOR.h + 0.02, 0.085, doorFrameMat, doorCenterX, (DOOR.h + 0.02) / 2, DOOR.zMin - 0.028, 0.03, 3);
		addRounded(0.3, DOOR.h + 0.02, 0.085, doorFrameMat, doorCenterX, (DOOR.h + 0.02) / 2, DOOR.zMax + 0.028, 0.03, 3);

		const doorPivot = new THREE.Group();
		doorPivot.position.set(2.66, 0, DOOR.zMin + 0.015);
		scene.add(doorPivot);
		const doorLeafW = DOOR.w - 0.04;
		const doorLeafH = DOOR.h - 0.035;
		const leafZ = doorLeafW / 2;
		addRounded(0.065, doorLeafH, doorLeafW, doorMat, 0, doorLeafH / 2 + 0.005, leafZ, 0.045, 4, doorPivot);
		for (const side of [-1, 1]) {
			addRounded(0.024, 0.66, 0.62, doorPanelMat, side * 0.044, 1.43, leafZ, 0.025, 2, doorPivot);
			addRounded(0.024, 0.64, 0.62, doorPanelMat, side * 0.044, 0.67, leafZ, 0.025, 2, doorPivot);
			for (const py of [1.43, 0.67]) {
				const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 18), knobMat);
				plate.rotation.z = Math.PI / 2;
				plate.position.set(side * 0.064, 0.98, leafZ + 0.33);
				plate.castShadow = true;
				doorPivot.add(plate);
				const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), knobMat);
				knob.position.set(side * 0.105, 0.98, leafZ + 0.33);
				knob.castShadow = true;
				doorPivot.add(knob);
				break;
			}
			const peep = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 18), knobMat);
			peep.rotation.z = Math.PI / 2;
			peep.position.set(side * 0.05, 1.68, leafZ);
			doorPivot.add(peep);
			const peepDark = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 16), darkMat);
			peepDark.rotation.z = Math.PI / 2;
			peepDark.position.set(side * 0.052, 1.68, leafZ);
			doorPivot.add(peepDark);
		}
		// Табличка Logika Lab на зовнішньому боці дверей
		const plaque = new THREE.Mesh(
			new THREE.PlaneGeometry(0.36, 0.18),
			new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6, metalness: 0 })
		);
		plaque.rotation.y = Math.PI / 2;
		plaque.position.set(0.058, 1.86, leafZ);
		doorPivot.add(plaque);

		// Два світильники на фасаді обабіч дверей (у заблюреному фоні)
		const bulbMat = new THREE.MeshStandardMaterial({
			color: '#ffe0a0',
			emissive: '#ffc36b',
			emissiveIntensity: 1.4,
			roughness: 0.4
		});
		for (const side of [-1, 1]) {
			const sz = DOOR.z + side * 0.82;
			addRounded(0.035, 0.26, 0.18, woodDarkMat, 2.88, 2.22, sz, 0.02);
			const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), bulbMat);
			bulb.position.set(3.03, 2.1, sz);
			scene.add(bulb);
		}

		// ----- Освітлення -----
		const sun = new THREE.DirectionalLight('#ffdfaa', 3.6);
		sun.position.set(-6.8, 4.8, -2.2);
		sun.target.position.set(1.0, 0.25, 0.1);
		scene.add(sun.target);
		sun.castShadow = true;
		sun.shadow.mapSize.set(2048, 2048);
		sun.shadow.camera.near = 0.5;
		sun.shadow.camera.far = 18;
		sun.shadow.camera.left = -4.0;
		sun.shadow.camera.right = 4.0;
		sun.shadow.camera.top = 4.0;
		sun.shadow.camera.bottom = -3.7;
		sun.shadow.bias = -0.0004;
		sun.shadow.normalBias = 0.008;
		sun.shadow.radius = 2;
		scene.add(sun);

		const hemi = new THREE.HemisphereLight('#fff7ea', '#cbb29e', 0.72);
		scene.add(hemi);
		const ambient = new THREE.AmbientLight('#ffe7cf', 0.24);
		scene.add(ambient);
		const windowFill = new THREE.PointLight('#c9e7ff', 0.85, 7, 2);
		windowFill.position.set(-1.95, 1.85, WIN.z);
		scene.add(windowFill);
		const warmBounce = new THREE.PointLight('#ffd2a0', 0.42, 7, 2);
		warmBounce.position.set(1.0, 1.7, 0.2);
		scene.add(warmBounce);

		// Напрямок сонячного променя (для пилинок)
		const sunDir = new THREE.Vector3(1.0, 0.25, 0.1).sub(sun.position).normalize();
		const beamLen = 3.7;

		// Пил у промені
		const dustCount = 42;
		const dustBase = new Float32Array(dustCount * 3);
		const dustPhase = new Float32Array(dustCount);
		const dustPos = new Float32Array(dustCount * 3);
		for (let i = 0; i < dustCount; i++) {
			const u = Math.random();
			const h = Math.random();
			const startZ = WIN.z - WIN.w / 2 + u * WIN.w;
			const startY = WIN.bottom + h * winH;
			const t = Math.pow(Math.random(), 0.85) * beamLen * 0.82;
			dustBase[i * 3] = -halfW + 0.05 + sunDir.x * t + (Math.random() - 0.5) * 0.28;
			dustBase[i * 3 + 1] = Math.max(0.08, startY + sunDir.y * t + (Math.random() - 0.5) * 0.25);
			dustBase[i * 3 + 2] = startZ + sunDir.z * t + (Math.random() - 0.5) * 0.28;
			dustPhase[i] = Math.random() * Math.PI * 2;
		}
		dustPos.set(dustBase);
		const dustGeo = new THREE.BufferGeometry();
		dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
		const dustMat = new THREE.PointsMaterial({
			color: '#ffe4ac',
			size: 0.036,
			map: dustTex,
			transparent: true,
			opacity: 0.46,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			sizeAttenuation: true,
			toneMapped: false
		});
		const dust = new THREE.Points(dustGeo, dustMat);
		dust.renderOrder = 3;
		scene.add(dust);

		// ----- Колізії з меблями -----
		const colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
			{ minX: deskX - deskW / 2, maxX: deskX + deskW / 2, minZ: deskZ - deskD / 2, maxZ: deskZ + deskD / 2 },
			{ minX: -1.7, maxX: -1.14, minZ: -0.64, maxZ: -0.08 },
			{ minX: 0.95 - wbW / 2, maxX: 0.95 + wbW / 2, minZ: -1.38 - wbD / 2, maxZ: -1.38 + wbD / 2 + 0.05 },
			{ minX: -1.42 - 1.09, maxX: -1.42 + 1.09, minZ: 1.21 - 0.45, maxZ: 1.21 + 0.45 },
			{ minX: 0.38 - 0.32, maxX: 0.38 + 0.32, minZ: 1.33 - 0.33, maxZ: 1.33 + 0.33 }
		];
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

		// ----- Вхід у кімнату / керування -----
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

		const keys = new Set<string>();
		let pointerLocked = false;
		let isDragging = false;
		let seatedPointerActive = false;
		let lastX = 0;
		let lastY = 0;
		const velocity = new THREE.Vector3();
		let raf = 0;
		const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

		// ----- Взаємодія: стілець, двері, модалка виходу -----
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
		const SEATED_POS = new THREE.Vector3(-1.52, 1.26, -0.64);
		const SEATED_YAW = 0.14;
		const SEATED_PITCH = -0.32;
		const SEATED_YAW_LIMIT = 0.36;
		const SEATED_PITCH_DOWN = 0.16;
		const SEATED_PITCH_UP = 0.28;
		let modalOpen = false;
		let lastNear: NearKind | null = null;
		let seatedPointerX = window.innerWidth / 2;
		let seatedPointerY = window.innerHeight / 2;
		const raycaster = new THREE.Raycaster();
		const rayPointer = new THREE.Vector2();
		const pcRayWorldPos = new THREE.Vector3();
		const PC_INTERACT_RADIUS = 1.75;

		const setNear = (kind: NearKind | null) => {
			if (lastNear === kind) return;
			lastNear = kind;
			opts.onNearChange?.(kind);
		};

		const isPlantHit = (clientX: number, clientY: number) => {
			const rect = renderer.domElement.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return false;
			rayPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
			rayPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
			raycaster.setFromCamera(rayPointer, camera);
			return raycaster.intersectObject(plantGroup, true).length > 0;
		};

		const hitBuiltPcNdc = (ndcX: number, ndcY: number) => {
			const targets: THREE.Group[] = [];
			for (const target of builtTargets) {
				if (!target.root.visible) continue;
				target.root.getWorldPosition(pcRayWorldPos);
				if (
					Math.hypot(camera.position.x - pcRayWorldPos.x, camera.position.z - pcRayWorldPos.z) >
					PC_INTERACT_RADIUS
				) {
					continue;
				}
				targets.push(target.root);
			}
			if (!targets.length) return null;
			rayPointer.set(ndcX, ndcY);
			raycaster.setFromCamera(rayPointer, camera);
			const hits = raycaster.intersectObjects(targets, true);
			if (!hits.length) return null;
			let obj: THREE.Object3D | null = hits[0].object;
			while (obj && !builtTargets.some((t) => t.root === obj)) obj = obj.parent;
			const found = builtTargets.find((t) => t.root === obj);
			if (!found) return null;
			return { moduleId: found.moduleId, moduleIndex: found.moduleIndex };
		};

		const hitBuiltPc = (clientX: number, clientY: number) => {
			const rect = renderer.domElement.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return null;
			return hitBuiltPcNdc(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
		};

		const hitOpenBoxNdc = (ndcX: number, ndcY: number): HoveredOpenBox | null => {
			const targets: THREE.Group[] = [];
			for (const target of openTargets) {
				if (!target.root.visible) continue;
				target.root.getWorldPosition(pcRayWorldPos);
				if (
					Math.hypot(camera.position.x - pcRayWorldPos.x, camera.position.z - pcRayWorldPos.z) >
					PC_INTERACT_RADIUS
				) {
					continue;
				}
				targets.push(target.root);
			}
			if (!targets.length) return null;
			rayPointer.set(ndcX, ndcY);
			raycaster.setFromCamera(rayPointer, camera);
			const hits = raycaster.intersectObjects(targets, true);
			if (!hits.length) return null;
			let obj: THREE.Object3D | null = hits[0].object;
			while (obj && !openTargets.some((t) => t.root === obj)) obj = obj.parent;
			const found = openTargets.find((t) => t.root === obj);
			if (!found) return null;
			return {
				moduleId: found.moduleId,
				moduleIndex: found.moduleIndex,
				name: found.name,
				completedLessons: found.completedLessons,
				lessonCount: found.lessonCount,
				accent: found.accent
			};
		};

		const hitOpenBox = (clientX: number, clientY: number): HoveredOpenBox | null => {
			const rect = renderer.domElement.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return null;
			return hitOpenBoxNdc(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
		};

		const updateHoveredPc = (hit: { moduleId: number; moduleIndex: number } | null) => {
			const nextId = hit ? hit.moduleId : null;
			if (nextId === lastHoverPcId) return;
			lastHoverPcId = nextId;
			hoveredPcTarget = hit ? builtTargets.find((t) => t.moduleId === hit.moduleId) ?? null : null;
			opts.onHoverPcChange?.(hit);
		};

		const updateHoveredOpen = (hit: HoveredOpenBox | null) => {
			const nextId = hit ? hit.moduleId : null;
			if (nextId === lastHoverOpenId) return;
			lastHoverOpenId = nextId;
			hoveredOpenTarget = hit ? openTargets.find((t) => t.moduleId === hit.moduleId) ?? null : null;
			opts.onHoverOpenChange?.(hit);
		};

		const clearShelfHover = () => {
			updateHoveredPc(null);
			updateHoveredOpen(null);
		};

		const requestLock = () => {
			if (!controlsEnabled || modalOpen || cameraMode === 'seated') return;
			try {
				const maybe = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
				if (maybe && typeof maybe.catch === 'function') maybe.catch(() => {});
			} catch {
				/* drag-режим */
			}
		};

		const startSit = () => {
			if (cameraMode !== 'free') return;
			storedStandPos.copy(camera.position);
			storedStandYaw = yaw;
			storedStandPitch = pitch;
			sitFromPos.copy(camera.position);
			sitFromYaw = yaw;
			sitFromPitch = pitch;
			sitStart = performance.now();
			cameraMode = 'sitting';
			clearShelfHover();
			keys.clear();
			velocity.set(0, 0, 0);
			isDragging = false;
			const w = container.clientWidth || window.innerWidth;
			const h = container.clientHeight || window.innerHeight;
			seatedPointerX = w / 2;
			seatedPointerY = h / 2;
			seatedPointerActive = false;
			if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
			pointerLocked = false;
			locked = false;
			setNear(null);
			opts.onSeatedChange?.(true);
		};

		const startStand = () => {
			if (cameraMode !== 'seated') return;
			standFromPos.copy(camera.position);
			standFromYaw = yaw;
			standFromPitch = pitch;
			standStart = performance.now();
			cameraMode = 'standingUp';
			clearShelfHover();
			keys.clear();
			velocity.set(0, 0, 0);
			opts.onSeatedChange?.(false);
			renderer.domElement.style.cursor = '';
			if (!pointerLocked) requestLock();
		};

		const openExitModal = () => {
			clearShelfHover();
			modalOpen = true;
			keys.clear();
			velocity.set(0, 0, 0);
			isDragging = false;
			if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
			opts.onOpenExit?.();
		};

		const openPlantAlert = () => {
			if (modalOpen) return;
			clearShelfHover();
			modalOpen = true;
			keys.clear();
			velocity.set(0, 0, 0);
			opts.onPlantClick?.();
		};

		const openPcModal = (hit: { moduleId: number; moduleIndex: number }) => {
			if (modalOpen) return;
			clearShelfHover();
			modalOpen = true;
			keys.clear();
			velocity.set(0, 0, 0);
			isDragging = false;
			if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
			opts.onPcClick?.(hit);
		};

		const handleSpaceAction = () => {
			if (!controlsEnabled || modalOpen) return;
			if (cameraMode === 'seated') {
				startStand();
				return;
			}
			if (cameraMode !== 'free') return;
			if (lastNear === 'door') openExitModal();
			else if (lastNear === 'chair') startSit();
		};

		const closeModal = () => {
			if (!modalOpen) return;
			modalOpen = false;
			if (cameraMode === 'free') requestLock();
		};

		const openModalForUi = () => {
			clearShelfHover();
			modalOpen = true;
			keys.clear();
			velocity.set(0, 0, 0);
			isDragging = false;
			if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
		};

		const teleport = (target: 'chair' | 'door' | 'center') => {
			if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
			cameraMode = 'free';
			keys.clear();
			velocity.set(0, 0, 0);
			isDragging = false;
			renderer.domElement.style.cursor = '';
			opts.onSeatedChange?.(false);
			if (target === 'chair') {
				camera.position.set(-0.82, GAME.eye, 0.28);
				yaw = 0.75;
				pitch = -0.08;
			} else if (target === 'door') {
				camera.position.set(2.08, GAME.eye, DOOR.z);
				yaw = -Math.PI / 2;
				pitch = -0.04;
			} else {
				camera.position.set(0.6, GAME.eye, 0.5);
				yaw = 0.75;
				pitch = -0.06;
			}
			updateCamera();
			lastNear = null;
		};

		const setShadows = (enabled: boolean) => {
			if (renderer.shadowMap.enabled === enabled) return;
			renderer.shadowMap.enabled = enabled;
			renderer.shadowMap.needsUpdate = true;
			sun.castShadow = enabled;
			scene.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (!mesh.isMesh) return;
				const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
				for (const mat of mats) {
					if (mat) mat.needsUpdate = true;
				}
			});
		};

		const applyLookDelta = (dx: number, dy: number) => {
			if (cameraMode === 'seated') {
				yaw = clamp(yaw - dx, SEATED_YAW - SEATED_YAW_LIMIT, SEATED_YAW + SEATED_YAW_LIMIT);
				pitch = clamp(pitch - dy, SEATED_PITCH - SEATED_PITCH_DOWN, SEATED_PITCH + SEATED_PITCH_UP);
			} else {
				yaw -= dx;
				pitch = clamp(pitch - dy, -1.02, 0.78);
			}
			updateCamera();
		};

		const onPointerLockChange = () => {
			pointerLocked = document.pointerLockElement === renderer.domElement;
			locked = pointerLocked;
		};
		const onMouseMove = (event: MouseEvent) => {
			if (!controlsEnabled || modalOpen || !pointerLocked || cameraMode !== 'free') return;
			applyLookDelta((event.movementX || 0) * 0.0024, (event.movementY || 0) * 0.0021);
		};
		const onPointerDown = (event: PointerEvent) => {
			if (!controlsEnabled || modalOpen) return;
			if (cameraMode === 'seated') return;
			if (event.button !== 0) return;
			if (cameraMode !== 'free' && cameraMode !== 'standingUp') return;
			isDragging = true;
			lastX = event.clientX;
			lastY = event.clientY;
			requestLock();
		};
		const onPointerUp = () => {
			isDragging = false;
		};
		const onPointerMoveFallback = (event: PointerEvent) => {
			if (!controlsEnabled || modalOpen || pointerLocked) return;
			if (cameraMode !== 'free' || !isDragging) return;
			const dx = event.clientX - lastX;
			const dy = event.clientY - lastY;
			lastX = event.clientX;
			lastY = event.clientY;
			applyLookDelta(dx * 0.003, dy * 0.0025);
		};
		const onSeatedPointerMove = (event: PointerEvent) => {
			const prevX = seatedPointerX;
			const prevY = seatedPointerY;
			seatedPointerX = event.clientX;
			seatedPointerY = event.clientY;
			if (!seatedPointerActive) {
				seatedPointerActive = true;
				return;
			}
			if (cameraMode === 'seated' && controlsEnabled && !modalOpen) {
				const dx = Math.max(-70, Math.min(70, event.clientX - prevX));
				const dy = Math.max(-70, Math.min(70, event.clientY - prevY));
				if (dx !== 0 || dy !== 0) applyLookDelta(dx * 0.0013, dy * 0.0014);
			}
		};
		const activateAt = (clientX: number, clientY: number) => {
			const pcHit = hitBuiltPc(clientX, clientY);
			if (pcHit) {
				openPcModal(pcHit);
				return;
			}
			if (isPlantHit(clientX, clientY)) openPlantAlert();
		};
		const onCanvasClick = (event: MouseEvent) => {
			if (!controlsEnabled || modalOpen) return;
			if (cameraMode === 'seated') {
				activateAt(event.clientX, event.clientY);
			} else if (pointerLocked && cameraMode === 'free') {
				const rect = renderer.domElement.getBoundingClientRect();
				activateAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
			}
		};
		const onContextMenu = (event: MouseEvent) => {
			if (controlsEnabled && !modalOpen) event.preventDefault();
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (!controlsEnabled || modalOpen) return;
			const target = event.target as HTMLElement | null;
			if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)) return;
			if (event.code === 'Space') {
				event.preventDefault();
				if (!event.repeat) handleSpaceAction();
				return;
			}
			keys.add(event.code);
			if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
				event.preventDefault();
			}
		};
		const onKeyUp = (event: KeyboardEvent) => {
			keys.delete(event.code);
		};
		const onBlur = () => {
			keys.clear();
			isDragging = false;
		};
		const onResize = () => size();

		const canvas = renderer.domElement;
		canvas.addEventListener('pointerdown', onPointerDown);
		canvas.addEventListener('click', onCanvasClick);
		canvas.addEventListener('contextmenu', onContextMenu);
		window.addEventListener('pointermove', onSeatedPointerMove);
		window.addEventListener('pointerup', onPointerUp);
		window.addEventListener('pointercancel', onPointerUp);
		window.addEventListener('pointermove', onPointerMoveFallback);
		document.addEventListener('pointerlockchange', onPointerLockChange);
		document.addEventListener('mousemove', onMouseMove);
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('keyup', onKeyUp);
		window.addEventListener('blur', onBlur);
		window.addEventListener('resize', onResize);

		let lastTime = performance.now();
		const startTime = lastTime;
		let fpsFrames = 0;
		let fpsLast = performance.now();
		let fpsValue = 60;
		let perfFrames = 0;
		let perfWindowStart = performance.now();
		let lowFpsStreak = 0;

		function animate() {
			raf = requestAnimationFrame(animate);
			const now = performance.now();
			const dt = Math.min((now - lastTime) / 1000, 0.05);
			lastTime = now;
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
				if (lowFpsStreak >= 2 && currentDpr > 0.78) {
					currentDpr = Math.max(0.72, currentDpr - 0.15);
					renderer.setPixelRatio(currentDpr);
					size();
					lowFpsStreak = 0;
				}
			}
			const elapsed = (now - startTime) / 1000;

			if (entryMode && entryState.started && !entryState.done) {
				renderer.shadowMap.needsUpdate = true;
				const e = (now - entryState.startTime) / 1000;
				const openP = clamp(e / 0.55, 0, 1);
				doorPivot.rotation.y = -easeOutCubic(openP) * DOOR.openAngle;

				const pre = 0.55;
				const dur = 2.35;
				const p = clamp((e - pre) / dur, 0, 1);
				if (p > 0) {
					const pe = easeInOutCubic(p);
					camera.position.x = lerp(LOGIN.x, GAME.x, pe);
					camera.position.z = lerp(LOGIN.z, GAME.z, pe);
					camera.position.y = lerp(LOGIN.eye, GAME.eye, p);
					yaw = lerp(LOGIN.yaw, GAME.yaw, smoothstep(0.64, 1, p));
					pitch = lerp(LOGIN.pitch, GAME.pitch, smoothstep(0.12, 1, p));
					camera.fov = lerp(LOGIN.fov, GAME.fov, smoothstep(0.15, 1, p));
					camera.updateProjectionMatrix();
					updateCamera();
					if (p > 0.8) doorPivot.rotation.y = 0;
					if (p >= 1) {
						entryState.done = true;
						renderer.shadowMap.needsUpdate = true;
						controlsEnabled = true;
						doorPivot.rotation.y = 0;
						camera.position.set(GAME.x, GAME.eye, GAME.z);
						yaw = GAME.yaw;
						pitch = GAME.pitch;
						camera.fov = GAME.fov;
						camera.updateProjectionMatrix();
						updateCamera();
						opts.onEntered();
					}
				}
			}

			if (cameraMode === 'sitting') {
				const t = clamp((now - sitStart) / 780, 0, 1);
				const e = easeInOutCubic(t);
				camera.position.lerpVectors(sitFromPos, SEATED_POS, e);
				yaw = lerpAngle(sitFromYaw, SEATED_YAW, e);
				pitch = lerp(sitFromPitch, SEATED_PITCH, e);
				updateCamera();
				if (t >= 1) {
					cameraMode = 'seated';
					camera.position.copy(SEATED_POS);
					yaw = SEATED_YAW;
					pitch = SEATED_PITCH;
					updateCamera();
				}
			} else if (cameraMode === 'standingUp') {
				const t = clamp((now - standStart) / 680, 0, 1);
				const e = easeInOutCubic(t);
				camera.position.lerpVectors(standFromPos, storedStandPos, e);
				yaw = lerpAngle(standFromYaw, storedStandYaw, e);
				pitch = lerp(standFromPitch, storedStandPitch, e);
				updateCamera();
				if (t >= 1) {
					cameraMode = 'free';
					camera.position.copy(storedStandPos);
					yaw = storedStandYaw;
					pitch = storedStandPitch;
					updateCamera();
					opts.onSeatedChange?.(false);
				}
			}

			const canHover = controlsEnabled && !modalOpen && (cameraMode === 'seated' || (cameraMode === 'free' && pointerLocked));
			if (canHover) {
				if (now >= nextHoverCheckAt) {
					nextHoverCheckAt = now + 70;
					if (cameraMode === 'free' && pointerLocked) {
						const pcHit = hitBuiltPcNdc(0, 0);
						const openHit = pcHit ? null : hitOpenBoxNdc(0, 0);
						updateHoveredPc(pcHit);
						updateHoveredOpen(openHit);
						renderer.domElement.style.cursor = '';
					} else {
						const px = seatedPointerX;
						const py = seatedPointerY;
						const pcHit = hitBuiltPc(px, py);
						const openHit = pcHit ? null : hitOpenBox(px, py);
						updateHoveredPc(pcHit);
						updateHoveredOpen(openHit);
						const clickable = Boolean(pcHit) || isPlantHit(px, py);
						renderer.domElement.style.cursor = clickable ? 'pointer' : 'default';
					}
				}
			} else {
				clearShelfHover();
				if (!pointerLocked) renderer.domElement.style.cursor = '';
				nextHoverCheckAt = 0;
			}
			const hoverEase = 1 - Math.exp(-dt * 10);
			for (const target of builtTargets) {
				const isHovered = target === hoveredPcTarget;
				target.haloMat.opacity += ((isHovered ? 0.95 : 0) - target.haloMat.opacity) * hoverEase;
				const targetScale = isHovered ? 1.08 : 1;
				target.root.scale.setScalar(target.root.scale.x + (targetScale - target.root.scale.x) * hoverEase);
			}
			for (const target of openTargets) {
				const isHovered = target === hoveredOpenTarget;
				target.haloMat.opacity += ((isHovered ? 0.8 : 0) - target.haloMat.opacity) * hoverEase;
				const targetScale = isHovered ? 1.045 : 1;
				target.root.scale.setScalar(target.root.scale.x + (targetScale - target.root.scale.x) * hoverEase);
			}

			if (controlsEnabled && !modalOpen && cameraMode === 'free') {
				const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
				const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
				const wish = new THREE.Vector3();
				if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(forward);
				if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(forward);
				if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
				if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
				if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(1.65);
				const damping = 1 - Math.exp(-dt * 11);
				velocity.x += (wish.x - velocity.x) * damping;
				velocity.z += (wish.z - velocity.z) * damping;
				const pos = camera.position;
				pos.x += velocity.x * dt;
				pos.z += velocity.z * dt;
				pos.x = clamp(pos.x, -halfW + 0.32, halfW - 0.32);
				pos.z = clamp(pos.z, -halfD + 0.3, halfD - 0.3);
				resolveCollisions(pos);
				pos.y = GAME.eye;

				const dDoor = Math.hypot(pos.x - halfW, pos.z - DOOR.z);
				const dChair = Math.hypot(pos.x - -1.42, pos.z - -0.36);
				let nextNear: NearKind | null = null;
				if (dDoor < 0.66) nextNear = 'door';
				else if (dChair < 1.06) nextNear = 'chair';
				setNear(nextNear);
			} else {
				if (cameraMode !== 'free' || modalOpen) setNear(null);
				velocity.x *= Math.exp(-dt * 12);
				velocity.z *= Math.exp(-dt * 12);
			}

			for (let i = 0; i < dustCount; i++) {
				const ph = dustPhase[i];
				dustPos[i * 3] = dustBase[i * 3] + Math.sin(elapsed * 0.22 + ph) * 0.065;
				dustPos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(elapsed * 0.34 + ph * 1.7) * 0.05;
				dustPos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(elapsed * 0.19 + ph) * 0.065;
			}
			dustGeo.attributes.position.needsUpdate = true;

			renderer.render(scene, camera);
		}

		animate();

		const dispose = () => {
			cancelAnimationFrame(raf);
			canvas.removeEventListener('pointerdown', onPointerDown);
			canvas.removeEventListener('click', onCanvasClick);
			canvas.removeEventListener('contextmenu', onContextMenu);
			window.removeEventListener('pointermove', onSeatedPointerMove);
			window.removeEventListener('pointerup', onPointerUp);
			window.removeEventListener('pointercancel', onPointerUp);
			window.removeEventListener('pointermove', onPointerMoveFallback);
			document.removeEventListener('pointerlockchange', onPointerLockChange);
			document.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('blur', onBlur);
			window.removeEventListener('resize', onResize);
			if (document.pointerLockElement === canvas) document.exitPointerLock?.();
			renderer.dispose();
			scene.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (mesh.geometry) mesh.geometry.dispose();
				const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
				else mat?.dispose();
			});
			textures.forEach((t) => t.dispose());
			for (const tex of shelfLabelTextures) tex.dispose();
			if (canvas.parentElement === container) container.removeChild(canvas);
		};

		const getDebugInfo = (): DebugInfo => ({
			fps: fpsValue,
			x: Number(camera.position.x.toFixed(2)),
			z: Number(camera.position.z.toFixed(2)),
			yaw: Number(yaw.toFixed(2)),
			pitch: Number(pitch.toFixed(2)),
			mode: cameraMode,
			calls: renderer.info.render.calls,
			triangles: renderer.info.render.triangles
		});

		return { startEntry, dispose, closeModal, openModalForUi, syncModules, teleport, setShadows, getDebugInfo };
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class={'room3d' + (locked ? ' locked' : '') + (seated ? ' seated' : '') + (entered && !seated ? ' playing' : '')}>
	<div class="canvas-host" bind:this={mountEl}></div>

	{#if webglError}
		<div class="webgl-error" role="alert">
			<h2>Не вдалося запустити 3D-кімнату</h2>
			<p>Схоже, WebGL недоступний у цьому вікні. Спробуй перезапустити застосунок або оновити графічні драйвери.</p>
		</div>
	{/if}

	{#if !webglError && entered}
		<header class="hud3d">
			<a class="pill brand" href="/app">
				<span class="brand-dot">G</span>
				<span>Logika Lab</span>
			</a>
			<div class="hud3d-right">
				{#if user}
					<span class="pill user">Привіт, <b>{user.firstName ?? user.fullName}</b></span>
				{/if}
				{#if groups.length > 1 && onChooseGroup}
					<select
						class="pill select"
						aria-label="Курс"
						value={selectedGroupId ?? ''}
						onchange={(event) => {
							const id = Number(event.currentTarget.value);
							const group = groups.find((g) => g.groupId === id);
							if (group) onChooseGroup(group);
						}}
					>
						{#each groups as group (group.groupId)}
							<option value={group.groupId}>{group.courseName}</option>
						{/each}
					</select>
				{/if}
				<button type="button" class="pill debug-pill" onclick={openDebug} title="Дебаг-меню (F2 або `)">Дебаг</button>
			</div>
		</header>

		{#if !exitConfirm}
			{#if hoveredPc}
				<div class="action-prompt pc-hint" role="status">
					<span>Натисни</span>
					<kbd>Клік</kbd>
					<span>щоб подивитися комп’ютер</span>
				</div>
			{:else if hoveredOpen}
				<div class="module-progress-card" role="status" aria-live="polite">
					<div class="progress-ring-wrap">
						<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
							<circle cx="24" cy="24" r="19" fill="none" stroke="rgba(188, 132, 96, 0.24)" stroke-width="5" />
							<circle
								cx="24"
								cy="24"
								r="19"
								fill="none"
								stroke={hoveredOpen.accent}
								stroke-width="5"
								stroke-linecap="round"
								stroke-dasharray={String(PROGRESS_RING_CIRC)}
								stroke-dashoffset={String(PROGRESS_RING_CIRC * (1 - hoveredOpenPct / 100))}
								transform="rotate(-90 24 24)"
							/>
						</svg>
						<span class="progress-pct">{hoveredOpenPct}%</span>
					</div>
					<div class="progress-info">
						<b>{hoveredOpen.name}</b>
						<span>{moduleRemainingText(hoveredOpenRemaining)}</span>
					</div>
				</div>
			{:else if seated}
				<div class="action-prompt seated" role="status">
					<span class="prompt-status">Ти за столом</span>
					<span class="prompt-sep" aria-hidden="true">·</span>
					<kbd>Пробіл</kbd>
					<span>щоб встати</span>
				</div>
			{:else if near === 'door'}
				<div class="action-prompt" role="status">
					<span>Натисни</span>
					<kbd>Пробіл</kbd>
					<span>щоб вийти з акаунта</span>
				</div>
			{:else if near === 'chair'}
				<div class="action-prompt" role="status">
					<span>Натисни</span>
					<kbd>Пробіл</kbd>
					<span>щоб сісти на стілець</span>
				</div>
			{/if}
		{/if}

		<div class="hint3d" role="status">
			{#if seated}
				Рух вимкнено · рухай мишею — огляд
			{:else if locked}
				Миша — огляд · WASD — ходити · Esc — вихід з огляду
			{:else}
				Миша — огляд · WASD / стрілки — ходити
			{/if}
		</div>
		<div class="badge3d">3D-кімната · сонячне світло</div>
	{/if}

	{#if exitConfirm}
		<div
			class="modal-backdrop"
			role="presentation"
			onclick={(event) => {
				if (event.target === event.currentTarget) closeExitModal();
			}}
		>
			<div class="exit-modal" role="dialog" aria-modal="true" aria-labelledby="exit-title" aria-describedby="exit-desc">
				<div class="exit-icon" aria-hidden="true">
					<svg viewBox="0 0 48 48" width="36" height="36">
						<rect x="10" y="6" width="22" height="36" rx="5" fill="#f3cf7e" stroke="#c98d61" stroke-width="3" />
						<rect x="15" y="12" width="12" height="10" rx="3" fill="#f8dc99" />
						<rect x="15" y="26" width="12" height="10" rx="3" fill="#f8dc99" />
						<circle cx="27.5" cy="24" r="2" fill="#5a3824" />
						<path d="M37 24h7m0 0-3-3m3 3-3 3" fill="none" stroke="#8d6d5a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
					</svg>
				</div>
				<h2 id="exit-title">Вийти з кімнати?</h2>
				<p id="exit-desc">Двері зачиняться, а кімната почекає на тебе. Наступного разу знову відчиниш їх логіном і паролем.</p>
				<div class="exit-actions">
					<button
						type="button"
						class="modal-btn secondary"
						bind:this={cancelExitBtn}
						onclick={closeExitModal}
						disabled={exitBusy}
					>
						Залишитися
					</button>
					<button type="button" class="modal-btn leave" onclick={confirmExit} disabled={exitBusy}>
						{#if exitBusy}
							<span class="spinner" aria-hidden="true"></span>
							<span>Виходимо…</span>
						{:else}
							<span>Вийти</span>
						{/if}
					</button>
				</div>
			</div>
		</div>
	{/if}

	{#if plantAlert}
		<div
			class="modal-backdrop"
			role="presentation"
			onclick={(event) => {
				if (event.target === event.currentTarget) closePlantAlert();
			}}
		>
			<div class="exit-modal plant-alert" role="alertdialog" aria-modal="true" aria-labelledby="plant-alert-title" aria-describedby="plant-alert-desc">
				<div class="exit-icon plant-icon" aria-hidden="true">
					<svg viewBox="0 0 48 48" width="36" height="36">
						<path d="M15 28h18l-2.5 12h-13z" fill="#e39a77" stroke="#b9775b" stroke-width="2.5" stroke-linejoin="round" />
						<path d="M24 28c0-7 3-12 9-14-1 6-4 11-9 13Z" fill="#7fcaa0" />
						<path d="M24 28c0-6-3-11-9-13 1 6 4 10 9 12Z" fill="#a4dcb8" />
						<path d="M24 28v-8" stroke="#4f9a74" stroke-width="2.4" stroke-linecap="round" />
					</svg>
				</div>
				<h2 id="plant-alert-title">Рослинка на столі</h2>
				<p id="plant-alert-desc">Клік по 3D-об'єкту працює! Курсор наводиться на рослинку й клікає так само, як у звичайному інтерфейсі.</p>
				<div class="alert-actions">
					<button type="button" class="modal-btn secondary single" bind:this={plantAlertBtn} onclick={closePlantAlert}>
						Добре
					</button>
				</div>
			</div>
		</div>
	{/if}

	{#if pcModal}
		<div
			class="modal-backdrop"
			role="presentation"
			onclick={(event) => {
				if (event.target === event.currentTarget) closePcModal();
			}}
		>
			<div class="exit-modal pc-modal" role="dialog" aria-modal="true" aria-labelledby="pc-modal-title">
				<button type="button" class="pc-modal-close" bind:this={pcCloseBtn} onclick={closePcModal} aria-label="Закрити перегляд комп’ютера">
					×
				</button>
				<div class="pc-modal-grid">
					<div class="pc-viewer-col">
						<PcViewer moduleIndex={pcModal.moduleIndex} theme={pcModal.theme} />
					</div>
					<div class="pc-info-col">
						<div class="pc-modal-head">
							<span class="pc-badge">Модуль {pcModal.moduleIndex + 1} · Зібрано</span>
							<h2 id="pc-modal-title">{pcModal.theme.name}</h2>
						</div>
						<p class="pc-history">{pcModal.theme.history}</p>
						{#if pcModal.theme.parts.length > 0}
							<div class="pc-parts">
								<span class="pc-parts-label">Зібрано з деталей</span>
								<div class="pc-parts-list">
									{#each pcModal.theme.parts as partName (partName)}
										<span class="pc-part-chip">{partName}</span>
									{/each}
								</div>
							</div>
						{/if}
						{#if pcModal.hasNext}
							<div class="pc-next">
								<span class="pc-next-icon" aria-hidden="true">
									<svg viewBox="0 0 48 48" width="30" height="30">
										<rect x="10" y="21" width="28" height="21" rx="6" fill="#ffcf66" stroke="#c98d61" stroke-width="3" />
										<path d="M16 21v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#8a6c5c" stroke-width="3.5" stroke-linecap="round" />
										<circle cx="24" cy="30" r="3" fill="#5a3824" />
										<path d="M24 32v4" stroke="#5a3824" stroke-width="3.2" stroke-linecap="round" />
									</svg>
								</span>
								<div>
									<b>Наступний комп’ютер — секрет</b>
									<span>Він з’явиться на поличці, коли відкриється наступний модуль. Поки що — таємниця.</span>
								</div>
							</div>
						{:else}
							<div class="pc-next final">
								<div>
									<b>Колекцію завершено!</b>
									<span>Усі комп’ютери курсу зібрано. Далі — твої власні проєкти.</span>
								</div>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	{/if}

	{#if debugOpen}
		<div
			class="modal-backdrop"
			role="presentation"
			onclick={(event) => {
				if (event.target === event.currentTarget) closeDebug();
			}}
		>
			<div class="exit-modal debug-modal" role="dialog" aria-modal="true" aria-labelledby="debug-title">
				<div class="debug-head">
					<div>
						<span class="debug-kicker">Тестовий режим</span>
						<h2 id="debug-title">Дебаг-меню</h2>
					</div>
					<button type="button" class="pc-modal-close" bind:this={debugCloseBtn} onclick={closeDebug} aria-label="Закрити дебаг-меню">×</button>
				</div>
				<p class="debug-sub">Керуй станами модулів і кімнатою без проходження курсу. Зміни зберігаються локально.</p>

				<div class="debug-section">
					<div class="debug-section-head">
						<h3>Модулі курсу</h3>
						<span class="debug-count">{moduleList.length} мод. · {moduleList.filter((m) => m.state === 'built').length} зібрано</span>
					</div>
					{#if moduleList.length === 0}
						<p class="debug-empty">Курс ще не завантажено або в ньому немає модулів.</p>
					{:else}
						<div class="debug-presets">
							<button type="button" class="debug-chip" onclick={() => applyAllOverrides('auto')}>Авто</button>
							<button type="button" class="debug-chip" onclick={() => applyAllOverrides('locked')}>Усі закриті</button>
							<button type="button" class="debug-chip" onclick={() => applyAllOverrides('open')}>Усі відкриті</button>
							<button type="button" class="debug-chip" onclick={() => applyAllOverrides('built')}>Усі зібрані</button>
						</div>
						<div class="debug-module-list">
							{#each moduleList as mod (mod.moduleId)}
								<div class="debug-module-row">
									<div class="debug-module-info">
										<span class="debug-module-num" style={'background:' + mod.theme.accent + '33'}>{mod.moduleIndex + 1}</span>
										<div>
											<b>{mod.name}</b>
											<small>
												{mod.completedLessons}/{mod.lessonCount} уроків · авто: {mod.autoState === 'locked' ? 'закрита' : mod.autoState === 'open' ? 'відкрита' : 'зібрано'}{mod.override ? ' · дебаг' : ''}
											</small>
										</div>
									</div>
									<div class="debug-state-group" role="group" aria-label={'Стан модуля ' + mod.name}>
										{#each DEBUG_STATE_OPTIONS as opt (opt.value)}
											<button
												type="button"
												class={'debug-state-btn' + ((mod.override ?? 'auto') === opt.value ? ' active' : '')}
												onclick={() => setModuleOverride(mod.moduleId, opt.value)}
											>
												{opt.label}
											</button>
										{/each}
										<button type="button" class="debug-state-btn preview" title="3D-огляд комп’ютера" onclick={() => openPcFromDebug(mod)}>3D</button>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>

				<div class="debug-section">
					<h3>Кімната</h3>
					<div class="debug-actions-row">
						<button type="button" class="debug-action" onclick={() => teleportDebug('chair')}>До стільця</button>
						<button type="button" class="debug-action" onclick={() => teleportDebug('door')}>До дверей</button>
						<button type="button" class="debug-action" onclick={() => teleportDebug('center')}>До центру</button>
						<button type="button" class={'debug-action' + (!debugShadows ? ' off' : '')} onclick={toggleShadows}>
							Тіні: {debugShadows ? 'увімк' : 'вимк'}
						</button>
					</div>
				</div>

				{#if debugInfo}
					<div class="debug-stats">
						<span>FPS <b>{debugInfo.fps}</b></span>
						<span>x <b>{debugInfo.x}</b> · z <b>{debugInfo.z}</b></span>
						<span>yaw <b>{debugInfo.yaw}</b> · pitch <b>{debugInfo.pitch}</b></span>
						<span>режим <b>{debugInfo.mode}</b></span>
						<span>викликів <b>{debugInfo.calls}</b> · трикутників <b>{debugInfo.triangles}</b></span>
					</div>
				{/if}
				<p class="debug-footnote">F2 або ` — відкрити/закрити · Esc — закрити</p>
			</div>
		</div>
	{/if}
</div>

<style>
	.room3d {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: #d7c5d6;
		color: #4a3a31;
	}

	.canvas-host {
		position: absolute;
		inset: 0;
	}

	.canvas-host :global(.room3d-canvas) {
		display: block;
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: none;
	}

	.locked .canvas-host :global(.room3d-canvas) {
		cursor: none;
	}

	.seated .canvas-host :global(.room3d-canvas) {
		cursor: default;
	}

	.playing .canvas-host :global(.room3d-canvas) {
		cursor: none;
	}

	.hud3d {
		position: absolute;
		z-index: 10;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 14px 18px;
		pointer-events: none;
	}

	.hud3d > * {
		pointer-events: auto;
	}

	.hud3d-right {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	.pill {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 36px;
		padding: 0 14px;
		border: 2px solid rgba(176, 124, 89, 0.28);
		border-radius: 999px;
		background: rgba(255, 247, 235, 0.96);
		color: #4a3a31;
		font-size: 0.8rem;
		text-decoration: none;
		box-shadow: 0 6px 18px rgba(116, 72, 43, 0.18);
	}

	.brand {
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.brand-dot {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 8px;
		background: #ffbd73;
		color: #5a3824;
		font-size: 0.75rem;
		font-weight: 900;
		box-shadow: 0 3px 0 #d99555;
	}

	.user {
		color: #8a6c5c;
	}

	.user b {
		color: #4a3a31;
	}

	.select {
		padding: 0 26px 0 14px;
		appearance: none;
		font-weight: 600;
	}

	.select:hover {
		background: #fff9f0;
		border-color: #e9a36f;
	}

	.hint3d {
		position: absolute;
		z-index: 9;
		right: 20px;
		bottom: 20px;
		display: inline-flex;
		align-items: center;
		justify-content: flex-end;
		max-width: calc(100% - 40px);
		padding: 9px 15px;
		border: 2px solid rgba(176, 124, 89, 0.24);
		border-radius: 999px;
		background: rgba(255, 247, 235, 0.95);
		color: #6d5546;
		font-size: 0.76rem;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
		text-align: right;
		box-shadow: 0 10px 26px rgba(116, 72, 43, 0.16);
		pointer-events: none;
	}

	.badge3d {
		position: absolute;
		z-index: 9;
		left: 20px;
		bottom: 20px;
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		box-sizing: border-box;
		padding: 8px 14px;
		border-radius: 999px;
		background: rgba(255, 247, 235, 0.93);
		border: 2px solid rgba(176, 124, 89, 0.22);
		color: #7d6252;
		font-size: 0.74rem;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
		pointer-events: none;
	}

	.debug-pill {
		height: 32px;
		padding: 0 11px;
		border-color: rgba(125, 98, 82, 0.36);
		background: rgba(255, 247, 235, 0.72);
		color: #7d6252;
		font-family: inherit;
		font-size: 0.72rem;
		font-weight: 700;
		cursor: pointer;
	}

	.debug-pill:hover {
		background: #fff9f0;
		border-color: #e9a36f;
	}

	.exit-modal.pc-modal {
		position: relative;
		width: min(980px, 100%);
		max-height: calc(100vh - 32px);
		overflow: auto;
		padding: 28px 30px;
		text-align: left;
	}

	.pc-modal-close {
		position: absolute;
		top: 18px;
		right: 18px;
		z-index: 2;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 2px solid #ead6c2;
		border-radius: 14px;
		background: #fffdf8;
		color: #8a6c5c;
		font: inherit;
		font-size: 1.5rem;
		line-height: 1;
		cursor: pointer;
	}

	.pc-modal-close:hover {
		border-color: #e58e7f;
		background: #ffe6df;
		color: #8f352b;
	}

	.pc-modal-close:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 2px;
	}

	.pc-modal-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
		gap: 28px;
		align-items: stretch;
	}

	.pc-viewer-col {
		min-width: 0;
		height: clamp(340px, 58vh, 470px);
	}

	.pc-info-col {
		display: flex;
		flex-direction: column;
		gap: 18px;
		min-width: 0;
		padding: 6px 4px 4px 0;
	}

	.pc-modal-head {
		margin: 0 42px 0 0;
	}

	.pc-badge {
		display: inline-flex;
		align-items: center;
		height: 30px;
		padding: 0 12px;
		border-radius: 999px;
		background: #ffe7bd;
		color: #7a4d22;
		font-size: 0.76rem;
		font-weight: 800;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.pc-modal-head h2 {
		margin: 10px 0 0;
		color: #42332b;
		font-size: clamp(1.75rem, 2.7vw, 2.35rem);
		line-height: 1.08;
		letter-spacing: -0.04em;
	}

	.pc-history {
		margin: 0;
		color: #4f4036;
		font-size: 1.06rem;
		line-height: 1.65;
	}

	.pc-parts {
		display: grid;
		gap: 8px;
	}

	.pc-parts-label {
		color: #987966;
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.pc-parts-list {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.pc-part-chip {
		padding: 5px 10px;
		border: 1px solid rgba(188, 132, 96, 0.25);
		border-radius: 999px;
		background: #fbf0e2;
		color: #6b5142;
		font-size: 0.78rem;
		font-weight: 700;
	}

	.pc-next {
		display: flex;
		gap: 14px;
		align-items: flex-start;
		margin-top: auto;
		padding: 14px 15px;
		border: 2px solid rgba(188, 132, 96, 0.28);
		border-radius: 18px;
		background: #fdf1e2;
	}

	.pc-next-icon {
		display: grid;
		place-items: center;
		flex: 0 0 44px;
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: #ffe8c2;
	}

	.pc-next > div > b {
		display: block;
		margin-bottom: 4px;
		color: #4a3a31;
		font-size: 1rem;
	}

	.pc-next > div > span {
		display: block;
		color: #7d6253;
		font-size: 0.9rem;
		line-height: 1.48;
	}

	.pc-next.final {
		border-color: rgba(105, 161, 141, 0.4);
		background: #eaf7f1;
	}

	.pc-next.final > div > b {
		color: #2f5748;
	}

	.pc-next.final > div > span {
		color: #4d7567;
	}

	.exit-modal.debug-modal {
		width: min(780px, 100%);
		max-height: calc(100vh - 32px);
		overflow: auto;
		padding: 22px 24px 20px;
		text-align: left;
	}

	.debug-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.debug-head .pc-modal-close {
		position: static;
		flex: 0 0 auto;
	}

	.debug-kicker {
		color: #a2674a;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.debug-head h2 {
		margin: 4px 0 0;
		color: #42332b;
		font-size: 1.45rem;
		letter-spacing: -0.03em;
	}

	.debug-sub {
		margin: 8px 0 16px;
		color: #7d6253;
		font-size: 0.86rem;
		line-height: 1.45;
	}

	.debug-section {
		margin-top: 14px;
		padding-top: 14px;
		border-top: 1px solid rgba(188, 132, 96, 0.22);
	}

	.debug-section h3 {
		margin: 0;
		color: #42332b;
		font-size: 0.93rem;
		letter-spacing: -0.01em;
	}

	.debug-section-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
	}

	.debug-count {
		color: #987966;
		font-size: 0.76rem;
		font-weight: 700;
	}

	.debug-empty {
		margin: 10px 0 0;
		color: #987966;
		font-size: 0.86rem;
	}

	.debug-presets {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 12px 0 10px;
	}

	.debug-chip,
	.debug-action {
		height: 34px;
		padding: 0 12px;
		border: 2px solid #ead6c2;
		border-radius: 11px;
		background: #fffdf8;
		color: #6b4f3f;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease,
			transform 0.15s ease;
	}

	.debug-chip:hover,
	.debug-action:hover {
		border-color: #e39a62;
		background: #ffffff;
		transform: translateY(-1px);
	}

	.debug-chip:focus-visible,
	.debug-action:focus-visible,
	.debug-state-btn:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 2px;
	}

	.debug-module-list {
		display: grid;
		gap: 8px;
	}

	.debug-module-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 10px 12px;
		border: 2px solid #f0e1d2;
		border-radius: 14px;
		background: #fffdf8;
	}

	.debug-module-info {
		display: flex;
		align-items: center;
		flex: 1;
		gap: 10px;
		min-width: 190px;
	}

	.debug-module-num {
		display: grid;
		place-items: center;
		flex: 0 0 32px;
		width: 32px;
		height: 32px;
		border-radius: 10px;
		color: #523321;
		font-size: 0.9rem;
		font-weight: 900;
	}

	.debug-module-info b {
		display: block;
		color: #42332b;
		font-size: 0.86rem;
		line-height: 1.3;
	}

	.debug-module-info small {
		display: block;
		margin-top: 2px;
		color: #987966;
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 1.3;
	}

	.debug-state-group {
		display: inline-flex;
		gap: 4px;
		padding: 3px;
		border-radius: 12px;
		background: #f7eadc;
	}

	.debug-state-btn {
		height: 30px;
		padding: 0 9px;
		border: 0;
		border-radius: 9px;
		background: transparent;
		color: #7d6253;
		font: inherit;
		font-size: 0.76rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.debug-state-btn:hover {
		color: #42332b;
	}

	.debug-state-btn.preview {
		background: #e3f2eb;
		color: #2f5748;
	}

	.debug-state-btn.active {
		background: #ffbf73;
		color: #523321;
		box-shadow: 0 2px 0 #d6934d;
	}

	.debug-actions-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 10px;
	}

	.debug-action.off {
		background: #f1e4d8;
		color: #7d6253;
	}

	.debug-stats {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 14px;
		margin-top: 14px;
		padding: 10px 12px;
		border-radius: 12px;
		background: #2f2637;
		color: #cdbfd7;
		font-family: 'Berkeley Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
		font-size: 0.72rem;
		line-height: 1.4;
	}

	.debug-stats b {
		color: #fff2df;
		font-weight: 700;
	}

	.debug-footnote {
		margin: 10px 0 0;
		color: #a18b7b;
		font-size: 0.72rem;
		text-align: right;
	}

	.webgl-error {
		position: absolute;
		inset: 0;
		z-index: 40;
		display: grid;
		place-content: center;
		gap: 10px;
		padding: 24px;
		background: #f6e8d7;
		text-align: center;
	}

	.webgl-error h2 {
		margin: 0;
		font-size: 1.3rem;
	}

	.webgl-error p {
		margin: 0;
		max-width: 460px;
		color: #71594a;
	}


	.action-prompt {
		position: absolute;
		z-index: 10;
		left: 50%;
		bottom: 20px;
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		align-items: center;
		justify-content: center;
		gap: 9px;
		width: max-content;
		max-width: calc(100% - 32px);
		box-sizing: border-box;
		padding: 9px 15px;
		border: 2px solid rgba(188, 132, 96, 0.4);
		border-radius: 999px;
		background: rgba(255, 248, 238, 0.98);
		color: #5d4435;
		font-size: 0.86rem;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
		box-shadow: 0 10px 26px rgba(58, 32, 25, 0.24);
		transform: translateX(-50%);
		pointer-events: none;
	}

	.action-prompt.seated {
		border-color: rgba(105, 161, 141, 0.45);
		background: rgba(232, 247, 240, 0.95);
		color: #35584b;
	}

	.action-prompt kbd {
		display: inline-grid;
		place-items: center;
		min-width: 58px;
		height: 28px;
		padding: 0 10px;
		border-radius: 9px;
		background: #ffbf73;
		color: #523321;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 800;
		box-shadow: 0 3px 0 #d6934d;
	}

	.action-prompt.seated kbd {
		background: #8fd0b8;
		color: #204a3d;
		box-shadow: 0 3px 0 #62ab92;
	}

	.prompt-status {
		font-weight: 800;
	}

	.prompt-sep {
		opacity: 0.5;
	}

	.module-progress-card {
		position: absolute;
		z-index: 10;
		left: 50%;
		bottom: 20px;
		display: flex;
		align-items: center;
		gap: 12px;
		width: max-content;
		max-width: min(520px, calc(100% - 32px));
		box-sizing: border-box;
		padding: 8px 18px 8px 10px;
		border: 2px solid rgba(188, 132, 96, 0.4);
		border-radius: 999px;
		background: rgba(255, 248, 238, 0.98);
		box-shadow: 0 10px 26px rgba(58, 32, 25, 0.24);
		transform: translateX(-50%);
		pointer-events: none;
	}

	.progress-ring-wrap {
		position: relative;
		display: grid;
		place-items: center;
		flex: 0 0 48px;
		width: 48px;
		height: 48px;
	}

	.progress-ring-wrap svg {
		display: block;
	}

	.progress-pct {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		color: #42332b;
		font-size: 0.66rem;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
	}

	.progress-info {
		display: grid;
		gap: 1px;
		min-width: 0;
	}

	.progress-info b {
		overflow: hidden;
		color: #42332b;
		font-size: 0.87rem;
		font-weight: 800;
		line-height: 1.3;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.progress-info span {
		color: #7d6253;
		font-size: 0.78rem;
		font-weight: 600;
		line-height: 1.3;
		white-space: nowrap;
	}

	.modal-backdrop {
		position: absolute;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: 24px;
		background: radial-gradient(circle at 50% 42%, rgba(42, 28, 54, 0.38), rgba(15, 10, 24, 0.66));
		-webkit-backdrop-filter: blur(8px) saturate(1.05) brightness(0.86);
		backdrop-filter: blur(8px) saturate(1.05) brightness(0.86);
		animation: modalFade 0.2s ease both;
	}

	.exit-modal {
		width: min(440px, 100%);
		padding: 28px 28px 24px;
		border: 2px solid rgba(188, 132, 96, 0.42);
		border-radius: 28px;
		background: #fff8ee;
		box-shadow:
			0 28px 80px rgba(15, 9, 22, 0.55),
			inset 0 2px 0 rgba(255, 255, 255, 0.9);
		color: #4a3a31;
		text-align: center;
		animation: modalPop 0.28s cubic-bezier(0.2, 0.9, 0.25, 1.08) both;
	}

	.exit-icon {
		display: grid;
		place-items: center;
		width: 64px;
		height: 64px;
		margin: 0 auto 14px;
		border-radius: 20px;
		background: #ffedcc;
		box-shadow: inset 0 0 0 2px rgba(214, 165, 102, 0.35);
	}

	.exit-modal h2 {
		margin: 0 0 10px;
		color: #42332b;
		font-size: 1.45rem;
		letter-spacing: -0.03em;
	}

	.exit-modal p {
		margin: 0 0 22px;
		color: #7d6253;
		font-size: 0.92rem;
		line-height: 1.5;
	}

	.exit-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}

	.modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 48px;
		border: 0;
		border-radius: 14px;
		font: inherit;
		font-size: 0.96rem;
		font-weight: 800;
		cursor: pointer;
		transition:
			transform 0.15s ease,
			background 0.15s ease,
			box-shadow 0.15s ease;
	}

	.modal-btn.secondary {
		border: 2px solid #e6cfbb;
		background: #fffdf8;
		color: #6b4f3f;
		box-shadow: 0 3px 0 #dcc3ad;
	}

	.modal-btn.secondary:hover:not(:disabled) {
		background: #ffffff;
		transform: translateY(-1px);
	}

	.modal-btn.leave {
		background: #f4a595;
		color: #51261f;
		box-shadow: 0 4px 0 #cf7c6b;
	}

	.modal-btn.leave:hover:not(:disabled) {
		background: #f7b4a6;
		transform: translateY(-1px);
	}

	.modal-btn:active:not(:disabled) {
		transform: translateY(2px);
		box-shadow: 0 2px 0 rgba(120, 74, 58, 0.55);
	}

	.modal-btn:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 3px;
	}

	.modal-btn:disabled {
		cursor: default;
		opacity: 0.78;
	}

	.plant-icon {
		background: #dff3e8;
		box-shadow: inset 0 0 0 2px rgba(105, 161, 141, 0.35);
	}

	.alert-actions {
		display: flex;
		justify-content: center;
	}

	.modal-btn.single {
		min-width: 180px;
	}

	.exit-modal .spinner {
		width: 16px;
		height: 16px;
		border: 2.5px solid rgba(81, 38, 31, 0.25);
		border-top-color: #51261f;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes modalFade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes modalPop {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.96);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (max-width: 1080px) {
		.hint3d {
			bottom: 68px;
		}

		.action-prompt,
		.module-progress-card {
			bottom: 16px;
		}

		.badge3d {
			bottom: 16px;
		}
	}

	@media (max-width: 760px) {
		.exit-modal.pc-modal {
			padding: 20px 18px 22px;
		}

		.pc-modal-grid {
			grid-template-columns: 1fr;
			gap: 18px;
		}

		.pc-viewer-col {
			height: 300px;
		}

		.pc-info-col {
			gap: 14px;
			padding: 0;
		}

		.pc-next {
			margin-top: 4px;
		}
	}

	@media (max-width: 640px) {
		.user,
		.select {
			display: none;
		}
		.badge3d {
			display: none;
		}
		.hint3d {
			right: 12px;
			bottom: 12px;
			max-width: calc(100% - 24px);
			font-size: 0.7rem;
		}
		.action-prompt {
			bottom: 58px;
			font-size: 0.78rem;
			white-space: nowrap;
			text-align: center;
		}
		.module-progress-card {
			bottom: 58px;
			max-width: calc(100% - 24px);
			padding: 7px 14px 7px 9px;
		}
		.progress-info b {
			max-width: 190px;
		}
		.exit-actions {
			grid-template-columns: 1fr;
		}
		.exit-modal.pc-modal,
		.exit-modal.debug-modal {
			padding: 18px 16px;
		}
		.debug-module-row {
			align-items: flex-start;
			flex-direction: column;
		}
		.debug-state-group {
			flex-wrap: wrap;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.modal-backdrop,
		.exit-modal {
			animation: none;
		}
	}
</style>
