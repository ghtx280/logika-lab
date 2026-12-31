import * as THREE from 'three';
import type { GameState } from './model';
import { ITEM_CATALOG } from './items';
import type { CourseMap } from './store';

export type CourseLogoKind = 'python' | 'computer' | 'generic';

export type TrophyContent = {
	courseId: number;
	logo: CourseLogoKind;
	label: string;
};

export type TrophyModuleInfo = { id: number; name: string };

export type TrophyCourseInfo = {
	name?: string;
	modules: TrophyModuleInfo[];
};

export const TROPHY_CUP_ITEM_IDS = ['trophy-silver', 'golden-cup-python'] as const;

const PYTHON_BLUE_PATH =
	'M54.918 0 C24.94 0 26.36 12.98 26.36 12.98 L26.41 26.35 L55.08 26.35 L55.08 31.6 L15.24 31.6 C15.24 31.6 0 30.1 0 55.11 C0 80.12 13.29 79.25 13.29 79.25 L21.25 79.25 L21.25 65.5 C21.25 65.5 20.81 52.11 34.49 52.11 L63.28 52.11 C63.28 52.11 76.16 51.9 76.16 39.27 L76.16 15.3 C76.16 15.3 77.48 0 54.918 0 Z';
const PYTHON_YELLOW_PATH =
	'M55.082 110 C85.06 110 83.64 97.02 83.64 97.02 L83.59 83.65 L54.92 83.65 L54.92 78.4 L94.76 78.4 C94.76 78.4 110 79.9 110 54.89 C110 29.88 96.71 30.75 96.71 30.75 L88.75 30.75 L88.75 44.5 C88.75 44.5 89.19 57.89 75.51 57.89 L46.72 57.89 C46.72 57.89 33.84 58.1 33.84 70.73 L33.84 94.7 C33.84 94.7 32.52 110 55.082 110 Z';

export function courseLogoKind(courseId: number): CourseLogoKind {
	if (courseId === 1508) return 'python';
	if (courseId === 1516) return 'computer';
	return 'generic';
}

export function courseModulesFromMap(map: CourseMap): TrophyModuleInfo[] {
	const byId = new Map<number, { index: number; name: string }>();
	for (const lesson of Object.values(map.lessons)) {
		if (!lesson.moduleId) continue;
		const prev = byId.get(lesson.moduleId);
		if (!prev) {
			byId.set(lesson.moduleId, { index: lesson.moduleIndex ?? 0, name: lesson.moduleName || 'Модуль' });
		} else if (!prev.name || prev.name === 'Модуль') {
			prev.name = lesson.moduleName || prev.name;
		}
	}
	return [...byId.entries()]
		.sort((a, b) => a[1].index - b[1].index)
		.map(([id, info]) => ({ id, name: info.name }));
}

function completedModuleIds(state: GameState, courseId: number): Set<number> {
	const byModule = new Map<number, { total: number; done: number }>();
	for (const lesson of Object.values(state.stats.lessons)) {
		if (lesson.courseId !== courseId) continue;
		const entry = byModule.get(lesson.moduleId) ?? { total: 0, done: 0 };
		entry.total = Math.max(entry.total, lesson.moduleLessonCount ?? 0);
		if (lesson.completedAt) entry.done += 1;
		byModule.set(lesson.moduleId, entry);
	}
	const done = new Set<number>();
	for (const [moduleId, entry] of byModule) {
		if (entry.total > 0 && entry.done >= entry.total) done.add(moduleId);
	}
	return done;
}

export function buildTrophyContents(
	state: GameState,
	courses: Record<number, TrophyCourseInfo>,
	fallbackCourseNames: Record<number, string> = {}
): Record<string, TrophyContent> {
	const result: Record<string, TrophyContent> = {};
	for (const item of ITEM_CATALOG) {
		if ((TROPHY_CUP_ITEM_IDS as readonly string[]).includes(item.id) === false) continue;
		const courseId = item.courseId ?? 1508;
		const course = courses[courseId];
		const modules = course?.modules ?? [];
		const doneIds = completedModuleIds(state, courseId);
		const doneModules = modules.filter((module) => doneIds.has(module.id));
		let label = '';
		if (item.unlock?.type === 'modules') {
			const target = doneModules[item.unlock.count - 1];
			label = target?.name || doneModules[doneModules.length - 1]?.name || 'Модуль ' + item.unlock.count;
		} else if (item.unlock?.type === 'course') {
			label = doneModules[doneModules.length - 1]?.name || course?.name || fallbackCourseNames[courseId] || item.hint;
		} else {
			label = doneModules[doneModules.length - 1]?.name || item.hint;
		}
		result[item.id] = {
			courseId,
			logo: courseLogoKind(courseId),
			label
		};
	}
	return result;
}

