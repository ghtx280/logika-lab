export const GAME_VERSION = 1 as const;

export type ComputerStyle = 'retro' | 'crt' | 'laptop' | 'creative' | 'modular' | 'console' | 'quantum';

export type ModuleTheme = {
	key: string;
	name: string;
	shortName: string;
	style: ComputerStyle;
	accent: string;
	glow: string;
	parts: string[];
	history: string;
	secret: {
		title: string;
		lines: string[];
		note: string;
	};
};

export const MODULE_THEMES: ModuleTheme[] = [
	{
		key: 'm1',
		name: 'Ретро-термінал',
		shortName: 'Ретро',
		style: 'retro',
		accent: '#6fd08c',
		glow: '#9bffb5',
		parts: ['Корпус', 'Плата', 'Екран', 'Клавіатура'],
		history: "Перфокарти — справжня класика обчислень: у 1801 році Жаккар керував ними ткацьким верстатом, а у 1890-му Голлеріт прискорив перепис США. Перші машини читали тисячі карток, і кожна була як маленька команда.",
		secret: {
			title: 'Секрет першого модуля',
			lines: [
				'+-----------+',
				'|  HELLO!   |',
				'|  >_        |',
				'+-----------+',
				'',
				'print("Ти вже говориш з Python!")'
			],
			note: 'Ретро-термінал увімкнувся. Це твій перший справжній Hello, World!'
		}
	},
	{
		key: 'm2',
		name: 'CRT-комп\'ютер',
		shortName: 'CRT',
		style: 'crt',
		accent: '#7cc4ff',
		glow: '#a8dcff',
		parts: ['Системний блок', 'Монітор', 'Клавіатура', 'Миша', 'Живлення'],
		history: "IBM PC (1981) задав стандарт персонального комп'ютера: відкрита архітектура, системний блок, монітор і клавіатура. Саме таким машинам судилося прийти майже в кожен дім.",
		secret: {
			title: 'Секрет другого модуля',
			lines: [
				'while (alive) {',
				'    learn();',
				'    repeat();',
				'}',
				'',
				'// Цикли — це суперсила!'
			],
			note: 'CRT-монітор ледь помітно мерехтить. Умови й цикли тепер підкоряються тобі.'
		}
	},
	{
		key: 'm3',
		name: 'Компактний ноутбук',
		shortName: 'Ноутбук',
		style: 'laptop',
		accent: '#c7a2ff',
		glow: '#dfccff',
		parts: ['Корпус', 'Екран', 'Клавіатура/тачпад', 'Батарея'],
		history: "Osborne 1 (1981) — один із перших справжніх портативних комп'ютерів: екран, клавіатура й живлення в одному корпусі. Важив він чимало, але його вже можна було носити з собою.",
		secret: {
			title: 'Секрет третього модуля',
			lines: [
				'def secret(name):',
				'    return f"{name}, ти — творець функцій!"',
				'',
				'secret("Programmer")'
			],
			note: 'Ноутбук відкрив завдання-функцію. Тепер ти можеш пакувати код у власні команди.'
		}
	},
	{
		key: 'm4',
		name: 'Творча станція',
		shortName: 'Turtle',
		style: 'creative',
		accent: '#ffb86c',
		glow: '#ffd6a0',
		parts: ['Рама', 'Екран', 'Плата', 'Пам\'ять', 'Живлення', 'Стилус', 'Підставка'],
		history: "Turtle Graphics придумав Сеймур Пейперт ще у 1967 році: черепаха виконує команди й малює слід. А у 1984-му Macintosh зробив графіку й мишку звичними для всіх.",
		secret: {
			title: 'Секрет четвертого модуля',
			lines: [
				'    /\\',
				'   /  \\___',
				'  /   /  /',
				'  \\__\\_/',
				'',
				'forward(100) · right(90) · творчість'
			],
			note: 'Стилус намалював на екрані черепаху. Turtle відкриває цілий світ візерунків!'
		}
	},
	{
		key: 'm5',
		name: 'Модульний ігровий ПК',
		shortName: 'OOP ПК',
		style: 'modular',
		accent: '#ff6b9d',
		glow: '#ff9dbe',
		parts: ['Корпус', 'БЖ', 'Материнка', 'CPU', 'RAM', 'GPU', 'SSD', 'Кулер', 'Кабелі', 'RGB'],
		history: "У 1996 році 3dfx Voodoo зробив 3D-ігри справжніми, а ентузіасти навчилися збирати потужний ПК з окремих деталей: материнка, процесор, пам'ять, відеокарта — усе, як конструктор.",
		secret: {
			title: 'Секрет п\'ятого модуля',
			lines: [
				'class Hero:',
				'    def __init__(self, name):',
				'        self.name = name',
				'    def power(self):',
				'        return "Я можу все!"',
				'',
				'Hero("Учень").power()'
			],
			note: 'RGB-підсвітка спалахнула. Класи й об\'єкти — це твоя нова суперсила.'
		}
	},
	{
		key: 'm6',
		name: 'Ігрова станція',
		shortName: 'Game PC',
		style: 'console',
		accent: '#66e3d4',
		glow: '#a2fff4',
		parts: ['Корпус', '144Hz монітор', 'GPU', 'Клавіатура', 'Миша', 'Геймпад'],
		history: "Від Pong (1972) до сучасних ігор з частотою 144 Гц: ігрова станція — це швидкий екран, точна миша й сотні кадрів за секунду. І все це — твоїми руками.",
		secret: {
			title: 'Секрет шостого модуля',
			lines: [
				'pygame.init()',
				'screen = pygame.display.set_mode((640, 480))',
				'game_over = False',
				'',
				'// Game Over? Ні — Level Up!'
			],
			note: '144 Гц — і жодного лага. Ти збираєш власні ігри на Pygame!'
		}
	},
	{
		key: 'm7',
		name: 'Супер-квантовий ПК',
		shortName: 'Quantum',
		style: 'quantum',
		accent: '#7da8ff',
		glow: '#b6d0ff',
		parts: ['Квантове ядро', 'Процесор', 'Голограма-екран', 'Енергоблок'],
		history: "Квантові комп'ютери використовують кубіти, які можуть бути в суперпозиції. Це експериментальні машини, але сама ідея вже змінює науку.",
		secret: {
			title: 'Фінальний секрет',
			lines: [
				'     .  *  .',
				'  *   |\\/|   *',
				'      |/\\|',
				'     .  *  .',
				'',
				'Ти зібрав квантовий ПК і став справжнім програмістом!'
			],
			note: 'Квантове ядро стабільне. Попереду — великі проєкти й нові відкриття.'
		}
	}
];

