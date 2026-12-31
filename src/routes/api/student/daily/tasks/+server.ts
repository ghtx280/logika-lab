import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';
import { ensureCurrentDay, normalizeGameState, todayKey } from '#lib/game/model';
import { codingTaskById, pickDailyCodingTaskIds, toPublicCodingTask } from '#lib/server/codingBank';

const DAILY_CODING_TASKS = 5;

export const GET: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const today = todayKey();
	const record = await getStudentState(session.studentId);
	const state = normalizeGameState(record?.state, today);
	const day = ensureCurrentDay(state, today);
	let changed = day.changed;
	const existing = state.daily.miniTaskIds;
	const existingValid = existing.length === DAILY_CODING_TASKS && existing.every((id) => Boolean(codingTaskById(id)));
	let ids = existing;
	if (!existingValid) {
		ids = pickDailyCodingTaskIds();
		state.daily.miniTaskIds = ids;
		state.daily.miniSolved = state.daily.miniSolved.filter((id) => ids.includes(id));
		changed = true;
	}
	if (changed) {
		state.savedAt = Date.now();
		await saveStudentState(session.studentId, state);
	}
	const tasks = ids
		.map((id) => codingTaskById(id))
		.filter((task): task is NonNullable<typeof task> => Boolean(task))
		.map(toPublicCodingTask);
	const solved = state.daily.miniSolved.filter((id) => ids.includes(id));
	return json({ date: today, tasks, solved, coins: state.coins, state });
};
