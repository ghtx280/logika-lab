import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ModuleTheme } from './model';

export function disposeObject3D(root: THREE.Object3D): void {
	const textures = new Set<THREE.Texture>();
	root.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (mesh.geometry) mesh.geometry.dispose();
		const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
		const mats = Array.isArray(mat) ? mat : mat ? [mat] : [];
		for (const m of mats) {
			const anyMat = m as THREE.MeshStandardMaterial;
			if (anyMat.map) textures.add(anyMat.map);
			if (anyMat.emissiveMap) textures.add(anyMat.emissiveMap);
			m.dispose();
		}
	});
	for (const tex of textures) tex.dispose();
}

function std(color: string, roughness = 0.72, metalness = 0): THREE.MeshStandardMaterial {
	return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function glow(color: string, intensity = 0.55): THREE.MeshStandardMaterial {
	return new THREE.MeshStandardMaterial({
		color,
		emissive: color,
		emissiveIntensity: intensity,
		roughness: 0.4,
		metalness: 0
	});
}

function part(
	parent: THREE.Object3D,
	mesh: THREE.Mesh,
	x: number,
	y: number,
	z: number,
	rx = 0,
	ry = 0,
	rz = 0
): THREE.Mesh {
	mesh.position.set(x, y, z);
	mesh.rotation.set(rx, ry, rz);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

function rbox(w: number, h: number, d: number, mat: THREE.Material, radius = 0.02, segments = 3): THREE.Mesh {
	return new THREE.Mesh(
		new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)),
		mat
	);
}

function canvasTexture(
	w: number,
	h: number,
	draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d');
	if (ctx) draw(ctx, w, h);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

function screenPlane(w: number, h: number, tex: THREE.Texture): THREE.Mesh {
	const mesh = new THREE.Mesh(
		new THREE.PlaneGeometry(w, h),
		new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })
	);
	return mesh;
}

function keysGrid(
	parent: THREE.Object3D,
	mat: THREE.Material,
	cols: number,
	rows: number,
	w: number,
	d: number,
	x0: number,
	y: number,
	z0: number,
	stepX: number,
	stepZ: number
): void {
	const keyGeo = new THREE.BoxGeometry(w, 0.006, d);
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			part(parent, new THREE.Mesh(keyGeo, mat), x0 + c * stepX, y, z0 + r * stepZ);
		}
	}
}

// ---------- Екрани ----------
function terminalScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 300, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, 0, h);
		g.addColorStop(0, '#13342a');
		g.addColorStop(1, '#071710');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.strokeStyle = 'rgba(120,235,175,0.12)';
		ctx.lineWidth = 1;
		for (let y = 10; y < h; y += 10) {
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(w, y);
			ctx.stroke();
		}
		ctx.fillStyle = '#8df0b4';
		ctx.font = '700 30px Consolas, monospace';
		ctx.fillText('LOGIKA BASIC v1.0', 28, 48);
		ctx.fillStyle = '#c8ffd9';
		ctx.font = '600 29px Consolas, monospace';
		ctx.fillText('> HELLO, WORLD!', 28, 112);
		ctx.fillText('READY.', 28, 156);
		ctx.fillText('> _', 28, 218);
		ctx.fillStyle = '#5ed48f';
		ctx.font = '600 19px Consolas, monospace';
		ctx.fillText('MEMORY OK  4096 BYTES FREE', 28, 270);
	});
}

function crtScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 300, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, 0, h);
		g.addColorStop(0, '#10254f');
		g.addColorStop(1, '#07122b');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#27457d';
		ctx.fillRect(0, 0, w, 42);
		ctx.fillStyle = '#bfe0ff';
		ctx.font = '700 22px Consolas, monospace';
		ctx.fillText('Python — Terminal', 18, 28);
		ctx.font = '600 26px Consolas, monospace';
		ctx.fillStyle = '#7cc4ff';
		ctx.fillText('>>> print("Hello!")', 24, 108);
		ctx.fillStyle = '#d7efff';
		ctx.fillText('Hello!', 24, 150);
		ctx.fillStyle = '#7cc4ff';
		ctx.fillText('>>> 2 + 2', 24, 206);
		ctx.fillStyle = '#d7efff';
		ctx.fillText('4', 24, 246);
		ctx.fillStyle = '#7cc4ff';
		ctx.fillRect(24, 262, 16, 24);
		ctx.fillStyle = 'rgba(180,225,255,0.08)';
		for (let x = 0; x < w; x += 6) ctx.fillRect(x, 44, 2, h - 44);
	});
}

function laptopScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 320, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, w, h);
		g.addColorStop(0, '#2d264e');
		g.addColorStop(1, '#17142b');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#211c3b';
		ctx.fillRect(0, 0, w, 34);
		ctx.fillStyle = '#b9a9ee';
		ctx.font = '700 20px Consolas, monospace';
		ctx.fillText('main.py', 18, 24);
		const lines = [
			['def start(name):', '#c7a2ff'],
			['    return f"Hi, {name}!"', '#9fe3c1'],
			['', ''],
			['print(start("Python"))', '#ffd38a'],
			['# -> Hi, Python!', '#8f88b5']
		];
		ctx.font = '600 25px Consolas, monospace';
		lines.forEach((line, i) => {
			ctx.fillStyle = line[1];
			ctx.fillText(line[0], 26, 86 + i * 42);
		});
	});
}

function creativeScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 300, (ctx, w, h) => {
		ctx.fillStyle = '#fff4df';
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = 'rgba(214,150,96,0.22)';
		for (let x = 24; x < w; x += 32) for (let y = 24; y < h; y += 32) ctx.fillRect(x, y, 3, 3);
		ctx.strokeStyle = '#ff9f5e';
		ctx.lineWidth = 9;
		ctx.lineCap = 'round';
		ctx.beginPath();
		for (let i = 0; i <= 260; i++) {
			const a = i * 0.075;
			const r = 8 + i * 0.52;
			const x = w / 2 + Math.cos(a) * r * 1.05;
			const y = h / 2 + Math.sin(a) * r * 0.68;
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
		ctx.fillStyle = '#6fbf8b';
		ctx.beginPath();
		ctx.ellipse(w / 2 + 5, h / 2 - 2, 36, 26, 0.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#58a875';
		ctx.beginPath();
		ctx.arc(w / 2 + 42, h / 2 - 8, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#603c27';
		ctx.font = '700 22px Consolas, monospace';
		ctx.fillText('turtle.forward(100)', 22, 38);
	});
}

function modularScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 320, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, w, h);
		g.addColorStop(0, '#171528');
		g.addColorStop(1, '#2a1733');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		const colors = ['#ff6b9d', '#66e3d4', '#ffbf73', '#c7a2ff'];
		ctx.fillStyle = '#ff6b9d';
		ctx.font = '800 62px Consolas, monospace';
		ctx.fillText('144', 34, 110);
		ctx.fillStyle = '#d8ccdf';
		ctx.font = '700 26px Consolas, monospace';
		ctx.fillText('FPS  ·  ULTRA', 36, 148);
		for (let i = 0; i < 4; i++) {
			const bw = 70 + ((i * 47) % 160);
			ctx.fillStyle = colors[i];
			ctx.fillRect(36, 190 + i * 27, bw, 14);
		}
		ctx.strokeStyle = 'rgba(255,255,255,0.16)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(26, 78);
		ctx.lineTo(26, 280);
		ctx.lineTo(486, 280);
		ctx.stroke();
	});
}

