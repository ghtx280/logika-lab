import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { getStudentState, saveStudentState } from '#lib/server/db';

export const GET: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const record = await getStudentState(session.studentId);
	return json({ state: record?.state ?? null, updatedAt: record?.updatedAt ?? null });
};

export const PUT: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	let body: { state?: unknown };
	try {
		body = await request.json();
	} catch {
		return errorJson('Некоректний JSON', 400);
	}
	if (!body.state || typeof body.state !== 'object') return errorJson('state має бути об’єктом', 400);
	let serialized = '{}';
	try {
		serialized = JSON.stringify(body.state);
	} catch {
		return errorJson('state не серіалізується', 400);
	}
	if (serialized.length > 250_000) return errorJson('state завеликий', 413);
	const saved = await saveStudentState(session.studentId, body.state);
	return json({ ok: true, updatedAt: saved.updatedAt });
};
