import { mkdir, writeFile, access, copyFile } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createJiti } from 'jiti';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'house-models');
const backupDir = join(root, 'assets', 'backups', 'house-models');
const force = process.argv.includes('--force');

class FakeFileReader {
	readAsArrayBuffer(blob) {
		blob.arrayBuffer().then((buffer) => {
			this.result = buffer;
			this.onloadend?.();
		});
	}
	readAsDataURL(blob) {
		blob.arrayBuffer().then((buffer) => {
			this.result = 'data:' + blob.type + ';base64,' + Buffer.from(buffer).toString('base64');
			this.onloadend?.();
		});
	}
}
globalThis.FileReader = FakeFileReader;

const jiti = createJiti(import.meta.url);
const { PACK_ROOM_LAYOUTS } = await jiti.import('../src/lib/game/packRoomLayouts.ts');

const WALL_T = 0.12;
const rooms = [
	{
		id: 'office',
		title: 'Кабінет',
		center: { x: 0, z: 0 },
		width: 5.8,
		depth: 3.8,
		height: 2.7,
		wallT: 0.14,
		floorColor: '#d6ad7f',
		wallColor: '#a9adb4',
		backWallColor: '#a9adb4',
		ceilingColor: '#bfc3c9',
		window: { wall: 'left', along: -0.55, y: 1.66, width: 1.78, height: 1.36 },
		doorways: [{ wall: 'right', along: 0.78, width: 0.94, height: 2.05, label: 'Двері до вітальні' }]
	},
	...['living', 'kitchen', 'bath'].map((id) => {
		const L = PACK_ROOM_LAYOUTS[id];
		const center = id === 'living' ? { x: 5.96, z: 0 } : id === 'kitchen' ? { x: 5.96, z: -4.64 } : { x: 11.4, z: 0 };
		return {
			id,
			title: L.title,
			center,
			width: L.width,
			depth: L.depth,
			height: L.height,
			wallT: WALL_T,
			floorColor: L.floor === 'bathTiles' ? '#b8cdcb' : '#d6ad7f',
			wallColor: L.wallColor,
			backWallColor: L.backWallColor,
			ceilingColor: L.ceilingColor,
			window: L.window,
			doorways: L.doorways.map((d) => ({
				wall: d.wall,
				along: d.along,
				width: d.width,
				height: d.height,
				label: d.label
			}))
		};
	})
];

function material(color, roughness = 0.88, extra = {}) {
	return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}

function box(name, w, h, d, mat, x = 0, y = 0, z = 0) {
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
	mesh.name = name;
	mesh.position.set(x, y, z);
	return mesh;
}

function buildWallGeometry(room, side) {
	const L = room;
	const halfW = L.width / 2;
	const halfD = L.depth / 2;
	const isAlongX = side === 'back' || side === 'front';
	const wallLen = isAlongX ? L.width + 0.24 : L.depth;
	const wallT = L.wallT ?? WALL_T;
	const shape = new THREE.Shape();
	shape.moveTo(-wallLen / 2, 0);
	shape.lineTo(wallLen / 2, 0);
	shape.lineTo(wallLen / 2, L.height);
	shape.lineTo(-wallLen / 2, L.height);
	shape.closePath();
	const mapX = (along) => (side === 'right' ? -along : along);
	const addHole = (along, width, y0, y1) => {
		const x0 = mapX(along) - width / 2;
		const x1 = mapX(along) + width / 2;
		const path = new THREE.Path();
		path.moveTo(x0, Math.max(0.001, y0));
		path.lineTo(x1, Math.max(0.001, y0));
		path.lineTo(x1, y1);
		path.lineTo(x0, y1);
		path.closePath();
		shape.holes.push(path);
	};
	for (const d of L.doorways) if (d.wall === side) addHole(d.along, d.width, 0, d.height);
	const win = L.window;
	if (win.wall === side) addHole(win.along, win.width, win.y - win.height / 2, win.y + win.height / 2);
	const geo = new THREE.ExtrudeGeometry(shape, { depth: wallT, bevelEnabled: false, curveSegments: 1 });
	if (side === 'back') geo.translate(0, 0, -halfD - wallT);
	else if (side === 'front') geo.translate(0, 0, halfD);
	else if (side === 'left') {
		geo.rotateY(-Math.PI / 2);
		geo.translate(-halfW, 0, 0);
	} else {
		geo.rotateY(Math.PI / 2);
		geo.translate(halfW, 0, 0);
	}
	return geo;
}

function wallPoint(room, wall, along, y, inwardOffset = 0) {
	const halfW = room.width / 2;
	const halfD = room.depth / 2;
	const wallT = room.wallT ?? WALL_T;
	if (wall === 'back') return { x: along, y, z: -halfD - wallT / 2 + inwardOffset, rot: 0 };
	if (wall === 'front') return { x: along, y, z: halfD + wallT / 2 - inwardOffset, rot: Math.PI };
	if (wall === 'left') return { x: -halfW - wallT / 2 + inwardOffset, y, z: along, rot: Math.PI / 2 };
	return { x: halfW + wallT / 2 - inwardOffset, y, z: along, rot: -Math.PI / 2 };
}