function consoleScreenTex(): THREE.CanvasTexture {
	return canvasTexture(512, 300, (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, 0, 0, h);
		g.addColorStop(0, '#0e2a3f');
		g.addColorStop(1, '#123f4c');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.fillStyle = '#fff3c4';
		for (const [x, y, r] of [[60, 50, 2.5], [150, 92, 2], [310, 44, 3], [430, 86, 2.5], [380, 130, 2], [90, 128, 2]]) {
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = '#7ee3d1';
		ctx.beginPath();
		ctx.arc(390, 180, 70, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#10283a';
		ctx.beginPath();
		ctx.arc(420, 165, 62, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#ffcf66';
		ctx.fillRect(72, 188, 20, 74);
		ctx.fillStyle = '#ff9dbe';
		ctx.fillRect(306, 188, 20, 74);
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(190, 198, 16, 16);
		ctx.fillStyle = '#bdf5ea';
		ctx.font = '700 24px Consolas, monospace';
		ctx.fillText('LEVEL 7', 26, 38);
		ctx.fillStyle = '#ffcf66';
		ctx.fillText('SCORE 02400', 306, 280);
	});
}

// ---------- Моделі ----------
function buildRetro(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const cream = std('#ecd5b2');
	const creamDark = std('#cfb08a');
	const wood = std('#bd885c');
	const woodDark = std('#8f6140');
	const dark = std('#3e3833');
	const keyMat = std('#f7eee0');
	const accent = theme.accent;
	part(g, rbox(0.42, 0.06, 0.32, cream, 0.028, 4), 0, 0.03, 0);
	part(g, rbox(0.026, 0.068, 0.33, wood, 0.014, 2), -0.205, 0.032, 0);
	part(g, rbox(0.026, 0.068, 0.33, wood, 0.014, 2), 0.205, 0.032, 0);
	part(g, rbox(0.36, 0.018, 0.022, woodDark, 0.009, 2), 0, 0.018, 0.154);
	// Клавіатура
	part(g, rbox(0.29, 0.008, 0.105, dark, 0.008, 2), 0, 0.064, 0.094);
	keysGrid(g, keyMat, 6, 3, 0.034, 0.022, -0.125, 0.072, 0.058, 0.05, 0.028);
	part(g, rbox(0.12, 0.011, 0.02, keyMat, 0.006, 2), 0.01, 0.072, 0.128);
	// Монітор
	part(g, rbox(0.32, 0.215, 0.23, cream, 0.035, 4), 0, 0.172, -0.035);
	part(g, rbox(0.035, 0.22, 0.24, wood, 0.016, 2), -0.16, 0.172, -0.035);
	part(g, rbox(0.035, 0.22, 0.24, wood, 0.016, 2), 0.16, 0.172, -0.035);
	part(g, rbox(0.265, 0.155, 0.02, dark, 0.025, 3), 0, 0.177, 0.086);
	const termTex = terminalScreenTex();
	part(g, screenPlane(0.228, 0.122, termTex), 0, 0.177, 0.0975);
	for (let i = 0; i < 3; i++) {
		part(g, new THREE.Mesh(new THREE.BoxGeometry(0.15 - i * 0.025, 0.006, 0.02), dark), 0, 0.281, -0.055 - i * 0.045);
	}
	// Стопка перфокарт
	for (let i = 0; i < 3; i++) {
		const card = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.007, 0.105), i === 2 ? keyMat : creamDark);
		part(g, card, 0.172, 0.066 + i * 0.008, 0.058, 0, 0, i === 2 ? 0.07 : 0);
	}
	part(g, new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.002, 0.012), glow(accent, 0.6)), 0.17, 0.092, 0.03);
	part(g, new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), glow(accent, 0.9)), -0.175, 0.073, 0.152);
	return g;
}