function drawPythonLogo(ctx: CanvasRenderingContext2D, size: number): void {
	const pad = size * 0.055;
	const scale = (size - pad * 2) / 110;
	ctx.save();
	ctx.translate(pad, pad);
	ctx.scale(scale, scale);
	ctx.fillStyle = '#4b8bbe';
	ctx.fill(new Path2D(PYTHON_BLUE_PATH));
	ctx.fillStyle = '#ffd43b';
	ctx.fill(new Path2D(PYTHON_YELLOW_PATH));
	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(42.9, 15.6, 5.3, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(67.1, 94.4, 5.3, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawComputerLogo(ctx: CanvasRenderingContext2D, size: number): void {
	const cx = size / 2;
	const cy = size / 2;
	ctx.fillStyle = '#5e6ad2';
	ctx.beginPath();
	ctx.roundRect(cx - size * 0.36, cy - size * 0.28, size * 0.72, size * 0.44, size * 0.06);
	ctx.fill();
	ctx.fillStyle = '#f7f3ea';
	ctx.beginPath();
	ctx.roundRect(cx - size * 0.29, cy - size * 0.21, size * 0.58, size * 0.29, size * 0.03);
	ctx.fill();
	ctx.fillStyle = '#e39a62';
	ctx.beginPath();
	ctx.roundRect(cx - size * 0.16, cy + size * 0.22, size * 0.32, size * 0.06, size * 0.03);
	ctx.fill();
	ctx.fillStyle = '#5e6ad2';
	ctx.beginPath();
	ctx.roundRect(cx - size * 0.24, cy + size * 0.3, size * 0.48, size * 0.05, size * 0.025);
	ctx.fill();
}

function drawGenericLogo(ctx: CanvasRenderingContext2D, size: number): void {
	const cx = size / 2;
	const cy = size / 2;
	ctx.fillStyle = '#5e6ad2';
	ctx.beginPath();
	ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#ffd43b';
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? size * 0.22 : size * 0.1;
		const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
		const x = cx + Math.cos(a) * r;
		const y = cy + Math.sin(a) * r;
		if (i === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
	ctx.fill();
}

function makeLogoTexture(content: TrophyContent): THREE.CanvasTexture {
	const size = 512;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, size, size);
		if (content.logo === 'python') drawPythonLogo(ctx, size);
		else if (content.logo === 'computer') drawComputerLogo(ctx, size);
		else drawGenericLogo(ctx, size);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	tex.minFilter = THREE.LinearFilter;
	tex.magFilter = THREE.LinearFilter;
	tex.generateMipmaps = false;
	tex.needsUpdate = true;
	return tex;
}

function wrapPlaqueText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
	const words = text.trim().split(/\s+/).filter(Boolean);
	if (!words.length) return ['Модуль'];
	const lines: string[] = [];
	let current = '';
	for (const word of words) {
		const candidate = current ? current + ' ' + word : word;
		if (ctx.measureText(candidate).width <= maxWidth || !current) {
			current = candidate;
		} else {
			lines.push(current);
			current = word;
		}
	}
	if (current) lines.push(current);
	return lines;
}

function makePlaqueTexture(label: string): THREE.CanvasTexture {
	const W = 896;
	const H = 160;
	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const ctx = canvas.getContext('2d');
	const text = (label || 'Модуль').trim();
	if (ctx) {
		ctx.clearRect(0, 0, W, H);
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = '#3f2a1a';
		const maxWidth = W - 44;
		let fontSize = 56;
		let lines = [text];
		for (; fontSize >= 22; fontSize -= 2) {
			ctx.font = '800 ' + fontSize + 'px "Baloo 2", "Nunito", Arial, sans-serif';
			lines = wrapPlaqueText(ctx, text, maxWidth);
			const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
			const lineHeight = fontSize * 1.08;
			if (lines.length <= 2 && widest <= maxWidth && lines.length * lineHeight <= H - 12) break;
		}
		const lineHeight = fontSize * 1.08;
		const startY = H / 2 - ((lines.length - 1) * lineHeight) / 2;
		lines.slice(0, 2).forEach((line, index) => {
			ctx.fillText(line, W / 2, startY + index * lineHeight);
		});
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	tex.minFilter = THREE.LinearFilter;
	tex.magFilter = THREE.LinearFilter;
	tex.generateMipmaps = false;
	tex.needsUpdate = true;
	return tex;
}

function disposeTrophyChild(anchor: THREE.Object3D, name: string): void {
	const old = anchor.getObjectByName(name);
	if (!old) return;
	old.removeFromParent();
	old.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (!mesh.isMesh) return;
		mesh.geometry?.dispose();
		const mat = mesh.material as THREE.MeshBasicMaterial;
		mat?.map?.dispose();
		mat?.dispose();
	});
}

export function attachTrophyContent(model: THREE.Object3D, content: TrophyContent | null | undefined): void {
	const logoAnchor = model.getObjectByName('logo_anchor');
	const plaqueAnchor = model.getObjectByName('plaque_anchor');
	if (!logoAnchor && !plaqueAnchor) return;
	if (logoAnchor) {
		disposeTrophyChild(logoAnchor, '__trophy_logo');
		if (content) {
			const mat = new THREE.MeshBasicMaterial({
				map: makeLogoTexture(content),
				transparent: true,
				alphaTest: 0.02,
				depthWrite: false,
				toneMapped: false,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			});
			const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
			mesh.name = '__trophy_logo';
			mesh.renderOrder = 3;
			logoAnchor.add(mesh);
		}
	}
	if (plaqueAnchor) {
		disposeTrophyChild(plaqueAnchor, '__trophy_plaque');
		if (content) {
			const mat = new THREE.MeshBasicMaterial({
				map: makePlaqueTexture(content.label),
				transparent: true,
				alphaTest: 0.02,
				depthWrite: false,
				toneMapped: false,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -2
			});
			const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
			mesh.name = '__trophy_plaque';
			mesh.renderOrder = 3;
			plaqueAnchor.add(mesh);
		}
	}
}