function buildWindowFrame(room) {
	const win = room.window;
	const wallT = room.wallT ?? WALL_T;
	const p = wallPoint(room, win.wall, win.along, win.y);
	const g = new THREE.Group();
	g.name = 'window_frame';
	const frameMat = material('#f4f1ea', 0.65);
	const border = 0.075;
	const depth = wallT + 0.02;
	const mk = (name, w, h, along, y) => {
		const isSide = win.wall === 'left' || win.wall === 'right';
		const mesh = isSide ? box(name, depth, h, w, frameMat, 0, 0, 0) : box(name, w, h, depth, frameMat, 0, 0, 0);
		const off = wallPoint(room, win.wall, win.along + along, win.y + y);
		mesh.position.set(off.x, off.y, off.z);
		g.add(mesh);
	};
	mk('frame_top', win.width + border * 2, border, 0, win.height / 2 + border / 2);
	mk('frame_bottom', win.width + border * 2, border, 0, -win.height / 2 - border / 2);
	mk('frame_left', border, win.height, -win.width / 2 - border / 2, 0);
	mk('frame_right', border, win.height, win.width / 2 + border / 2, 0);
	mk('frame_mullion_v', 0.045, win.height, 0, 0);
	mk('frame_mullion_h', win.width, 0.045, 0, 0);
	return g;
}

function buildWindowGlass(room) {
	const win = room.window;
	const wallT = room.wallT ?? WALL_T;
	const p = wallPoint(room, win.wall, win.along, win.y);
	const mat = material('#cfe7f5', 0.15, { transparent: true, opacity: 0.28 });
	const isSide = win.wall === 'left' || win.wall === 'right';
	const mesh = isSide
		? box('window_glass', 0.012, win.height - 0.04, win.width - 0.04, mat, p.x, p.y, p.z)
		: box('window_glass', win.width - 0.04, win.height - 0.04, 0.012, mat, p.x, p.y, p.z);
	return mesh;
}

function buildWindowsill(room) {
	const win = room.window;
	const wallT = room.wallT ?? WALL_T;
	const isSide = win.wall === 'left' || win.wall === 'right';
	const inward = wallT / 2 + 0.05;
	const p = wallPoint(room, win.wall, win.along, win.y - win.height / 2 - 0.035, -inward);
	const sillMat = material('#f4f1ea', 0.62);
	const mesh = isSide
		? box('windowsill', 0.24, 0.055, win.width + 0.26, sillMat, p.x, p.y, p.z)
		: box('windowsill', win.width + 0.26, 0.055, 0.24, sillMat, p.x, p.y, p.z);
	return mesh;
}

function buildTrim(room) {
	const g = new THREE.Group();
	g.name = 'trim';
	const mat = material('#f0ebe2', 0.7);
	const halfW = room.width / 2;
	const halfD = room.depth / 2;
	const h = 0.11;
	const t = 0.045;
	g.add(box('skirting_back', room.width, h, t, mat, 0, h / 2, -halfD + t / 2));
	g.add(box('skirting_front', room.width, h, t, mat, 0, h / 2, halfD - t / 2));
	g.add(box('skirting_left', t, h, room.depth, mat, -halfW + t / 2, h / 2, 0));
	g.add(box('skirting_right', t, h, room.depth, mat, halfW - t / 2, h / 2, 0));
	return g;
}

function buildDoorJambs(room) {
	const g = new THREE.Group();
	g.name = 'door_jambs';
	const mat = material('#f2eadf', 0.65);
	const wallT = room.wallT ?? WALL_T;
	const jw = 0.045;
	for (let i = 0; i < room.doorways.length; i++) {
		const d = room.doorways[i];
		const isX = d.wall === 'back' || d.wall === 'front';
		const depth = wallT + 0.02;
		const pL = wallPoint(room, d.wall, d.along - d.width / 2 - jw / 2, d.height / 2);
		const pR = wallPoint(room, d.wall, d.along + d.width / 2 + jw / 2, d.height / 2);
		const pT = wallPoint(room, d.wall, d.along, d.height + jw / 2);
		g.add(
			isX
				? box('jamb_' + i + '_left', jw, d.height + jw, depth, mat, pL.x, pL.y, pL.z)
				: box('jamb_' + i + '_left', depth, d.height + jw, jw, mat, pL.x, pL.y, pL.z)
		);
		g.add(
			isX
				? box('jamb_' + i + '_right', jw, d.height + jw, depth, mat, pR.x, pR.y, pR.z)
				: box('jamb_' + i + '_right', depth, d.height + jw, jw, mat, pR.x, pR.y, pR.z)
		);
		g.add(
			isX
				? box('jamb_' + i + '_top', d.width + jw * 2, jw, depth, mat, pT.x, pT.y, pT.z)
				: box('jamb_' + i + '_top', depth, jw, d.width + jw * 2, mat, pT.x, pT.y, pT.z)
		);
	}
	return g;
}

