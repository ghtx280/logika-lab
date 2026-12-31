import { publicEncrypt, constants } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { acquireClientLock, getClientMeta, getInlineMedia, releaseClientLock, saveInlineMedia, setClientMeta } from './db';
import type {
	CourseSummary,
	LessonDetail,
	ParsedTask,
	SessionGroup,
	SessionUser
} from '#lib/types';

const API = 'https://api.logikaschool.com.ua';
const ORIGIN_STUDENT = 'https://student.logikaschool.com.ua';
const ORIGIN_BACKOFFICE = 'https://backoffice.logikaschool.com.ua';
const UA =
	'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const LOGIKA_RSA_PUBKEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3JY9WRwnMeFcnZMIwlAmmGrHqXwxt4svtCaNl5Sgd/YEsCi+m7Bu3eg0h/CEiRylGlXmHBvIZf1k7xF76IgoEOomgTaW+1Q/9wkIuvh7lj9SjeeqQlDVbtighi7cKKly6rfoa8uFNVYCHeZ2Ro5U6H1kHahDg5WRCx22xj6q//NqSPVbaN/V3hpBj34WSJYjMApajHUElJ7cAPUlK6tlHgZvk3PvSr3IZFaUhv6ewBys+Xpx0wt7GsUfRADzgisItuW+L/vDcWICnp+9C64CxGZ1s7AMBBRQhXYEN92O1EBWw0Dg4JOo/Ez+cOdeeeZ4nN0g/fKDVVWRN1VZswe0NwIDAQAB
