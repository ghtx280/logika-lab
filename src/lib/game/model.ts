import { ITEM_CATALOG } from './items';
import type { DoorSlotId } from './apartment';
import type { GraphicsSettings } from './graphicsSettings';

export const GAME_VERSION = 2 as const;

export type PlantMood = 'pod' | 'sprout' | 'healthy' | 'yellow' | 'brown' | 'dead';

export type PlantState = {
	plantedAt: string;
	growthDays: number;
	waterDates: string[];
	lastWaterDate: string | null;
	dead: boolean;
	cycle: number;
};

export type DailyState = {
	date: string;
	/** 5 випадкових простих запитань на день (для поливу рослинки). */
	plantTaskIds: string[];
	plantSolved: string[];
	wateredToday: boolean;
	/** До 5 міні-задач з написання коду на день (для коїнів). */
	miniTaskIds: string[];
	miniSolved: string[];
};

export type ItemSurface = 'floor' | 'wall' | 'desk' | 'shelf';

export type PlacedItem = {
	uid: string;
	itemId: string;
	surface: ItemSurface;
	x: number;
	y: number;
	z: number;
	rot: number;
};

export type LessonProgress = {
	courseId: number;
	moduleId: number;
	taskIds: number[];
	taskCount?: number;
	moduleLessonCount?: number;
	completedAt?: number;
};

export type GameState = {
	version: typeof GAME_VERSION;
	savedAt: number;
	plant: PlantState;
	daily: DailyState;
	coins: number;
	ownedItems: string[];
	placed: PlacedItem[];
	doors: Partial<Record<DoorSlotId, string>>;
	surfaces: {
		wall: string | null;
		floor: string | null;
		ceiling: string | null;
		window: string | null;
	};
	stats: {
		tasksCompleted: number;
		pythonTasks: number;
		completedTaskIds: string[];
		lessons: Record<string, LessonProgress>;
	};
	miniHistory: Array<{ date: string; taskId: string; coins: number; at: number }>;
	purchases: Array<{ itemId: string; price: number; at: number }>;
	prefs: { reducedMotion?: boolean; graphics?: GraphicsSettings };
};

export const PLANT_TASKS_PER_DAY = 5;
export const PLANT_FULL_DAYS = 60;

