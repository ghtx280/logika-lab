import type { RequestHandler } from './$types';
import { loginStudent } from '#lib/server/logika';
import { errorJson, json } from '#lib/server/http';
import { startSession } from '#lib/server/auth';
import { purgeExpiredSessions } from '#lib/server/db';

export const POST: RequestHandler = async ({ request, cookies }) => {
	let body: { login?: string; password?: string };
	try {
		body = await request.json();
	} catch {
		return errorJson('Некоректний запит', 400);
	}
	const login = (body.login ?? '').trim();
	const password = body.password ?? '';
	if (!login || !password) return errorJson('Введи логін і пароль', 400);
	if (login.length > 120 || password.length > 200) return errorJson('Задовгі дані входу', 400);
	try {
		const { user, groups } = await loginStudent(login, password);
		await purgeExpiredSessions();
		await startSession(cookies, user, groups);
		return json({ user, groups });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Помилка входу';
		return errorJson(message, 401);
	}
};
