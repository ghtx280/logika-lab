import { clearSession } from '#lib/session.svelte';

export class ApiError extends Error {
	status: number;
	constructor(message: string, status: number) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
	}
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
	const headers = new Headers(options.headers);
	if (options.body && !headers.has('content-type') && typeof options.body === 'string') {
		headers.set('content-type', 'application/json');
	}
	const res = await fetch(url, {
		...options,
		headers,
		credentials: 'same-origin'
	});
	let data: unknown = null;
	try {
		data = await res.json();
	} catch {
		/* not json */
	}
	if (!res.ok) {
		const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
		const message =
			typeof obj.error === 'string'
				? obj.error
				: typeof obj.message === 'string'
					? obj.message
					: `Помилка запиту (${res.status})`;
		if (res.status === 401) {
			clearSession();
			if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
				window.location.assign('/login');
			}
		}
		throw new ApiError(message, res.status);
	}
	return data as T;
}
