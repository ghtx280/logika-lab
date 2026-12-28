#!/usr/bin/env node
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const BASE = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:5180';
const COURSE_ID = Number(process.env.AUDIT_COURSE_ID || 1508);
const SAVE_SNAPSHOT = process.env.AUDIT_NO_SNAPSHOT !== '1';

function loadCredentials() {
	if (process.env.AUDIT_LOGIN && process.env.AUDIT_PASSWORD) {
		return { login: process.env.AUDIT_LOGIN, password: process.env.AUDIT_PASSWORD };
	}
	try {
		const keys = JSON.parse(readFileSync(join(homedir(), '.config/opencode/logika-keys.json'), 'utf8'));
		if (keys.login && keys.password) return { login: keys.login, password: keys.password };
	} catch {}
	throw new Error('Немає AUDIT_LOGIN/AUDIT_PASSWORD і локального keys-файлу');
}

class Client {
	constructor() {
		this.cookie = '';
	}
	async request(path, { method = 'GET', body, auth = true } = {}) {
		const headers = {};
		if (body !== undefined) headers['content-type'] = 'application/json';
		if (auth && this.cookie) headers.cookie = this.cookie;
		if (method !== 'GET' && method !== 'HEAD') {
			headers.origin = BASE;
			headers.referer = BASE + '/';
		}
		const res = await fetch(BASE + path, {
			method,
			headers,
			body: body !== undefined ? JSON.stringify(body) : undefined
		});
		const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
		for (const raw of setCookies) {
			if (raw.startsWith('gc_session=') && !raw.startsWith('gc_session=;')) {
				this.cookie = raw.split(';')[0];
			}
			if (raw.startsWith('gc_session=;')) this.cookie = '';
		}
		const text = await res.text();
		let data = text;
		try {
			data = text ? JSON.parse(text) : null;
		} catch {}
		return { status: res.status, data, headers: res.headers, setCookies };
	}
}

const failures = [];
function assert(condition, message) {
	if (!condition) failures.push(message);
}

function validateTask(task) {
	const issues = [];
	if (!task || typeof task !== 'object') return ['task is not object'];
	if (!Number.isFinite(task.id)) issues.push('missing id');
	if (!task.name) issues.push('missing name');
	if (!task.mechanicType) issues.push('missing mechanicType');
	const mech = task.mechanicType;
	const extra = task.contentExtra || {};
	if (mech === 'CHOICE') {
		if (!Array.isArray(task.questionList) || task.questionList.length === 0) issues.push('CHOICE: empty questionList');
		else {
			for (const q of task.questionList) {
				if (!Array.isArray(q.answerList) || q.answerList.length === 0) issues.push('CHOICE: empty answerList');
				if (!q.answerList?.some((a) => a.isCorrect)) issues.push('CHOICE: no correct answer');
			}
		}
	}
	if (mech === 'GAP_TEXT') {
		if (typeof extra.html !== 'string' || !extra.html.includes('data-gap')) issues.push('GAP_TEXT: no gap html');
	}
	if (mech === 'PYTHON') {
		if (task.result?.codeTemplate !== undefined && typeof task.result.codeTemplate !== 'string') {
			issues.push('PYTHON: invalid codeTemplate');
		}
	}
	if (mech === 'DND') {
		if (!Array.isArray(extra.dndGroupList) || extra.dndGroupList.length === 0) issues.push('DND: no dndGroupList');
	}
	if (mech === 'MATCH') {
		if (!Array.isArray(extra.matchGroupList) || extra.matchGroupList.length === 0) issues.push('MATCH: no matchGroupList');
	}
	if (mech === 'SEQUENCE') {
		if (!Array.isArray(extra.columns) || extra.columns.length === 0) issues.push('SEQUENCE: no columns');
	}
	if (mech === 'ESSAY') {
		const hasMedia = Array.isArray(extra?.media?.image) && extra.media.image.length > 0;
		if (typeof extra.question !== 'string' && !task.descriptionHtml && !hasMedia && !task.title && !task.name) {
			issues.push('ESSAY: no question/media/title');
		}
	}
	return issues;
}

const report = {
	base: BASE,
	courseId: COURSE_ID,
	startedAt: new Date().toISOString(),
	checks: {},
	mechanics: {},
	issues: []
};

const anon = new Client();
const protectedChecks = [
	['GET', '/api/auth/me'],
	['GET', `/api/logika/course/${COURSE_ID}`],
	['GET', '/api/logika/lesson/4925'],
	['GET', '/api/logika/media/8034'],
	['GET', `/api/student/progress?courseId=${COURSE_ID}`],
	['GET', '/api/student/tasks/9457?courseId=1508'],
	['GET', '/api/student/state']
];
let protectedOk = 0;
for (const [method, path] of protectedChecks) {
	const res = await anon.request(path, { method, body: method === 'POST' ? { code: 'print(1)' } : undefined, auth: false });
	report.checks[`anon ${method} ${path}`] = res.status;
	if (res.status === 401) protectedOk++;
}
assert(protectedOk === protectedChecks.length, `Захищені маршрути без входу: ${protectedOk}/${protectedChecks.length} дають 401`);

