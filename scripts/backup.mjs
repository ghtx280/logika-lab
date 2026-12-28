#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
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

// Консистентна копія SQLite через VACUUM INTO (якщо БД існує).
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
console.log(JSON.stringify({ backup: dest, files: files.length, hasDb: existsSync(join(dest, 'data', 'logika-lab.sqlite')) }));
