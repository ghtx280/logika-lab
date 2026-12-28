import type { RequestHandler } from './$types';

export const config = { maxDuration: 60 };
import { fetchCourse } from '#lib/server/logika';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';

export const GET: RequestHandler = async ({ params, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const id = Number(params.id);
	if (!Number.isFinite(id) || id <= 0) return errorJson('Некоректний id курсу', 400);
	try {
		return json(await fetchCourse(id));
	} catch (error) {
		return errorJson(error instanceof Error ? error.message : 'Не вдалося отримати курс', 502);
	}
};