function buildKitchenLampFixture() {
	const g = new THREE.Group();
	g.name = 'lamp_fixture';
	const cord = box('cord', 0.016, 0.2, 0.016, material('#5b5148', 0.8), 0, -0.1, 0);
	const shadeMat = material('#f4e1c0', 0.72, { emissive: new THREE.Color('#ffd8a8'), emissiveIntensity: 0.5, side: THREE.DoubleSide });
	const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 16, 1, true), shadeMat);
	shade.name = 'shade';
	shade.position.y = -0.25;
	const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), material('#fff4dc', 0.5, { emissive: new THREE.Color('#ffe3b0'), emissiveIntensity: 0.8 }));
	bulb.name = 'bulb';
	bulb.position.y = -0.3;
	g.add(cord, shade, bulb);
	return g;
}

function roomGroup(room, offset = { x: 0, z: 0 }) {
	const g = new THREE.Group();
	g.name = room.id;
	const wallT = room.wallT ?? WALL_T;
	const halfD = room.depth / 2;

	const floor = box('floor', room.width + 0.24, 0.08, room.depth + 0.24, material(room.floorColor, 0.9), 0, -0.04, 0);
	floor.receiveShadow = true;
	g.add(floor);

	const ceiling = box('ceiling', room.width + 0.24, 0.1, room.depth + 0.24, material(room.ceilingColor, 0.95), 0, room.height + 0.05, 0);
	g.add(ceiling);

	const wallMats = {
		back: material(room.backWallColor, 0.94),
		front: material(room.backWallColor, 0.94),
		left: material(room.wallColor, 0.94),
		right: material(room.wallColor, 0.94)
	};
	for (const side of ['back', 'front', 'left', 'right']) {
		const mesh = new THREE.Mesh(buildWallGeometry(room, side), wallMats[side]);
		mesh.name = 'wall_' + side;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
	}

	g.add(buildWindowFrame(room));
	g.add(buildWindowGlass(room));
	g.add(buildWindowsill(room));
	g.add(buildTrim(room));
	g.add(buildDoorJambs(room));
	if (room.id === 'kitchen') {
		const lamp = buildKitchenLampFixture();
		lamp.position.set(0, room.height - 0.02, 0);
		g.add(lamp);
	}
	void halfD;
	void wallT;
	g.position.set(offset.x, 0, offset.z);
	return g;
}

async function fileExists(path) {
	try {
		await access(path);
		return true;
	} catch {
		return false;
	}
}

const exporter = new GLTFExporter();
const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
let written = 0;
let skipped = 0;

async function exportObject(object, outPath, nameForLog = '') {
	const exists = await fileExists(outPath);
	if (exists && !force) {
		skipped++;
		console.log('пропущено (вже існує): ' + relative(root, outPath));
		return;
	}
	if (exists) {
		await mkdir(backupDir, { recursive: true });
		const backupPath = join(backupDir, relative(root, outPath).replaceAll('/', '_') + '-' + stamp + '.glb');
		await copyFile(outPath, backupPath);
		console.log('бекап: ' + relative(root, backupPath));
	}
	await mkdir(dirname(outPath), { recursive: true });
	object.updateMatrixWorld(true);
	const result = await exporter.parseAsync(object, { binary: true, onlyVisible: true, trs: true });
	const buffer = Buffer.from(result);
	await writeFile(outPath, buffer);
	written++;
	console.log((nameForLog || relative(root, outPath)).padEnd(44), (buffer.length / 1024).toFixed(1) + ' KB');
}

// Окремі частини по кімнатах (локальні координати, центр кімнати = 0,0)
for (const room of rooms) {
	const full = roomGroup(room);
	const roomDir = join(outDir, room.id);
	const standalone = ['floor', 'ceiling', 'wall_back', 'wall_front', 'wall_left', 'wall_right', 'window_frame', 'window_glass', 'windowsill', 'trim', 'door_jambs'];
	if (room.id === 'kitchen') standalone.push('lamp_fixture');
	for (const child of [...full.children]) {
		if (!standalone.includes(child.name)) continue;
		const clone = child.clone(true);
		clone.name = room.id + '_' + child.name;
		const scene = new THREE.Group();
		scene.name = room.id + '_' + child.name + '_export';
		scene.add(clone);
		await exportObject(scene, join(roomDir, child.name + '.glb'));
	}
}

// Загальна збірка у світових координатах квартири
const combined = new THREE.Group();
combined.name = 'apartment_shell';
for (const room of rooms) {
	const rg = roomGroup(room, room.center);
	for (const child of rg.children) child.name = room.id + '_' + child.name;
	combined.add(rg);
}
const combinedScene = new THREE.Group();
combinedScene.name = 'apartment_shell_scene';
combinedScene.add(combined);
await exportObject(combinedScene, join(outDir, 'apartment_shell.glb'));

// Окреме оточення (лише довідкова підлога-газон; дерева/будинки залишаються процедурними в грі)
{
	const env = new THREE.Group();
	env.name = 'environment_ground';
	const ground = box('ground_grass', 200, 0.04, 180, material('#8fb785', 1), 35, -0.03, 12);
	env.add(ground);
	await exportObject(env, join(outDir, 'environment_ground.glb'));
}

console.log('Готово: записано ' + written + ', пропущено ' + skipped + '. Інші файли не змінювались.');