-----END PUBLIC KEY-----`;

type PlatformResponse = { status: number; body: unknown };

async function platformRequest(
	method: string,
	path: string,
	options: {
		token?: string;
		body?: unknown;
		rawText?: string;
		origin?: string;
		xsrf?: string;
		headers?: Record<string, string>;
	} = {}
): Promise<PlatformResponse> {
	const origin = options.origin ?? ORIGIN_BACKOFFICE;
	const headers: Record<string, string> = {
		'User-Agent': UA,
		Accept: 'application/json',
		'Accept-Language': 'uk-UA,uk;q=0.9,en;q=0.8',
		Origin: origin,
		Referer: origin + '/'
	};
	if (options.token) headers.Authorization = 'Bearer ' + options.token;
	if (options.xsrf) headers['X-XSRF-TOKEN'] = options.xsrf;
	if (options.headers) Object.assign(headers, options.headers);

	let body: BodyInit | undefined;
	if (options.rawText !== undefined) {
		headers['Content-Type'] = 'text/plain;charset=UTF-8';
		body = options.rawText;
	} else if (options.body !== undefined) {
		headers['Content-Type'] = 'application/json';
		body = JSON.stringify(options.body);
	}

	try {
		const res = await fetch(API + path, {
			method,
			headers,
			body,
			signal: AbortSignal.timeout(12_000)
		});
		const text = await res.text();
		let parsed: unknown = text;
		try {
			parsed = text ? JSON.parse(text) : null;
		} catch {
			/* plain text */
		}
		return { status: res.status, body: parsed };
	} catch (error) {
		throw new Error('Не вдалося зв’язатися з платформою Logika: ' + (error instanceof Error ? error.message : String(error)));
	}
}

function encryptLogin(login: string, password: string): string {
	const payload = JSON.stringify({ login: login.trim(), password: password.trim() });
	const encrypted = publicEncrypt(
		{ key: LOGIKA_RSA_PUBKEY_PEM, padding: constants.RSA_PKCS1_PADDING },
		Buffer.from(payload, 'utf8')
	);
	return encrypted.toString('hex');
}

function unwrapAuth(body: unknown): Record<string, unknown> {
	if (body && typeof body === 'object') {
		const obj = body as Record<string, unknown>;
		if (obj.data && typeof obj.data === 'object') return obj.data as Record<string, unknown>;
		return obj;
	}
	return {};
}

function extractToken(body: unknown): string | null {
	const p = unwrapAuth(body);
	const token = p.accessToken ?? p.access_token ?? p.token;
	return typeof token === 'string' && token.length > 20 ? token : null;
}

function errorText(body: unknown): string {
	if (body && typeof body === 'object') {
		const obj = body as Record<string, unknown>;
		const parts = [obj.messageText, obj.message, obj.messageCode]
			.filter((v) => typeof v === 'string' && v.length > 0)
			.map(String);
		if (parts.length) return parts.join(' · ');
	}
	return '';
}

async function v2Login(login: string, password: string) {
	const encrypted = encryptLogin(login, password);
	return platformRequest('POST', '/auth/v2/login/employee?systemType=STUDENT_CABINET', {
		rawText: encrypted,
		origin: ORIGIN_STUDENT,
		body: undefined,
		xsrf: undefined,
		headers: { Referer: ORIGIN_STUDENT + '/login' }
	});
}

function sanitizeUser(me: unknown, loginFallback: string): SessionUser {
	const obj = (me && typeof me === 'object' ? me : {}) as Record<string, unknown>;
	const id = typeof obj.id === 'number' ? obj.id : 0;
	const firstName = typeof obj.firstName === 'string' ? obj.firstName : undefined;
	const lastName = typeof obj.lastName === 'string' ? obj.lastName : undefined;
	return {
		id,
		login: typeof obj.login === 'string' ? obj.login : loginFallback,
		fullName:
			typeof obj.fullName === 'string' && obj.fullName.trim()
				? obj.fullName
				: [firstName, lastName].filter(Boolean).join(' ') || loginFallback,
		firstName,
		lastName
	};
}

function sanitizeGroups(raw: unknown): SessionGroup[] {
	const list = Array.isArray(raw)
		? raw
		: raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).content)
			? ((raw as Record<string, unknown>).content as unknown[])
			: [];
	const out: SessionGroup[] = [];
	for (const entry of list) {
		if (!entry || typeof entry !== 'object') continue;
		const g = entry as Record<string, unknown>;
		const course = (g.groupCourse && typeof g.groupCourse === 'object'
			? g.groupCourse
			: {}) as Record<string, unknown>;
		const groupId = typeof g.groupId === 'number' ? g.groupId : null;
		if (!groupId) continue;
		const rawStatus = g.groupStatus;
		const groupStatus =
			rawStatus && typeof rawStatus === 'object'
				? String((rawStatus as Record<string, unknown>).key ?? '')
				: typeof rawStatus === 'string'
					? rawStatus
					: undefined;
		const studentStatus = typeof g.studentStatus === 'string' ? g.studentStatus : undefined;
		out.push({
			groupId,
			groupName: typeof g.groupName === 'string' ? g.groupName : 'Група ' + groupId,
			courseId: typeof course.key === 'number' ? course.key : null,
			courseName: typeof course.value === 'string' ? course.value : 'Курс',
			groupStatus,
			studentStatus
		});
	}
	return out;
}

export async function loginStudent(
	login: string,
	password: string
): Promise<{ user: SessionUser; groups: SessionGroup[] }> {
	const res = await v2Login(login, password);
	if (res.status !== 200) {
		const platformMessage = errorText(res.body);
		if (res.status === 401 || res.status === 400 || res.status === 403) {
			throw new Error('Невірний логін або пароль');
		}
		throw new Error(platformMessage || `Платформа відповіла HTTP ${res.status}`);
	}
	const accessToken = extractToken(res.body);
	if (!accessToken) throw new Error('Платформа не повернула токен входу');

	const meRes = await platformRequest('GET', '/students/me', {
		token: accessToken,
		origin: ORIGIN_STUDENT
	});
	if (meRes.status !== 200) throw new Error('Не вдалося отримати профіль учня');
	const user = sanitizeUser(meRes.body, login);
	if (!user.id) throw new Error('У профілі учня немає id');

	const groupsRes = await platformRequest('GET', '/groups/students/me', {
		token: accessToken,
		origin: ORIGIN_STUDENT
	});
	if (groupsRes.status !== 200) throw new Error('Не вдалося отримати групи учня');
	const groups = sanitizeGroups(groupsRes.body);

	// Токени платформи не повертаємо і не зберігаємо: сесія клієнта — окрема httpOnly-cookie.
	return { user, groups };
}

export async function refreshStudent(refreshToken: string): Promise<{
	accessToken: string;
	refreshToken?: string | null;
	expirationDate?: string | null;
}> {
	const res = await platformRequest('POST', '/auth/login/student/refresh-token', {
		body: { refreshToken },
		origin: ORIGIN_STUDENT
	});
	if (res.status !== 200) throw new Error(errorText(res.body) || 'Не вдалося оновити сесію');
	const token = extractToken(res.body);
	if (!token) throw new Error('Платформа не повернула новий токен');
	const p = unwrapAuth(res.body);
	return {
		accessToken: token,
		refreshToken: typeof p.refreshToken === 'string' ? p.refreshToken : refreshToken,
		expirationDate: typeof p.expirationDate === 'string' ? p.expirationDate : null
	};
}

type ServiceAuth = {
	accessToken: string | null;
	refreshToken: string | null;
	login: string | null;
	password: string | null;
};

type StoredServiceAuth = ServiceAuth & { updatedAt?: number };
const SERVICE_AUTH_KEY = 'serviceAuthV1';
let serviceAuthMemory: StoredServiceAuth | null = null;

function readDevKeys(): ServiceAuth {
	const result: ServiceAuth = { accessToken: null, refreshToken: null, login: null, password: null };
	if (process.env.NODE_ENV === 'production') return result;
	try {
		const file = join(homedir(), '.config', 'opencode', 'logika-keys.json');
		const data = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
		result.accessToken = typeof data.accessToken === 'string' ? data.accessToken : null;
		result.refreshToken = typeof data.refreshToken === 'string' ? data.refreshToken : null;
		result.login = typeof data.login === 'string' ? data.login : null;
		result.password = typeof data.password === 'string' ? data.password : null;
	} catch {
		/* local dev fallback is optional */
	}
	return result;
}

function initialServiceAuth(): ServiceAuth {
	return {
		accessToken: process.env.LOGIKA_SERVICE_ACCESS_TOKEN ?? null,
		refreshToken: process.env.LOGIKA_SERVICE_REFRESH_TOKEN ?? null,
		login: process.env.LOGIKA_SERVICE_LOGIN ?? null,
		password: process.env.LOGIKA_SERVICE_PASSWORD ?? null
	};
}

function envWithDevFallback(): ServiceAuth {
	const env = initialServiceAuth();
	const dev = readDevKeys();
	return {
		accessToken: env.accessToken || dev.accessToken,
		refreshToken: env.refreshToken || dev.refreshToken,
		login: env.login || dev.login,
		password: env.password || dev.password
	};
}

function jwtExpiresAt(token: string): number | null {
	try {
		const part = token.split('.')[1];
		if (!part) return null;
		const padded = part + '='.repeat((4 - (part.length % 4)) % 4);
		const json = JSON.parse(Buffer.from(padded, 'base64url').toString('utf8')) as { exp?: number };
		return typeof json.exp === 'number' ? json.exp * 1000 : null;
	} catch {
		return null;
	}
}

function tokenUsable(token: string | null | undefined, rejectedToken?: string | null): boolean {
	if (!token) return false;
	if (rejectedToken && token === rejectedToken) return false;
	const exp = jwtExpiresAt(token);
	if (!exp) return true;
	return exp - Date.now() > 60_000;
}

async function loadStoredServiceAuth(): Promise<StoredServiceAuth> {
	if (serviceAuthMemory) return serviceAuthMemory;
	try {
		const meta = await getClientMeta(SERVICE_AUTH_KEY);
		if (meta) {
			const parsed = JSON.parse(meta.value) as ServiceAuth;
			const stored: StoredServiceAuth = {
				accessToken: parsed.accessToken ?? null,
				refreshToken: parsed.refreshToken ?? null,
				login: parsed.login ?? null,
				password: parsed.password ?? null,
				updatedAt: meta.updatedAt
			};
			serviceAuthMemory = stored;
			return stored;
		}
	} catch {
		/* ignore DB issues and fallback to env */
	}
	const fallback = envWithDevFallback();
	serviceAuthMemory = fallback;
	return fallback;
}

async function saveServiceAuth(auth: StoredServiceAuth): Promise<void> {
	serviceAuthMemory = auth;
	try {
		await setClientMeta(
			SERVICE_AUTH_KEY,
			JSON.stringify({
				accessToken: auth.accessToken,
				refreshToken: auth.refreshToken,
				login: auth.login,
				password: auth.password
			})
		);
	} catch {
		/* keep in memory */
	}
}

async function renewServiceToken(): Promise<string> {
	const auth: ServiceAuth = { ...(await loadStoredServiceAuth()) };
	const envAuth = envWithDevFallback();
	if (!auth.login) auth.login = envAuth.login;
	if (!auth.password) auth.password = envAuth.password;
	if (!auth.refreshToken) auth.refreshToken = envAuth.refreshToken;
	if (!auth.accessToken && envAuth.accessToken) auth.accessToken = envAuth.accessToken;

	if (auth.refreshToken) {
		const res = await platformRequest('POST', '/auth/refresh_token', { body: { refreshToken: auth.refreshToken } });
		if (res.status === 200) {
			const token = extractToken(res.body);
			if (token) {
				const p = unwrapAuth(res.body);
				const next: StoredServiceAuth = {
					accessToken: token,
					refreshToken: typeof p.refreshToken === 'string' && p.refreshToken ? p.refreshToken : auth.refreshToken,
					login: auth.login,
					password: auth.password
				};
				await saveServiceAuth(next);
				return token;
			}
		}
	}

	if (auth.login && auth.password) {
		const res = await v2Login(auth.login, auth.password);
		if (res.status === 200) {
			const token = extractToken(res.body);
			if (token) {
				const p = unwrapAuth(res.body);
				const next: StoredServiceAuth = {
					accessToken: token,
					refreshToken: typeof p.refreshToken === 'string' && p.refreshToken ? p.refreshToken : null,
					login: auth.login,
					password: auth.password
				};
				await saveServiceAuth(next);
				return token;
			}
		}
		throw new Error('Сервісний вхід Logika не вдався: ' + (errorText(res.body) || `HTTP ${res.status}`));
	}

	if (envAuth.accessToken) return envAuth.accessToken;
	throw new Error('Немає сервісного токена Logika (задай LOGIKA_SERVICE_* у змінних оточення)');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getServiceToken(rejectedToken?: string | null): Promise<string> {
	const hasRejected = typeof rejectedToken === 'string' && rejectedToken.length > 0;
	if (!hasRejected) {
		const mem = serviceAuthMemory;
		if (mem && tokenUsable(mem.accessToken)) return mem.accessToken!;
		const stored = await loadStoredServiceAuth();
		if (tokenUsable(stored.accessToken)) return stored.accessToken!;
	}
	const owner = randomBytes(8).toString('hex');
	for (let attempt = 0; attempt < 80; attempt++) {
		let acquired = false;
		try {
			acquired = await acquireClientLock('serviceAuth', owner, 20_000);
		} catch {
			acquired = true;
		}
		if (acquired) {
			try {
				const fresh = await loadStoredServiceAuth();
				if (tokenUsable(fresh.accessToken, rejectedToken)) return fresh.accessToken!;
				// Перечитуємо з БД, щоб не використати застарілий memory-кеш
				serviceAuthMemory = null;
				const stored = await loadStoredServiceAuth();
				if (tokenUsable(stored.accessToken, rejectedToken)) return stored.accessToken!;
				return await renewServiceToken();
			} finally {
				await releaseClientLock('serviceAuth', owner).catch(() => {});
			}
		}
		await sleep(250);
		serviceAuthMemory = null;
		const waited = await loadStoredServiceAuth();
		if (tokenUsable(waited.accessToken, rejectedToken)) return waited.accessToken!;
	}
	serviceAuthMemory = null;
	return await renewServiceToken();
}

export async function serviceGet(path: string, params?: Record<string, string | number | boolean>) {
	let qs = '';
	if (params) {
		const sp = new URLSearchParams();
		for (const [k, v] of Object.entries(params)) sp.set(k, String(v));
		const s = sp.toString();
		if (s) qs = '?' + s;
	}
	const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
	let lastError: unknown = null;
	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			let token = await getServiceToken();
			let res = await platformRequest('GET', path + qs, { token });
			if (res.status === 401) {
				token = await getServiceToken(token);
				res = await platformRequest('GET', path + qs, { token });
			}
			if ((res.status === 429 || res.status >= 500) && attempt < 2) {
				await sleep(250 * (attempt + 1));
				continue;
			}
			if (res.status >= 400) {
				throw new Error(`Logika GET ${path} -> HTTP ${res.status} ${errorText(res.body)}`.trim());
			}
			return res.body;
		} catch (error) {
			lastError = error;
			const message = error instanceof Error ? error.message : String(error);
			const retryable = message.includes('Не вдалося зв’язатися') || message.includes('HTTP 429') || /HTTP 5\d\d/.test(message);
			if (retryable && attempt < 2) {
				await sleep(250 * (attempt + 1));
				continue;
			}
			throw error;
		}
	}
	throw lastError instanceof Error ? lastError : new Error('Logika GET failed');
}

export async function getStudentCabinetProgress(
	accessToken: string,
	groupId: number,
	studentId: number,
	courseId: number
) {
	return platformRequest(
		'GET',
		`/groups/${groupId}/student/${studentId}/course/${courseId}/result/student-cabinet`,
		{ token: accessToken, origin: ORIGIN_STUDENT }
	);
}

const courseCache = new Map<number, { at: number; data: CourseSummary }>();
const lessonCache = new Map<number, { at: number; data: LessonDetail }>();
const CACHE_MS = 5 * 60 * 1000;

function stripHtml(html: unknown): string {
	if (typeof html !== 'string' || !html) return '';
	return html
		.replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, '\n')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#x27;|&#39;/g, "'")
		.replace(/[ \t]+/g, ' ')
		.replace(/\n\s+/g, '\n')
		.trim();
}

function sanitizeHtml(html: unknown): string {
	if (typeof html !== 'string') return '';
	return html
		.replace(/<script[\s\S]*?<\/script>/gi, '')
		.replace(/<style[\s\S]*?<\/style>/gi, '')
		.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
		.replace(/javascript:/gi, '');
}

const inlineMediaMemory = new Map<string, { bytes: Uint8Array; contentType: string }>();
const inlineMediaSaving = new Set<string>();

function inlineMediaDir(): string {
	const fromEnv = process.env.LOGIKA_LAB_INLINE_MEDIA_DIR;
	if (fromEnv && fromEnv.trim()) return resolve(fromEnv.trim());
	return resolve(process.cwd(), 'data', 'inline-media');
}

function contentTypeForExt(ext: string): string {
	const clean = ext.toLowerCase();
	if (clean === 'jpg' || clean === 'jpeg') return 'image/jpeg';
	if (clean === 'svg') return 'image/svg+xml';
	if (clean === 'webp') return 'image/webp';
	if (clean === 'gif') return 'image/gif';
	if (clean === 'bmp') return 'image/bmp';
	return 'image/png';
}

export async function readInlineMedia(
	name: string
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
	const mem = inlineMediaMemory.get(name);
	if (mem) return mem;
	try {
		const fromDb = await getInlineMedia(name);
		if (fromDb) {
			inlineMediaMemory.set(name, fromDb);
			return fromDb;
		}
	} catch {
		/* fall through to disk */
	}
	try {
		const file = join(inlineMediaDir(), name);
		if (!existsSync(file)) return null;
		const bytes = new Uint8Array(readFileSync(file));
		const result = { bytes, contentType: contentTypeForExt(name.split('.').pop() ?? 'png') };
		inlineMediaMemory.set(name, result);
		return result;
	} catch {
		return null;
	}
}

const INLINE_IMAGE_RE = /data:image\/([a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)/g;

function extractInlineImagesInString(value: string, pending?: Promise<unknown>[]): string {
	if (!value.includes('data:image/')) return value;
	return value.replace(INLINE_IMAGE_RE, (_match, rawExt: string, rawData: string) => {
		let ext = String(rawExt).toLowerCase();
		if (ext === 'jpeg') ext = 'jpg';
		if (ext === 'svg+xml') ext = 'svg';
		if (!['png', 'jpg', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) ext = 'png';
		try {
			const bytes = Buffer.from(rawData.replace(/\s+/g, ''), 'base64');
			if (!bytes.length) return _match;
			const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 40);
			const name = `${hash}.${ext}`;
			const contentType = contentTypeForExt(ext);
			if (!inlineMediaMemory.has(name)) {
				inlineMediaMemory.set(name, { bytes: new Uint8Array(bytes), contentType });
			}
			if (!inlineMediaSaving.has(name)) {
				inlineMediaSaving.add(name);
				const savePromise = saveInlineMedia(name, new Uint8Array(bytes), contentType).catch(() => {
					inlineMediaSaving.delete(name);
				});
				if (pending) pending.push(savePromise);
			}
			try {
				const dir = inlineMediaDir();
				mkdirSync(dir, { recursive: true });
				const file = join(dir, name);
				if (!existsSync(file)) writeFileSync(file, bytes);
			} catch {
				/* Vercel/serverless: ФС може бути недоступною — зберігаємо в Turso */
			}
			return `/api/logika/inline/${name}`;
		} catch {
			return _match;
		}
	});
}

function extractInlineImagesDeep(value: unknown, pending?: Promise<unknown>[]): unknown {
	if (typeof value === 'string') return extractInlineImagesInString(value, pending);
	if (Array.isArray(value)) return value.map((item) => extractInlineImagesDeep(item, pending));
	if (value && typeof value === 'object') {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
			out[k] = extractInlineImagesDeep(v, pending);
		}
		return out;
	}
	return value;
}

export async function parseTask(raw: Record<string, unknown>): Promise<ParsedTask> {
	const pendingInline: Promise<unknown>[] = [];
	let content: Record<string, unknown> = {};
	if (typeof raw.content === 'string' && raw.content.trim()) {
		try {
			content = JSON.parse(raw.content) as Record<string, unknown>;
		} catch {
			content = {};
		}
	} else if (raw.content && typeof raw.content === 'object') {
		content = raw.content as Record<string, unknown>;
	}
	const resultObj = (content.result && typeof content.result === 'object'
		? content.result
		: {}) as Record<string, unknown>;
	const result: ParsedTask['result'] = {};
	for (const key of ['resultType', 'resultCheck', 'resultScore', 'codeTemplate'] as const) {
		if (resultObj[key] !== undefined && resultObj[key] !== null) {
			(result as Record<string, unknown>)[key] = resultObj[key];
		}
	}
	const contentBody = (content.content && typeof content.content === 'object'
		? content.content
		: {}) as Record<string, unknown>;
	let rawDesc = contentBody.description;
	if (typeof rawDesc !== 'string' || !rawDesc.trim()) rawDesc = raw.description;
	const descriptionHtml = sanitizeHtml(typeof rawDesc === 'string' ? rawDesc : '');
	const extra: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(contentBody)) {
		if (k === 'title' || k === 'description' || k === 'subTaskList' || k === 'questionList') continue;
		extra[k] = v;
	}
	const out: ParsedTask = {
		id: Number(raw.id),
		name: String(raw.name ?? ''),
		type: typeof raw.type === 'string' ? raw.type : null,
		mechanicType: String(raw.mechanicType ?? 'UNKNOWN'),
		common: content.common ?? null,
		result,
		description: stripHtml(descriptionHtml),
		descriptionHtml
	};
	if (typeof contentBody.title === 'string' && contentBody.title.trim()) out.title = contentBody.title;
	if (contentBody.subTaskList !== undefined && contentBody.subTaskList !== null) {
		const list = Array.isArray(contentBody.subTaskList) ? contentBody.subTaskList : [];
		out.subTaskList = list.map((item) => {
			const st = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
			return {
				id: String(st.id ?? ''),
				title: typeof st.title === 'string' ? st.title : undefined,
				description: stripHtml(st.description),
				descriptionHtml: sanitizeHtml(st.description),
				isBonus: Boolean(st.isBonus),
				media: st.media
			};
		});
	}
	if (contentBody.questionList !== undefined && contentBody.questionList !== null) {
		out.questionList = Array.isArray(contentBody.questionList)
			? (contentBody.questionList as ParsedTask['questionList'])
			: [];
	}
	if (Object.keys(extra).length) out.contentExtra = extra as Record<string, unknown>;
	if (out.descriptionHtml) out.descriptionHtml = extractInlineImagesInString(out.descriptionHtml, pendingInline);
	if (out.subTaskList) {
		out.subTaskList = out.subTaskList.map((st) => ({
			...st,
			descriptionHtml: st.descriptionHtml
				? extractInlineImagesInString(st.descriptionHtml, pendingInline)
				: st.descriptionHtml,
			media: extractInlineImagesDeep(st.media, pendingInline) as typeof st.media
		}));
	}
	if (out.questionList) out.questionList = extractInlineImagesDeep(out.questionList, pendingInline) as typeof out.questionList;
	if (out.contentExtra) out.contentExtra = extractInlineImagesDeep(out.contentExtra, pendingInline) as typeof out.contentExtra;
	if (pendingInline.length) {
		try {
			await Promise.all(pendingInline);
		} catch {
			/* ignore inline save errors */
		}
	}
	return out;
}

export type GroupScheduleLesson = { lessonId: number; start: string };

const groupScheduleCache = new Map<number, { at: number; data: GroupScheduleLesson[] }>();

export async function fetchGroupSchedule(groupId: number): Promise<GroupScheduleLesson[]> {
	const cached = groupScheduleCache.get(groupId);
	if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
	const raw = (await serviceGet('/schedule', {
		page: 0,
		size: 300,
		status: 'ACTIVE,RECRUITING',
		isStartDayNow: 'false',
		active: 'true',
		deleted: 'false'
	})) as unknown;
	const items: unknown[] = Array.isArray(raw)
		? raw
		: raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).content)
			? ((raw as Record<string, unknown>).content as unknown[])
			: [];
	const data: GroupScheduleLesson[] = [];
	for (const item of items) {
		const row = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
		const group = (row.group && typeof row.group === 'object' ? row.group : {}) as Record<string, unknown>;
		if (Number(group.key) !== groupId) continue;
		const lesson = (row.lesson && typeof row.lesson === 'object' ? row.lesson : {}) as Record<string, unknown>;
		const lessonId = Number(lesson.key);
		const start = typeof row.start === 'string' ? row.start : '';
		if (Number.isFinite(lessonId) && start) data.push({ lessonId, start });
	}
	data.sort((a, b) => a.start.localeCompare(b.start));
	if (data.length) groupScheduleCache.set(groupId, { at: Date.now(), data });
	return data;
}

export async function fetchCourse(courseId: number): Promise<CourseSummary> {
	const cached = courseCache.get(courseId);
	if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
	const raw = (await serviceGet(`/courses/${courseId}`)) as Record<string, unknown>;
	const modulesRaw = Array.isArray(raw.modules) ? raw.modules : [];
	const data: CourseSummary = {
		id: Number(raw.id ?? courseId),
		name: String(raw.name ?? 'Курс'),
		totalLessonsCount: typeof raw.totalLessonsCount === 'number' ? raw.totalLessonsCount : undefined,
		modules: modulesRaw.map((m) => {
			const mod = m as Record<string, unknown>;
			const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
			return {
				id: Number(mod.id),
				name: String(mod.name ?? ''),
				lessons: lessons.map((l) => {
					const les = l as Record<string, unknown>;
					return {
						id: Number(les.id),
						name: String(les.name ?? ''),
						type: typeof les.type === 'string' ? les.type : null
					};
				})
			};
		})
	};
	courseCache.set(courseId, { at: Date.now(), data });
	return data;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
	const results: R[] = new Array(items.length);
	let next = 0;
	async function worker() {
		while (true) {
			const i = next++;
			if (i >= items.length) return;
			results[i] = await fn(items[i]);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
	return results;
}

export async function fetchLesson(lessonId: number): Promise<LessonDetail> {
	const cached = lessonCache.get(lessonId);
	if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
	const raw = (await serviceGet(`/lessons/${lessonId}`)) as Record<string, unknown>;
	// lessonMaterials — це матеріали вчителя (презентації, відео, відповіді); у клієнт не віддаємо.
	// Матеріали завдань (картинки, посилання) залишаються в описах завдань.
	const unitsRaw = Array.isArray(raw.units) ? raw.units : [];
	const units = await Promise.all(
		unitsRaw.map(async (u) => {
			const unit = u as Record<string, unknown>;
			const taskRefs = Array.isArray(unit.tasks) ? unit.tasks : [];
			const tasks = await mapLimit(taskRefs, 4, async (t) => {
				const ref = t as Record<string, unknown>;
				const taskId = Number(ref.id);
				const full = (await serviceGet(`/tasks/${taskId}`)) as Record<string, unknown>;
				return await parseTask(full);
			});
			return {
				id: Number(unit.id),
				name: String(unit.name ?? ''),
				tasks
			};
		})
	);
	const data: LessonDetail = {
		id: Number(raw.id ?? lessonId),
		name: String(raw.name ?? 'Урок'),
		units
	};
	lessonCache.set(lessonId, { at: Date.now(), data });
	return data;
}

export async function fetchMedia(mediaId: number): Promise<{ bytes: Uint8Array; contentType: string } | null> {
	const meta = (await serviceGet(`/media/${mediaId}`)) as Record<string, unknown>;
	let ext = String(meta.extension ?? '').toLowerCase().replace(/^\./, '');
	const url = typeof meta.url === 'string' ? meta.url : '';
	if (url) {
		const res = await fetch(url, { headers: { 'User-Agent': UA } });
		if (res.ok) {
			const bytes = new Uint8Array(await res.arrayBuffer());
			if (!ext) {
				const ct = res.headers.get('content-type')?.split('/')[1]?.split(';')[0] ?? 'png';
				ext = ct;
			}
			return { bytes, contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}` };
		}
	}
	if (typeof meta.croppedMedia === 'string' && meta.croppedMedia.length > 0) {
		const bytes = new Uint8Array(Buffer.from(meta.croppedMedia, 'base64'));
		return { bytes, contentType: `image/${ext || 'png'}` };
	}
	return null;
}

