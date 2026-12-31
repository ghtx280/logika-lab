<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { clearSession, ensureSession, session, ENTER_AFTER_LOGIN_KEY } from '#lib/session.svelte';
	import {
		fetchDailyTasks,
		fetchPlantTasks,
		loadGameState,
		readCourseMap,
		saveCourseMap,
		saveGameState,
		submitPlantAnswer,
		waterPlantForUser
	} from '#lib/game/store';
	import {
		applySkinItem,
		buyShopItem,
		normalizeGameState,
		placeItemInRoom,
		plantView,
		removePlacedItem,
		todayKey,
		type GameState,
		type PlacedItem,
		type PlantView
	} from '#lib/game/model';
	import { ITEM_CATALOG, itemById } from '#lib/game/items';
	import {
		buildTrophyContents,
		courseModulesFromMap,
		TROPHY_CUP_ITEM_IDS,
		type TrophyContent,
		type TrophyCourseInfo
	} from '#lib/game/trophyContent';
	import type { CourseSummary } from '#lib/types';
	import type { PlantAnswer, PublicPlantQuestion } from '#lib/game/plantTypes';
	import type { DailyCodingTask } from '#lib/game/dailyTypes';
	import Room3D from '#lib/game/Room3D.svelte';
	import { APARTMENT_ENTRY_INSIDE, type DoorSlotId } from '#lib/game/apartment';
	import { preloadItemAssets } from '#lib/game/itemAssets';
	import { preloadRoomAssets } from '#lib/game/roomAssets';
	import { preloadPackAssets } from '#lib/game/packAssets';
	import { PACK_ROOM_LAYOUTS } from '#lib/game/packRoomLayouts';
	import {
		GRAPHICS_EVENT,
		GRAPHICS_KEY,
		loadGraphicsSettings,
		saveGraphicsSettings,
		type GraphicsSettings
	} from '#lib/game/graphicsSettings';
	import PlantPanel from '#lib/game/PlantPanel.svelte';
	import DebugPanel from '#lib/game/DebugPanel.svelte';
	import GraphicsPanel from '#lib/game/GraphicsPanel.svelte';
	import ComputerOS from '#lib/os/ComputerOS.svelte';
	import { resumeGameInteraction } from '#lib/game/cursorMode';

	let ready = $state(false);
	let sceneMounted = $state(false);
	let showLoader = $state(true);
	let loaderLabel = $state('Перевіряємо сесію…');
	let loaderProgress = $state(0.02);
	let entryTransition = $state(false);
	let entering = $state(false);
	let roomReady = false;
	let roomReadyResolver: (() => void) | null = null;
	let osOpen = $state(false);
	let plantOpen = $state(false);
	let plantBusy = $state(false);
	let plantMessage = $state('');
	let gameState = $state<GameState | null>(null);
	let plant = $state<PlantView | null>(null);
	let plantTasks = $state<PublicPlantQuestion[] | null>(null);
	let plantSolved = $state<string[]>([]);
	let plantTasksLoading = $state(false);
	let plantTasksError = $state('');
	let plantSubmittingId = $state<string | null>(null);
	let placementRequest = $state<{ itemId: string; requestId: number } | null>(null);
	let debugOpen = $state(false);
	let graphicsOpen = $state(false);
	const DEV_TOOLS = import.meta.env.DEV;
	let testToolsOpen = $state(false);
	let testPanelOpen = $state(false);
	let shortcutsOpen = $state(false);
	let trophyCourses = $state<Record<number, TrophyCourseInfo>>({});
	let debugDirty = false;
	let debugSaveTimer: ReturnType<typeof setTimeout> | null = null;
	let graphicsSaveTimer: ReturnType<typeof setTimeout> | null = null;
	let debugSaveChain: Promise<void> = Promise.resolve();

	type RoomDebugApi = {
		debugTeleport: (target: 'start' | 'door' | 'chair' | 'window' | 'desk') => void;
		debugSeat: () => void;
		debugStand: () => void;
	};

	const PRELOAD_PACK_IDS = [
		...new Set(
			Object.values(PACK_ROOM_LAYOUTS).flatMap((layout) =>
				layout.props.filter((prop) => prop.source === 'pack').map((prop) => prop.asset)
			)
		)
	];

	const user = $derived(session.current?.user ?? null);
	const trophyContents = $derived.by(() => {
		if (!gameState) return {} as Record<string, TrophyContent>;
		const fallback: Record<number, string> = {};
		for (const group of session.current?.groups ?? []) {
			if (group.courseId) fallback[group.courseId] = group.courseName;
		}
		return buildTrophyContents(gameState, trophyCourses, fallback);
	});

	async function loadTrophyCourses() {
		const current = session.current;
		if (!current) return;
		const ids = new Set<number>();
		for (const item of ITEM_CATALOG) {
			if ((TROPHY_CUP_ITEM_IDS as readonly string[]).includes(item.id) && item.courseId) ids.add(item.courseId);
		}
		if (!ids.size) return;
		const next = { ...trophyCourses };
		for (const id of ids) {
			const cached = readCourseMap(current.user.id, id);
			if (cached) next[id] = { name: next[id]?.name, modules: courseModulesFromMap(cached) };
		}
		if (Object.keys(next).length) trophyCourses = next;
		await Promise.all(
			[...ids].map(async (id) => {
				try {
					const course = await apiFetch<CourseSummary>('/api/logika/course/' + id);
					saveCourseMap(current.user.id, course);
					trophyCourses = {
						...trophyCourses,
						[id]: {
							name: course.name,
							modules: course.modules.map((module) => ({ id: module.id, name: module.name }))
						}
					};
				} catch {
					/* кеш або fallback-назва */
				}
			})
		);
	}

	onMount(() => {
		const onGraphicsChanged = (event: Event) => {
			const detail = (event as CustomEvent<GraphicsSettings>).detail;
			if (!detail || !gameState) return;
			gameState.prefs = { ...gameState.prefs, graphics: detail };
			if (graphicsSaveTimer) clearTimeout(graphicsSaveTimer);
			graphicsSaveTimer = setTimeout(() => {
				graphicsSaveTimer = null;
				void persistGame();
			}, 350);
		};
		window.addEventListener(GRAPHICS_EVENT, onGraphicsChanged);
		return () => {
			window.removeEventListener(GRAPHICS_EVENT, onGraphicsChanged);
			if (graphicsSaveTimer) clearTimeout(graphicsSaveTimer);
		};
	});

	function setLoader(label: string, progress: number) {
		loaderLabel = label;
		loaderProgress = Math.max(0, Math.min(1, progress));
	}

	function formatAssetName(id: string): string {
		return id.replace(/__/g, ' / ').replace(/_/g, ' ');
	}

	function handleRoomReady() {
		roomReady = true;
		const resolve = roomReadyResolver;
		roomReadyResolver = null;
		resolve?.();
	}

	function waitForRoomReady(): Promise<void> {
		if (roomReady) return Promise.resolve();
		return new Promise((resolve) => {
			roomReadyResolver = resolve;
			setTimeout(() => {
				if (roomReadyResolver === resolve) roomReadyResolver = null;
				resolve();
			}, 15000);
		});
	}

	function handleRoomEntered() {
		entryTransition = false;
		entering = false;
		ready = true;
	}

	async function prepareGame() {
		const current = session.current;
		if (!current) return;
		setLoader('Завантажуємо стан квартири…', 0.04);
		await tick();
		const state = await loadGameState(current.user.id);
		gameState = state;
		plant = plantView(state);
		plantSolved = state.daily.plantSolved;
		syncGraphicsPrefs();
		setLoader('Завантажуємо дані нагород…', 0.08);
		await tick();
		await loadTrophyCourses();
		await preloadItemAssets((loaded, total, id) => {
			setLoader(
				'Завантажуємо моделі предметів · ' + formatAssetName(id),
				0.12 + 0.28 * (loaded / Math.max(1, total))
			);
		});
		await preloadRoomAssets((loaded, total, id) => {
			setLoader(
				'Завантажуємо моделі кімнат · ' + formatAssetName(id),
				0.4 + 0.28 * (loaded / Math.max(1, total))
			);
		});
		await preloadPackAssets(PRELOAD_PACK_IDS, (loaded, total, id) => {
			setLoader(
				'Завантажуємо меблі та декор · ' + formatAssetName(id),
				0.68 + 0.22 * (loaded / Math.max(1, total))
			);
		});
		setLoader('Розставляємо кімнати, меблі та предмети…', 0.91);
		await tick();
		roomReady = false;
		sceneMounted = true;
		await tick();
		setLoader('Налаштовуємо освітлення, сонце та компілюємо шейдери…', 0.96);
		await tick();
		await waitForRoomReady();
		setLoader('Готово', 1);
		await tick();
	}

	onMount(async () => {
		const current = await ensureSession();
		if (!current) {
			goto('/login', { replace: true });
			return;
		}
		let shouldEnter = false;
		try {
			shouldEnter = sessionStorage.getItem(ENTER_AFTER_LOGIN_KEY) === '1';
			sessionStorage.removeItem(ENTER_AFTER_LOGIN_KEY);
		} catch {
			/* приватний режим */
		}
		entryTransition = shouldEnter;
		if (import.meta.env.DEV) {
			const w = window as unknown as { __openOS?: () => void; __openPlant?: () => void };
			w.__openOS = () => {
				osOpen = true;
			};
			w.__openPlant = () => openPlant();
		}
		try {
			await prepareGame();
		} catch (err) {
			console.error('[app] loading error', err);
			setLoader('Готово', 1);
		}
		showLoader = false;
		if (shouldEnter) {
			entering = true;
		} else {
			ready = true;
		}
	});

	async function refreshGame() {
		const current = session.current;
		if (!current) return;
		const state = await loadGameState(current.user.id);
		gameState = state;
		plant = plantView(state);
		plantSolved = state.daily.plantSolved;
		syncGraphicsPrefs();
	}

	function syncGraphicsPrefs() {
		if (!gameState) return;
		let localRaw: string | null = null;
		try {
			localRaw = localStorage.getItem(GRAPHICS_KEY);
		} catch {
			localRaw = null;
		}
		if (!localRaw && gameState.prefs.graphics) {
			saveGraphicsSettings(gameState.prefs.graphics);
			return;
		}
		const local = loadGraphicsSettings();
		const stored = gameState.prefs.graphics;
		if (!stored || JSON.stringify(stored) !== JSON.stringify(local)) {
			gameState.prefs = { ...gameState.prefs, graphics: local };
			void persistGame();
		}
	}

	function queueDebugSave(): Promise<void> {
		const current = session.current;
		if (!current || !gameState) return Promise.resolve();
		const snapshot = JSON.parse(JSON.stringify($state.snapshot(gameState))) as GameState;
		debugDirty = false;
		debugSaveChain = debugSaveChain
			.catch(() => {
				/* попередня помилка не блокує наступні збереження */
			})
			.then(async () => {
				await saveGameState(current.user.id, snapshot);
				if (gameState) gameState.savedAt = snapshot.savedAt;
			});
		return debugSaveChain;
	}

	async function applyDebugState(next: GameState, immediate = false) {
		gameState = normalizeGameState(next, todayKey());
		plant = plantView(gameState);
		plantSolved = gameState.daily.plantSolved;
		debugDirty = true;
		if (debugSaveTimer) {
			clearTimeout(debugSaveTimer);
			debugSaveTimer = null;
		}
		if (immediate) {
			await queueDebugSave();
		} else {
			debugSaveTimer = setTimeout(() => {
				debugSaveTimer = null;
				if (debugDirty) void queueDebugSave();
			}, 250);
		}
	}

	async function flushDebugSave() {
		if (debugSaveTimer) {
			clearTimeout(debugSaveTimer);
			debugSaveTimer = null;
		}
		if (debugDirty) return queueDebugSave();
		return debugSaveChain;
	}

	async function reloadDebugState(): Promise<GameState | null> {
		const current = session.current;
		if (!current) return null;
		await flushDebugSave();
		const state = await loadGameState(current.user.id);
		gameState = state;
		plant = plantView(state);
		plantSolved = state.daily.plantSolved;
		debugDirty = false;
		return JSON.parse(JSON.stringify($state.snapshot(state))) as GameState;
	}

	async function loadDebugDayData(): Promise<
		| { state: GameState; dailyTasks: DailyCodingTask[]; plantTasks: PublicPlantQuestion[] }
		| { error: string }
	> {
		const current = session.current;
		if (!current) return { error: 'Немає активної сесії' };
		try {
			await flushDebugSave();
			const plantRes = await fetchPlantTasks(current.user.id);
			const dailyRes = await fetchDailyTasks(current.user.id);
			const next = normalizeGameState(dailyRes.state ?? plantRes.state, todayKey());
			gameState = next;
			plant = plantView(next);
			plantSolved = next.daily.plantSolved;
			debugDirty = false;
			return {
				state: JSON.parse(JSON.stringify($state.snapshot(next))) as GameState,
				dailyTasks: dailyRes.tasks,
				plantTasks: plantRes.tasks
			};
		} catch (err) {
			return { error: err instanceof Error ? err.message : 'Не вдалося завантажити задачі дня' };
		}
	}

	function roomDebugApi(): RoomDebugApi | null {
		return (window as unknown as { __logikaRoom?: RoomDebugApi }).__logikaRoom ?? null;
	}

	function handleRoomAction(action: string) {
		const api = roomDebugApi();
		if (!api) return;
		if (action === 'seat') api.debugSeat();
		else if (action === 'stand') api.debugStand();
		else if (action.startsWith('teleport-')) {
			const target = action.slice('teleport-'.length) as 'start' | 'door' | 'chair' | 'window' | 'desk';
			api.debugTeleport(target);
		}
	}

	function toggleDebug() {
		if (debugOpen) {
			debugOpen = false;
			void flushDebugSave();
			resumeGameInteraction();
		} else {
			debugOpen = true;
		}
	}

	async function openTestScene() {
		if (!DEV_TOOLS) return;
		await flushDebugSave();
		debugOpen = false;
		testToolsOpen = true;
		testPanelOpen = true;
	}

	function toggleTestTools() {
		if (!DEV_TOOLS || !ready || !user) return;
		const next = !testToolsOpen;
		testToolsOpen = next;
		testPanelOpen = next;
		if (!next) resumeGameInteraction();
	}

	function toggleTestPanel() {
		if (!DEV_TOOLS || !testToolsOpen) return;
		testPanelOpen = !testPanelOpen;
	}

	function isEditableTarget(target: EventTarget | null): boolean {
		const el = target as HTMLElement | null;
		return Boolean(el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable));
	}

	async function openComputer() {
		await flushDebugSave();
		plantOpen = false;
		osOpen = true;
	}

	function powerOff() {
		osOpen = false;
		placementRequest = null;
		if (!plantOpen && !debugOpen && !graphicsOpen) resumeGameInteraction();
		void refreshGame();
	}

	function syncServerState(next: GameState) {
		gameState = normalizeGameState(next);
		plant = plantView(gameState);
	}

	async function persistGame() {
		const current = session.current;
		if (!current || !gameState) return;
		await saveGameState(current.user.id, gameState);
	}

	async function buyItem(itemId: string): Promise<{ ok: boolean; message: string }> {
		if (!gameState) return { ok: false, message: 'Стан ще не завантажено' };
		const def = itemById(itemId);
		if (!def || def.kind !== 'shop' || !def.price) return { ok: false, message: 'Товар недоступний' };
		if (gameState.ownedItems.includes(itemId)) return { ok: false, message: 'Ця річ уже куплена' };
		if (gameState.coins < def.price) return { ok: false, message: 'Бракує коїнів — виконай задачі дня' };
		if (!buyShopItem(gameState, itemId, def.price)) return { ok: false, message: 'Не вдалося купити' };
		await persistGame();
		return { ok: true, message: `Куплено: ${def.title}. Шукай в «Інвентарі»!` };
	}

	async function applySkin(itemId: string) {
		if (!gameState) return;
		if (!applySkinItem(gameState, itemId)) return;
		await persistGame();
	}

	async function removePlacement(uid: string) {
		if (!gameState) return;
		if (!removePlacedItem(gameState, uid)) return;
		await persistGame();
	}

	function requestPlacement(itemId: string) {
		if (!gameState) return;
		const def = itemById(itemId);
		if (!def) return;
		if (def.placement === 'none') return;
		if (!gameState.ownedItems.includes(itemId)) return;
		void flushDebugSave();
		osOpen = false;
		plantOpen = false;
		placementRequest = { itemId, requestId: Date.now() };
		if (!debugOpen && !graphicsOpen) resumeGameInteraction();
	}

	async function placeItem(placement: Omit<PlacedItem, 'uid'>) {
		if (!gameState) return;
		if (!placeItemInRoom(gameState, placement.itemId, placement)) return;
		await persistGame();
	}

	function onPlacementDone() {
		placementRequest = null;
	}

	async function openPlant() {
		plantMessage = '';
		plantOpen = true;
		await flushDebugSave();
		void loadPlantTasks();
	}

	async function loadPlantTasks() {
		const current = session.current;
		if (!current || plantTasksLoading) return;
		plantTasksLoading = true;
		plantTasksError = '';
		try {
			const res = await fetchPlantTasks(current.user.id);
			plantTasks = res.tasks;
			plantSolved = res.solved;
			gameState = res.state;
			plant = res.plant ?? plantView(res.state);
		} catch (err) {
			plantTasksError = err instanceof Error ? err.message : 'Не вдалося завантажити завдання';
		} finally {
			plantTasksLoading = false;
		}
	}

	async function answerPlantTask(taskId: string, answer: PlantAnswer) {
		const current = session.current;
		if (!current) return { correct: false };
		plantSubmittingId = taskId;
		try {
			const res = await submitPlantAnswer(current.user.id, taskId, answer);
			gameState = res.state;
			plant = res.plant ?? plantView(res.state);
			if (res.correct && !plantSolved.includes(taskId)) plantSolved = [...plantSolved, taskId];
			return { correct: res.correct, already: res.already };
		} catch {
			return { correct: false };
		} finally {
			plantSubmittingId = null;
		}
	}

	async function water() {
		const current = session.current;
		if (!current || plantBusy) return;
		plantBusy = true;
		plantMessage = '';
		try {
			const result = await waterPlantForUser(current.user.id);
			gameState = result.state;
			plant = result.plant ?? plantView(result.state);
			if (result.ok) {
				plantMessage = result.sprouted
					? 'З’явився новий зелений паросток! Рослинка знову росте.'
					: 'Рослинку полито. Гарний ріст!';
			} else if (result.reason === 'already') {
				plantMessage = 'Сьогодні рослинку вже полито.';
			} else {
				plantMessage = 'Спочатку виконай 5 простих завдань.';
			}
		} catch {
			plantMessage = 'Не вдалося полити рослинку. Спробуй ще раз.';
		} finally {
			plantBusy = false;
		}
	}

	async function logout() {
		try {
			await apiFetch('/api/auth/logout', { method: 'POST' });
		} catch {
			/* все одно чистимо локальну сесію */
		}
		clearSession();
		goto('/login', { replace: true });
	}

	async function placeDoor(slot: DoorSlotId, itemId: string | null) {
		if (!gameState) return;
		const doors = { ...(gameState.doors ?? {}) };
		if (itemId) doors[slot] = itemId;
		else delete doors[slot];
		gameState.doors = doors;
		await persistGame();
	}

	function onWindowKeydown(event: KeyboardEvent) {
		if (!ready) return;
		if (event.key === 'Escape' && shortcutsOpen) {
			event.preventDefault();
			shortcutsOpen = false;
			return;
		}
		if (
			!event.ctrlKey &&
			!event.metaKey &&
			!event.altKey &&
			!event.repeat &&
			!isEditableTarget(event.target)
		) {
			if (event.code === 'KeyH') {
				if (DEV_TOOLS && ready && user) {
					if (shortcutsOpen) {
						event.preventDefault();
						shortcutsOpen = false;
						return;
					}
					if (!osOpen && !plantOpen && !debugOpen) {
						event.preventDefault();
						shortcutsOpen = true;
						return;
					}
				}
				return;
			}
			if (event.code === 'KeyT') {
				if (DEV_TOOLS && ready && user && !osOpen && !plantOpen && !debugOpen && !shortcutsOpen) {
					event.preventDefault();
					toggleTestTools();
				}
				return;
			}
			if (event.code === 'KeyP') {
				if (DEV_TOOLS && testToolsOpen && ready && user && !osOpen && !plantOpen && !debugOpen && !shortcutsOpen) {
					event.preventDefault();
					toggleTestPanel();
				}
				return;
			}
		}
		if (event.key === 'F2') {
			event.preventDefault();
			if (DEV_TOOLS && ready && user && !shortcutsOpen) toggleDebug();
			return;
		}
		if (event.key === 'F3') {
			event.preventDefault();
			if (DEV_TOOLS && ready && user && !osOpen && !plantOpen && !debugOpen && !shortcutsOpen) toggleTestTools();
			return;
		}
		if (event.key === 'Escape' && debugOpen) {
			event.preventDefault();
			toggleDebug();
			return;
		}
		if (event.key === 'Escape' && plantOpen && !osOpen) {
			plantOpen = false;
		}
	}