function buildCrt(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const beige = std('#eee0c6');
	const beigeDark = std('#cfbea1');
	const dark = std('#3e4350');
	const keyMat = std('#faf2e4');
	part(g, rbox(0.35, 0.095, 0.27, beige, 0.03, 4), -0.015, 0.0475, -0.02);
	part(g, rbox(0.11, 0.014, 0.008, dark, 0.006, 2), -0.09, 0.066, 0.116);
	part(g, rbox(0.032, 0.018, 0.012, glow(theme.accent, 0.55), 0.006, 2), 0.105, 0.066, 0.116);
	part(g, new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), glow(theme.accent, 0.95)), 0.14, 0.066, 0.116);
	for (let i = 0; i < 3; i++) {
		part(g, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.018), beigeDark), -0.125, 0.07, 0.095 - i * 0.028);
	}
	part(g, rbox(0.095, 0.036, 0.085, beigeDark, 0.016, 2), -0.03, 0.112, -0.035);
	part(g, rbox(0.295, 0.205, 0.215, beige, 0.036, 4), -0.03, 0.228, -0.04);
	part(g, rbox(0.225, 0.152, 0.022, dark, 0.028, 3), -0.03, 0.23, 0.074);
	const crtTex = crtScreenTex();
	part(g, screenPlane(0.192, 0.12, crtTex), -0.03, 0.23, 0.0865);
	for (let i = 0; i < 3; i++) {
		part(g, new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.02), beigeDark), -0.115, 0.13, 0.103 - i * 0.055);
	}
	part(g, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.007, 0.02), beigeDark), 0.02, 0.143, -0.1, 0.5);
	// Клавіатура
	part(g, rbox(0.28, 0.022, 0.095, beige, 0.018, 3), 0.0, 0.013, 0.128);
	keysGrid(g, keyMat, 7, 2, 0.028, 0.022, -0.117, 0.026, 0.096, 0.038, 0.026);
	part(g, rbox(0.105, 0.01, 0.02, beigeDark, 0.008, 2), -0.02, 0.026, 0.152);
	// Миша
	const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), beige);
	mouse.scale.set(0.78, 0.5, 1.22);
	part(g, mouse, 0.176, 0.027, 0.128);
	part(g, new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.042), beigeDark), 0.176, 0.046, 0.108);
	part(g, new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.004), glow(theme.accent, 0.6)), 0.176, 0.05, 0.12);
	return g;
}

function buildLaptop(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const body = std('#ddd6ee');
	const bodyDark = std('#b7afce');
	const dark = std('#3c3952');
	const keyMat = std('#f3effb');
	part(g, rbox(0.42, 0.026, 0.3, body, 0.018, 4), 0, 0.013, 0.005);
	part(g, rbox(0.36, 0.005, 0.165, bodyDark, 0.006, 2), 0, 0.03, -0.015);
	keysGrid(g, keyMat, 8, 3, 0.03, 0.02, -0.133, 0.036, -0.075, 0.038, 0.028);
	part(g, rbox(0.14, 0.006, 0.02, keyMat, 0.006, 2), 0.005, 0.035, 0.002);
	part(g, rbox(0.105, 0.005, 0.055, bodyDark, 0.012, 2), 0, 0.029, 0.092);
	part(g, rbox(0.088, 0.004, 0.04, std('#cfc8e2'), 0.009, 2), 0, 0.032, 0.092);
	part(g, rbox(0.012, 0.014, 0.02, dark, 0.005, 2), -0.211, 0.014, -0.05);
	part(g, rbox(0.012, 0.014, 0.024, dark, 0.005, 2), -0.211, 0.014, 0.005);
	part(g, new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.37, 12), bodyDark), 0, 0.03, -0.132, 0, 0, Math.PI / 2);
	const lid = new THREE.Group();
	lid.position.set(0, 0.026, -0.14);
	lid.rotation.x = -0.22;
	part(lid, rbox(0.42, 0.27, 0.024, body, 0.024, 4), 0, 0.135, 0);
	part(lid, rbox(0.374, 0.228, 0.012, dark, 0.02, 3), 0, 0.135, 0.016);
	part(lid, screenPlane(0.335, 0.188, laptopScreenTex()), 0, 0.135, 0.0235);
	part(lid, new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), std('#272437')), 0, 0.256, 0.024);
	g.add(lid);
	return g;
}