export function themeForModule(moduleIndex: number): ModuleTheme {
	return (
		MODULE_THEMES[moduleIndex] ?? {
			...MODULE_THEMES[MODULE_THEMES.length - 1],
			key: `module-${moduleIndex}`,
			name: 'Навчальний комп\'ютер',
			shortName: 'ПК',
			parts: ['Корпус', 'Екран', 'Клавіатура', 'Пам\'ять'],
			history: 'Кожен великий проєкт починається з першої деталі.'
		}
	);
}

export type DecorationId =
	| 'mug'
	| 'books'
	| 'poster-code'
	| 'headphones'
	| 'frame'
	| 'neon'
	| 'poster-arcade';

export type AchievementDef = {
	id: string;
	title: string;
	description: string;
	icon: string;
	decoration: DecorationId;
	setId: 'hacker' | 'retro';
};

export const ACHIEVEMENTS: AchievementDef[] = [
	{
		id: 'first_task',
		title: 'Перший крок',
		description: 'Виконано перше завдання',
		icon: '✦',
		decoration: 'mug',
		setId: 'retro'
	},
	{
		id: 'first_part',
		title: 'Перша деталь',
		description: 'Отримано першу деталь комп\'ютера',
		icon: '⚙',
		decoration: 'books',
		setId: 'hacker'
	},
	{
		id: 'coder',
		title: 'Кодер',
		description: 'Виконано Python-завдання',
		icon: '{ }',
		decoration: 'poster-code',
		setId: 'hacker'
	},
	{
		id: 'warmup',
		title: 'Розминка',
		description: '5 простих завдань за один день',
		icon: '5×',
		decoration: 'headphones',
		setId: 'retro'
	},
	{
		id: 'first_water',
		title: 'Садівник',
		description: 'Перший полив кімнатної рослинки',
		icon: '✿',
		decoration: 'frame',
		setId: 'retro'
	},
	{
		id: 'green_thumb',
		title: 'Зелений палець',
		description: '5 днів росту рослинки',
		icon: '♧',
		decoration: 'neon',
		setId: 'hacker'
	},
	{
		id: 'module_built',
		title: 'Перший ПК',
		description: 'Зібрано комп\'ютер із деталей модуля',
		icon: '▣',
		decoration: 'poster-arcade',
		setId: 'hacker'
	}
];