const progressCache = new Map<string, { at: number; data: Record<string, string> }>();
const PROGRESS_CACHE_MS = 60_000;

export async function fetchStudentProgress(studentId: number, courseId: number): Promise<Record<string, string>> {
	const cacheKey = `${studentId}:${courseId}`;
	const cached = progressCache.get(cacheKey);
	if (cached && Date.now() - cached.at < PROGRESS_CACHE_MS) return cached.data;
	const out: Record<string, string> = {};
	const mapRow = (row: Record<string, unknown>) => {
		const td = (row.taskResultDto && typeof row.taskResultDto === 'object'
			? row.taskResultDto
			: {}) as Record<string, unknown>;
		const task = (td.task && typeof td.task === 'object' ? td.task : {}) as Record<string, unknown>;
		const id = task.id ?? row.taskId;
		const rawStatus = String(td.status ?? row.status ?? '').toUpperCase();
		if (id === undefined || !rawStatus || rawStatus === 'BLOCKED') return;
		out[String(id)] =
			rawStatus === 'PASSED'
				? 'done'
				: rawStatus === 'ON_REVIEW'
					? 'review'
					: rawStatus === 'FAILED'
						? 'failed'
						: 'in_progress';
	};
	try {
		const first = (await serviceGet('/course-results/', {
			page: 0,
			size: 1000,
			studentId,
			courseId
		})) as unknown;
		const firstObj = (first && typeof first === 'object' && !Array.isArray(first)
			? first
			: null) as Record<string, unknown> | null;
		const firstBatch = Array.isArray(first)
			? first
			: firstObj && Array.isArray(firstObj.content)
				? (firstObj.content as unknown[])
				: [];
		for (const item of firstBatch) mapRow((item && typeof item === 'object' ? item : {}) as Record<string, unknown>);
		const totalPagesRaw =
			firstObj && typeof firstObj.totalPages === 'number'
				? firstObj.totalPages
				: firstBatch.length === 1000
					? 2
					: 1;
		const totalPages = Math.min(Math.max(totalPagesRaw, 1), 4);
		const rest = await Promise.all(
			Array.from({ length: totalPages - 1 }, (_, i) => i + 1).map(async (page) => {
				try {
					const body = (await serviceGet('/course-results/', {
						page,
						size: 1000,
						studentId,
						courseId
					})) as unknown;
					if (Array.isArray(body)) return body;
					if (body && typeof body === 'object' && Array.isArray((body as Record<string, unknown>).content)) {
						return (body as Record<string, unknown>).content as unknown[];
					}
					return [];
				} catch {
					return [];
				}
			})
		);
		for (const batch of rest) {
			for (const item of batch) mapRow((item && typeof item === 'object' ? item : {}) as Record<string, unknown>);
		}
	} catch {
		/* progress is optional for MVP */
	}
	progressCache.set(cacheKey, { at: Date.now(), data: out });
	return out;
}

