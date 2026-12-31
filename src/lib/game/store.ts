import { apiFetch } from '#lib/api';
import type { CourseSummary } from '#lib/types';
import {
	createInitialGameState,
	ensureCurrentDay,
	evaluateRewardUnlocks,
	normalizeGameState,
	recordTaskCompletion,
	todayKey,
	type GameState,
	type PlantView,
	type TaskCompletionInput,
	type TaskCompletionResult
} from './model';
import type { PlantAnswer, PublicPlantQuestion } from './plantTypes';
import type { DailyCodingTask } from './dailyTypes';

export type LessonContext = {
	courseId: number;
	lessonId: number;
	moduleId: number;
	moduleIndex: number;
	moduleLessonCount: number;
	lessonIndex: number;
	moduleName: string;
	courseMap: CourseMap;
};

export type CourseMap = {
	courseId: number;
	lessons: Record<
		string,
		{
			courseId: number;
			lessonId: number;
			moduleId: number;
			moduleIndex: number;
			moduleLessonCount: number;
			lessonIndex: number;
			moduleName: string;
		}
	>;
};

function gameKey(userId: number): string {
	return `logika-lab-game-v2:${userId}`;
}

function courseMapKey(userId: number, courseId: number): string {
	return `logika-lab-course-map-v1:${userId}:${courseId}`;
}

export function buildCourseMap(course: CourseSummary): CourseMap {
	const lessons: CourseMap['lessons'] = {};
	course.modules.forEach((module, moduleIndex) => {
		module.lessons.forEach((lesson, lessonIndex) => {
			lessons[String(lesson.id)] = {
				courseId: course.id,
				lessonId: lesson.id,
				moduleId: module.id,
				moduleIndex,
				moduleLessonCount: module.lessons.length,
				lessonIndex,
				moduleName: module.name
			};
		});
	});
	return { courseId: course.id, lessons };
}

export function saveCourseMap(userId: number, course: CourseSummary): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(courseMapKey(userId, course.id), JSON.stringify(buildCourseMap(course)));
	} catch {
		/* ignore */
	}
}

export function readCourseMap(userId: number, courseId: number): CourseMap | null {
	if (typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(courseMapKey(userId, courseId));
		if (!raw) return null;
		const parsed = JSON.parse(raw) as CourseMap;
		if (parsed && typeof parsed === 'object' && parsed.lessons && typeof parsed.lessons === 'object') {
			return parsed;
		}
	} catch {
		/* ignore */
	}
	return null;
}

export async function getLessonContext(
	userId: number,
	courseId: number,
	lessonId: number
): Promise<LessonContext | null> {
	let map = readCourseMap(userId, courseId);
	if (!map) {
		try {
			const course = await apiFetch<CourseSummary>(`/api/logika/course/${courseId}`);
			saveCourseMap(userId, course);
			map = buildCourseMap(course);
		} catch {
			return null;
		}
	}
	const info = map.lessons[String(lessonId)];
	if (!info) return null;
	return { ...info, courseMap: map };
}

export function loadLocalGameState(userId: number): GameState | null {
	if (typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(gameKey(userId));
		if (!raw) return null;
		return normalizeGameState(JSON.parse(raw));
	} catch {
		return null;
	}
}

export function cacheGameStateLocal(userId: number, state: GameState): void {
	if (typeof window === 'undefined') return;
	try {
		state.savedAt = Date.now();
		localStorage.setItem(gameKey(userId), JSON.stringify(state));
	} catch {
		/* ignore */
	}
}

export async function loadGameState(userId: number): Promise<GameState> {
	const today = todayKey();
	const local = loadLocalGameState(userId);
	let remoteState: GameState | null = null;
	let remoteUpdatedAt = 0;
	try {
		const res = await apiFetch<{ state: unknown; updatedAt: number | null }>('/api/student/state');
		if (
			res &&
			res.state &&
			typeof res.state === 'object' &&
			Number((res.state as { version?: unknown }).version) === 2
		) {
			remoteState = normalizeGameState(res.state, today);
			remoteUpdatedAt = Number(res.updatedAt ?? 0);
		}
	} catch {
		/* offline — лишаємо локальний стан */
	}
	let state: GameState;
	if (remoteState && (!local || remoteUpdatedAt > (local.savedAt ?? 0))) {
		state = remoteState;
		state.savedAt = remoteUpdatedAt || state.savedAt;
	} else {
		state = local ?? createInitialGameState(today);
	}
	const dayInfo = ensureCurrentDay(state, today);
	if (dayInfo.changed || !local) {
		cacheGameStateLocal(userId, state);
		void saveGameState(userId, state);
	}
	return state;
}

