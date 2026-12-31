#!/usr/bin/env node
// Відновлення стану з бекапу:
//   node scripts/restore.mjs <backup-dir> [--student <id>] [--apply]
// Без --apply лише показує, що буде відновлено.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const args = process.argv.slice(2);
const backupDir = args.find((a) => !a.startsWith('--'));
const apply = args.includes('--apply');
const studentIdx = args.indexOf('--student');
const studentFilter = studentIdx >= 0 ? Number(args[studentIdx + 1]) : null;

if (!backupDir) {
	console.error('Вкажи теку бекапу: node scripts/restore.mjs ../backups/logika-lab-<stamp> [--student <id>] [--apply]');
	process.exit(1);
}

for (const name of ['.env.local', '.env']) {
	const p = join(ROOT, name);
	if (!existsSync(p)) continue;
	for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
		const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
		if (!m || process.env[m[1]]) continue;
		let v = m[2].trim();
		if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
		process.env[m[1]] = v;
	}
}

const dumpPath = join(resolve(backupDir), 'data', 'turso-dump.json.gz');
const sqliteBackupPath = join(resolve(backupDir), 'data', 'logika-lab.sqlite');
let studentStates = [];
let history = [];
let snapshotLabel = '';
if (existsSync(dumpPath)) {
	const dump = JSON.parse(gunzipSync(readFileSync(dumpPath)).toString('utf8'));
	studentStates = Array.isArray(dump.tables.student_state) ? dump.tables.student_state : [];
	history = Array.isArray(dump.tables.student_state_history) ? dump.tables.student_state_history : [];
	snapshotLabel = dump.generatedAt || 'Turso dump';
} else if (existsSync(sqliteBackupPath)) {
	const backupDb = new DatabaseSync(sqliteBackupPath);
	try {
		studentStates = backupDb.prepare('SELECT * FROM student_state').all();
		try {
			history = backupDb.prepare('SELECT * FROM student_state_history').all();
		} catch {
			history = [];
		}
	} finally {
		backupDb.close();
	}
	snapshotLabel = 'SQLite backup';
} else {
	console.error('Не знайдено ні data/turso-dump.json.gz, ні data/logika-lab.sqlite у бекапі.');
	process.exit(1);
}
console.log('Знімок:', snapshotLabel);
console.log('student_state рядків:', studentStates.length, '| student_state_history:', history.length);

const selectedStates = studentStates.filter(
	(row) => studentFilter === null || Number(row.student_id) === studentFilter
);
const selectedHistory = history.filter(
	(row) => studentFilter === null || Number(row.student_id) === studentFilter
);
console.log(
	'До відновлення:',
	selectedStates.length,
	'станів учнів,',
	selectedHistory.length,
	'записів історії',
	studentFilter !== null ? `(учень ${studentFilter})` : ''
);

if (!apply) {
	console.log('Режим перегляду. Додай --apply, щоб записати у БД (локальну SQLite або Turso).');
	process.exit(0);
}

const tz = Date.now();
if (process.env.TURSO_DATABASE_URL?.trim()) {
	const mod = await import('@libsql/client');
	const client = mod.createClient({
		url: process.env.TURSO_DATABASE_URL.trim(),
		authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined
	});
	for (const row of selectedStates) {
		await client.execute({
			sql: `INSERT INTO student_state (student_id, state_json, updated_at) VALUES (?, ?, ?)
			      ON CONFLICT(student_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
			args: [row.student_id, row.state_json, row.updated_at ?? tz]
		});
	}
	for (const row of selectedHistory) {
		await client.execute({
			sql: 'INSERT INTO student_state_history (student_id, state_json, updated_at) VALUES (?, ?, ?)',
			args: [row.student_id, row.state_json, row.updated_at ?? tz]
		});
	}
	console.log('Відновлено у Turso:', selectedStates.length, 'станів,', selectedHistory.length, 'історії');
} else {
	const dbPath = process.env.LOGIKA_LAB_DB_PATH
		? resolve(process.env.LOGIKA_LAB_DB_PATH)
		: resolve(ROOT, 'data', 'logika-lab.sqlite');
	const db = new DatabaseSync(dbPath);
	db.exec(`CREATE TABLE IF NOT EXISTS student_state_history (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		student_id INTEGER NOT NULL,
		state_json TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	)`);
	for (const row of selectedStates) {
		db.prepare(
			`INSERT INTO student_state (student_id, state_json, updated_at) VALUES (?, ?, ?)
			 ON CONFLICT(student_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
		).run(row.student_id, row.state_json, row.updated_at ?? tz);
	}
	for (const row of selectedHistory) {
		db.prepare('INSERT INTO student_state_history (student_id, state_json, updated_at) VALUES (?, ?, ?)').run(
			row.student_id,
			row.state_json,
			row.updated_at ?? tz
		);
	}
	db.close();
	console.log('Відновлено у локальну SQLite:', selectedStates.length, 'станів,', selectedHistory.length, 'історії');
}