export type StudentLogiksGroup = {
	groupId: number;
	groupName: string;
	courseId: number | null;
	courseName: string;
	logiks: number | null;
	error?: string;
};

const logiksCache = new Map<number, { at: number; data: { groups: StudentLogiksGroup[]; total: number } }>();
const LOGIKS_CACHE_MS = 60_000;

/**
 * Логіки учня по групах із журналу груп (read-only):
 * GET /groups/{gid}/journal?includeInactive=true → activeStudents/inactiveStudents[].totalBalance.
 * Джерело підтверджено 2026-12-29 (див. API.md).
 */
export async function fetchStudentLogiks(
	studentId: number,
	groups: SessionGroup[]
): Promise<{ groups: StudentLogiksGroup[]; total: number }> {
	const cached = logiksCache.get(studentId);
	if (cached && Date.now() - cached.at < LOGIKS_CACHE_MS) return cached.data;
	const out: StudentLogiksGroup[] = [];
	let total = 0;
	const list = Array.isArray(groups) ? groups : [];
	for (const group of list) {
		let logiks: number | null = null;
		let err: string | undefined;
		try {
			const journal = (await serviceGet(`/groups/${group.groupId}/journal`, {
				includeInactive: 'true'
			})) as Record<string, unknown>;
			const rows = [
				...(Array.isArray(journal?.activeStudents) ? (journal.activeStudents as unknown[]) : []),
				...(Array.isArray(journal?.inactiveStudents) ? (journal.inactiveStudents as unknown[]) : [])
			];
			for (const raw of rows) {
				const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
				if (Number(row.studentId) !== studentId) continue;
				const value = Number(row.totalBalance);
				if (Number.isFinite(value)) logiks = value;
				break;
			}
		} catch (error) {
			err = error instanceof Error ? error.message.slice(0, 160) : 'Журнал недоступний';
		}
		if (logiks !== null) total += logiks;
		out.push({
			groupId: group.groupId,
			groupName: group.groupName,
			courseId: group.courseId,
			courseName: group.courseName,
			logiks,
			...(err ? { error: err } : {})
		});
	}
	const data = { groups: out, total };
	logiksCache.set(studentId, { at: Date.now(), data });
	return data;
}