function buildCreative(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const wood = std('#d8a477');
	const woodDark = std('#b27b53');
	const dark = std('#443f58');
	part(g, rbox(0.38, 0.04, 0.27, wood, 0.025, 4), 0, 0.02, 0);
	part(g, rbox(0.32, 0.015, 0.02, woodDark, 0.008, 2), 0, 0.043, 0.128);
	part(g, rbox(0.11, 0.075, 0.065, woodDark, 0.02, 3), 0, 0.075, -0.05);
	const panel = new THREE.Group();
	panel.position.set(0, 0.18, -0.025);
	panel.rotation.x = -0.3;
	part(panel, rbox(0.39, 0.26, 0.036, wood, 0.035, 4), 0, 0, 0);
	part(panel, rbox(0.338, 0.205, 0.014, dark, 0.026, 3), 0, 0, 0.024);
	part(panel, screenPlane(0.295, 0.165, creativeScreenTex()), 0, 0, 0.0325);
	part(panel, new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), glow(theme.accent, 0.7)), 0.155, -0.095, 0.02);
	g.add(panel);
	// Стаканчик із олівцями
	part(g, new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.068, 16), woodDark), -0.155, 0.074, 0.085);
	const pencilColors = [theme.accent, '#7cc4ff', '#7fcaa0'];
	pencilColors.forEach((color, i) => {
		const p = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.12, 8), std(color));
		part(g, p, -0.17 + i * 0.017, 0.145, 0.084 + (i % 2) * 0.012, (i - 1) * 0.13, 0, (i - 1) * 0.16);
	});
	// Палітра-фарби
	const paintColors = ['#ffb86c', '#ff8f8f', '#7cc4ff', '#7fcaa0'];
	paintColors.forEach((color, i) => {
		part(g, rbox(0.032, 0.016, 0.032, std(color), 0.007, 2), 0.07 + i * 0.042, 0.05, 0.098);
	});
	const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 10), woodDark);
	part(g, stylus, 0.02, 0.056, 0.055, 0, 0, Math.PI / 2);
	part(g, new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.035, 10), glow(theme.accent, 0.35)), 0.155, 0.056, 0.055, 0, 0, -Math.PI / 2);
	// Черепашка
	const turtleMat = std('#7fcaa0');
	part(g, new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), turtleMat), -0.095, 0.09, 0.062);
	part(g, new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 8), turtleMat), -0.045, 0.096, 0.08);
	part(g, new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std('#5fa87c')), -0.062, 0.075, 0.1);
	return g;
}

