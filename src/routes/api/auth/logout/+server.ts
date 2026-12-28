import type { RequestHandler } from './$types';
import { json } from '#lib/server/http';
import { endSession } from '#lib/server/auth';

export const POST: RequestHandler = async ({ request, cookies }) => {
	await endSession(request, cookies);
	return json({ ok: true });
};
