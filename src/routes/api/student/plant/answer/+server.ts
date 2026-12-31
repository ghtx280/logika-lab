import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';
import { ensureCurrentDay, normalizeGameState, plantView, todayKey } from '#lib/game/model';
import { bankItemById, isPlantAnswerCorrect, validatePlantAnswerPayload } from '#lib/server/plantBank';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	let body: { taskId?: unknown; answer?: unknown };
	try {
		body = await request.json();
	} catch {
		return errorJson('Некоректний JSON', 400);
	}
	const taskId = typeof body.taskId === 'string' ? body.taskId : '';
	const answer = validatePlantAnswerPayload(body.answer);
	if (!taskId || !answer) return errorJson('Некоректна відповідь', 400);
	const today = todayKey();
	const record = await getStudentState(session.studentId);
	const state = normalizeGameState(record?.state, today);
	ensureCurrentDay(state, today);
	if (!state.daily.plantTaskIds.includes(taskId)) {
		return errorJson('Це завдання не з сьогоднішнього набору', 400);
	}
	const item = bankItemById(taskId);
	if (!item) return errorJson('Завдання не знайдено', 404);
	if (state.daily.plantSolved.includes(taskId)) {
		return json({ correct: true, already: true, state, plant: plantView(state, today) });
	}
	const correct = isPlantAnswerCorrect(item, answer);
	if (correct) {
		state.daily.plantSolved.push(taskId);
		state.savedAt = Date.now();
		await saveStudentState(session.studentId, state);
	}
	return json({ correct, already: false, state, plant: plantView(state, today) });
};