export function extractStudentTaskStatuses(cabinet: unknown): Record<string, string> {
	const out: Record<string, string> = {};
	if (!cabinet || typeof cabinet !== 'object') return out;
	const root = cabinet as Record<string, unknown>;
	const modules = Array.isArray(root.moduleResults) ? root.moduleResults : [];
	for (const m of modules) {
		const mod = m as Record<string, unknown>;
		const lessons = Array.isArray(mod.lessonResults) ? mod.lessonResults : [];
		for (const l of lessons) {
			const les = l as Record<string, unknown>;
			const units = Array.isArray(les.unitResults) ? les.unitResults : [];
			for (const u of units) {
				const unit = u as Record<string, unknown>;
				const tasks = Array.isArray(unit.taskResults) ? unit.taskResults : [];
				for (const t of tasks) {
					const tr = t as Record<string, unknown>;
					const task = (tr.task && typeof tr.task === 'object' ? tr.task : {}) as Record<string, unknown>;
					const id = task.id ?? tr.taskId;
					const status = tr.status;
					if (id !== undefined && typeof status === 'string' && status !== 'BLOCKED') {
						out[String(id)] =
							status === 'PASSED'
								? 'done'
								: status === 'ON_REVIEW'
									? 'review'
									: status === 'FAILED'
										? 'failed'
										: 'in_progress';
					}
				}
			}
		}
	}
	return out;
}
