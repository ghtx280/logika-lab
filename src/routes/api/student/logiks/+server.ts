import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { fetchStudentLogiks } from '#lib/server/logika';

export const GET: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	try {
		const data = await fetchStudentLogiks(session.studentId, session.groups);
		return json({ ...data, updatedAt: Date.now() });
	} catch (error) {
		return errorJson(error instanceof Error ? error.message : 'Не вдалося отримати логіки', 502);
	}
};