function buildModular(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const dark = std('#39394d', 0.6);
	const dark2 = std('#2b2c3e', 0.55);
	const glass = std('#252636', 0.25);
	const pink = glow(theme.accent, 0.8);
	const cyan = glow('#66e3d4', 0.75);
	const tower = new THREE.Group();
	tower.position.set(-0.095, 0, 0);
	part(tower, rbox(0.185, 0.35, 0.29, dark, 0.025, 4), 0, 0.175, 0);
	part(tower, rbox(0.16, 0.305, 0.014, glass, 0.018, 2), 0, 0.178, 0.142);
	part(tower, new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.27, 0.01), pink), -0.07, 0.178, 0.151);
	for (let i = 0; i < 2; i++) {
		const y = 0.105 + i * 0.145;
		part(tower, new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.01, 8, 26), i === 0 ? pink : cyan), 0, y, 0.152);
		part(tower, new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), glass), 0, y, 0.149);
		part(tower, new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), glow('#fff3e0', 0.8)), 0, y, 0.15);
	}
	part(tower, new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.018), glow(theme.accent, 0.85)), 0, 0.062, 0.148);
	part(tower, rbox(0.19, 0.012, 0.3, dark2, 0.006, 2), 0, 0.006, 0);
	part(tower, rbox(0.12, 0.035, 0.018, dark2, 0.01, 2), 0, 0.33, 0.14);
	// скляна бічна панель
	part(tower, rbox(0.012, 0.28, 0.22, glass, 0.008, 2), 0.096, 0.18, -0.01);
	part(tower, new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.24, 0.012), cyan), 0.103, 0.18, 0.1);
	g.add(tower);
	const monitor = new THREE.Group();
	monitor.position.set(0.13, 0, -0.035);
	part(monitor, rbox(0.12, 0.016, 0.10, dark, 0.012, 2), 0, 0.008, 0);
	part(monitor, new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.08, 10), dark), 0, 0.055, -0.015);
	part(monitor, rbox(0.215, 0.162, 0.03, dark, 0.022, 3), 0, 0.17, -0.025);
	part(monitor, screenPlane(0.185, 0.124, modularScreenTex()), 0, 0.172, -0.0085);
	g.add(monitor);
	// Клавіатура та мишка
	part(g, rbox(0.19, 0.014, 0.062, dark2, 0.01, 2), 0.115, 0.015, 0.115);
	for (let i = 0; i < 3; i++) {
		part(g, new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.006), i === 0 ? cyan : pink), 0.115, 0.024, 0.102 + i * 0.014);
	}
	const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), dark);
	mouse.scale.set(0.8, 0.45, 1.25);
	part(g, mouse, 0.19, 0.02, 0.155);
	part(g, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.008), glow(theme.accent, 0.8)), 0.015, 0.02, 0.14);
	return g;
}

function buildConsole(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const dark = std('#2f4a52', 0.6);
	const dark2 = std('#243940', 0.5);
	const light = glow(theme.accent, 0.9);
	const tv = new THREE.Group();
	tv.position.set(0, 0, -0.085);
	part(tv, rbox(0.17, 0.018, 0.105, dark2, 0.012, 2), 0, 0.009, 0);
	part(tv, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.075, 10), dark2), 0, 0.055, -0.015);
	part(tv, rbox(0.35, 0.21, 0.032, dark, 0.025, 3), 0, 0.2, 0);
	part(tv, rbox(0.318, 0.172, 0.014, dark2, 0.02, 2), 0, 0.2, 0.015);
	part(tv, screenPlane(0.3, 0.156, consoleScreenTex()), 0, 0.2, 0.023);
	part(tv, new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), light), 0.13, 0.105, 0.018);
	g.add(tv);
	const consoleBox = new THREE.Group();
	consoleBox.position.set(0, 0, 0.05);
	part(consoleBox, rbox(0.39, 0.06, 0.24, dark, 0.028, 4), 0, 0.031, 0);
	part(consoleBox, rbox(0.34, 0.008, 0.016, light, 0.006, 2), 0, 0.064, 0.105);
	part(consoleBox, rbox(0.115, 0.008, 0.012, dark2, 0.005, 2), -0.09, 0.066, 0.068);
	part(consoleBox, new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 14), light), 0.11, 0.065, 0.07);
	part(consoleBox, new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), glow('#ff9dbe', 0.8)), 0.14, 0.066, 0.07);
	for (let i = 0; i < 3; i++) {
		part(consoleBox, new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.02), dark2), -0.14, 0.065, -0.055 + i * 0.035, 0, 0.2, 0);
	}
	const pad = new THREE.Group();
	pad.position.set(0.095, 0.081, 0.03);
	pad.rotation.y = -0.12;
	part(pad, rbox(0.14, 0.022, 0.074, dark2, 0.02, 3), 0, 0, 0);
	part(pad, new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.009, 0.012), dark), -0.036, 0.015, 0.002);
	part(pad, new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.009, 0.034), dark), -0.036, 0.015, 0.002);
	part(pad, new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 8), light), 0.02, 0.015, 0.012);
	part(pad, new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), glow('#ff9dbe', 0.8)), 0.042, 0.015, -0.003);
	part(pad, new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), glow('#ffd166', 0.8)), 0.032, 0.015, -0.02);
	part(pad, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12), dark), -0.038, 0.016, -0.018);
	part(pad, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12), dark), 0.018, 0.016, 0.025);
	consoleBox.add(pad);
	// Картриджі
	for (let i = 0; i < 2; i++) {
		part(consoleBox, rbox(0.075, 0.022, 0.058, std(i === 0 ? '#ffcf66' : '#7cc4ff'), 0.01, 2), -0.135, 0.074 + i * 0.02, 0.025, 0, 0.15 + i * 0.25, 0);
	}
	g.add(consoleBox);
	return g;
}