const creds = loadCredentials();
const client = new Client();
const badLogin = await client.request('/api/auth/login', { method: 'POST', body: { login: creds.login, password: 'definitely-wrong-password' }, auth: false });
report.checks.badLoginStatus = badLogin.status;
assert(badLogin.status === 401, 'Невірний пароль має давати 401');

const login = await client.request('/api/auth/login', { method: 'POST', body: creds, auth: false });
report.checks.loginStatus = login.status;
const loginBody = login.data && typeof login.data === 'object' ? login.data : {};
report.checks.loginKeys = Object.keys(loginBody).sort();
report.checks.loginSensitiveFields = JSON.stringify(loginBody).match(/accessToken|refreshToken|password/gi) || [];
assert(login.status === 200, `Логін не вдався: HTTP ${login.status}`);
assert(client.cookie.startsWith('gc_session='), 'Логін не встановив httpOnly cookie');
assert(report.checks.loginSensitiveFields.length === 0, 'У відповіді логіну є токени/пароль');

const me = await client.request('/api/auth/me');
assert(me.status === 200 && me.data?.user?.id, 'GET /api/auth/me не працює після логіну');
report.checks.user = { id: me.data?.user?.id, hasName: Boolean(me.data?.user?.fullName), groups: me.data?.groups?.length ?? 0 };

const courseRes = await client.request(`/api/logika/course/${COURSE_ID}`);
assert(courseRes.status === 200, 'Курс не завантажився');
const course = courseRes.data;
report.checks.course = { status: courseRes.status, name: course?.name, modules: course?.modules?.length, lessons: 0 };

