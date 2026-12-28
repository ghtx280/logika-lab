import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getTaskState, saveTaskState } from '#lib/server/db';

const ALLOWED_STATUSES = new Set(['in_progress', 'review', 'failed', 'done']);

function parseIds(taskIdParam: string, courseIdRaw: unknown) {
	const taskId = Number(taskIdParam);
	const courseId = Number(courseIdRaw);
	if (!Number.isFinite(taskId) || taskId <= 0) return null;
	if (!Number.isFinite(courseId) || courseId <= 0) return null;
	return { taskId, courseId };
}

export const GET: RequestHandler = async ({ params, url, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const ids = parseIds(params.taskId, url.searchParams.get('courseId'));
	if (!ids) return errorJson('Некоректні taskId/courseId', 400);
	const state = await getTaskState(session.studentId, ids.courseId, ids.taskId);
	return json({ state: state ?? null });
};

export const PUT: RequestHandler = async ({ params, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	let body: { courseId?: unknown; mechanicType?: unknown; answer?: unknown; status?: unknown };
	try {
		body = await request.json();
	} catch {
		return errorJson('Некоректний JSON', 400);
	}
	const ids = parseIds(params.taskId, body.courseId);
	if (!ids) return errorJson('Некоректні taskId/courseId', 400);
	const mechanicType = typeof body.mechanicType === 'string' ? body.mechanicType.slice(0, 64) : undefined;
	let status: string | null | undefined;
	if (body.status === null || body.status === undefined) status = body.status;
	else if (typeof body.status === 'string' && ALLOWED_STATUSES.has(body.status)) status = body.status;
	else return errorJson('Некоректний статус', 400);
	let answer: unknown = body.answer;
	if (answer !== undefined) {
		let serialized = '{}';
		try {
			serialized = JSON.stringify(answer);
		} catch {
			return errorJson('Відповідь не серіалізується', 400);
		}
		if (serialized.length > 250_000) return errorJson('Відповідь завелика', 413);
	}
	try {
		const saved = await saveTaskState({
			studentId: session.studentId,
			courseId: ids.courseId,
			taskId: ids.taskId,
			mechanicType,
			answer,
			status
		});
		return json({ ok: true, state: saved });
	} catch (error) {
		return errorJson(error instanceof Error ? error.message : 'Не вдалося зберегти', 500);
	}
};
