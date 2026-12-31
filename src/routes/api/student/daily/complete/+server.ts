import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';
import { completeMiniTask, ensureCurrentDay, normalizeGameState, todayKey } from '#lib/game/model';
import { codingTaskById, coinsForCodingTask } from '#lib/server/codingBank';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	let body: { taskId?: unknown };
	try {
		body = await request.json();
	} catch {
		return errorJson('Некоректний JSON', 400);
	}
	const taskId = typeof body.taskId === 'string' ? body.taskId : '';
	if (!taskId) return errorJson('Не вказано задачу', 400);
	const today = todayKey();
	const record = await getStudentState(session.studentId);
	const state = normalizeGameState(record?.state, today);
	ensureCurrentDay(state, today);
	const task = codingTaskById(taskId);
	if (!task) return errorJson('Задачу не знайдено', 404);
	const res = completeMiniTask(state, taskId, coinsForCodingTask(task), today);
	if (!res.ok) {
		if (res.reason === 'already') {
			return json({ ok: true, already: true, awarded: 0, coins: state.coins, state });
		}
		return errorJson('Ця задача не входить у сьогоднішній набір', 400);
	}
	state.savedAt = Date.now();
	await saveStudentState(session.studentId, state);
	return json({ ok: true, already: false, awarded: res.awarded, coins: state.coins, state });
};