const lessonRefs = (course?.modules || []).flatMap((m) => (m.lessons || []).map((l) => ({ ...l, moduleId: m.id, moduleName: m.name })));
report.checks.course.lessons = lessonRefs.length;
let totalTasks = 0;
let inlineMatches = 0;
let hasRawDataImages = false;
const snapshotLessons = [];
const mechanics = {};
const allIssues = [];
let fetchedLessons = 0;
const started = Date.now();
const concurrency = 4;
let cursor = 0;
async function worker() {
	while (true) {
		const idx = cursor++;
		if (idx >= lessonRefs.length) return;
		const ref = lessonRefs[idx];
		const res = await client.request(`/api/logika/lesson/${ref.id}`);
		if (res.status !== 200) {
			allIssues.push({ lessonId: ref.id, taskId: null, issue: `lesson fetch HTTP ${res.status}` });
			continue;
		}
		fetchedLessons++;
		const lesson = res.data;
		const payloadBytes = JSON.stringify(lesson).length;
		report.checks.lessonsPayloadBytes = (report.checks.lessonsPayloadBytes ?? 0) + payloadBytes;
		report.checks.lessonPayloadMaxBytes = Math.max(report.checks.lessonPayloadMaxBytes ?? 0, payloadBytes);
		snapshotLessons.push(lesson);
		for (const unit of lesson.units || []) {
			for (const task of unit.tasks || []) {
				const taskJson = JSON.stringify(task);
				inlineMatches += (taskJson.match(/\/api\/logika\/inline\//g) || []).length;
				if (taskJson.includes('data:image/')) hasRawDataImages = true;
				totalTasks++;
				mechanics[task.mechanicType] = (mechanics[task.mechanicType] || 0) + 1;
				for (const issue of validateTask(task)) {
					allIssues.push({ lessonId: ref.id, taskId: task.id, mechanicType: task.mechanicType, issue });
				}
			}
		}
	}
}
await Promise.all(Array.from({ length: Math.min(concurrency, lessonRefs.length) }, () => worker()));
report.checks.fetchSeconds = Number(((Date.now() - started) / 1000).toFixed(2));
report.checks.lessonsFetched = fetchedLessons;
report.checks.totalTasks = totalTasks;
report.mechanics = mechanics;
report.issues = allIssues;
assert(fetchedLessons === lessonRefs.length, `Завантажено уроків ${fetchedLessons}/${lessonRefs.length}`);
assert(totalTasks > 500, `Очікувалось >500 завдань, отримано ${totalTasks}`);

// save API content snapshot backup
if (SAVE_SNAPSHOT) {
	const snapDir = resolve(ROOT, '..', 'backups');
	mkdirSync(snapDir, { recursive: true });
	const ts = new Date().toISOString().replace(/[:.]/g, '-');
	const snapshotPath = join(snapDir, `api-course-${COURSE_ID}-${ts}.json.gz`);
	const payload = Buffer.from(JSON.stringify({ course, lessons: snapshotLessons, savedAt: new Date().toISOString() }));
	writeFileSync(snapshotPath, gzipSync(payload));
	report.snapshotPath = snapshotPath;
	report.snapshotBytes = payload.length;
}

// progress + state roundtrip
const progress = await client.request(`/api/student/progress?courseId=${COURSE_ID}`);
report.checks.progressStatus = progress.status;
assert(progress.status === 200 && progress.data?.tasks && typeof progress.data.tasks === 'object', 'Прогрес не повернувся');

const originalState = await client.request('/api/student/state');
const probe = { auditProbe: Date.now(), ok: true };
const savedState = await client.request('/api/student/state', { method: 'PUT', body: { state: probe } });
const readState = await client.request('/api/student/state');
const restoredState = await client.request('/api/student/state', {
	method: 'PUT',
	body: { state: originalState.data?.state ?? {} }
});
report.checks.stateRoundtrip =
	savedState.status === 200 &&
	reportSafe(readState.data?.state)?.auditProbe === probe.auditProbe &&
	restoredState.status === 200;
function reportSafe(x) {
	return x && typeof x === 'object' ? x : null;
}
assert(report.checks.stateRoundtrip, 'Roundtrip /api/student/state не пройшов');

// task state roundtrip using a non-persistent probe task? use existing task and restore prior state
const probeTaskId = 9457;
const originalTask = await client.request(`/api/student/tasks/${probeTaskId}?courseId=${COURSE_ID}`);
const probeAnswer = { selected: { 0: ['audit-probe'] } };
const saveTask = await client.request(`/api/student/tasks/${probeTaskId}`, {
	method: 'PUT',
	body: { courseId: COURSE_ID, mechanicType: 'CHOICE', answer: probeAnswer, status: 'in_progress' }
});
const readTask = await client.request(`/api/student/tasks/${probeTaskId}?courseId=${COURSE_ID}`);
const previous = originalTask.data?.state;
await client.request(`/api/student/tasks/${probeTaskId}`, {
	method: 'PUT',
	body: {
		courseId: COURSE_ID,
		mechanicType: previous?.mechanicType ?? 'CHOICE',
		answer: previous?.answer ?? {},
		status: previous?.status ?? null
	}
});
const taskOk =
	saveTask.status === 200 &&
	readTask.status === 200 &&
	readTask.data?.state?.answer?.selected?.['0']?.[0] === 'audit-probe';
report.checks.taskStateRoundtrip = taskOk;
assert(taskOk, 'Roundtrip /api/student/tasks не пройшов');

// media check
const media = await client.request('/api/logika/media/8034');
report.checks.media = { status: media.status, type: media.headers.get('content-type') };
assert(media.status === 200 && String(media.headers.get('content-type')).startsWith('image/'), 'Медіа-проксі не працює');
// inline media check: find first /api/logika/inline/ URL in snapshot lesson
const inlineUrl = (() => {
	for (const les of snapshotLessons) {
		const m = JSON.stringify(les).match(/\/api\/logika\/inline\/[a-f0-9]+\.[a-z]+/);
		if (m) return m[0];
	}
	return null;
})();
const inlineAnon = inlineUrl ? await anon.request(inlineUrl, { auth: false }) : null;
const inlineAuth = inlineUrl ? await client.request(inlineUrl) : null;
report.checks.inlineMedia = { urlFound: Boolean(inlineUrl), anonStatus: inlineAnon?.status ?? null, authStatus: inlineAuth?.status ?? null, type: inlineAuth?.headers?.get('content-type') ?? null };
assert(!inlineUrl || (inlineAnon?.status === 401 && inlineAuth?.status === 200), 'Inline-медіа не захищене/не віддається');


// серверний Python-раннер вимкнений: код виконується лише в браузері через Pyodide
const runAnon = await anon.request('/api/run/python', { method: 'POST', body: { code: 'print(1)' }, auth: false });
const runAuth = await client.request('/api/run/python', { method: 'POST', body: { code: 'print(1)' } });
report.checks.serverRunnerDisabled = { anon: runAnon.status, auth: runAuth.status };
assert(runAnon.status === 404 && runAuth.status === 404, 'Серверний Python-раннер ще доступний');

// статичні ассети для браузерного Python (Pyodide/pygame)
const assetsManifest = await anon.request('/python-assets/manifest.json', { auth: false });
let assetNames = [];
try {
  assetNames = Array.isArray(assetsManifest.data) ? assetsManifest.data : [];
} catch {
  assetNames = [];
}
report.checks.pyAssets = { status: assetsManifest.status, count: assetNames.length, hasBall: assetNames.includes('Ball.png') };
assert(assetsManifest.status === 200 && assetNames.includes('Ball.png'), 'Немає статичних ассетів для pygame (Ball.png)');

// logout invalidates this session
const logout = await client.request('/api/auth/logout', { method: 'POST' });
const afterLogout = await client.request('/api/auth/me');
report.checks.logout = { logoutStatus: logout.status, afterLogoutStatus: afterLogout.status };
assert(logout.status === 200 && afterLogout.status === 401, 'Logout не інвалідовує сесію');

report.failures = failures;
report.finishedAt = new Date().toISOString();
console.log(JSON.stringify(report, null, 2));
if (failures.length || allIssues.length) process.exitCode = 1;