function buildQuantum(theme: ModuleTheme): THREE.Group {
	const g = new THREE.Group();
	const dark = std('#2b3350', 0.58);
	const dark2 = std('#1d233d', 0.55);
	const metal = std('#4c5d8a', 0.35, 0.25);
	const blue = glow(theme.accent, 0.9);
	const blueSoft = glow('#b6d0ff', 0.55);
	part(g, rbox(0.40, 0.048, 0.30, dark, 0.03, 4), 0, 0.024, 0);
	part(g, rbox(0.33, 0.02, 0.24, dark2, 0.02, 3), 0, 0.056, 0);
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.011, 8, 36), blue), 0, 0.066, 0, Math.PI / 2);
	part(g, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.088, 0.09, 18), metal), 0, 0.108, 0);
	part(g, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14), blueSoft), 0, 0.158, 0);
	const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.108, 1), blue);
	part(g, core, 0, 0.235, 0);
	const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), glow('#eaf4ff', 1));
	part(g, innerCore, 0, 0.235, 0);
	const glass = new THREE.Mesh(
		new THREE.SphereGeometry(0.152, 24, 16),
		new THREE.MeshPhysicalMaterial({
			color: '#b6d0ff',
			transparent: true,
			opacity: 0.18,
			roughness: 0.08,
			metalness: 0,
			depthWrite: false
		})
	);
	part(g, glass, 0, 0.235, 0);
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.007, 8, 40), blueSoft), 0, 0.235, 0, Math.PI / 2);
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.006, 8, 40), blueSoft), 0, 0.235, 0, Math.PI / 2, 0.7);
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.005, 8, 40), blue), 0, 0.235, 0, Math.PI / 2.6, -0.45);
	for (let i = 0; i < 4; i++) {
		const a = i * Math.PI * 0.5 + 0.4;
		const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), blueSoft);
		part(g, dot, Math.cos(a) * 0.185, 0.235 + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.185);
	}
	for (const side of [-1, 1]) {
		part(g, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.29, 12), metal), side * 0.168, 0.175, -0.06);
		part(g, new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.007, 8, 16), blueSoft), side * 0.168, 0.315, -0.06, Math.PI / 2);
		part(g, new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.007, 8, 16), blueSoft), side * 0.168, 0.085, -0.06, Math.PI / 2);
		part(g, rbox(0.085, 0.032, 0.062, metal, 0.012, 2), side * 0.128, 0.072, 0.092);
		part(g, new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.008), blue), side * 0.128, 0.09, 0.092);
	}
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.01, 8, 24, Math.PI), metal), -0.075, 0.14, -0.06, 0, 0, -0.5);
	part(g, new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.01, 8, 24, Math.PI), metal), 0.075, 0.14, -0.06, 0, 0, 0.5);
	return g;
}

export function createPcModel(moduleIndex: number, theme: ModuleTheme): THREE.Group {
	switch (theme.style) {
		case 'retro':
			return buildRetro(theme);
		case 'crt':
			return buildCrt(theme);
		case 'laptop':
			return buildLaptop(theme);
		case 'creative':
			return buildCreative(theme);
		case 'modular':
			return buildModular(theme);
		case 'console':
			return buildConsole(theme);
		case 'quantum':
			return buildQuantum(theme);
		default:
			return (moduleIndex % 2 === 0 ? buildRetro : buildCrt)(theme);
	}
}
