import type { SessionData, SessionGroup, SessionUser } from '#lib/types';

const KEY = 'logika-lab-session-v1';
export const ENTER_AFTER_LOGIN_KEY = 'logika-lab-enter-after-login-v1';

export const session = $state<{
	current: SessionData | null;
	ready: boolean;
}>({
	current: null,
	ready: false
});

export function loadSession(): void {
	if (typeof window === 'undefined') return;
	try {
		const raw = localStorage.getItem(KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<SessionData>;
			if (parsed && parsed.user && Array.isArray(parsed.groups)) {
				session.current = {
					user: parsed.user as SessionUser,
					groups: parsed.groups as SessionGroup[],
					selectedGroupId: parsed.selectedGroupId ?? null
				};
			}
		}
	} catch {
		session.current = null;
	}
	session.ready = true;
}

export function saveSession(data: SessionData): void {
	session.current = {
		user: data.user,
		groups: data.groups,
		selectedGroupId: data.selectedGroupId ?? null
	};
	session.ready = true;
	if (typeof window !== 'undefined') {
		localStorage.setItem(KEY, JSON.stringify(session.current));
	}
}

export function patchSession(patch: Partial<SessionData>): void {
	if (!session.current) return;
	saveSession({ ...session.current, ...patch });
}

export function clearSession(): void {
	session.current = null;
	session.ready = true;
	if (typeof window !== 'undefined') {
		localStorage.removeItem(KEY);
	}
}

export async function ensureSession(): Promise<SessionData | null> {
	if (typeof window === 'undefined') return null;
	if (!session.ready) loadSession();
	let selectedGroupId = session.current?.selectedGroupId ?? null;
	try {
		const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
		if (res.ok) {
			const data = (await res.json()) as { user: SessionUser; groups: SessionGroup[] };
			const merged: SessionData = {
				user: data.user,
				groups: data.groups,
				selectedGroupId:
					selectedGroupId && data.groups.some((g) => g.groupId === selectedGroupId)
						? selectedGroupId
						: null
			};
			saveSession(merged);
			return merged;
		}
		if (res.status === 401) {
			clearSession();
			return null;
		}
	} catch {
		/* мережа недоступна — лишаємо локальний кеш, далі API повідомить про помилку */
	}
	if (!session.current) return null;
	selectedGroupId = session.current.selectedGroupId ?? null;
	return session.current;
}