export const ROOM_SETS: Array<{ id: 'hacker' | 'retro'; name: string; icon: string; achievementIds: string[] }> = [
	{
		id: 'hacker',
		name: 'Хакерська нора',
		icon: '⌘',
		achievementIds: ['first_part', 'coder', 'green_thumb', 'module_built']
	},
	{
		id: 'retro',
		name: 'Ретро-кут',
		icon: '▣',
		achievementIds: ['first_task', 'warmup', 'first_water']
	}
];

export function decorationForAchievement(id: string): DecorationId | null {
	return ACHIEVEMENTS.find((a) => a.id === id)?.decoration ?? null;
}

export type LessonGameEntry = {
	moduleId: number;
	moduleIndex: number;
	lessonIndex: number;
	partEarned: boolean;
	earnedAt?: number;
	completedTaskIds: number[];
	lastTaskAt?: number;
};

export type PlantState = {
	plantedAt: string;
	waterDates: string[];
	growthDays: number;
	lastWaterDate: string | null;
	cycle: number;
};

export type GameStats = {
	tasksCompleted: number;
	pythonTasks: number;
	partsEarned: number;
	modulesBuilt: number;
	plantsWatered: number;
	maxGrowthDays: number;
};

export type GameState = {
	version: typeof GAME_VERSION;
	savedAt: number;
	lessons: Record<string, LessonGameEntry>;
	modules: Record<string, { completedAt?: number; secretSeen?: boolean }>;
	plant: PlantState;
	warmup: { date: string; taskIds: number[] };
	achievements: Record<string, number>;
	stats: GameStats;
	prefs: { reducedMotion?: boolean };
};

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

export function createInitialGameState(today: string = todayKey(), now: number = Date.now()): GameState {
	return {
		version: GAME_VERSION,
		savedAt: now,
		lessons: {},
		modules: {},
		plant: {
			plantedAt: today,
			waterDates: [],
			growthDays: 0,
			lastWaterDate: null,
			cycle: 0
		},
		warmup: { date: today, taskIds: [] },
		achievements: {},
		stats: {
			tasksCompleted: 0,
			pythonTasks: 0,
			partsEarned: 0,
			modulesBuilt: 0,
			plantsWatered: 0,
			maxGrowthDays: 0
		},
		prefs: {}
	};
}

