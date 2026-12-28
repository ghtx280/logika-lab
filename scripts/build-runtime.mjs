#!/usr/bin/env node
// Готує стиснений портативний Python-рантайм для вшивання в Tauri-бінарник.
// Запуск: node scripts/build-runtime.mjs [--target=linux-x64|win32-x64]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = process.argv.find((a) => a.startsWith('--target='));
const target = arg ? arg.split('=')[1] : `${process.platform === 'win32' ? 'win32' : 'linux'}-${process.arch}`;
const root = path.resolve(import.meta.dirname, '..');
const sources = [
	path.resolve(root, 'resources', 'python', target),
	path.resolve(root, '..', 'logika-offline', 'resources', 'python', target)
];
const source = sources.find((p) => fs.existsSync(p));
if (!source) {
	console.error('Python-рантайм не знайдено. Очікується:', sources[0]);
	process.exit(1);
}
const staging = fs.mkdtempSync(path.join(os.tmpdir(), `logika-runtime-${target}-`));
fs.cpSync(source, staging, { recursive: true });
if (target.startsWith('linux')) {
	const strip = (file) => {
		try { execFileSync('strip', ['--strip-unneeded', file], { stdio: 'ignore' }); } catch { /* ignore */ }
	};
	for (const rel of ['lib/libpython3.12.so.1.0', 'bin/python3.12']) {
		const p = path.join(staging, rel);
		if (fs.existsSync(p)) strip(p);
	}
	const walk = (dir) => {
		for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
			const p = path.join(dir, ent.name);
			if (ent.isDirectory()) walk(p);
			else if (ent.name.includes('.so')) strip(p);
		}
	};
	const libDir = path.join(staging, 'lib');
	if (fs.existsSync(libDir)) walk(libDir);
	for (const rel of [
		'lib/python3.12/test',
		'lib/python3.12/ensurepip',
		'lib/python3.12/idlelib',
		'lib/python3.12/tkinter/test',
		'lib/python3.12/turtledemo',
		'lib/python3.12/pydoc_data',
		'lib/python3.12/lib2to3',
		'share',
		'include'
	]) {
		fs.rmSync(path.join(staging, rel), { recursive: true, force: true });
	}
	for (const binDir of [path.join(staging, 'bin')]) {
		if (!fs.existsSync(binDir)) continue;
		for (const name of fs.readdirSync(binDir)) {
			if (name !== 'python3' && name !== 'python3.12') fs.rmSync(path.join(binDir, name), { force: true });
		}
	}
	const removePyc = (dir) => {
		for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
			const p = path.join(dir, ent.name);
			if (ent.isDirectory()) {
				if (ent.name === '__pycache__') fs.rmSync(p, { recursive: true, force: true });
				else removePyc(p);
			} else if (ent.name.endsWith('.a')) fs.rmSync(p, { force: true });
		}
	};
	removePyc(staging);
} else if (target.startsWith('win32')) {
	for (const rel of [
		'Lib/test',
		'Lib/ensurepip',
		'Lib/idlelib',
		'Lib/tkinter/test',
		'Lib/turtledemo',
		'Lib/pydoc_data',
		'Lib/lib2to3',
		'include',
		'libs'
	]) {
		fs.rmSync(path.join(staging, rel), { recursive: true, force: true });
	}
	const walkWin = (dir) => {
		if (!fs.existsSync(dir)) return;
		for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
			const p = path.join(dir, ent.name);
			if (ent.isDirectory()) {
				if (ent.name === '__pycache__' || ent.name === 'demos' || ent.name === 'nmake') fs.rmSync(p, { recursive: true, force: true });
				else walkWin(p);
			} else if (ent.name.endsWith('.lib')) {
				fs.rmSync(p, { force: true });
			}
		}
	};
	walkWin(path.join(staging, 'tcl'));
	walkWin(path.join(staging, 'Lib'));
}
const outDir = path.join(root, 'src-tauri', 'resources');
fs.mkdirSync(outDir, { recursive: true });
const zipName = `runtime-${target}.zip`;
const zipPath = path.join(outDir, zipName);
fs.rmSync(zipPath, { force: true });
if (process.platform === 'win32') {
	execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${staging}\\*' -DestinationPath '${zipPath}'`], { stdio: 'inherit' });
} else {
	execFileSync('zip', ['-r', '-q', '-6', zipPath, '.'], { cwd: staging, stdio: 'inherit' });
}
fs.rmSync(staging, { recursive: true, force: true });
const size = fs.statSync(zipPath).size;
const hash = execFileSync('sha256sum', [zipPath], { encoding: 'utf8' }).split(/\s+/)[0];
console.log(JSON.stringify({ target, zip: zipPath, bytes: size, sha256: hash }));
