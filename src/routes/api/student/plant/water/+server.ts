import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';
import { normalizeGameState, plantView, todayKey, waterPlant } from '#lib/game/model';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const today = todayKey();
	const record = await getStudentState(session.studentId);
	const state = normalizeGameState(record?.state, today);
	const result = waterPlant(state, today);
	state.savedAt = Date.now();
	await saveStudentState(session.studentId, state);
	return json({ ...result, state, plant: plantView(state, today) });
};