export function normalizeGameState(raw: unknown, today: string = todayKey()): GameState {
	const base = createInitialGameState(today);
	if (!raw || typeof raw !== 'object') return base;
	const obj = raw as Record<string, unknown>;
	const lessonsRaw = obj.lessons && typeof obj.lessons === 'object' ? (obj.lessons as Record<string, unknown>) : {};
	for (const [key, value] of Object.entries(lessonsRaw)) {
		if (!value || typeof value !== 'object') continue;
		const e = value as Record<string, unknown>;
		const moduleId = Number(e.moduleId);
		if (!Number.isFinite(moduleId)) continue;
		base.lessons[key] = {
			moduleId,
			moduleIndex: Number.isFinite(Number(e.moduleIndex)) ? Number(e.moduleIndex) : 0,
			lessonIndex: Number.isFinite(Number(e.lessonIndex)) ? Number(e.lessonIndex) : 0,
			partEarned: Boolean(e.partEarned),
			earnedAt: typeof e.earnedAt === 'number' ? e.earnedAt : undefined,
			completedTaskIds: Array.isArray(e.completedTaskIds)
				? e.completedTaskIds.map((n) => Number(n)).filter((n) => Number.isFinite(n))
				: [],
			lastTaskAt: typeof e.lastTaskAt === 'number' ? e.lastTaskAt : undefined
		};
	}
	const modulesRaw = obj.modules && typeof obj.modules === 'object' ? (obj.modules as Record<string, unknown>) : {};
	for (const [key, value] of Object.entries(modulesRaw)) {
		if (!value || typeof value !== 'object') continue;
		const m = value as Record<string, unknown>;
		base.modules[key] = {
			completedAt: typeof m.completedAt === 'number' ? m.completedAt : undefined,
			secretSeen: Boolean(m.secretSeen)
		};
	}
	if (obj.plant && typeof obj.plant === 'object') {
		const p = obj.plant as Record<string, unknown>;
		const plantedAt = typeof p.plantedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.plantedAt) ? p.plantedAt : today;
		const waterDates = Array.isArray(p.waterDates)
			? p.waterDates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
			: [];
		const growthDays = Number.isFinite(Number(p.growthDays)) ? Math.max(0, Number(p.growthDays)) : waterDates.length;
		const lastWaterDate =
			typeof p.lastWaterDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.lastWaterDate)
				? p.lastWaterDate
				: waterDates[waterDates.length - 1] ?? null;
		base.plant = {
			plantedAt,
			waterDates,
			growthDays,
			lastWaterDate,
			cycle: Number.isFinite(Number(p.cycle)) ? Math.max(0, Number(p.cycle)) : 0
		};
	}
	if (obj.warmup && typeof obj.warmup === 'object') {
		const w = obj.warmup as Record<string, unknown>;
		const date = typeof w.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.date) ? w.date : today;
		const taskIds = Array.isArray(w.taskIds)
			? w.taskIds.map((n) => Number(n)).filter((n) => Number.isFinite(n))
			: [];
		base.warmup = { date, taskIds };
	}
	if (obj.achievements && typeof obj.achievements === 'object') {
		for (const [id, at] of Object.entries(obj.achievements as Record<string, unknown>)) {
			if (typeof at === 'number' && Number.isFinite(at)) base.achievements[id] = at;
		}
	}
	if (obj.stats && typeof obj.stats === 'object') {
		const s = obj.stats as Record<string, unknown>;
		for (const key of Object.keys(base.stats) as Array<keyof GameStats>) {
			const n = Number(s[key]);
			if (Number.isFinite(n) && n >= 0) base.stats[key] = n;
		}
	}
	if (obj.prefs && typeof obj.prefs === 'object') {
		base.prefs = { reducedMotion: Boolean((obj.prefs as Record<string, unknown>).reducedMotion) };
	}
	if (typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt)) base.savedAt = obj.savedAt;
	return base;
}

export function ensureCurrentDay(
	state: GameState,
	today: string = todayKey()
): { changed: boolean; plantDied: boolean; warmupReset: boolean } {
	let changed = false;
	let plantDied = false;
	let warmupReset = false;
	if (state.warmup.date !== today) {
		state.warmup = { date: today, taskIds: [] };
		changed = true;
		warmupReset = true;
	}
	const ref = state.plant.lastWaterDate ?? state.plant.plantedAt;
	const gap = dayDiff(ref, today);
	if (gap >= 3) {
		state.plant = {
			plantedAt: today,
			waterDates: [],
			growthDays: 0,
			lastWaterDate: null,
			cycle: (state.plant.cycle ?? 0) + 1
		};
		changed = true;
		plantDied = true;
	}
	return { changed, plantDied, warmupReset };
}

export function isSimpleMechanic(mechanicType: string | null | undefined): boolean {
	return ['CHOICE', 'GAP_TEXT', 'DND', 'MATCH', 'SEQUENCE', 'ESSAY'].includes(String(mechanicType ?? ''));
}

export function warmupCount(state: GameState, today: string = todayKey()): number {
	return state.warmup.date === today ? state.warmup.taskIds.length : 0;
}

export type PlantMood = 'pod' | 'healthy' | 'yellow' | 'brown';

export type PlantView = {
	mood: PlantMood;
	leaves: number;
	scale: number;
	daysSinceWater: number;
	wateredToday: boolean;
	warmup: number;
	warmupNeeded: number;
	canWater: boolean;
	nextLeafIn: number;
};

