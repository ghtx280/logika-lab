import type { RequestHandler } from './$types';
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';

export const GET: RequestHandler = async ({ request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	return json({ user: session.user, groups: session.groups });
};
