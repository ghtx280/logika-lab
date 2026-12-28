import type { Cookies } from '@sveltejs/kit';
import { createSession, deleteSessionByToken, getSessionByToken, type SessionRecord } from './db';
import type { SessionGroup, SessionUser } from '#lib/types';

export const SESSION_COOKIE = 'gc_session';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export function readSessionToken(request: Request, cookies?: Cookies): string {
	const cookieToken = cookies?.get(SESSION_COOKIE);
	if (cookieToken) return cookieToken;
	const auth = request.headers.get('authorization') ?? '';
	if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
	return '';
}

export async function requireSession(request: Request, cookies?: Cookies): Promise<SessionRecord | null> {
	const token = readSessionToken(request, cookies);
	if (!token) return null;
	return await getSessionByToken(token);
}

export async function startSession(
	cookies: Cookies,
	user: SessionUser,
	groups: SessionGroup[]
): Promise<{ expiresAt: number }> {
	const { token, expiresAt } = await createSession(user, groups);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		maxAge: SESSION_MAX_AGE_SECONDS
	});
	return { expiresAt };
}

export async function endSession(request: Request, cookies: Cookies): Promise<void> {
	const token = readSessionToken(request, cookies);
	if (token) await deleteSessionByToken(token);
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