export function plantView(state: GameState, today: string = todayKey()): PlantView {
	const plant = state.plant;
	const reference = plant.lastWaterDate ?? plant.plantedAt;
	const gap = Math.max(0, dayDiff(reference, today));
	const mood: PlantMood = gap >= 3 ? 'brown' : gap === 2 ? 'yellow' : plant.growthDays === 0 ? 'pod' : 'healthy';
	const leaves = plant.growthDays === 0 ? 0 : Math.min(7, 1 + Math.floor(plant.growthDays / 5));
	const scale = 0.35 + Math.min(plant.growthDays, 30) * 0.022;
	const warmup = warmupCount(state, today);
	const remainder = plant.growthDays === 0 ? 0 : plant.growthDays % 5;
	const nextLeafIn = plant.growthDays === 0 ? 5 : remainder === 0 ? 5 : 5 - remainder;
	const wateredToday = plant.lastWaterDate === today;
	return {
		mood,
		leaves,
		scale,
		daysSinceWater: gap,
		wateredToday,
		warmup,
		warmupNeeded: 5,
		canWater: !wateredToday && warmup >= 5 && mood !== 'brown',
		nextLeafIn
	};
}

function isAchieved(id: string, state: GameState): boolean {
	switch (id) {
		case 'first_task':
			return state.stats.tasksCompleted >= 1;
		case 'first_part':
			return state.stats.partsEarned >= 1;
		case 'coder':
			return state.stats.pythonTasks >= 1;
		case 'warmup':
			return state.warmup.taskIds.length >= 5;
		case 'first_water':
			return state.stats.plantsWatered >= 1;
		case 'green_thumb':
			return state.stats.maxGrowthDays >= 5;
		case 'module_built':
			return state.stats.modulesBuilt >= 1;
		default:
			return false;
	}
}

export function evaluateAchievements(state: GameState, now: number = Date.now()): AchievementDef[] {
	const unlocked: AchievementDef[] = [];
	for (const def of ACHIEVEMENTS) {
		if (state.achievements[def.id]) continue;
		if (!isAchieved(def.id, state)) continue;
		state.achievements[def.id] = now;
		unlocked.push(def);
	}
	return unlocked;
}

export type TaskCompletionInput = {
	lessonId: number;
	moduleId: number;
	moduleIndex: number;
	lessonIndex: number;
	moduleLessonCount: number;
	taskId: number;
	mechanicType?: string | null;
	status: 'done' | 'review' | 'failed' | 'in_progress';
};

export type TaskCompletionResult = {
	taskAdded: boolean;
	earnedPart: { moduleId: number; moduleIndex: number; lessonId: number; partIndex: number; partName: string } | null;
	moduleBuilt: boolean;
	newAchievements: AchievementDef[];
	warmupCount: number;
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
		earnedPart: null,
		moduleBuilt: false,
		newAchievements: [],
		warmupCount: 0
	};
	if (input.status !== 'done' && input.status !== 'review') {
		result.warmupCount = warmupCount(state, today);
		return result;
	}
	const lessonKey = String(input.lessonId);
	let entry = state.lessons[lessonKey];
	if (!entry) {
		entry = {
			moduleId: input.moduleId,
			moduleIndex: input.moduleIndex,
			lessonIndex: input.lessonIndex,
			partEarned: false,
			completedTaskIds: []
		};
		state.lessons[lessonKey] = entry;
	} else {
		entry.moduleId = input.moduleId;
		entry.moduleIndex = input.moduleIndex;
		entry.lessonIndex = input.lessonIndex;
	}
	if (!entry.completedTaskIds.includes(input.taskId)) {
		entry.completedTaskIds.push(input.taskId);
		entry.lastTaskAt = now;
		state.stats.tasksCompleted += 1;
		if (input.mechanicType === 'PYTHON') state.stats.pythonTasks += 1;
		if (isSimpleMechanic(input.mechanicType) && !state.warmup.taskIds.includes(input.taskId)) {
			state.warmup.taskIds.push(input.taskId);
		}
		result.taskAdded = true;
	}
	if (!entry.partEarned) {
		entry.partEarned = true;
		entry.earnedAt = now;
		state.stats.partsEarned += 1;
		const theme = themeForModule(entry.moduleIndex);
		result.earnedPart = {
			moduleId: entry.moduleId,
			moduleIndex: entry.moduleIndex,
			lessonId: input.lessonId,
			partIndex: entry.lessonIndex,
			partName: theme.parts[entry.lessonIndex] ?? `Деталь ${entry.lessonIndex + 1}`
		};
	}
	const theme = themeForModule(entry.moduleIndex);
	const needed = Math.max(1, input.moduleLessonCount || theme.parts.length);
	const earnedForModule = Object.values(state.lessons).filter(
		(lesson) => lesson.moduleId === entry.moduleId && lesson.partEarned
	).length;
	if (earnedForModule >= needed) {
		const moduleKey = String(entry.moduleId);
		const mod = state.modules[moduleKey] ?? {};
		if (!mod.completedAt) {
			mod.completedAt = now;
			state.modules[moduleKey] = mod;
			state.stats.modulesBuilt += 1;
			result.moduleBuilt = true;
		}
	}
	result.newAchievements = evaluateAchievements(state, now);
	result.warmupCount = warmupCount(state, today);
	return result;
}

