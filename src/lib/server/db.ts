import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { SessionGroup, SessionUser } from '#lib/types';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type SqlValue = string | number | null | bigint | Uint8Array;

type LocalStatement = {
	run(...args: unknown[]): unknown;
	get(...args: unknown[]): unknown;
	all(...args: unknown[]): unknown[];
};

type LocalDb = {
	exec(sql: string): void;
	prepare(sql: string): LocalStatement;
};

type TursoClient = {
	execute(query: { sql: string; args?: SqlValue[] }): Promise<{ rows: Record<string, unknown>[] }>;
};

let turso: TursoClient | null = null;
let local: LocalDb | null = null;
let backend: 'turso' | 'local' | null = null;
let initPromise: Promise<void> | null = null;

function localDatabasePath(): string {
	const fromEnv = process.env.LOGIKA_LAB_DB_PATH;
	if (fromEnv && fromEnv.trim()) return resolve(fromEnv.trim());
	return resolve(process.cwd(), 'data', 'logika-lab.sqlite');
}

function useTurso(): boolean {
	const url = process.env.TURSO_DATABASE_URL?.trim();
	return Boolean(url);
}

const MIGRATIONS = [
	`CREATE TABLE IF NOT EXISTS sessions (
		token_hash TEXT PRIMARY KEY,
		student_id INTEGER NOT NULL,
		login TEXT NOT NULL,
		full_name TEXT NOT NULL,
		first_name TEXT,
		last_name TEXT,
		groups_json TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		last_seen_at INTEGER NOT NULL,
		expires_at INTEGER NOT NULL
	)`,
	`CREATE INDEX IF NOT EXISTS idx_sessions_student ON sessions(student_id)`,
	`CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`,
	`CREATE TABLE IF NOT EXISTS task_state (
		student_id INTEGER NOT NULL,
		course_id INTEGER NOT NULL,
		task_id INTEGER NOT NULL,
		mechanic_type TEXT,
		answer_json TEXT NOT NULL DEFAULT '{}',
		status TEXT,
		updated_at INTEGER NOT NULL,
		PRIMARY KEY (student_id, course_id, task_id)
	)`,
	`CREATE INDEX IF NOT EXISTS idx_task_state_student_course ON task_state(student_id, course_id)`,
	`CREATE TABLE IF NOT EXISTS student_state (
		student_id INTEGER PRIMARY KEY,
		state_json TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS student_state_history (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		student_id INTEGER NOT NULL,
		state_json TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	)`,
	`CREATE INDEX IF NOT EXISTS idx_student_state_history_student ON student_state_history(student_id, id)`,
	`CREATE TABLE IF NOT EXISTS inline_media (
		name TEXT PRIMARY KEY,
		content_type TEXT NOT NULL,
		data_base64 TEXT NOT NULL,
		created_at INTEGER NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS applied_updates (
		id TEXT PRIMARY KEY,
		applied_at INTEGER NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS client_assets (
		name TEXT PRIMARY KEY,
		content_type TEXT NOT NULL,
		data_base64 TEXT NOT NULL,
		sha256 TEXT NOT NULL,
		source TEXT,
		updated_at INTEGER NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS client_meta (
		key TEXT PRIMARY KEY,
		value TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	)`
];

async function ensureInit(): Promise<void> {
	if (!initPromise) {
		initPromise = (async () => {
			if (useTurso()) {
				const mod = await import('@libsql/client');
				turso = mod.createClient({
					url: process.env.TURSO_DATABASE_URL!.trim(),
					authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined
				}) as unknown as TursoClient;
				backend = 'turso';
				for (const statement of MIGRATIONS) {
					await turso.execute({ sql: statement, args: [] });
				}
			} else {
				const mod = (await import('node:sqlite')) as unknown as {
					DatabaseSync: new (path: string) => LocalDb;
				};
				const path = localDatabasePath();
				mkdirSync(dirname(path), { recursive: true });
				local = new mod.DatabaseSync(path);
				backend = 'local';
				try {
					local.exec('PRAGMA journal_mode = WAL;');
					local.exec('PRAGMA foreign_keys = ON;');
				} catch {
					/* ignore */
				}
				for (const statement of MIGRATIONS) {
					local.exec(statement);
				}
			}
		})().catch((error) => {
			initPromise = null;
			throw error;
		});
	}
	return initPromise;
}

function normalizeArgs(args: unknown[]): SqlValue[] {
	return args.map((value) => {
		if (value === undefined) return null;
		if (typeof value === 'boolean') return value ? 1 : 0;
		if (value instanceof Uint8Array) return value;
		if (value === null) return null;
		if (typeof value === 'number' || typeof value === 'string' || typeof value === 'bigint') return value;
		return String(value);
	});
}

