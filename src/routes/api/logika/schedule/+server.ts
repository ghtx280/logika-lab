import type { RequestHandler } from './$types';
import { json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { fetchGroupSchedule } from '#lib/server/logika';

export const GET: RequestHandler = async ({ url, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return json({ lessons: [], warning: 'Потрібен вхід' }, 401);
	const groupId = Number(url.searchParams.get('groupId'));
	if (!Number.isFinite(groupId) || groupId <= 0) return json({ lessons: [], warning: 'Некоректний groupId' }, 400);
	const groups = Array.isArray(session.groups) ? session.groups : [];
	if (!groups.some((g) => g.groupId === groupId)) return json({ lessons: [], warning: 'Група не з сесії' }, 403);
	try {
		return json({ lessons: await fetchGroupSchedule(groupId) });
	} catch (error) {
		return json({ lessons: [], warning: error instanceof Error ? error.message : 'Розклад недоступний' });
	}
};