export type WaterResult = {
	ok: boolean;
	reason: 'ok' | 'already' | 'warmup' | 'dead';
	warmup: number;
	remaining: number;
	growthDays: number;
	leaves: number;
	rescued: boolean;
	plantDied: boolean;
	newAchievements: AchievementDef[];
};

export function waterPlant(state: GameState, today: string = todayKey(), now: number = Date.now()): WaterResult {
	const day = ensureCurrentDay(state, today);
	const warmup = warmupCount(state, today);
	const base = {
		warmup,
		remaining: Math.max(0, 5 - warmup),
		growthDays: state.plant.growthDays,
		leaves: state.plant.growthDays === 0 ? 0 : Math.min(7, 1 + Math.floor(state.plant.growthDays / 5)),
		rescued: false,
		plantDied: day.plantDied,
		newAchievements: [] as AchievementDef[]
	};
	if (state.plant.lastWaterDate === today) return { ...base, ok: false, reason: 'already' };
	if (warmup < 5) return { ...base, ok: false, reason: 'warmup' };
	const beforeGap = dayDiff(state.plant.lastWaterDate ?? state.plant.plantedAt, today);
	state.plant.waterDates.push(today);
	state.plant.growthDays += 1;
	state.plant.lastWaterDate = today;
	state.stats.plantsWatered += 1;
	state.stats.maxGrowthDays = Math.max(state.stats.maxGrowthDays, state.plant.growthDays);
	const newAchievements = evaluateAchievements(state, now);
	return {
		...base,
		ok: true,
		reason: 'ok',
		growthDays: state.plant.growthDays,
		leaves: state.plant.growthDays === 0 ? 0 : Math.min(7, 1 + Math.floor(state.plant.growthDays / 5)),
		rescued: !day.plantDied && beforeGap === 2,
		newAchievements
	};
}

export function earnedPartsForModule(state: GameState, moduleId: number, lessonIds: number[]): boolean[] {
	return lessonIds.map((id) => Boolean(state.lessons[String(id)]?.partEarned));
}

export function unlockedDecorations(state: GameState): Set<DecorationId> {
	const out = new Set<DecorationId>();
	for (const def of ACHIEVEMENTS) {
		if (state.achievements[def.id]) out.add(def.decoration);
	}
	return out;
}

export function completedSetIds(state: GameState): Set<string> {
	const out = new Set<string>();
	for (const set of ROOM_SETS) {
		if (set.achievementIds.every((id) => Boolean(state.achievements[id]))) out.add(set.id);
	}
	return out;
}

export type PartKind = 'screen' | 'keyboard' | 'chip' | 'accessory' | 'case';

export function partKindFor(name: string): PartKind {
	const n = String(name ?? '').toLowerCase();
	if (/екран|монітор|голограм/.test(n)) return 'screen';
	if (/клавіатур|тачпад/.test(n)) return 'keyboard';
	if (/плат|материн|процесор|cpu|gpu|ram|пам|ядро|батаре|живлен|бж|енергоблок/.test(n)) return 'chip';
	if (/миша|геймпад|стилус|кулер|кабел/.test(n)) return 'accessory';
	return 'case';
}