</script>

<svelte:head>
	<title>Квартира · Logika Lab</title>
</svelte:head>

<svelte:window onkeydown={onWindowKeydown} />

{#if sceneMounted && user}
	<Room3D
		{user}
		{plant}
		apartment
		spawn={APARTMENT_ENTRY_INSIDE}
		entryMode={entryTransition}
		{entering}
		onEntered={handleRoomEntered}
		onReady={handleRoomReady}
		doors={gameState?.doors ?? {}}
		osOpen={showLoader || osOpen || plantOpen || debugOpen || graphicsOpen || shortcutsOpen}
		placedItems={gameState?.placed ?? []}
		surfaces={gameState?.surfaces ?? null}
		{trophyContents}
		{placementRequest}
		onPlaceItem={placeItem}
		onPlacementDone={onPlacementDone}
		onOpenComputer={openComputer}
		onPlantClick={openPlant}
		onLogout={logout}
		{testToolsOpen}
		{testPanelOpen}
		onCloseTestTools={() => {
			testPanelOpen = false;
		}}
		onOpenTestPanel={() => {
			testPanelOpen = true;
		}}
	/>
	{#if ready && user && !osOpen && !plantOpen && !debugOpen}
		<div class="pointer-events-none fixed inset-x-4 top-4 z-[14] flex items-center justify-between gap-3">
			<div class="pointer-events-auto inline-flex items-center gap-2 rounded-full border-2 border-white/60 bg-paper/95 px-3 py-1.5 text-sm font-extrabold text-ink shadow-chip">
				<span class="grid h-6 w-6 place-items-center rounded-lg bg-peach text-xs font-extrabold text-peach-ink shadow-chip" aria-hidden="true">L</span>
				<span>Квартира · Logika Lab</span>
			</div>
			<div class="pointer-events-auto flex items-center gap-2">
				{#if DEV_TOOLS}
					<button
						type="button"
						class={'min-h-9 rounded-full border-2 px-3.5 text-xs font-extrabold shadow-chip transition active:translate-y-px ' +
							(shortcutsOpen
								? 'border-peach bg-lemon text-peach-ink'
								: 'border-crust bg-paper/95 text-cocoa hover:border-peach hover:bg-cream-tint')}
						onclick={() => (shortcutsOpen = !shortcutsOpen)}
						title="Довідка шорткатів (H)"
					>? Шорткати</button>
					<button
						type="button"
						role="switch"
						aria-checked={testToolsOpen}
						class={'inline-flex min-h-9 items-center gap-2 rounded-full border-2 px-3 text-xs font-extrabold shadow-chip transition active:translate-y-px ' +
							(testToolsOpen
								? 'border-peach bg-lemon text-peach-ink'
								: 'border-crust bg-paper/95 text-cocoa hover:border-peach hover:bg-cream-tint')}
						onclick={toggleTestTools}
						title="Режим тестування (T / F3)"
					>
						<span>Тест</span>
						<span
							class={'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border-2 transition ' +
								(testToolsOpen ? 'border-peach bg-peach' : 'border-crust bg-cream-tint')}
							aria-hidden="true"
						>
							<span
								class={'absolute left-0.5 h-2.5 w-2.5 rounded-full bg-paper shadow-sm transition-transform ' +
									(testToolsOpen ? 'translate-x-[11px]' : 'translate-x-0')}
							></span>
						</span>
					</button>
				{/if}
				<button
					type="button"
					class="min-h-9 rounded-full border-2 border-crust bg-paper/95 px-3.5 text-xs font-extrabold text-cocoa shadow-chip transition hover:border-peach hover:bg-cream-tint active:translate-y-px"
					onclick={() => (graphicsOpen = true)}
					title="Налаштування графіки"
				>Графіка</button>
				<span class="hidden items-center gap-2 rounded-full border-2 border-white/60 bg-paper/95 px-3 py-1.5 text-sm font-extrabold text-ink shadow-chip sm:inline-flex">
					Привіт, <b class="text-peach-shadow">{user.firstName ?? user.fullName}</b>
				</span>
			</div>
		</div>
	{/if}
	{#if DEV_TOOLS && shortcutsOpen}
		<div class="fixed inset-0 z-[70] grid place-items-center p-4">
			<button
				type="button"
				class="absolute inset-0 h-full w-full cursor-default bg-[rgba(68,44,28,0.38)] backdrop-blur-sm"
				aria-label="Закрити довідку шорткатів"
				onclick={() => (shortcutsOpen = false)}
			></button>
			<div class="relative z-10 grid max-h-[calc(100dvh_-_2rem)] w-full max-w-[620px] gap-4 overflow-auto rounded-panel border-2 border-crust bg-paper p-5 text-ink shadow-plush" role="dialog" aria-modal="true" aria-label="Шорткати">
				<div class="flex items-start justify-between gap-3">
					<div>
						<h2 class="m-0 font-display text-xl font-bold leading-tight">Шорткати</h2>
						<p class="m-0 mt-1 text-xs font-semibold leading-relaxed text-cocoa">
							Довідка тест-режиму. Закрити — <kbd class="rounded border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-[11px] font-extrabold">H</kbd> або <kbd class="rounded border-2 border-crust bg-cream-tint px-1.5 py-0.5 text-[11px] font-extrabold">Esc</kbd>.
						</p>
					</div>
					<button
						type="button"
						class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-coral bg-coral/70 text-lg font-extrabold leading-none text-danger-ink transition hover:bg-coral active:translate-y-px"
						onclick={() => (shortcutsOpen = false)}
						aria-label="Закрити довідку шорткатів"
					>×</button>
				</div>
				<div class="grid gap-3 sm:grid-cols-2">
					<div class="grid gap-2 rounded-panel border-2 border-crust/70 bg-cream-tint/60 p-3">
						<div class="text-xs font-extrabold text-ink">Тест-режим і панель</div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">T</kbd> / <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">F3</kbd></span><span>Увімкнути / вимкнути тест-режим</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">P</kbd></span><span>Згорнути / розгорнути панель</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">H</kbd></span><span>Ця довідка шорткатів</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">F2</kbd></span><span>Debug-меню</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Esc</kbd></span><span>Курсор / закрити вікно</span></div>
					</div>
					<div class="grid gap-2 rounded-panel border-2 border-crust/70 bg-cream-tint/60 p-3">
						<div class="text-xs font-extrabold text-ink">Час доби й світло</div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">1</kbd> <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">2</kbd> <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">3</kbd> <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">4</kbd></span><span>Ранок / День / Вечір / Ніч</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">0</kbd></span><span>День (швидко)</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">G</kbd></span><span>Тіні ON / OFF</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">L</kbd></span><span>Усі лампи ON / OFF</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Ctrl</kbd> + <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">←</kbd>/<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">→</kbd></span><span>Інтенсивність сонця</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Ctrl</kbd> + <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">↑</kbd>/<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">↓</kbd></span><span>Експозиція</span></div>
					</div>
					<div class="grid gap-2 rounded-panel border-2 border-crust/70 bg-cream-tint/60 p-3">
						<div class="text-xs font-extrabold text-ink">Переміщення обʼєктів і рух</div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">M</kbd></span><span>Режим переміщення обʼєктів</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">ЛКМ</kbd></span><span>Взяти / поставити обʼєкт</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">R</kbd> / колесо</span><span>Обернути обʼєкт</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Esc</kbd> / ПКМ</span><span>Скасувати перенесення</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">N</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Q</kbd>/<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">E</kbd></span><span>NoClip · вниз / вгору</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">WASD</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Ctrl</kbd></span><span>Ходити · бігти · присісти</span></div>
					</div>
					<div class="grid gap-2 rounded-panel border-2 border-crust/70 bg-cream-tint/60 p-3">
						<div class="text-xs font-extrabold text-ink">Інспектор і тестові функції</div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">B</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">C</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">O</kbd></span><span>Рамки · колайдери · рамка під прицілом</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">1..4</kbd></span><span>Окремі лампи [T,F,M,K]</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">S</kbd> · <kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">P</kbd></span><span>Статистика · пил</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">T</kbd></span><span>До тестових стендів</span></div>
						<div class="flex items-center justify-between gap-2 text-xs font-semibold text-cocoa"><span><kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Ctrl</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">Shift</kbd>+<kbd class="rounded border-2 border-crust bg-paper px-1.5 py-0.5 font-extrabold text-ink">1..4</kbd></span><span>Пресети часу (альт.)</span></div>
					</div>
				</div>
			</div>
		</div>
	{/if}
	{#if graphicsOpen}
		<GraphicsPanel onClose={() => { graphicsOpen = false; resumeGameInteraction(); }} />
	{/if}
	{#if osOpen}
		<ComputerOS
			onPowerOff={powerOff}
			gameState={gameState}
			onStateSync={syncServerState}
			onPlaceItemRequest={requestPlacement}
			onRemovePlacement={removePlacement}
			onApplySkin={applySkin}
			onBuyItem={buyItem}
			onPlaceDoor={placeDoor}
		/>
	{/if}
	{#if DEV_TOOLS && ready && user && !osOpen && !plantOpen && !debugOpen}
		<button
			type="button"
			class="fixed bottom-4 left-4 z-[6] min-h-8 rounded-full border-2 border-white/70 bg-paper/85 px-3 text-xs font-extrabold text-cocoa shadow-chip transition hover:border-peach hover:bg-paper active:translate-y-px"
			onclick={() => (debugOpen = true)}
			title="Debug-меню (F2)"
		>F2 · Debug</button>
	{/if}
	{#if debugOpen && gameState}
		<DebugPanel
			initialState={gameState}
			{user}
			onApply={applyDebugState}
			onClose={() => {
				debugOpen = false;
				void flushDebugSave();
				resumeGameInteraction();
			}}
			onReload={reloadDebugState}
			onLoadDayData={loadDebugDayData}
			onOpenComputer={openComputer}
			onOpenPlant={openPlant}
			onStartPlacement={requestPlacement}
			onRoomAction={handleRoomAction}
			onOpenTestScene={openTestScene}
		/>
	{/if}
	{#if plantOpen && plant && !osOpen}
		<PlantPanel
			{plant}
			busy={plantBusy}
			message={plantMessage}
			tasks={plantTasks ?? []}
			solved={plantSolved}
			tasksLoading={plantTasksLoading}
			tasksError={plantTasksError}
			submittingTaskId={plantSubmittingId}
			onSubmitAnswer={answerPlantTask}
			onRetryTasks={loadPlantTasks}
			onWater={water}
			onClose={() => { plantOpen = false; resumeGameInteraction(); }}
		/>
	{/if}
{/if}

{#if showLoader}
	<main
		class="fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#fffdf8,#fff2df_60%,#ffe6c9)] px-6 py-8 font-sans text-ink"
		aria-label="Завантаження Logika Lab"
	>
		<div class="flex flex-1 flex-col items-center justify-center gap-4 text-center">
			<span class="grid h-16 w-16 place-items-center rounded-[20px] bg-peach text-[1.6rem] font-black text-peach-ink shadow-[0_5px_0_#d6934d]">G</span>
			<div class="font-display text-[clamp(2rem,5vw,2.7rem)] font-bold leading-none tracking-[-0.04em] text-ink">Logika Lab</div>
			<p class="m-0 max-w-md text-sm font-bold leading-relaxed text-cocoa">
				Готуємо квартиру до входу: завантажуємо моделі, розставляємо меблі, налаштовуємо світло та шейдери.
			</p>
		</div>
		<div class="w-full max-w-[680px] rounded-panel border-2 border-crust bg-paper/95 p-4 shadow-plush">
			<div class="mb-2 flex items-start justify-between gap-3">
				<span class="min-w-0 flex-1 text-sm font-extrabold leading-snug text-ink">{loaderLabel}</span>
				<span class="shrink-0 text-sm font-extrabold tabular-nums text-cocoa">
					{Math.round(loaderProgress * 100)}%
				</span>
			</div>
			<div
				class="h-4 overflow-hidden rounded-full border-2 border-crust bg-cream-tint"
				role="progressbar"
				aria-label={loaderLabel}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(loaderProgress * 100)}
			>
				<div
					class="h-full rounded-full bg-peach shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] transition-[width] duration-150 ease-out"
					style={`width:${Math.max(2, Math.round(loaderProgress * 100))}%`}
				></div>
			</div>
		</div>
	</main>
{/if}