async function dbAll<T = Record<string, unknown>>(sql: string, args: unknown[] = []): Promise<T[]> {
	await ensureInit();
	const params = normalizeArgs(args);
	if (backend === 'turso' && turso) {
		const result = await turso.execute({ sql, args: params });
		return result.rows as T[];
	}
	if (!local) return [];
	return local.prepare(sql).all(...params) as T[];
}

async function dbRun(sql: string, args: unknown[] = []): Promise<void> {
	await ensureInit();
	const params = normalizeArgs(args);
	if (backend === 'turso' && turso) {
		await turso.execute({ sql, args: params });
		return;
	}
	if (local) local.prepare(sql).run(...params);
}

export async function initDb(): Promise<void> {
	await ensureInit();
}

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export type SessionRecord = {
	studentId: number;
	user: SessionUser;
	groups: SessionGroup[];
	expiresAt: number;
};

type SessionRow = {
	token_hash: string;
	student_id: number;
	login: string;
	full_name: string;
	first_name: string | null;
	last_name: string | null;
	groups_json: string;
	created_at: number;
	last_seen_at: number;
	expires_at: number;
};

export async function createSession(
	user: SessionUser,
	groups: SessionGroup[]
): Promise<{ token: string; expiresAt: number }> {
	const token = randomBytes(32).toString('base64url');
	const now = Date.now();
	const expiresAt = now + SESSION_TTL_MS;
	await dbRun(
		`INSERT INTO sessions (token_hash, student_id, login, full_name, first_name, last_name, groups_json, created_at, last_seen_at, expires_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[
			hashToken(token),
			user.id,
			user.login,
			user.fullName,
			user.firstName ?? null,
			user.lastName ?? null,
			JSON.stringify(groups),
			now,
			now,
			expiresAt
		]
	);
	return { token, expiresAt };
}

export async function getSessionByToken(token: string): Promise<SessionRecord | null> {
	if (!token) return null;
	const hash = hashToken(token);
	const rows = await dbAll<SessionRow>('SELECT * FROM sessions WHERE token_hash = ?', [hash]);
	const row = rows[0];
	if (!row) return null;
	const now = Date.now();
	const expiresAt = Number(row.expires_at);
	const lastSeen = Number(row.last_seen_at);
	if (expiresAt <= now) {
		await dbRun('DELETE FROM sessions WHERE token_hash = ?', [hash]);
		return null;
	}
	if (now - lastSeen > 60_000) {
		await dbRun('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?', [now, hash]);
	}
	let groups: SessionGroup[] = [];
	try {
		const parsed = JSON.parse(String(row.groups_json));
		if (Array.isArray(parsed)) groups = parsed as SessionGroup[];
	} catch {
		/* ignore malformed stored groups */
	}
	return {
		studentId: Number(row.student_id),
		user: {
			id: Number(row.student_id),
			login: String(row.login),
			fullName: String(row.full_name),
			firstName: row.first_name == null ? undefined : String(row.first_name),
			lastName: row.last_name == null ? undefined : String(row.last_name)
		},
		groups,
		expiresAt
	};
}

export async function deleteSessionByToken(token: string): Promise<void> {
	if (!token) return;
	await dbRun('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
}

export async function purgeExpiredSessions(): Promise<void> {
	await dbRun('DELETE FROM sessions WHERE expires_at <= ?', [Date.now()]);
}

export type TaskStateRecord = {
	studentId: number;
	courseId: number;
	taskId: number;
	mechanicType: string | null;
	answer: unknown;
	status: string | null;
	updatedAt: number;
};

type TaskStateRow = {
	student_id: number;
	course_id: number;
	task_id: number;
	mechanic_type: string | null;
	answer_json: string;
	status: string | null;
	updated_at: number;
};

function rowToTaskState(row: TaskStateRow): TaskStateRecord {
	let answer: unknown = {};
	try {
		answer = JSON.parse(String(row.answer_json));
	} catch {
		answer = {};
	}
	return {
		studentId: Number(row.student_id),
		courseId: Number(row.course_id),
		taskId: Number(row.task_id),
		mechanicType: row.mechanic_type == null ? null : String(row.mechanic_type),
		answer,
		status: row.status == null ? null : String(row.status),
		updatedAt: Number(row.updated_at)
	};
}

export async function getTaskState(
	studentId: number,
	courseId: number,
	taskId: number
): Promise<TaskStateRecord | null> {
	const rows = await dbAll<TaskStateRow>(
		'SELECT * FROM task_state WHERE student_id = ? AND course_id = ? AND task_id = ?',
		[studentId, courseId, taskId]
	);
	return rows[0] ? rowToTaskState(rows[0]) : null;
}

export async function listTaskStates(studentId: number, courseId: number): Promise<TaskStateRecord[]> {
	const rows = await dbAll<TaskStateRow>(
		'SELECT * FROM task_state WHERE student_id = ? AND course_id = ? ORDER BY task_id',
		[studentId, courseId]
	);
	return rows.map(rowToTaskState);
}

export async function saveTaskState(input: {
	studentId: number;
	courseId: number;
	taskId: number;
	mechanicType?: string | null;
	answer?: unknown;
	status?: string | null;
}): Promise<TaskStateRecord> {
	const now = Date.now();
	const existing = await getTaskState(input.studentId, input.courseId, input.taskId);
	const answer = input.answer !== undefined ? input.answer : (existing?.answer ?? {});
	const status = input.status !== undefined ? input.status : (existing?.status ?? null);
	const mechanicType =
		input.mechanicType !== undefined ? input.mechanicType : (existing?.mechanicType ?? null);
	await dbRun(
		`INSERT INTO task_state (student_id, course_id, task_id, mechanic_type, answer_json, status, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?)
		 ON CONFLICT(student_id, course_id, task_id) DO UPDATE SET
			mechanic_type = excluded.mechanic_type,
			answer_json = excluded.answer_json,
			status = excluded.status,
			updated_at = excluded.updated_at`,
		[
			input.studentId,
			input.courseId,
			input.taskId,
			mechanicType,
			JSON.stringify(answer ?? {}),
			status,
			now
		]
	);
	return {
		studentId: input.studentId,
		courseId: input.courseId,
		taskId: input.taskId,
		mechanicType,
		answer: answer ?? {},
		status,
		updatedAt: now
	};
}

export async function getStudentState(
	studentId: number
): Promise<{ state: unknown; updatedAt: number } | null> {
	const rows = await dbAll<{ state_json: string; updated_at: number }>(
		'SELECT state_json, updated_at FROM student_state WHERE student_id = ?',
		[studentId]
	);
	const row = rows[0];
	if (!row) return null;
	let state: unknown = {};
	try {
		state = JSON.parse(String(row.state_json));
	} catch {
		state = {};
	}
	return { state, updatedAt: Number(row.updated_at) };
}

export async function saveStudentState(studentId: number, state: unknown): Promise<{ updatedAt: number }> {
	const now = Date.now();
	const json = JSON.stringify(state ?? {});
	await dbRun(
		`INSERT INTO student_state (student_id, state_json, updated_at) VALUES (?, ?, ?)
		 ON CONFLICT(student_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
		[studentId, json, now]
	);
	// Історія змін стану учня — щоб можна було відкотити кімнату/інвентар/рослинку.
	await dbRun(
		'INSERT INTO student_state_history (student_id, state_json, updated_at) VALUES (?, ?, ?)',
		[studentId, json, now]
	);
	await dbRun(
		`DELETE FROM student_state_history
		 WHERE student_id = ? AND id NOT IN (
		   SELECT id FROM student_state_history WHERE student_id = ? ORDER BY id DESC LIMIT 50
		 )`,
		[studentId, studentId]
	);
	return { updatedAt: now };
}

export async function getStudentStateHistory(
	studentId: number,
	limit = 20
): Promise<Array<{ id: number; state: unknown; updatedAt: number }>> {
	const rows = await dbAll<{ id: number; state_json: string; updated_at: number }>(
		'SELECT id, state_json, updated_at FROM student_state_history WHERE student_id = ? ORDER BY id DESC LIMIT ?',
		[studentId, limit]
	);
	return rows.map((row) => {
		let state: unknown = {};
		try {
			state = JSON.parse(String(row.state_json));
		} catch {
			state = {};
		}
		return { id: Number(row.id), state, updatedAt: Number(row.updated_at) };
	});
}

export async function saveInlineMedia(name: string, bytes: Uint8Array, contentType: string): Promise<void> {
	const base64 = Buffer.from(bytes).toString('base64');
	await dbRun(
		`INSERT INTO inline_media (name, content_type, data_base64, created_at) VALUES (?, ?, ?, ?)
		 ON CONFLICT(name) DO NOTHING`,
		[name, contentType, base64, Date.now()]
	);
}

export async function getInlineMedia(
	name: string
): Promise<{ bytes: Uint8Array; contentType: string } | null> {
	const rows = await dbAll<{ content_type: string; data_base64: string }>(
		'SELECT content_type, data_base64 FROM inline_media WHERE name = ?',
		[name]
	);
	const row = rows[0];
	if (!row) return null;
	return {
		bytes: new Uint8Array(Buffer.from(String(row.data_base64), 'base64')),
		contentType: String(row.content_type)
	};
}

export async function isUpdateApplied(id: string): Promise<boolean> {
	const rows = await dbAll<{ id: string }>('SELECT id FROM applied_updates WHERE id = ?', [id]);
	return rows.length > 0;
}

export async function markUpdateApplied(id: string): Promise<void> {
	await dbRun('INSERT INTO applied_updates (id, applied_at) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', [
		id,
		Date.now()
	]);
}

export type ClientAssetRecord = {
	name: string;
	contentType: string;
	sha256: string;
	updatedAt: number;
};

export async function listClientAssets(): Promise<ClientAssetRecord[]> {
	const rows = await dbAll<{ name: string; content_type: string; sha256: string; updated_at: number }>(
		'SELECT name, content_type, sha256, updated_at FROM client_assets ORDER BY name'
	);
	return rows.map((row) => ({
		name: String(row.name),
		contentType: String(row.content_type),
		sha256: String(row.sha256),
		updatedAt: Number(row.updated_at)
	}));
}

export async function getClientAsset(
	name: string
): Promise<{ bytes: Uint8Array; contentType: string; sha256: string } | null> {
	const rows = await dbAll<{ content_type: string; data_base64: string; sha256: string }>(
		'SELECT content_type, data_base64, sha256 FROM client_assets WHERE name = ?',
		[name]
	);
	const row = rows[0];
	if (!row) return null;
	return {
		bytes: new Uint8Array(Buffer.from(String(row.data_base64), 'base64')),
		contentType: String(row.content_type),
		sha256: String(row.sha256)
	};
}

export async function saveClientAssets(
	items: Array<{ name: string; contentType: string; bytes: Uint8Array; sha256: string; source: string }>
): Promise<void> {
	const now = Date.now();
	const chunkSize = 12;
	for (let i = 0; i < items.length; i += chunkSize) {
		const chunk = items.slice(i, i + chunkSize);
		const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
		const args: unknown[] = [];
		for (const item of chunk) {
			args.push(
				item.name,
				item.contentType,
				Buffer.from(item.bytes).toString('base64'),
				item.sha256,
				item.source,
				now
			);
		}
		await dbRun(
			`INSERT INTO client_assets (name, content_type, data_base64, sha256, source, updated_at)
			 VALUES ${placeholders}
			 ON CONFLICT(name) DO UPDATE SET
				content_type = excluded.content_type,
				data_base64 = excluded.data_base64,
				sha256 = excluded.sha256,
				source = excluded.source,
				updated_at = excluded.updated_at`,
			args
		);
	}
}

export async function getClientMeta(key: string): Promise<{ value: string; updatedAt: number } | null> {
	const rows = await dbAll<{ value: string; updated_at: number }>(
		'SELECT value, updated_at FROM client_meta WHERE key = ?',
		[key]
	);
	const row = rows[0];
	return row ? { value: String(row.value), updatedAt: Number(row.updated_at) } : null;
}

export async function setClientMeta(key: string, value: string): Promise<void> {
	await dbRun(
		`INSERT INTO client_meta (key, value, updated_at) VALUES (?, ?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
		[key, value, Date.now()]
	);
}

export async function acquireClientLock(name: string, owner: string, ttlMs: number): Promise<boolean> {
	await ensureInit();
	const key = 'lock:' + name;
	const now = Date.now();
	if (backend === 'turso' && turso) {
		const result = await turso.execute({
			sql: `INSERT INTO client_meta (key, value, updated_at) VALUES (?, ?, ?)
			 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
			 WHERE client_meta.updated_at <= ? RETURNING key`,
			args: [key, owner, now, now - ttlMs]
		});
		return result.rows.length > 0;
	}
	if (!local) return false;
	const row = local
		.prepare('SELECT value, updated_at FROM client_meta WHERE key = ?')
		.get(key) as { value: string; updated_at: number } | undefined;
	if (row && now - Number(row.updated_at) < ttlMs) return false;
	local
		.prepare(
			`INSERT INTO client_meta (key, value, updated_at) VALUES (?, ?, ?)
			 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
		)
		.run(key, owner, now);
	return true;
}

export async function releaseClientLock(name: string, owner: string): Promise<void> {
	await dbRun('DELETE FROM client_meta WHERE key = ? AND value = ?', ['lock:' + name, owner]);
}
