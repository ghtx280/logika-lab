<script lang="ts">
	import type { SessionUser } from '#lib/types';
	import { ITEM_CATALOG, itemById } from './items';
	import {
		addDays,
		createInitialGameState,
		evaluateRewardUnlocks,
		normalizeGameState,
		plantView,
		todayKey,
		type GameState,
		type ItemSurface,
		type PlacedItem
	} from './model';
	import type { DailyCodingTask } from './dailyTypes';
	import type { PublicPlantQuestion } from './plantTypes';

	type DebugTab = 'general' | 'items' | 'plant' | 'daily' | 'progress' | 'nav';
	type RoomDebugAction =
		| 'teleport-start'
		| 'teleport-door'
		| 'teleport-chair'
		| 'teleport-window'
		| 'teleport-desk'
		| 'seat'
		| 'stand';

	let {
		initialState,
		user = null,
		onApply,
		onClose,
		onReload,
		onLoadDayData,
		onOpenComputer,
		onOpenPlant,
		onStartPlacement,
		onRoomAction,
		onOpenTestScene
	}: {
		initialState: GameState;
		user?: SessionUser | null;
		onApply: (next: GameState, immediate?: boolean) => void | Promise<void>;
		onClose: () => void;
		onReload: () => Promise<GameState | null> | GameState | null;
		onLoadDayData: () => Promise<
			| { state: GameState; dailyTasks: DailyCodingTask[]; plantTasks: PublicPlantQuestion[] }
			| { error: string }
		>;
		onOpenComputer: () => void;
		onOpenPlant: () => void;
		onStartPlacement: (itemId: string) => void;
		onRoomAction: (action: RoomDebugAction) => void;
		onOpenTestScene: () => void;
	} = $props();

	function cloneState(value: GameState): GameState {
		return JSON.parse(JSON.stringify(value)) as GameState;
	}

	// svelte-ignore state_referenced_locally
	let draft = $state<GameState>(cloneState($state.snapshot(initialState) as GameState));
	let tab = $state<DebugTab>('general');
	let busy = $state(false);
	let feedback = $state('');
	let dailyTasks = $state<DailyCodingTask[]>([]);
	let plantQuestions = $state<PublicPlantQuestion[]>([]);
	// svelte-ignore state_referenced_locally
	let completedIdsText = $state(draft.stats.completedTaskIds.join(', '));
	let newItemId = $state('mug-python');
	let newSurface = $state<ItemSurface>('desk');
	let placementItemId = $state('');
	let genCourseId = $state(1508);
	let genModuleId = $state(1);
	let genLessonStart = $state(1);
	let genLessonCount = $state(3);
	let genTasksPerLesson = $state(1);
	let genTotalLessons = $state(0);
	let jsonText = $state('');

	const today = $derived(todayKey());
	const preview = $derived(plantView(draft));
	const allOwned = $derived(ITEM_CATALOG.every((item) => draft.ownedItems.includes(item.id)));
	const placementItems = $derived(
		ITEM_CATALOG.filter((item) => item.placement !== 'none' && item.placement !== undefined)
	);
	const skinItems = $derived(ITEM_CATALOG.filter((item) => Boolean(item.skinSlot && item.skinValue)));
	const surfaceSlots: Array<{ key: 'wall' | 'floor' | 'ceiling' | 'window'; label: string; fallback: string }> = [
		{ key: 'wall', label: 'Стіна', fallback: '#a9adb4' },
		{ key: 'floor', label: 'Підлога (тон)', fallback: '#ffffff' },
		{ key: 'ceiling', label: 'Стеля', fallback: '#bfc3c9' },
		{ key: 'window', label: 'Вікно (рама)', fallback: '#f4f1ea' }
	];

	const inputCls =
		'min-h-9 w-full min-w-0 rounded-xl border-2 border-crust bg-paper px-2.5 py-1.5 text-sm font-bold text-ink outline-none focus:border-peach-deep';
	const compactInputCls =
		'min-h-8 w-full min-w-0 rounded-xl border-2 border-crust bg-paper px-1.5 py-1 text-xs font-bold text-ink outline-none focus:border-peach-deep';
	const labelCls = 'grid min-w-0 gap-1 text-xs font-extrabold text-cocoa';
	const chipCls =
		'min-h-8 rounded-full border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink transition hover:border-peach active:translate-y-px disabled:opacity-45';
	const sectionCls = 'grid gap-3 rounded-panel border-2 border-crust bg-paper p-3.5 shadow-card';
	const tabCls = 'min-h-9 rounded-full border-2 px-3 text-xs font-extrabold transition active:translate-y-px';

	function sanitizeDraft() {
		const s = draft;
		s.coins = Math.max(0, Math.floor(Number(s.coins) || 0));
		s.plant.growthDays = Math.max(0, Math.floor(Number(s.plant.growthDays) || 0));
		s.plant.cycle = Math.max(0, Math.floor(Number(s.plant.cycle) || 0));
		if (!s.plant.plantedAt) s.plant.plantedAt = todayKey();
		s.plant.waterDates = Array.isArray(s.plant.waterDates) ? s.plant.waterDates.filter(Boolean) : [];
		s.placed = (s.placed ?? []).map((p, i) => ({
			uid: p.uid || `debug-${i}`,
			itemId: p.itemId,
			surface: (['floor', 'wall', 'desk', 'shelf'].includes(p.surface) ? p.surface : 'floor') as ItemSurface,
			x: Number.isFinite(Number(p.x)) ? Number(p.x) : 0,
			y: Number.isFinite(Number(p.y)) ? Number(p.y) : 0,
			z: Number.isFinite(Number(p.z)) ? Number(p.z) : 0,
			rot: Number.isFinite(Number(p.rot)) ? Number(p.rot) : 0
		}));
		s.stats.tasksCompleted = Math.max(0, Math.floor(Number(s.stats.tasksCompleted) || 0));
		s.stats.pythonTasks = Math.max(0, Math.floor(Number(s.stats.pythonTasks) || 0));
		if (!Array.isArray(s.stats.completedTaskIds)) s.stats.completedTaskIds = [];
		if (!s.stats.lessons || typeof s.stats.lessons !== 'object') s.stats.lessons = {};
		if (!Array.isArray(s.ownedItems)) s.ownedItems = [];
		if (!Array.isArray(s.daily.plantTaskIds)) s.daily.plantTaskIds = [];
		if (!Array.isArray(s.daily.plantSolved)) s.daily.plantSolved = [];
		if (!Array.isArray(s.daily.miniTaskIds)) s.daily.miniTaskIds = [];
		if (!Array.isArray(s.daily.miniSolved)) s.daily.miniSolved = [];
	}

	function commit(immediate = false) {
		sanitizeDraft();
		void onApply(cloneState($state.snapshot(draft) as GameState), immediate);
	}

	async function saveNow() {
		busy = true;
		feedback = '';
		try {
			sanitizeDraft();
			await onApply(cloneState($state.snapshot(draft) as GameState), true);
			feedback = 'Стан збережено.';
		} catch {
			feedback = 'Не вдалося зберегти стан.';
		} finally {
			busy = false;
		}
	}

	async function reload() {
		busy = true;
		feedback = '';
		try {
			const next = await onReload();
			if (next) {
				draft = cloneState(next);
				completedIdsText = draft.stats.completedTaskIds.join(', ');
				dailyTasks = [];
				plantQuestions = [];
				feedback = 'Стан оновлено з сервера.';
			} else {
				feedback = 'Не вдалося завантажити стан.';
			}
		} catch {
			feedback = 'Не вдалося завантажити стан.';
		} finally {
			busy = false;
		}
	}

	async function loadDayData() {
		busy = true;
		feedback = '';
		try {
			const res = await onLoadDayData();
			if ('error' in res) {
				feedback = res.error;
				return;
			}
			draft = cloneState(res.state);
			completedIdsText = draft.stats.completedTaskIds.join(', ');
			dailyTasks = res.dailyTasks;
			plantQuestions = res.plantTasks;
			feedback = 'Щоденні завдання завантажено.';
		} catch {
			feedback = 'Не вдалося завантажити щоденні завдання.';
		} finally {
			busy = false;
		}
	}

	function resetAll() {
		draft = createInitialGameState(todayKey(), Date.now());
		completedIdsText = '';
		dailyTasks = [];
		plantQuestions = [];
		commit(true);
		feedback = 'Увесь ігровий стан скинуто.';
	}

	function toggleOwned(itemId: string) {
		const idx = draft.ownedItems.indexOf(itemId);
		if (idx >= 0) {
			draft.ownedItems.splice(idx, 1);
			draft.placed = draft.placed.filter((p) => p.itemId !== itemId);
		} else {
			draft.ownedItems.push(itemId);
		}
		commit();
	}

	function setAllOwned(value: boolean) {
		draft.ownedItems = value ? ITEM_CATALOG.map((item) => item.id) : [];
		if (!value) draft.placed = [];
		commit();
	}

	function addSkin(skinSlot: string, skinValue: string, itemId?: string) {
		if (skinSlot === 'wall' || skinSlot === 'floor' || skinSlot === 'ceiling' || skinSlot === 'window') {
			draft.surfaces[skinSlot] = skinValue ? skinValue : null;
		}
		if (itemId && !draft.ownedItems.includes(itemId)) draft.ownedItems.push(itemId);
		commit();
	}

	function placementDefaults(surface: ItemSurface): Omit<PlacedItem, 'uid' | 'itemId' | 'surface'> {
		if (surface === 'desk') return { x: -0.9, y: 0.8375, z: -1.25, rot: 0 };
		if (surface === 'wall') return { x: 0.9, y: 1.5, z: -1.87, rot: 0 };
		if (surface === 'shelf') return { x: 0, y: 0.5, z: 0, rot: 0 };
		const offset = (draft.placed.length % 5) * 0.25;
		return { x: 0.7 + offset, y: 0, z: 0.55 + offset * 0.4, rot: 0 };
	}

	function addPlacement() {
		const def = itemById(newItemId);
		if (!def || def.placement === 'none' || !def.placement) return;
		if (!draft.ownedItems.includes(newItemId)) draft.ownedItems.push(newItemId);
		const surface = (['floor', 'wall', 'desk'].includes(newSurface) ? newSurface : def.placement) as ItemSurface;
		const pos = placementDefaults(surface);
		draft.placed.push({
			uid: `debug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			itemId: newItemId,
			surface,
			...pos
		});
		commit();
	}

	function removePlacement(uid: string) {
		draft.placed = draft.placed.filter((p) => p.uid !== uid);
		commit();
	}

	function setPlantGrowth(value: number) {
		draft.plant.growthDays = Math.max(0, Math.min(60, Math.floor(value)));
		draft.plant.dead = false;
		draft.plant.plantedAt = todayKey();
		draft.plant.lastWaterDate = todayKey();
		draft.plant.waterDates = [todayKey()];
		draft.daily.wateredToday = true;
		draft.daily.date = todayKey();
		commit();
	}

	function waterNow() {
		const day = todayKey();
		if (draft.plant.dead) {
			draft.plant.dead = false;
			draft.plant.plantedAt = day;
			draft.plant.growthDays = 1;
			draft.plant.cycle += 1;
			draft.plant.waterDates = [day];
		} else {
			draft.plant.growthDays += 1;
			if (!draft.plant.waterDates.includes(day)) draft.plant.waterDates.push(day);
		}
		draft.plant.lastWaterDate = day;
		draft.daily.date = day;
		draft.daily.wateredToday = true;
		commit();
	}

	function simulateSkip(days: number) {
		const day = todayKey();
		const ref = addDays(day, -(days + 1));
		draft.plant.plantedAt = draft.plant.plantedAt > ref ? ref : draft.plant.plantedAt;
		draft.plant.lastWaterDate = ref;
		draft.plant.dead = false;
		draft.daily.date = day;
		draft.daily.wateredToday = false;
		if (days >= 3) {
			draft.plant.dead = true;
			draft.plant.growthDays = 0;
			draft.plant.waterDates = [];
		}
		commit();
	}

	function revivePlant() {
		const day = todayKey();
		draft.plant.dead = false;
		draft.plant.growthDays = 1;
		draft.plant.plantedAt = day;
		draft.plant.lastWaterDate = day;
		draft.plant.waterDates = [day];
		draft.plant.cycle += 1;
		draft.daily.date = day;
		draft.daily.wateredToday = true;
		commit();
	}

	function togglePlantSolved(id: string) {
		const idx = draft.daily.plantSolved.indexOf(id);
		if (idx >= 0) draft.daily.plantSolved.splice(idx, 1);
		else draft.daily.plantSolved.push(id);
		commit();
	}

	function setAllPlantSolved(value: boolean) {
		draft.daily.date = todayKey();
		if (value) {
			draft.daily.plantSolved = [...draft.daily.plantTaskIds];
		} else {
			draft.daily.plantSolved = [];
		}
		commit();
	}

	function toggleMiniSolved(id: string) {
		const idx = draft.daily.miniSolved.indexOf(id);
		if (idx >= 0) draft.daily.miniSolved.splice(idx, 1);
		else draft.daily.miniSolved.push(id);
		commit();
	}

	function miniCoinsFor(id: string): number {
		const found = dailyTasks.find((t) => t.id === id);
		if (found) return found.coins;
		if (id.startsWith('hard-')) return 18;
		if (id.startsWith('medium-')) return 12;
		return 8;
	}

	function miniTitle(id: string): string {
		return dailyTasks.find((t) => t.id === id)?.title ?? id;
	}

	function plantPrompt(id: string): string {
		return plantQuestions.find((q) => q.id === id)?.prompt ?? id;
	}

	function solveAllMini(withCoins: boolean) {
		const day = todayKey();
		draft.daily.date = day;
		const missing = draft.daily.miniTaskIds.filter((id) => !draft.daily.miniSolved.includes(id));
		if (withCoins) {
			let total = 0;
			for (const id of missing) {
				const amount = miniCoinsFor(id);
				total += amount;
				draft.miniHistory.push({ date: day, taskId: id, coins: amount, at: Date.now() });
			}
			draft.coins += total;
		}
		draft.daily.miniSolved = [...draft.daily.miniTaskIds];
		commit();
	}

	function resetDaily() {
		draft.daily = {
			date: todayKey(),
			plantTaskIds: [],
			plantSolved: [],
			wateredToday: false,
			miniTaskIds: [],
			miniSolved: []
		};
		dailyTasks = [];
		plantQuestions = [];
		commit();
		feedback = 'Щоденний прогрес скинуто.';
	}

	function applyCompletedIds() {
		draft.stats.completedTaskIds = completedIdsText
			.split(/[\s,]+/)
			.map((x) => x.trim())
			.filter(Boolean);
		commit();
	}

	function addCompletedLessons() {
		const courseId = Math.max(0, Math.floor(Number(genCourseId) || 0));
		const moduleId = Math.max(0, Math.floor(Number(genModuleId) || 0));
		const start = Math.max(1, Math.floor(Number(genLessonStart) || 1));
		const count = Math.max(1, Math.floor(Number(genLessonCount) || 1));
		const tasksPer = Math.max(1, Math.floor(Number(genTasksPerLesson) || 1));
		for (let i = 0; i < count; i++) {
			const lessonId = start + i;
			draft.stats.lessons[String(lessonId)] = {
				courseId,
				moduleId,
				taskIds: Array.from({ length: tasksPer }, (_, k) => k + 1),
				taskCount: tasksPer,
				moduleLessonCount: count,
				completedAt: Date.now()
			};
		}
		const total = Math.max(0, Math.floor(Number(genTotalLessons) || 0));
		const unlocked = evaluateRewardUnlocks(draft, courseId, Date.now(), total > 0 ? total : undefined);
		commit();
		feedback = unlocked.length ? `Додано лекцій: ${count}. Відкрито нагород: ${unlocked.length}.` : `Додано пройдених лекцій: ${count}.`;
	}

	function evaluateRewards() {
		const courseId = Math.max(0, Math.floor(Number(genCourseId) || 0));
		const total = Math.max(0, Math.floor(Number(genTotalLessons) || 0));
		const unlocked = evaluateRewardUnlocks(draft, courseId, Date.now(), total > 0 ? total : undefined);
		commit();
		feedback = unlocked.length ? `Відкрито нагород: ${unlocked.length}.` : 'Нових нагород немає.';
	}

	function removeLesson(key: string) {
		delete draft.stats.lessons[key];
		commit();
	}

	function resetStats() {
		draft.stats = { tasksCompleted: 0, pythonTasks: 0, completedTaskIds: [], lessons: {} };
		completedIdsText = '';
		commit();
		feedback = 'Прогрес і статистику скинуто.';
	}

	function clearHistory() {
		draft.miniHistory = [];
		draft.purchases = [];
		commit();
	}

	function fillJson() {
		jsonText = JSON.stringify($state.snapshot(draft), null, 2);
		feedback = 'JSON поточного стану з’явився в полі нижче.';
	}

	function applyJson() {
		try {
			const parsed = JSON.parse(jsonText);
			const next = normalizeGameState(parsed, todayKey());
			draft = cloneState(next);
			completedIdsText = draft.stats.completedTaskIds.join(', ');
			sanitizeDraft();
			commit(true);
			feedback = 'JSON застосовано до стану гри.';
		} catch {
			feedback = 'Не вдалося застосувати JSON — перевір синтаксис.';
		}
	}

	function navigate(action: RoomDebugAction) {
		onClose();
		onRoomAction(action);
	}

	function openComputer() {
		onClose();
		onOpenComputer();
	}

	function openPlant() {
		onClose();
		onOpenPlant();
	}

	function startRoomPlacement() {
		if (!placementItemId) return;
		onClose();
		onStartPlacement(placementItemId);
	}

	function openTestScene() {
		onClose();
		onOpenTestScene();
	}

	const tabs: Array<{ id: DebugTab; label: string }> = [
		{ id: 'general', label: 'Загальне' },
		{ id: 'items', label: 'Предмети' },
		{ id: 'plant', label: 'Рослинка' },
		{ id: 'daily', label: 'Задачі дня' },
		{ id: 'progress', label: 'Прогрес' },
		{ id: 'nav', label: 'Навігація' }
	];

	function plantMoodLabel(mood: string): string {
		const labels: Record<string, string> = {
			pod: 'паросток',
			sprout: 'молода',
			healthy: 'здорова',
			yellow: 'жовта (1 пропуск)',
			brown: 'коричнева (2 пропуски)',
			dead: 'загинула'
		};
		return labels[mood] ?? mood;
	}
</script>

<div
	class="fixed inset-0 z-[200] overflow-y-auto overflow-x-hidden bg-[rgba(42,32,26,0.55)] p-3 font-sans text-ink-soft backdrop-blur-sm sm:p-5"
	role="dialog"
	aria-modal="true"
	aria-label="Debug-меню"
	tabindex="-1"
	onclick={(event) => {
		if (event.target === event.currentTarget) onClose();
	}}
	onkeydown={(event) => {
		if (event.key === 'Escape') onClose();
	}}
>
	<div class="mx-auto flex w-full max-w-[920px] flex-col overflow-hidden rounded-card border-2 border-crust bg-cream shadow-plush">
		<header class="flex flex-wrap items-center gap-2 border-b-2 border-crust bg-paper px-4 py-3">
			<div class="min-w-0 flex-1">
				<h2 class="m-0 font-display text-xl font-bold leading-tight text-ink">Debug-меню</h2>
				<p class="m-0 text-xs font-semibold text-cocoa">
					{user?.fullName ?? user?.login ?? 'учень'} · ID {user?.id ?? '—'} · F2 — відкрити/закрити · зміни зберігаються автоматично
				</p>
			</div>
			<span class="rounded-full border-2 border-crust bg-cream-tint px-2.5 py-1 text-xs font-extrabold tabular-nums text-cocoa">
				{draft.coins} коїнів
			</span>
			<button type="button" class="grid h-9 w-9 place-items-center rounded-full border-2 border-coral bg-coral/70 text-xl font-extrabold leading-none text-danger-ink transition hover:bg-coral active:translate-y-px" onclick={onClose} aria-label="Закрити debug-меню">×</button>
		</header>

		<div class="flex flex-wrap gap-1.5 border-b-2 border-crust bg-cream-tint/70 px-4 py-2.5" role="tablist" aria-label="Розділи debug-меню">
			{#each tabs as item (item.id)}
				<button
					type="button"
					role="tab"
					aria-selected={tab === item.id}
					class={`${tabCls} ${tab === item.id ? 'border-peach bg-lemon text-peach-ink shadow-chip' : 'border-crust bg-paper text-ink-soft hover:border-peach/70'}`}
					onclick={() => (tab = item.id)}
				>{item.label}</button>
			{/each}
		</div>

		<div class="grid max-h-[calc(100dvh_-_10rem)] min-h-0 gap-3 overflow-y-auto p-4" style="max-height: calc(100vh - 10rem); max-height: calc(100dvh - 10rem);">
			{#if feedback}
				<p class="m-0 rounded-control border-2 border-mint-ink/20 bg-mint px-3 py-2 text-sm font-bold text-mint-ink" role="status">{feedback}</p>
			{/if}

			{#if tab === 'general'}
				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Коїни</h3>
					<div class="flex flex-wrap items-end gap-2">
						<label class={`${labelCls} w-36`}>
							Баланс
							<input class={inputCls} type="number" min="0" bind:value={draft.coins} oninput={() => commit()} />
						</label>
						{#each [0, 10, 50, 100, 500, 999] as value (value)}
							<button type="button" class={chipCls} onclick={() => { draft.coins = value; commit(); }}>{value}</button>
						{/each}
						<button type="button" class={chipCls} onclick={() => { draft.coins = (Number(draft.coins) || 0) + 10; commit(); }}>+10</button>
						<button type="button" class={chipCls} onclick={() => { draft.coins = (Number(draft.coins) || 0) + 100; commit(); }}>+100</button>
					</div>
				</section>

				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Стан і збереження</h3>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2 text-xs font-bold text-cocoa">
						<div class="rounded-control border-2 border-crust bg-cream-tint px-3 py-2">Предметів: <b class="text-ink">{draft.ownedItems.length}</b> / {ITEM_CATALOG.length}</div>
						<div class="rounded-control border-2 border-crust bg-cream-tint px-3 py-2">У кімнаті: <b class="text-ink">{draft.placed.length}</b></div>
						<div class="rounded-control border-2 border-crust bg-cream-tint px-3 py-2">Задач: <b class="text-ink">{draft.stats.tasksCompleted}</b></div>
						<div class="rounded-control border-2 border-crust bg-cream-tint px-3 py-2">Рослинка: <b class="text-ink">{plantMoodLabel(preview.mood)}</b></div>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class="btn-plush-sm" onclick={saveNow} disabled={busy}>{busy ? 'Зберігаємо…' : 'Зберегти зараз'}</button>
						<button type="button" class="btn-soft-sm" onclick={reload} disabled={busy}>Оновити з сервера</button>
						<button type="button" class="min-h-9 rounded-control border-2 border-danger-border bg-danger-bg px-4 text-xs font-extrabold text-danger-ink transition hover:brightness-95 active:translate-y-px disabled:opacity-45" onclick={resetAll} disabled={busy}>Скинути все</button>
					</div>
					<p class="m-0 text-xs font-semibold text-cocoa">
						Скидання повертає початковий стан (0 коїнів, порожній інвентар, нова рослинка, без прогресу).
					</p>
				</section>

				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Журнали</h3>
					<div class="flex flex-wrap items-center gap-2 text-sm font-semibold text-cocoa">
						<span>Купівель: <b class="text-ink">{draft.purchases.length}</b></span>
						<span>·</span>
						<span>Задач у журналі: <b class="text-ink">{draft.miniHistory.length}</b></span>
						<button type="button" class={chipCls} onclick={clearHistory}>Очистити журнали</button>
					</div>
				</section>

				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Повний стан (JSON)</h3>
					<p class="m-0 text-xs font-semibold text-cocoa">
						Для точкового тестування будь-якого поля: заповни JSON поточним станом, відредагуй потрібні значення й застосуй.
					</p>
					<textarea
						class="min-h-36 w-full min-w-0 resize-y rounded-xl border-2 border-crust bg-paper px-2.5 py-1.5 font-mono text-xs font-bold text-ink outline-none focus:border-peach-deep"
						bind:value={jsonText}
						spellcheck="false"
						placeholder="Натисни «Заповнити JSON», щоб отримати поточний стан…"
					></textarea>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={fillJson}>Заповнити JSON</button>
						<button type="button" class={chipCls} onclick={applyJson} disabled={!jsonText.trim()}>Застосувати JSON</button>
					</div>
				</section>
			{/if}

			{#if tab === 'items'}
				<section class={sectionCls}>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="m-0 font-display text-base font-bold text-ink">Власні предмети ({draft.ownedItems.length}/{ITEM_CATALOG.length})</h3>
						<div class="flex flex-wrap gap-2">
							<button type="button" class={chipCls} onclick={() => setAllOwned(true)}>Видати всі</button>
							<button type="button" class={chipCls} onclick={() => setAllOwned(false)}>Забрати всі</button>
						</div>
					</div>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-1.5">
						{#each ITEM_CATALOG as item (item.id)}
							<label class="flex min-w-0 cursor-pointer items-start gap-2 rounded-control border-2 border-crust bg-cream-tint px-2.5 py-1.5 text-xs font-bold text-ink-soft transition hover:border-peach/70">
								<input
									type="checkbox"
									class="mt-0.5 h-4 w-4 shrink-0 accent-[#e39a62]"
									checked={draft.ownedItems.includes(item.id)}
									onchange={() => toggleOwned(item.id)}
								/>
								<span class="min-w-0 break-words">
									{item.title}
									<span class="block text-[10px] font-semibold text-cocoa">{item.kind} · {item.placement}{item.skinSlot ? ` · ${item.skinSlot}` : ''}</span>
								</span>
							</label>
						{/each}
					</div>
					<div class="flex flex-wrap gap-2">
						<span class="text-xs font-bold text-cocoa">{allOwned ? 'Усі предмети видані.' : 'Можна видати вибірково або всі.'}</span>
					</div>
				</section>

				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Поверхні та скіни</h3>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2">
						{#each surfaceSlots as slot (slot.key)}
							<div class="grid min-w-0 gap-1.5 rounded-control border-2 border-crust bg-cream-tint p-2.5">
								<div class="flex items-center justify-between gap-2">
									<span class="text-xs font-extrabold text-ink">{slot.label}</span>
									<button type="button" class="text-[11px] font-extrabold text-cocoa underline decoration-dotted hover:text-ink" onclick={() => addSkin(slot.key, '')}>скинути</button>
								</div>
								<div class="flex items-center gap-2">
									<input
										type="color"
										class="h-8 w-10 shrink-0 cursor-pointer rounded-lg border-2 border-crust bg-paper p-0.5"
										value={draft.surfaces[slot.key] ?? slot.fallback}
										oninput={(event) => addSkin(slot.key, event.currentTarget.value)}
									/>
									<span class="min-w-0 truncate font-mono text-[11px] font-bold text-cocoa">{draft.surfaces[slot.key] ?? 'стандарт'}</span>
								</div>
								{#if slot.key === 'wall' || slot.key === 'floor' || slot.key === 'ceiling' || slot.key === 'window'}
									<div class="flex flex-wrap gap-1">
										{#each skinItems.filter((it) => it.skinSlot === slot.key) as skin (skin.id)}
											<button type="button" class="rounded-lg border-2 border-crust bg-paper px-2 py-1 text-[10px] font-extrabold text-ink hover:border-peach" onclick={() => { if (skin.skinValue) addSkin(slot.key, skin.skinValue, skin.id); }}>{skin.title}</button>
										{/each}
									</div>
								{/if}
							</div>
						{/each}
					</div>
					<p class="m-0 text-xs font-semibold text-cocoa">Порожнє значення = стандартна поверхня. Скіни стін також додаються в інвентар.</p>
				</section>

				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Розстановка в кімнаті ({draft.placed.length})</h3>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
						<label class={labelCls}>
							Предмет
							<select class={inputCls} bind:value={newItemId}>
								{#each placementItems as item (item.id)}
									<option value={item.id}>{item.title}</option>
								{/each}
							</select>
						</label>
						<label class={labelCls}>
							Поверхня
							<select class={inputCls} bind:value={newSurface}>
								<option value="floor">підлога</option>
								<option value="desk">стіл</option>
								<option value="wall">стіна</option>
							</select>
						</label>
						<div class="flex items-end gap-2">
							<button type="button" class={chipCls} onclick={addPlacement}>Додати в кімнату</button>
						</div>
					</div>
					<div class="grid gap-1.5">
						{#each draft.placed as item, idx (item.uid)}
							<div class="grid grid-cols-[minmax(130px,1.4fr)_92px_repeat(4,minmax(56px,70px))_auto] items-end gap-1.5 rounded-control border-2 border-crust bg-cream-tint p-2 max-sm:grid-cols-2">
								<label class={labelCls}>
									{itemById(item.itemId)?.title ?? item.itemId}
									<input class={compactInputCls} value={item.itemId} oninput={(e) => { draft.placed[idx].itemId = e.currentTarget.value.trim(); commit(); }} />
								</label>
								<label class={labelCls}>
									Поверхня
									<select class={compactInputCls} value={item.surface} onchange={(e) => { draft.placed[idx].surface = e.currentTarget.value as ItemSurface; commit(); }}>
										<option value="floor">підлога</option>
										<option value="desk">стіл</option>
										<option value="wall">стіна</option>
										<option value="shelf">полиця</option>
									</select>
								</label>
								<label class={labelCls}>x<input class={compactInputCls} type="number" step="0.05" value={item.x} oninput={(e) => { draft.placed[idx].x = Number(e.currentTarget.value) || 0; commit(); }} /></label>
								<label class={labelCls}>y<input class={compactInputCls} type="number" step="0.05" value={item.y} oninput={(e) => { draft.placed[idx].y = Number(e.currentTarget.value) || 0; commit(); }} /></label>
								<label class={labelCls}>z<input class={compactInputCls} type="number" step="0.05" value={item.z} oninput={(e) => { draft.placed[idx].z = Number(e.currentTarget.value) || 0; commit(); }} /></label>
								<label class={labelCls}>rot<input class={compactInputCls} type="number" step="0.1" value={item.rot} oninput={(e) => { draft.placed[idx].rot = Number(e.currentTarget.value) || 0; commit(); }} /></label>
								<button type="button" class="min-h-8 rounded-full border-2 border-danger-border bg-danger-bg px-2.5 text-xs font-extrabold text-danger-ink hover:brightness-95" onclick={() => removePlacement(item.uid)} aria-label={`Прибрати ${item.itemId}`}>×</button>
							</div>
						{:else}
							<p class="m-0 text-xs font-semibold text-cocoa">У кімнаті поки нічого не розставлено.</p>
						{/each}
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => { draft.placed = []; commit(); }}>Очистити розстановку</button>
					</div>
					<div class="flex flex-wrap items-end gap-2 rounded-control border-2 border-crust bg-paper p-2.5">
						<label class={`${labelCls} min-w-[200px] flex-1`}>
							Швидка розстановка через кімнату (з валідацією місця)
							<select class={inputCls} bind:value={placementItemId}>
								<option value="">— вибери предмет —</option>
								{#each placementItems as item (item.id)}
									<option value={item.id}>{item.title}</option>
								{/each}
							</select>
						</label>
						<button type="button" class={chipCls} onclick={startRoomPlacement} disabled={!placementItemId}>Розставити в кімнаті</button>
					</div>
				</section>
			{/if}

			{#if tab === 'plant'}
				<section class={sectionCls}>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="m-0 font-display text-base font-bold text-ink">Рослинка</h3>
						<span class="rounded-full border-2 border-crust bg-cream-tint px-3 py-1 text-xs font-extrabold text-cocoa">
							Зараз: {plantMoodLabel(preview.mood)} · {preview.growthDays}/60 дн. · пропущено {preview.missedDays}
						</span>
					</div>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
						<label class={labelCls}>
							Днів росту (0–60)
							<input class={inputCls} type="number" min="0" max="60" bind:value={draft.plant.growthDays} oninput={() => commit()} />
						</label>
						<label class={labelCls}>
							Дата посадки
							<input class={inputCls} type="date" bind:value={draft.plant.plantedAt} oninput={() => commit()} />
						</label>
						<label class={labelCls}>
							Останній полив
							<input class={inputCls} type="date" value={draft.plant.lastWaterDate ?? ''} oninput={(e) => { draft.plant.lastWaterDate = e.currentTarget.value || null; commit(); }} />
						</label>
						<label class={labelCls}>
							Цикл
							<input class={inputCls} type="number" min="0" bind:value={draft.plant.cycle} oninput={() => commit()} />
						</label>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<label class="inline-flex cursor-pointer items-center gap-2 rounded-control border-2 border-crust bg-cream-tint px-3 py-1.5 text-xs font-extrabold text-ink">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={draft.plant.dead} onchange={(e) => { draft.plant.dead = e.currentTarget.checked; commit(); }} />
							Загинула (порожній горщик)
						</label>
						<label class="inline-flex cursor-pointer items-center gap-2 rounded-control border-2 border-crust bg-cream-tint px-3 py-1.5 text-xs font-extrabold text-ink">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={draft.daily.wateredToday} onchange={(e) => { draft.daily.wateredToday = e.currentTarget.checked; draft.daily.date = todayKey(); commit(); }} />
							Полито сьогодні
						</label>
					</div>
					<div class="flex flex-wrap gap-2">
						{#each [0, 1, 2, 5, 10, 20, 30, 45, 60] as days (days)}
							<button type="button" class={chipCls} onclick={() => setPlantGrowth(days)}>{days} дн.</button>
						{/each}
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class="btn-plush-sm" onclick={waterNow}>Полити зараз (+1 день)</button>
						<button type="button" class={chipCls} onclick={revivePlant}>Оживити паросток</button>
						<button type="button" class={chipCls} onclick={() => { draft.plant.dead = true; draft.plant.growthDays = 0; draft.plant.waterDates = []; commit(); }}>Зробити порожній горщик</button>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => simulateSkip(1)}>Симулювати 1 пропуск (жовта)</button>
						<button type="button" class={chipCls} onclick={() => simulateSkip(2)}>2 пропуски (коричнева)</button>
						<button type="button" class={chipCls} onclick={() => simulateSkip(3)}>3 пропуски (загибель)</button>
					</div>
					<div class="flex flex-wrap gap-2 text-xs font-bold text-cocoa">
						<span>Завдання поливу: {draft.daily.plantSolved.filter((id) => draft.daily.plantTaskIds.includes(id)).length} / 5</span>
						<span>·</span>
						<span>Можна полити: {preview.canWater ? 'так' : 'ні'}</span>
						<span>·</span>
						<span>Прогрес: {preview.progressPct}%</span>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => { draft.plant.waterDates = []; commit(); }}>Очистити історію поливів</button>
						<button type="button" class={chipCls} onclick={() => { const d = todayKey(); if (!draft.plant.waterDates.includes(d)) draft.plant.waterDates.push(d); draft.plant.lastWaterDate = d; draft.plant.plantedAt = d; commit(); }}>Полив сьогодні в історію</button>
					</div>
				</section>
			{/if}

			{#if tab === 'daily'}
				<section class={sectionCls}>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="m-0 font-display text-base font-bold text-ink">Щоденні завдання · {draft.daily.date}</h3>
						<button type="button" class={chipCls} onclick={loadDayData} disabled={busy}>{busy ? 'Завантажуємо…' : 'Підтягнути задачі дня'}</button>
					</div>
					<p class="m-0 text-xs font-semibold text-cocoa">
						Щоб побачити тексти завдань і згенерувати набір на сьогодні, натисни «Підтягнути задачі дня».
					</p>

					<div class="grid gap-2 rounded-control border-2 border-crust bg-cream-tint p-2.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<strong class="text-sm font-extrabold text-ink">Завдання для поливу ({draft.daily.plantSolved.filter((id) => draft.daily.plantTaskIds.includes(id)).length}/{draft.daily.plantTaskIds.length || 5})</strong>
							<div class="flex flex-wrap gap-2">
								<button type="button" class={chipCls} onclick={() => setAllPlantSolved(true)}>Усі виконані</button>
								<button type="button" class={chipCls} onclick={() => setAllPlantSolved(false)}>Скинути</button>
							</div>
						</div>
						{#if draft.daily.plantTaskIds.length === 0}
							<p class="m-0 text-xs font-semibold text-cocoa">Набір завдань ще не згенеровано.</p>
						{:else}
							<div class="grid gap-1.5">
								{#each draft.daily.plantTaskIds as id, idx (id)}
									<label class="flex min-w-0 cursor-pointer items-start gap-2 rounded-xl border-2 border-crust bg-paper px-2.5 py-1.5 text-xs font-bold text-ink-soft">
										<input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[#e39a62]" checked={draft.daily.plantSolved.includes(id)} onchange={() => togglePlantSolved(id)} />
										<span class="min-w-0 break-words"><span class="text-cocoa">{idx + 1}.</span> {plantPrompt(id)}</span>
									</label>
								{/each}
							</div>
						{/if}
					</div>

					<div class="grid gap-2 rounded-control border-2 border-crust bg-cream-tint p-2.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<strong class="text-sm font-extrabold text-ink">Кодинг-задачі ({draft.daily.miniSolved.filter((id) => draft.daily.miniTaskIds.includes(id)).length}/{draft.daily.miniTaskIds.length || 5})</strong>
							<div class="flex flex-wrap gap-2">
								<button type="button" class={chipCls} onclick={() => solveAllMini(false)}>Усі виконані</button>
								<button type="button" class={chipCls} onclick={() => solveAllMini(true)}>Усі + коїни</button>
								<button type="button" class={chipCls} onclick={() => { draft.daily.miniSolved = []; commit(); }}>Скинути</button>
							</div>
						</div>
						{#if draft.daily.miniTaskIds.length === 0}
							<p class="m-0 text-xs font-semibold text-cocoa">Набір задач ще не згенеровано.</p>
						{:else}
							<div class="grid gap-1.5">
								{#each draft.daily.miniTaskIds as id, idx (id)}
									<label class="flex min-w-0 cursor-pointer items-start gap-2 rounded-xl border-2 border-crust bg-paper px-2.5 py-1.5 text-xs font-bold text-ink-soft">
										<input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[#e39a62]" checked={draft.daily.miniSolved.includes(id)} onchange={() => toggleMiniSolved(id)} />
										<span class="min-w-0 break-words">
											<span class="text-cocoa">{idx + 1}.</span> {miniTitle(id)}
											<span class="ml-1 rounded-full bg-lemon px-1.5 py-0.5 text-[10px] font-extrabold text-peach-ink">+{miniCoinsFor(id)}</span>
										</span>
									</label>
								{/each}
							</div>
						{/if}
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => { draft.daily.date = todayKey(); commit(); }}>Дата = сьогодні</button>
						<button type="button" class={chipCls} onclick={resetDaily}>Скинути щоденний прогрес</button>
					</div>
				</section>
			{/if}

			{#if tab === 'progress'}
				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Статистика</h3>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2">
						<label class={labelCls}>
							Виконано завдань
							<input class={inputCls} type="number" min="0" bind:value={draft.stats.tasksCompleted} oninput={() => commit()} />
						</label>
						<label class={labelCls}>
							Python-завдань
							<input class={inputCls} type="number" min="0" bind:value={draft.stats.pythonTasks} oninput={() => commit()} />
						</label>
						<label class={labelCls}>
							reducedMotion
							<span class="flex min-h-9 items-center gap-2 rounded-xl border-2 border-crust bg-paper px-2.5 text-sm font-bold text-ink">
								<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={Boolean(draft.prefs.reducedMotion)} onchange={(e) => { draft.prefs.reducedMotion = e.currentTarget.checked; commit(); }} />
								Зменшити анімації
							</span>
						</label>
					</div>
					<label class={labelCls}>
						completedTaskIds (через кому або з нового рядка)
						<textarea class="min-h-20 w-full min-w-0 resize-y rounded-xl border-2 border-crust bg-paper px-2.5 py-1.5 font-mono text-xs font-bold text-ink outline-none focus:border-peach-deep" bind:value={completedIdsText} oninput={applyCompletedIds}></textarea>
					</label>
				</section>

				<section class={sectionCls}>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="m-0 font-display text-base font-bold text-ink">Пройдені уроки ({Object.keys(draft.stats.lessons).length})</h3>
						<button type="button" class={chipCls} onclick={resetStats}>Скинути прогрес</button>
					</div>
					<div class="grid gap-1.5">
						{#each Object.entries(draft.stats.lessons) as [key, lesson] (key)}
							<div class="flex min-w-0 items-center gap-2 rounded-control border-2 border-crust bg-cream-tint px-2.5 py-1.5 text-xs font-bold text-ink-soft">
								<span class="min-w-0 flex-1 break-words">
									урок #{key} · курс {lesson.courseId} · модуль {lesson.moduleId} · завдань {lesson.taskIds.length}{lesson.taskCount ? `/${lesson.taskCount}` : ''}
									{#if lesson.completedAt} · <span class="text-mint-ink">завершено</span>{/if}
								</span>
								<button type="button" class="min-h-7 rounded-full border-2 border-danger-border bg-danger-bg px-2 text-[11px] font-extrabold text-danger-ink" onclick={() => removeLesson(key)}>×</button>
							</div>
						{:else}
							<p class="m-0 text-xs font-semibold text-cocoa">Пройдених уроків немає.</p>
						{/each}
					</div>
					<div class="grid grid-cols-[repeat(auto-fit,minmax(105px,1fr))] gap-2 rounded-control border-2 border-crust bg-cream-tint p-2.5">
						<label class={labelCls}>courseId<input class={inputCls} type="number" bind:value={genCourseId} /></label>
						<label class={labelCls}>moduleId<input class={inputCls} type="number" bind:value={genModuleId} /></label>
						<label class={labelCls}>з уроку №<input class={inputCls} type="number" min="1" bind:value={genLessonStart} /></label>
						<label class={labelCls}>лекцій<input class={inputCls} type="number" min="1" bind:value={genLessonCount} /></label>
						<label class={labelCls}>завдань/урок<input class={inputCls} type="number" min="1" bind:value={genTasksPerLesson} /></label>
						<label class={labelCls}>всього в курсі<input class={inputCls} type="number" min="0" bind:value={genTotalLessons} /></label>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class="btn-plush-sm" onclick={addCompletedLessons}>Додати пройдені лекції</button>
						<button type="button" class="btn-soft-sm" onclick={evaluateRewards}>Оцінити нагороди</button>
					</div>
					<p class="m-0 text-xs font-semibold text-cocoa">
						Генератор створює завершені уроки й одразу перевіряє нагороди за уроки/модулі/курс (якщо вказано «всього в курсі»).
					</p>
				</section>
			{/if}

			{#if tab === 'nav'}
				<section class={sectionCls}>
					<h3 class="m-0 font-display text-base font-bold text-ink">Навігація кімнатою</h3>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => navigate('teleport-start')}>Старт кімнати</button>
						<button type="button" class={chipCls} onclick={() => navigate('teleport-door')}>До дверей</button>
						<button type="button" class={chipCls} onclick={() => navigate('teleport-chair')}>До стільця</button>
						<button type="button" class={chipCls} onclick={() => navigate('teleport-window')}>До вікна</button>
						<button type="button" class={chipCls} onclick={() => navigate('teleport-desk')}>До столу</button>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class={chipCls} onclick={() => navigate('seat')}>Сісти за стіл</button>
						<button type="button" class={chipCls} onclick={() => navigate('stand')}>Встати зі стільця</button>
					</div>
					<div class="flex flex-wrap gap-2">
						<button type="button" class="btn-plush-sm" onclick={openComputer}>Відкрити комп'ютер</button>
						<button type="button" class="btn-soft-sm" onclick={openPlant}>Відкрити рослинку</button>
					</div>
					<div class="grid gap-1.5 rounded-control border-2 border-peach/50 bg-lemon/40 p-2.5">
						<span class="text-xs font-extrabold text-ink">Тестові інструменти (F3)</span>
						<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
							Панель освітлення, інспектор об’єктів, колайдери, рамки та No Clip прямо в квартирі. Тестові стенди — за квартирою, туди можна долетіти через No Clip (N).
						</p>
						<button type="button" class="btn-plush-sm self-start" onclick={openTestScene}>Увімкнути тестові інструменти →</button>
					</div>
				</section>
			{/if}
		</div>
	</div>
</div>