export async function saveGameState(userId: number, state: GameState): Promise<void> {
	if (typeof window === 'undefined') return;
	state.savedAt = Date.now();
	try {
		localStorage.setItem(gameKey(userId), JSON.stringify(state));
	} catch {
		/* ignore */
	}
	try {
		await apiFetch('/api/student/state', {
			method: 'PUT',
			body: JSON.stringify({ state }),
			keepalive: true
		});
	} catch {
		/* M4: офлайн-черга; локальний кеш зберігає стан */
	}
}

export async function recordTaskCompletionForUser(
	userId: number,
	input: TaskCompletionInput
): Promise<TaskCompletionResult> {
	const state = await loadGameState(userId);
	const result = recordTaskCompletion(state, input);
	const courseId = input.courseId ?? 0;
	if (courseId) {
		const map = readCourseMap(userId, courseId);
		const totalLessons = map ? Object.keys(map.lessons).length : undefined;
		const extra = evaluateRewardUnlocks(state, courseId, Date.now(), totalLessons);
		if (extra.length) result.newItems = [...new Set([...result.newItems, ...extra])];
	}
	await saveGameState(userId, state);
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('logika-lab:game-updated', { detail: { userId, result } }));
	}
	return result;
}

export function cacheServerState(userId: number, state: GameState): GameState {
	const normalized = normalizeGameState(state);
	cacheGameStateLocal(userId, normalized);
	return normalized;
}

export type PlantTasksResponse = {
	date: string;
	tasks: PublicPlantQuestion[];
	solved: string[];
	state: GameState;
	plant: PlantView;
};

export async function fetchPlantTasks(userId: number): Promise<PlantTasksResponse> {
	const res = await apiFetch<PlantTasksResponse>('/api/student/plant/tasks');
	const state = cacheServerState(userId, res.state);
	return { ...res, state };
}

export type PlantAnswerResponse = {
	correct: boolean;
	already?: boolean;
	state: GameState;
	plant: PlantView;
};

export async function submitPlantAnswer(
	userId: number,
	taskId: string,
	answer: PlantAnswer
): Promise<PlantAnswerResponse> {
	const res = await apiFetch<PlantAnswerResponse>('/api/student/plant/answer', {
		method: 'POST',
		body: JSON.stringify({ taskId, answer })
	});
	const state = cacheServerState(userId, res.state);
	return { ...res, state };
}

export type PlantWaterResponse = {
	ok: boolean;
	reason: 'ok' | 'already' | 'tasks';
	sprouted: boolean;
	growthDays: number;
	state: GameState;
	plant: PlantView;
};

export async function waterPlantForUser(userId: number): Promise<PlantWaterResponse> {
	const res = await apiFetch<PlantWaterResponse>('/api/student/plant/water', { method: 'POST' });
	const state = cacheServerState(userId, res.state);
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('logika-lab:game-updated', { detail: { userId, payload: res } }));
	}
	return { ...res, state };
}

export type DailyTasksResponse = {
	date: string;
	tasks: DailyCodingTask[];
	solved: string[];
	coins: number;
	state: GameState;
};

export async function fetchDailyTasks(userId: number): Promise<DailyTasksResponse> {
	const res = await apiFetch<DailyTasksResponse>('/api/student/daily/tasks');
	const state = cacheServerState(userId, res.state);
	return { ...res, state };
}

export type CompleteDailyResponse = {
	ok: boolean;
	already?: boolean;
	awarded: number;
	coins: number;
	state: GameState;
};

export async function completeDailyTask(userId: number, taskId: string): Promise<CompleteDailyResponse> {
	const res = await apiFetch<CompleteDailyResponse>('/api/student/daily/complete', {
		method: 'POST',
		body: JSON.stringify({ taskId })
	});
	const state = cacheServerState(userId, res.state);
	return { ...res, state };
}

export async function setReducedMotionForUser(userId: number, reduced: boolean): Promise<void> {
	const state = await loadGameState(userId);
	state.prefs = { ...state.prefs, reducedMotion: reduced };
	await saveGameState(userId, state);
}