export function todayKey(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

function dateKeyToUtc(key: string): number {
	const [y, m, d] = key.split('-').map(Number);
	return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
}

export function dayDiff(from: string, to: string): number {
	return Math.round((dateKeyToUtc(to) - dateKeyToUtc(from)) / 86_400_000);
}

export function addDays(key: string, days: number): string {
	const dt = new Date(dateKeyToUtc(key) + days * 86_400_000);
	const y = dt.getUTCFullYear();
	const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
	const d = String(dt.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

function emptyDaily(today: string): DailyState {
	return {
		date: today,
		plantTaskIds: [],
		plantSolved: [],
		wateredToday: false,
		miniTaskIds: [],
		miniSolved: []
	};
}

export function createInitialGameState(today: string = todayKey(), now: number = Date.now()): GameState {
	return {
		version: GAME_VERSION,
		savedAt: now,
		plant: {
			plantedAt: today,
			growthDays: 0,
			waterDates: [],
			lastWaterDate: null,
			dead: false,
			cycle: 0
		},
		daily: emptyDaily(today),
		coins: 0,
		ownedItems: ['door-classic'],
		placed: [],
		doors: {},
		surfaces: { wall: null, floor: null, ceiling: null, window: null },
		stats: { tasksCompleted: 0, pythonTasks: 0, completedTaskIds: [], lessons: {} },
		miniHistory: [],
		purchases: [],
		prefs: {}
	};
}

function isDateKey(value: unknown): value is string {
	return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function stringArray(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function normalizeGameState(raw: unknown, today: string = todayKey()): GameState {
	const base = createInitialGameState(today);
	if (!raw || typeof raw !== 'object') return base;
	const obj = raw as Record<string, unknown>;
	// Стара схема (v1) не переноситься: великі зміни концепції.
	if (Number(obj.version) !== GAME_VERSION) return base;

	if (obj.plant && typeof obj.plant === 'object') {
		const p = obj.plant as Record<string, unknown>;
		base.plant = {
			plantedAt: isDateKey(p.plantedAt) ? p.plantedAt : today,
			growthDays: Number.isFinite(Number(p.growthDays)) ? Math.max(0, Math.floor(Number(p.growthDays))) : 0,
			waterDates: stringArray(p.waterDates).filter(isDateKey),
			lastWaterDate: isDateKey(p.lastWaterDate) ? p.lastWaterDate : null,
			dead: Boolean(p.dead),
			cycle: Number.isFinite(Number(p.cycle)) ? Math.max(0, Math.floor(Number(p.cycle))) : 0
		};
	}
	if (obj.daily && typeof obj.daily === 'object') {
		const d = obj.daily as Record<string, unknown>;
		base.daily = {
			date: isDateKey(d.date) ? d.date : today,
			plantTaskIds: stringArray(d.plantTaskIds),
			plantSolved: stringArray(d.plantSolved),
			wateredToday: Boolean(d.wateredToday),
			miniTaskIds: stringArray(d.miniTaskIds),
			miniSolved: stringArray(d.miniSolved)
		};
	}
	if (Number.isFinite(Number(obj.coins))) base.coins = Math.max(0, Math.floor(Number(obj.coins)));
	base.ownedItems = [...new Set(stringArray(obj.ownedItems))];
	if (!base.ownedItems.includes('door-classic')) base.ownedItems.push('door-classic');
	if (obj.doors && typeof obj.doors === 'object') {
		const rawDoors = obj.doors as Record<string, unknown>;
		for (const slot of ['office-living', 'living-kitchen', 'living-bath'] as const) {
			if (typeof rawDoors[slot] === 'string' && rawDoors[slot]) base.doors[slot] = String(rawDoors[slot]);
		}
	}
	if (Array.isArray(obj.placed)) {
		base.placed = obj.placed
			.map((v) => v as Record<string, unknown>)
			.filter((v) => v && typeof v === 'object' && typeof v.itemId === 'string')
			.map((v) => ({
				uid: typeof v.uid === 'string' ? v.uid : `${String(v.itemId)}-${Math.random().toString(36).slice(2, 8)}`,
				itemId: String(v.itemId),
				surface: (['floor', 'wall', 'desk', 'shelf'].includes(String(v.surface)) ? v.surface : 'floor') as ItemSurface,
				x: Number(v.x) || 0,
				y: Number(v.y) || 0,
				z: Number(v.z) || 0,
				rot: Number(v.rot) || 0
			}));
	}
	if (obj.surfaces && typeof obj.surfaces === 'object') {
		const s = obj.surfaces as Record<string, unknown>;
		base.surfaces = {
			wall: typeof s.wall === 'string' ? s.wall : null,
			floor: typeof s.floor === 'string' ? s.floor : null,
			ceiling: typeof s.ceiling === 'string' ? s.ceiling : null,
			window: typeof s.window === 'string' ? s.window : null
		};
	}
	if (obj.stats && typeof obj.stats === 'object') {
		const s = obj.stats as Record<string, unknown>;
		base.stats.tasksCompleted = Math.max(0, Math.floor(Number(s.tasksCompleted) || 0));
		base.stats.pythonTasks = Math.max(0, Math.floor(Number(s.pythonTasks) || 0));
		base.stats.completedTaskIds = stringArray(s.completedTaskIds);
		if (s.lessons && typeof s.lessons === 'object') {
			for (const [key, val] of Object.entries(s.lessons as Record<string, unknown>)) {
				const v = (val && typeof val === 'object' ? val : {}) as Record<string, unknown>;
				base.stats.lessons[key] = {
					courseId: Number(v.courseId) || 0,
					moduleId: Number(v.moduleId) || 0,
					taskIds: Array.isArray(v.taskIds) ? v.taskIds.map(Number).filter(Number.isFinite) : [],
					taskCount: Number.isFinite(Number(v.taskCount)) ? Math.max(0, Number(v.taskCount)) : undefined,
					moduleLessonCount: Number.isFinite(Number(v.moduleLessonCount))
						? Math.max(0, Number(v.moduleLessonCount))
						: undefined,
					completedAt: typeof v.completedAt === 'number' ? v.completedAt : undefined
				};
			}
		}
	}
	if (Array.isArray(obj.miniHistory)) {
		base.miniHistory = obj.miniHistory
			.map((v) => v as Record<string, unknown>)
			.filter((v) => v && typeof v === 'object')
			.map((v) => ({
				date: isDateKey(v.date) ? v.date : today,
				taskId: String(v.taskId ?? ''),
				coins: Math.max(0, Math.floor(Number(v.coins) || 0)),
				at: Number(v.at) || 0
			}));
	}
	if (Array.isArray(obj.purchases)) {
		base.purchases = obj.purchases
			.map((v) => v as Record<string, unknown>)
			.filter((v) => v && typeof v === 'object' && typeof v.itemId === 'string')
			.map((v) => ({
				itemId: String(v.itemId),
				price: Math.max(0, Math.floor(Number(v.price) || 0)),
				at: Number(v.at) || 0
			}));
	}
	if (obj.prefs && typeof obj.prefs === 'object') {
		const rawPrefs = obj.prefs as Record<string, unknown>;
		base.prefs = { reducedMotion: Boolean(rawPrefs.reducedMotion) };
		if (rawPrefs.graphics && typeof rawPrefs.graphics === 'object') {
			const g = rawPrefs.graphics as Record<string, unknown>;
			const q = g.quality;
			const quality = q === 'low' || q === 'medium' || q === 'high' || q === 'custom' ? q : 'custom';
			const shadowMapSize = Number(g.shadowMapSize);
			const fpsLimit = Number(g.fpsLimit);
			base.prefs.graphics = {
				quality,
				renderScale: Math.min(1, Math.max(0.5, Number(g.renderScale) || 1)),
				pixelCap: Math.min(2, Math.max(1, Number(g.pixelCap) || 1.5)),
				shadows: typeof g.shadows === 'boolean' ? g.shadows : true,
				shadowMapSize: shadowMapSize === 512 || shadowMapSize === 1024 || shadowMapSize === 2048 ? shadowMapSize : 2048,
				dust: typeof g.dust === 'boolean' ? g.dust : true,
				antialias: typeof g.antialias === 'boolean' ? g.antialias : quality !== 'low',
				vsync: typeof g.vsync === 'boolean' ? g.vsync : false,
				fpsLimit: [0, 30, 60, 90, 120, 144, 240].includes(fpsLimit) ? fpsLimit : 0
			};
		}
	}
	if (Number.isFinite(Number(obj.savedAt))) base.savedAt = Number(obj.savedAt);
	return base;
}

/** Скільки повних днів пропущено (0 — ще не пропущено жодного дня). */
export function missedPlantDays(plant: PlantState, today: string): number {
	if (plant.dead) return 3;
	const ref = plant.lastWaterDate ?? plant.plantedAt;
	return Math.max(0, dayDiff(ref, today) - 1);
}

export function ensureCurrentDay(
	state: GameState,
	today: string = todayKey()
): { changed: boolean; plantDied: boolean; newDay: boolean } {
	let changed = false;
	let plantDied = false;
	let newDay = false;
	if (state.daily.date !== today) {
		state.daily = emptyDaily(today);
		changed = true;
		newDay = true;
	}
	if (!state.plant.dead) {
		const missed = missedPlantDays(state.plant, today);
		if (missed >= 3) {
			state.plant.dead = true;
			state.plant.growthDays = 0;
			state.plant.waterDates = [];
			changed = true;
			plantDied = true;
		}
	}
	return { changed, plantDied, newDay };
}

export type PlantView = {
	mood: PlantMood;
	leaves: number;
	scale: number;
	growthDays: number;
	dead: boolean;
	wateredToday: boolean;
	solved: number;
	needed: number;
	canWater: boolean;
	missedDays: number;
	nextLeafIn: number;
	progressPct: number;
};

export function plantView(state: GameState, today: string = todayKey()): PlantView {
	const plant = state.plant;
	const solved =
		state.daily.date === today
			? state.daily.plantTaskIds.filter((id) => state.daily.plantSolved.includes(id)).length
			: 0;
	const needed = PLANT_TASKS_PER_DAY;
	const missed = plant.dead ? 3 : missedPlantDays(plant, today);
	const wateredToday = state.daily.date === today && state.daily.wateredToday;
	let mood: PlantMood;
	if (plant.dead || missed >= 3) mood = 'dead';
	else if (missed === 2) mood = 'brown';
	else if (missed === 1) mood = 'yellow';
	else if (plant.growthDays === 0) mood = 'pod';
	else if (plant.growthDays <= 2) mood = 'sprout';
	else mood = 'healthy';
	const leaves = plant.growthDays <= 0 ? 0 : Math.min(12, 1 + Math.floor(plant.growthDays / 5));
	const scale = 0.42 + Math.min(plant.growthDays, PLANT_FULL_DAYS) * 0.012;
	const remainder = plant.growthDays % 5;
	const nextLeafIn = plant.growthDays <= 0 ? 5 : remainder === 0 ? 5 : 5 - remainder;
	return {
		mood,
		leaves,
		scale,
		growthDays: plant.growthDays,
		dead: plant.dead,
		wateredToday,
		solved,
		needed,
		canWater: solved >= needed && !wateredToday,
		missedDays: missed,
		nextLeafIn,
		progressPct: Math.min(100, Math.round((plant.growthDays / PLANT_FULL_DAYS) * 100))
	};
}

export type WaterResult = {
	ok: boolean;
	reason: 'ok' | 'already' | 'tasks';
	sprouted: boolean;
	growthDays: number;
};

export function waterPlant(state: GameState, today: string = todayKey(), now: number = Date.now()): WaterResult {
	const day = ensureCurrentDay(state, today);
	if (day.changed) state.savedAt = now;
	const view = plantView(state, today);
	if (view.wateredToday) return { ok: false, reason: 'already', sprouted: false, growthDays: state.plant.growthDays };
	if (view.solved < PLANT_TASKS_PER_DAY) {
		return { ok: false, reason: 'tasks', sprouted: false, growthDays: state.plant.growthDays };
	}
	let sprouted = false;
	if (state.plant.dead) {
		// Порожній горщик: після поливу з'являється маленький зелений паросток.
		state.plant.dead = false;
		state.plant.plantedAt = today;
		state.plant.growthDays = 1;
		state.plant.waterDates = [today];
		state.plant.lastWaterDate = today;
		state.plant.cycle += 1;
		sprouted = true;
	} else {
		state.plant.growthDays += 1;
		state.plant.waterDates.push(today);
		state.plant.lastWaterDate = today;
	}
	state.daily.wateredToday = true;
	state.savedAt = now;
	return { ok: true, reason: 'ok', sprouted, growthDays: state.plant.growthDays };
}

export type TaskCompletionInput = {
	lessonId: number;
	moduleId: number;
	moduleIndex?: number;
	lessonIndex?: number;
	moduleLessonCount?: number;
	taskId: number;
	mechanicType?: string | null;
	status: 'done' | 'review' | 'failed' | 'in_progress';
	courseId?: number;
	taskCount?: number;
};

export type TaskCompletionResult = {
	taskAdded: boolean;
	tasksCompleted: number;
	lessonCompleted: boolean;
	newItems: string[];
};

export function recordTaskCompletion(
	state: GameState,
	input: TaskCompletionInput,
	now: number = Date.now(),
	today: string = todayKey()
): TaskCompletionResult {
	ensureCurrentDay(state, today);
	const result: TaskCompletionResult = {
		taskAdded: false,
		tasksCompleted: state.stats.tasksCompleted,
		lessonCompleted: false,
		newItems: []
	};
	if (input.status !== 'done' && input.status !== 'review') return result;
	const taskKey = String(input.taskId);
	if (!state.stats.completedTaskIds.includes(taskKey)) {
		state.stats.completedTaskIds.push(taskKey);
		state.stats.tasksCompleted += 1;
		if (input.mechanicType === 'PYTHON') state.stats.pythonTasks += 1;
		result.taskAdded = true;
	}
	const lessonKey = String(input.lessonId);
	const lesson = state.stats.lessons[lessonKey] ?? {
		courseId: input.courseId ?? 0,
		moduleId: input.moduleId,
		taskIds: []
	};
	if (!lesson.taskIds.includes(input.taskId)) lesson.taskIds.push(input.taskId);
	if (input.taskCount && input.taskCount > 0) lesson.taskCount = input.taskCount;
	if (input.moduleLessonCount && input.moduleLessonCount > 0) {
		lesson.moduleLessonCount = input.moduleLessonCount;
	}
	if (!lesson.completedAt && lesson.taskCount && lesson.taskIds.length >= lesson.taskCount) {
		lesson.completedAt = now;
		result.lessonCompleted = true;
	}
	state.stats.lessons[lessonKey] = lesson;
	result.newItems = evaluateRewardUnlocks(state, input.courseId ?? lesson.courseId, now);
	state.savedAt = now;
	result.tasksCompleted = state.stats.tasksCompleted;
	return result;
}

export function completedLessonsCount(state: GameState, courseId: number): number {
	return Object.values(state.stats.lessons).filter(
		(lesson) => lesson.courseId === courseId && Boolean(lesson.completedAt)
	).length;
}

export function completedModulesCount(state: GameState, courseId: number): number {
	const byModule = new Map<number, { total: number; done: number }>();
	for (const lesson of Object.values(state.stats.lessons)) {
		if (lesson.courseId !== courseId) continue;
		const entry = byModule.get(lesson.moduleId) ?? { total: 0, done: 0 };
		entry.total = Math.max(entry.total, lesson.moduleLessonCount ?? 0);
		if (lesson.completedAt) entry.done += 1;
		byModule.set(lesson.moduleId, entry);
	}
	let count = 0;
	for (const entry of byModule.values()) {
		if (entry.total > 0 && entry.done >= entry.total) count += 1;
	}
	return count;
}

export function evaluateRewardUnlocks(
	state: GameState,
	courseId: number,
	now: number = Date.now(),
	totalCourseLessons?: number
): string[] {
	if (!courseId) return [];
	const lessonsDone = completedLessonsCount(state, courseId);
	const modulesDone = completedModulesCount(state, courseId);
	const courseDone =
		typeof totalCourseLessons === 'number' && totalCourseLessons > 0 && lessonsDone >= totalCourseLessons;
	const unlocked: string[] = [];
	for (const item of ITEM_CATALOG) {
		if (item.kind !== 'reward' || !item.unlock) continue;
		if (item.courseId !== undefined && item.courseId !== courseId) continue;
		if (state.ownedItems.includes(item.id)) continue;
		let ok = false;
		if (item.unlock.type === 'lessons') ok = lessonsDone >= item.unlock.count;
		else if (item.unlock.type === 'modules') ok = modulesDone >= item.unlock.count;
		else if (item.unlock.type === 'course') ok = courseDone;
		if (ok) {
			state.ownedItems.push(item.id);
			unlocked.push(item.id);
		}
	}
	if (unlocked.length) state.savedAt = now;
	return unlocked;
}

export function addOwnedItem(state: GameState, itemId: string): boolean {
	if (state.ownedItems.includes(itemId)) return false;
	state.ownedItems.push(itemId);
	return true;
}

export function placeItemInRoom(
	state: GameState,
	itemId: string,
	placement: Omit<PlacedItem, 'uid' | 'itemId'>
): boolean {
	if (!state.ownedItems.includes(itemId)) return false;
	state.placed = state.placed.filter((p) => p.itemId !== itemId);
	state.placed.push({
		uid: `${itemId}-${Date.now().toString(36)}`,
		itemId,
		...placement
	});
	return true;
}

export function removePlacedItem(state: GameState, uid: string): boolean {
	const before = state.placed.length;
	state.placed = state.placed.filter((p) => p.uid !== uid);
	return state.placed.length !== before;
}

export function buyShopItem(state: GameState, itemId: string, price: number, now: number = Date.now()): boolean {
	if (state.ownedItems.includes(itemId)) return false;
	if (!Number.isFinite(price) || price < 0 || state.coins < price) return false;
	state.coins -= price;
	state.ownedItems.push(itemId);
	state.purchases.push({ itemId, price, at: now });
	return true;
}

export function applySkinItem(state: GameState, itemId: string): boolean {
	const item = ITEM_CATALOG.find((entry) => entry.id === itemId);
	if (!item || !item.skinSlot || !item.skinValue) return false;
	if (!state.ownedItems.includes(itemId)) return false;
	state.surfaces[item.skinSlot] = item.skinValue;
	return true;
}

export function completeMiniTask(
	state: GameState,
	taskId: string,
	coins: number,
	today: string = todayKey(),
	now: number = Date.now()
): { ok: boolean; awarded: number; reason?: 'not_today' | 'already' } {
	if (state.daily.date !== today) state.daily = emptyDaily(today);
	if (!state.daily.miniTaskIds.includes(taskId)) return { ok: false, awarded: 0, reason: 'not_today' };
	if (state.daily.miniSolved.includes(taskId)) return { ok: false, awarded: 0, reason: 'already' };
	state.daily.miniSolved.push(taskId);
	const amount = Math.max(1, Math.floor(coins));
	state.coins += amount;
	state.miniHistory.push({ date: today, taskId, coins: amount, at: now });
	state.savedAt = now;
	return { ok: true, awarded: amount };
}

export function markDailyPlantTaskSolved(state: GameState, taskId: string, today: string = todayKey()): boolean {
	if (state.daily.date !== today) state.daily = emptyDaily(today);
	if (!state.daily.plantTaskIds.includes(taskId)) return false;
	if (state.daily.plantSolved.includes(taskId)) return false;
	state.daily.plantSolved.push(taskId);
	return true;
}
