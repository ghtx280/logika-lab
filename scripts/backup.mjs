#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// Підхоплюємо локальні env-файли (не перезаписуємо вже задані змінні).
for (const name of ['.env.local', '.env']) {
	const p = join(ROOT, name);
	if (!existsSync(p)) continue;
	try {
		for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
			const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
			if (!m) continue;
			const key = m[1];
			let value = m[2].trim();
			if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
				value = value.slice(1, -1);
			}
			if (!process.env[key]) process.env[key] = value;
		}
	} catch {
		/* ignore */
	}
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
const dest = resolve(process.env.BACKUP_DIR || join(ROOT, '..', 'backups'), `logika-lab-${stamp}`);
mkdirSync(dest, { recursive: true });

const SKIP = new Set(['node_modules', '.svelte-kit', '.vercel', 'data', '.git', 'target']);
for (const name of readdirSync(ROOT)) {
	if (SKIP.has(name)) continue;
	const src = join(ROOT, name);
	const dst = join(dest, name);
	if (name === 'src-tauri') {
		cpSync(src, dst, {
			recursive: true,
			filter: (p) => !p.includes(join('src-tauri', 'target')) && !p.includes(join('src-tauri', 'gen')) && !p.endsWith('.zip')
		});
		continue;
	}
	cpSync(src, dst, { recursive: true });
}

// Консистентна копія локальної SQLite через VACUUM INTO (якщо БД існує).
const dbPath = process.env.LOGIKA_LAB_DB_PATH
	? resolve(process.env.LOGIKA_LAB_DB_PATH)
	: resolve(ROOT, 'data', 'logika-lab.sqlite');
if (existsSync(dbPath)) {
	const dataDir = join(dest, 'data');
	mkdirSync(dataDir, { recursive: true });
	const target = join(dataDir, 'logika-lab.sqlite');
	const db = new DatabaseSync(dbPath);
	try {
		db.exec(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
	} finally {
		db.close();
	}
}

// Знімок продакшн-БД Turso (якщо задані TURSO_DATABASE_URL / TURSO_AUTH_TOKEN).
const TURSO_URL = process.env.TURSO_DATABASE_URL?.trim();
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN?.trim();
let tursoInfo = { dumped: false, tables: 0, rows: 0, error: null };
if (TURSO_URL) {
	try {
		const mod = await import('@libsql/client');
		const client = mod.createClient({ url: TURSO_URL, authToken: TURSO_TOKEN || undefined });
		const tables = [
			'sessions',
			'task_state',
			'student_state',
			'student_state_history',
			'inline_media',
			'applied_updates',
			'client_assets',
			'client_meta'
		];
		const dump = { generatedAt: new Date().toISOString(), tables: {} };
		let rowsTotal = 0;
		for (const table of tables) {
			try {
				const res = await client.execute(`SELECT * FROM ${table}`);
				dump.tables[table] = res.rows;
				rowsTotal += res.rows.length;
			} catch (error) {
				dump.tables[table] = { error: error instanceof Error ? error.message : String(error) };
			}
		}
		const dataDir = join(dest, 'data');
		mkdirSync(dataDir, { recursive: true });
		writeFileSync(join(dataDir, 'turso-dump.json.gz'), gzipSync(Buffer.from(JSON.stringify(dump), 'utf8')));
		tursoInfo = { dumped: true, tables: tables.length, rows: rowsTotal, error: null };
	} catch (error) {
		tursoInfo = { dumped: false, tables: 0, rows: 0, error: error instanceof Error ? error.message : String(error) };
	}
}

const files = [];
function walk(dir) {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		const st = statSync(p);
		if (st.isDirectory()) walk(p);
		else files.push(p.slice(dest.length + 1));
	}
}
walk(dest);
console.log(
	JSON.stringify({
		backup: dest,
		files: files.length,
		hasDb: existsSync(join(dest, 'data', 'logika-lab.sqlite')),
		turso: tursoInfo
	})
);
