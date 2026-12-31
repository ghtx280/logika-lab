import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';
import { ensureCurrentDay, normalizeGameState, plantView, todayKey } from '#lib/game/model';
import { bankItemById, pickRandomPlantQuestionIds, toPublicQuestion } from '#lib/server/plantBank';
import { PLANT_TASKS_PER_DAY } from '#lib/game/model';

export const GET: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const today = todayKey();
	const record = await getStudentState(session.studentId);
	const state = normalizeGameState(record?.state, today);
	const day = ensureCurrentDay(state, today);
	let changed = day.changed;
	let ids = state.daily.plantTaskIds.filter((id) => Boolean(bankItemById(id)));
	if (ids.length < PLANT_TASKS_PER_DAY) {
		const existing = new Set(ids);
		const extra = pickRandomPlantQuestionIds(PLANT_TASKS_PER_DAY - ids.length, existing);
		ids = [...ids, ...extra];
		state.daily.plantTaskIds = ids;
		changed = true;
	}
	if (changed) {
		state.savedAt = Date.now();
		await saveStudentState(session.studentId, state);
	}
	const tasks = ids
		.map((id) => bankItemById(id))
		.filter((item): item is NonNullable<typeof item> => Boolean(item))
		.map(toPublicQuestion);
	const solved = state.daily.plantSolved.filter((id) => ids.includes(id));
	return json({ date: today, tasks, solved, state, plant: plantView(state, today) });
};
