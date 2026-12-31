import * as THREE from 'three';
import { PACK_ROOM_LAYOUTS, type PackRoomLayout, type RoomPropPlacement, type RoomDoorway, type WallSide } from './packRoomLayouts';
import { cloneRoomAsset } from './roomAssets';
import { clonePackAsset } from './packAssets';
import { createDoorModel, type DoorModelHandle } from './doorModel';
import type { DoorSlotId } from './apartment';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
	createRoomAOMesh,
	createContactShadowInstancedMesh,
	updateContactShadowInstancedMesh,
	type ContactShadowEntry
} from './aoEffects';
import { addOutlines } from './outline';

export type WingDoorState = {
	slot: DoorSlotId | 'entrance';
	model: DoorModelHandle;
	installed: boolean;
	open: boolean;
	current: number;
	dir: 1 | -1;
	entranceNotified: boolean;
	isEntrance: boolean;
	center: THREE.Vector3;
};

export type WingSupportSurface = {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
	topY: number;
	label?: string;
};

type PropLocalBox = {
	minX: number;
	maxX: number;
	minY: number;
	maxY: number;
	minZ: number;
	maxZ: number;
};

// Розбиття стільців на окремі колайдери сидіння та спинки + поверхня сидіння для розстановки предметів.
export const CHAIR_PARTS: Record<string, { seat: PropLocalBox; back: PropLocalBox }> = {
	dining_chair_a: {
		seat: { minX: -0.206, maxX: 0.206, minY: 0, maxY: 0.49, minZ: -0.188, maxZ: 0.253 },
		back: { minX: -0.206, maxX: 0.206, minY: 0.49, maxY: 0.973, minZ: -0.253, maxZ: -0.18 }
	},
	dining_chair_b: {
		seat: { minX: -0.206, maxX: 0.206, minY: 0, maxY: 0.84, minZ: -0.144, maxZ: 0.217 },
		back: { minX: -0.206, maxX: 0.206, minY: 0.84, maxY: 1.059, minZ: -0.217, maxZ: -0.137 }
	}
};

export type WingWallFace = {
	axis: 'x' | 'z';
	coord: number;
	normalX: number;
	normalZ: number;
	planeRot: number;
	minAlong: number;
	maxAlong: number;
	height: number;
	holes: Array<{ minAlong: number; maxAlong: number; minY: number; maxY: number }>;
};

export type ApartmentCollider = {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
	minY?: number;
	maxY?: number;
};

export type ApartmentWings = {
	colliders: Array<ApartmentCollider>;
	supports: WingSupportSurface[];
	wallFaces: WingWallFace[];
	setDoors: (doors: Partial<Record<DoorSlotId, string>>) => void;
	update: (dt: number, camera: THREE.PerspectiveCamera) => { hint: string; entranceOpened: boolean; doorMoved: boolean };
	tryToggleDoorAtCenter: (camera: THREE.PerspectiveCamera) => {
		handled: boolean;
		exitRequested: boolean;
		entrance: boolean;
	};
	closeEntranceDoor: () => void;
	setEntranceOpen: (amount: number) => void;
	openInternalDoors: (camera?: THREE.PerspectiveCamera) => void;
	lamps: {
		tableLamp: THREE.PointLight | null;
		floorLamp: THREE.PointLight | null;
		kitchenCeiling: THREE.SpotLight | null;
	};
	lampGlow: {
		tableLamp: THREE.MeshStandardMaterial[];
		floorLamp: THREE.MeshStandardMaterial[];
		kitchenCeiling: THREE.MeshStandardMaterial[];
	};
	inspectables: THREE.Object3D[];
	syncObject: (root?: THREE.Object3D) => void;
	resolveCollisions: (x: number, z: number) => { x: number; z: number };
	walkable: (x: number, z: number) => boolean;
	insideFloor: (x: number, z: number, inset?: number) => boolean;
	footprintInside: (x: number, z: number, halfX: number, halfZ: number) => boolean;
};

const CENTERS = {
	living: { x: 5.96, z: 0 },
	kitchen: { x: 5.96, z: -4.64 },
	bath: { x: 11.4, z: 0 }
} as const;

const WALK_ROOMS = [
	{ minX: -2.9, maxX: 2.9, minZ: -1.9, maxZ: 1.9 },
	{ minX: 3.06, maxX: 8.86, minZ: -2.3, maxZ: 2.3 },
	{ minX: 2.76, maxX: 9.16, minZ: -6.84, maxZ: -2.44 },
	{ minX: 9.0, maxX: 13.8, minZ: -1.9, maxZ: 1.9 }
];

const BODY_R = 0.27;

function makeFloorTexture(kind: 'wood' | 'bathTiles'): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = 512;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		if (kind === 'wood') {
			ctx.fillStyle = '#d8b183';
			ctx.fillRect(0, 0, 512, 512);
			for (let r = 0; r < 8; r++) {
				const y = (r / 8) * 512;
				ctx.fillStyle = r % 2 === 0 ? '#dcb88c' : '#d2aa7c';
				ctx.fillRect(0, y + 2, 512, 512 / 8 - 4);
				ctx.strokeStyle = 'rgba(120,82,48,0.28)';
				ctx.lineWidth = 2;
				for (let x = (r % 2) * 85; x < 512; x += 170) {
					ctx.beginPath();
					ctx.moveTo(x, y);
					ctx.lineTo(x, y + 512 / 8);
					ctx.stroke();
				}
			}
		} else {
			ctx.fillStyle = '#e6f0ec';
			ctx.fillRect(0, 0, 512, 512);
			for (let r = 0; r < 5; r++) {
				for (let c = 0; c < 5; c++) {
					ctx.fillStyle = (r + c) % 2 === 0 ? '#eef5f1' : '#d5e7e2';
					ctx.fillRect(c * 102 + 2, r * 102 + 2, 98, 98);
				}
			}
		}
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

function makeSkyTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 1024;
	canvas.height = 512;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const grad = ctx.createLinearGradient(0, 0, 0, 512);
		grad.addColorStop(0, '#5d8fb8');
		grad.addColorStop(0.42, '#9bc2db');
		grad.addColorStop(0.52, '#ece7d8');
		grad.addColorStop(0.56, '#bcb6a8');
		grad.addColorStop(1, '#8f897d');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, 1024, 512);
		// сонце
		const sunX = 210;
		const sunY = 126;
		const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
		sunGlow.addColorStop(0, 'rgba(255,250,224,0.98)');
		sunGlow.addColorStop(0.16, 'rgba(255,240,190,0.75)');
		sunGlow.addColorStop(1, 'rgba(255,240,200,0)');
		ctx.fillStyle = sunGlow;
		ctx.fillRect(0, 0, 450, 350);
		// низькополігональні хмари
		const cloud = (cx: number, cy: number, sc: number, alpha: number) => {
			ctx.fillStyle = 'rgba(255,255,255,' + alpha + ')';
			ctx.beginPath();
			ctx.moveTo(cx - 70 * sc, cy + 16 * sc);
			ctx.lineTo(cx - 46 * sc, cy - 8 * sc);
			ctx.lineTo(cx - 16 * sc, cy - 22 * sc);
			ctx.lineTo(cx + 18 * sc, cy - 16 * sc);
			ctx.lineTo(cx + 48 * sc, cy - 2 * sc);
			ctx.lineTo(cx + 76 * sc, cy + 14 * sc);
			ctx.closePath();
			ctx.fill();
		};
		cloud(340, 160, 1.0, 0.8);
		cloud(560, 120, 0.8, 0.65);
		cloud(810, 175, 1.1, 0.78);
		cloud(700, 240, 0.7, 0.45);
		cloud(120, 240, 0.6, 0.4);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.mapping = THREE.EquirectangularReflectionMapping;
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

export function buildApartmentWings(
	scene: THREE.Scene,
	initialDoors: Partial<Record<DoorSlotId, string>>,
	renderer?: THREE.WebGLRenderer
): ApartmentWings {
	const colliders: ApartmentWings['colliders'] = [];
	type ColliderBinding = {
		root: THREE.Object3D;
		collider: ApartmentCollider;
		support: WingSupportSurface | null;
		local?: PropLocalBox;
	};
	const colliderBindings: ColliderBinding[] = [];
	type ContactBinding = {
		root: THREE.Object3D;
		entry: ContactShadowEntry;
		mesh: THREE.InstancedMesh | null;
		entries: ContactShadowEntry[] | null;
	};
	const contactBindings: ContactBinding[] = [];
	const doorStates: WingDoorState[] = [];
	const propPickables: THREE.Object3D[] = [];
	const inspectables: THREE.Object3D[] = [];
	const lamps: ApartmentWings['lamps'] = { tableLamp: null, floorLamp: null, kitchenCeiling: null };
	const lampGlow: ApartmentWings['lampGlow'] = { tableLamp: [], floorLamp: [], kitchenCeiling: [] };
	const supports: WingSupportSurface[] = [];
	const wallFaces: WingWallFace[] = [];
	const builtDoorSlots = new Set<string>();
	const skyTex = makeSkyTexture();
	scene.background = skyTex;
	scene.environment = null;
	const wallT = 0.12;

	const localBoxToWorld = (root: THREE.Object3D, local: PropLocalBox): THREE.Box3 => {
		root.updateMatrixWorld(true);
		const box = new THREE.Box3();
		const v = new THREE.Vector3();
		for (const x of [local.minX, local.maxX]) {
			for (const y of [local.minY, local.maxY]) {
				for (const z of [local.minZ, local.maxZ]) {
					v.set(x, y, z).applyMatrix4(root.matrixWorld);
					box.expandByPoint(v);
				}
			}
		}
		return box;
	};

	const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
		const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		scene.add(mesh);
		return mesh;
	};

	const jambMat = new THREE.MeshStandardMaterial({ color: '#f2eadd', roughness: 0.58, metalness: 0 });
	jambMat.userData.noOutline = true;

	const makeJamb = () => jambMat;
	const addWallExtrusion = (target: THREE.BufferGeometry[], L: PackRoomLayout, cx: number, cz: number, side: WallSide) => {
		const halfW = L.width / 2;
		const halfD = L.depth / 2;
		const isAlongX = side === 'back' || side === 'front';
		const wallLen = isAlongX ? L.width + 0.24 : L.depth;
		const shape = new THREE.Shape();
		shape.moveTo(-wallLen / 2, 0);
		shape.lineTo(wallLen / 2, 0);
		shape.lineTo(wallLen / 2, L.height);
		shape.lineTo(-wallLen / 2, L.height);
		shape.closePath();
		const mapX = (along: number) => (side === 'right' ? -along : along);
		const addHole = (along: number, width: number, y0: number, y1: number) => {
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
		for (const d of L.doorways) {
			if (d.wall === side) addHole(d.along, d.width, 0, d.height);
		}
		const win = L.window;
		if (win.wall === side) {
			addHole(win.along, win.width, win.y - win.height / 2, win.y + win.height / 2);
		}
		const geo = new THREE.ExtrudeGeometry(shape, { depth: wallT, bevelEnabled: false, curveSegments: 1 });
		if (side === 'back') {
			geo.translate(cx, 0, cz - halfD - wallT);
		} else if (side === 'front') {
			geo.translate(cx, 0, cz + halfD);
		} else if (side === 'left') {
			geo.rotateY(-Math.PI / 2);
			geo.translate(cx - halfW, 0, cz);
		} else {
			geo.rotateY(Math.PI / 2);
			geo.translate(cx + halfW, 0, cz);
		}
		target.push(geo);
	};

	type WingRoomId = 'living' | 'kitchen' | 'bath';
	const roomGroups: Partial<Record<WingRoomId, THREE.Group>> = {};
	const roomBounds: Partial<Record<WingRoomId, THREE.Box3>> = {};

	const buildRoom = (roomId: WingRoomId, L: PackRoomLayout, cx: number, cz: number) => {
		const halfW = L.width / 2;
		const halfD = L.depth / 2;
		const x0 = cx - halfW;
		const x1 = cx + halfW;
		const z0 = cz - halfD;
		const z1 = cz + halfD;
		const holesFor = (side: WallSide) => {
			const holes: WingWallFace['holes'] = [];
			for (const d of L.doorways) {
				if (d.wall !== side) continue;
				const along = (side === 'back' || side === 'front' ? cx : cz) + d.along;
				holes.push({ minAlong: along - d.width / 2, maxAlong: along + d.width / 2, minY: 0, maxY: d.height });
			}
			const win = L.window;
			if (win.wall === side) {
				const along = (side === 'back' || side === 'front' ? cx : cz) + win.along;
				holes.push({
					minAlong: along - win.width / 2,
					maxAlong: along + win.width / 2,
					minY: win.y - win.height / 2,
					maxY: win.y + win.height / 2
				});
			}
			return holes;
		};
		wallFaces.push(
			{ axis: 'z', coord: z0, normalX: 0, normalZ: 1, planeRot: 0, minAlong: x0, maxAlong: x1, height: L.height, holes: holesFor('back') },
			{ axis: 'z', coord: z1, normalX: 0, normalZ: -1, planeRot: Math.PI, minAlong: x0, maxAlong: x1, height: L.height, holes: holesFor('front') },
			{ axis: 'x', coord: x0, normalX: 1, normalZ: 0, planeRot: Math.PI / 2, minAlong: z0, maxAlong: z1, height: L.height, holes: holesFor('left') },
			{ axis: 'x', coord: x1, normalX: -1, normalZ: 0, planeRot: -Math.PI / 2, minAlong: z0, maxAlong: z1, height: L.height, holes: holesFor('right') }
		);
		const floorMat = new THREE.MeshStandardMaterial({
			map: makeFloorTexture(L.floor),
			roughness: 0.9,
			polygonOffset: true,
			polygonOffsetFactor: 1,
			polygonOffsetUnits: 1
		});
		const floor = new THREE.Mesh(new THREE.PlaneGeometry(L.width + 0.24, L.depth + 0.24), floorMat);
		floor.rotation.x = -Math.PI / 2;
		const roomGroup = new THREE.Group();
		roomGroup.name = 'room-' + roomId;
		scene.add(roomGroup);
		roomGroups[roomId] = roomGroup;
		roomBounds[roomId] = new THREE.Box3(
			new THREE.Vector3(cx - halfW, -0.1, cz - halfD),
			new THREE.Vector3(cx + halfW, L.height + 0.15, cz + halfD)
		);
		floor.position.set(cx, 0.002, cz);
		floor.receiveShadow = true;
		roomGroup.add(floor);
		const wallGeos: THREE.BufferGeometry[] = [];
		const backWallGeos: THREE.BufferGeometry[] = [];
		for (const side of ['back', 'front', 'left', 'right'] as WallSide[]) {
			addWallExtrusion(side === 'back' ? backWallGeos : wallGeos, L, cx, cz, side);
		}
		const roomWallMat = new THREE.MeshStandardMaterial({ color: L.wallColor ?? '#e8dbc9', roughness: 0.94, metalness: 0 });
		roomWallMat.userData.noOutline = true;
		const roomBackWallMat = new THREE.MeshStandardMaterial({ color: L.backWallColor ?? '#e2d6c4', roughness: 0.94, metalness: 0 });
		roomBackWallMat.userData.noOutline = true;
		const addWallMesh = (geos: THREE.BufferGeometry[], mat: THREE.Material, name: string) => {
			if (!geos.length) return;
			const merged = mergeGeometries(geos, false);
			geos.forEach((g) => g.dispose());
			if (!merged) return;
			const mesh = new THREE.Mesh(merged, mat);
			mesh.name = name;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
		};
		addWallMesh(wallGeos, roomWallMat, 'walls-' + roomId);
		addWallMesh(backWallGeos, roomBackWallMat, 'back-wall-' + roomId);

		const ceilMat = new THREE.MeshStandardMaterial({ color: L.ceilingColor, roughness: 0.95 });
		const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(L.width + 0.24, L.depth + 0.24), ceilMat);
		ceiling.rotation.x = Math.PI / 2;
		ceiling.position.set(cx, L.height, cz);
		ceiling.castShadow = true;
		ceiling.receiveShadow = true;
		roomGroup.add(ceiling);

		// Window (fake sky panel + frame)
		const win = L.window;
		const wg = new THREE.Group();
		const glass = new THREE.Mesh(
			new THREE.PlaneGeometry(win.width, win.height),
			new THREE.MeshPhysicalMaterial({
				color: '#d7eeff',
				transparent: true,
				opacity: 0.16,
				roughness: 0.05,
				metalness: 0,
				depthWrite: false
			})
		);
		glass.position.z = 0.008;
		glass.castShadow = false;
		wg.add(glass);
		const frameMat = new THREE.MeshStandardMaterial({ color: '#fbf4e8', roughness: 0.65 });
		const bar = 0.075;
		const mk = (bw: number, bh: number, x: number, y: number) => {
			const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.055), frameMat);
			m.position.set(x, y, 0.02);
			m.castShadow = true;
			wg.add(m);
		};
		mk(win.width + bar * 2, bar, 0, win.height / 2 + bar / 2);
		mk(win.width + bar * 2, bar, 0, -win.height / 2 - bar / 2);
		mk(bar, win.height, -win.width / 2 - bar / 2, 0);
		mk(bar, win.height, win.width / 2 + bar / 2, 0);
		mk(0.045, win.height, 0, 0);
		mk(win.width, 0.045, 0, 0);
		if (win.wall === 'back') wg.position.set(cx + win.along, win.y, cz - halfD + 0.012);
		else if (win.wall === 'front') { wg.position.set(cx + win.along, win.y, cz + halfD - 0.012); wg.rotation.y = Math.PI; }
		else if (win.wall === 'left') { wg.position.set(cx - halfW + 0.012, win.y, cz + win.along); wg.rotation.y = Math.PI / 2; }
		else { wg.position.set(cx + halfW - 0.012, win.y, cz + win.along); wg.rotation.y = -Math.PI / 2; }
		addOutlines(wg);
		roomGroup.add(wg);

		// Doorways: прості лутки + лише дверне полотно (без декоративних рамок)
		for (const def of L.doorways) {
			// Спільний пройом описано в обох кімнатах — модель/лутки ставимо лише раз
			if (builtDoorSlots.has(def.slot)) continue;
			builtDoorSlots.add(def.slot);
			const model = createDoorModel();
			for (const child of [...model.group.children]) {
				if (child !== model.leafPivot) child.removeFromParent();
			}
			const isEntrance = def.slot === 'entrance';
			const p = { x: 0, z: 0, rot: 0 };
			if (def.wall === 'back') {
				p.x = cx + def.along; p.z = cz - halfD - wallT / 2; p.rot = 0;
			} else if (def.wall === 'front') {
				// Вхідні двері дивляться на вулицю (+Z); решта front-пройомів — усередину кімнати.
				p.x = cx + def.along; p.z = cz + halfD + wallT / 2; p.rot = isEntrance ? 0 : Math.PI;
			} else if (def.wall === 'left') {
				p.x = cx - halfW - wallT / 2; p.z = cz + def.along; p.rot = Math.PI / 2;
			} else {
				p.x = cx + halfW + wallT / 2; p.z = cz + def.along; p.rot = -Math.PI / 2;
			}
			model.group.position.set(p.x, 0, p.z);
			model.group.rotation.y = p.rot;
			scene.add(model.group);
			const installed = isEntrance || Boolean(initialDoors[def.slot as DoorSlotId]);
			model.leafPivot.visible = installed;
			model.setOpen(0);
			addOutlines(model.group);

			// Прості лутки в отворі (без виступних наличників)
			const jw = 0.045;
			const jd = wallT + 0.02;
			const edge = 0.002;
			if (def.wall === 'back' || def.wall === 'front') {
				const zc = def.wall === 'back' ? cz - halfD - wallT / 2 : cz + halfD + wallT / 2;
				addBox(jw, def.height + jw, jd, jambMat, cx + def.along - def.width / 2 - jw / 2 + edge, (def.height + jw) / 2, zc);
				addBox(jw, def.height + jw, jd, jambMat, cx + def.along + def.width / 2 + jw / 2 - edge, (def.height + jw) / 2, zc);
				addBox(def.width + jw * 2 - edge * 2, jw, jd, jambMat, cx + def.along, def.height + jw / 2 - edge, zc);
				// Нижня частина лутки — поріг, закриває стик двох підлог
				addBox(def.width + jw * 2 - edge * 2, 0.016, wallT + 0.08, jambMat, cx + def.along, 0.008, zc);
			} else {
				const xc = def.wall === 'left' ? cx - halfW - wallT / 2 : cx + halfW + wallT / 2;
				addBox(jd, def.height + jw, jw, jambMat, xc, (def.height + jw) / 2, cz + def.along - def.width / 2 - jw / 2 + edge);
				addBox(jd, def.height + jw, jw, jambMat, xc, (def.height + jw) / 2, cz + def.along + def.width / 2 + jw / 2 - edge);
				addBox(jd, jw, def.width + jw * 2 - edge * 2, jambMat, xc, def.height + jw / 2 - edge, cz + def.along);
				addBox(wallT + 0.08, 0.016, def.width + jw * 2 - edge * 2, jambMat, xc, 0.008, cz + def.along);
			}
			doorStates.push({
				slot: def.slot,
				model,
				installed,
				open: false,
				current: 0,
				dir: -1,
				entranceNotified: false,
				isEntrance,
				center: new THREE.Vector3(p.x, 1.05, p.z)
			});
		}

		// Props
		const contactEntries: ContactShadowEntry[] = [];
		for (const prop of L.props) {
			const model = prop.source === 'pack' ? clonePackAsset(prop.asset) : cloneRoomAsset(prop.asset);
			if (!model) continue;
			const sc = prop.scale ?? 1;
			model.scale.setScalar(sc);
			model.updateMatrixWorld(true);
			const localBox = new THREE.Box3().setFromObject(model);
			const sz = new THREE.Vector3();
			localBox.getSize(sz);
			let x = cx + (prop.x ?? 0);
			let y = prop.y ?? 0;
			let z = cz + (prop.z ?? 0);
			let rot = prop.rot ?? 0;
			if (prop.wall) {
				const along = prop.along ?? 0;
				const margin = prop.collide ? 0.032 : 0.01;
				if (prop.wall === 'back') { rot = 0; x = cx + along; z = cz - halfD + sz.z / 2 + margin; }
				else if (prop.wall === 'front') { rot = Math.PI; x = cx + along; z = cz + halfD - sz.z / 2 - margin; }
				else if (prop.wall === 'left') { rot = Math.PI / 2; x = cx - halfW + sz.z / 2 + margin; z = cz + along; }
				else { rot = -Math.PI / 2; x = cx + halfW - sz.z / 2 - margin; z = cz + along; }
			}
			model.position.set(x, y, z);
			model.rotation.y = rot;
			model.traverse((o) => {
				const m = o as THREE.Mesh;
				if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
			});
			if (prop.label) {
				model.userData.propLabel = prop.label;
				propPickables.push(model);
			}
			model.userData.mountSurface = prop.wall && (prop.y ?? 0) > 0.05 ? 'wall' : 'floor';
			model.userData.inspectMeta = {
				name: prop.label ?? prop.asset,
				kind: 'Меблі квартири',
				group: L.title,
				id: prop.asset
			};
			inspectables.push(model);
			roomGroup.add(model);
			addOutlines(model);
			model.updateMatrixWorld(true);
			const modelBox = new THREE.Box3().setFromObject(model);
			const modelSize = modelBox.getSize(new THREE.Vector3());
			const modelHeight = modelBox.max.y - modelBox.min.y;
			if (
				modelHeight > 0.08 &&
				modelBox.min.y < 0.35 &&
				modelSize.x > 0.16 &&
				modelSize.z > 0.16 &&
				modelSize.x < 4.5 &&
				modelSize.z < 4.5
			) {
				const c = modelBox.getCenter(new THREE.Vector3());
				const contactEntry: ContactShadowEntry = {
					x: c.x,
					y: 0.014,
					z: c.z,
					width: modelSize.x,
					depth: modelSize.z
				};
				contactEntries.push(contactEntry);
				contactBindings.push({ root: model, entry: contactEntry, mesh: null, entries: null });
			}
			if (prop.asset === 'home__table_lamp_1' || prop.asset === 'home__lamp_1') {
				const key = prop.asset === 'home__table_lamp_1' ? 'tableLamp' : 'floorLamp';
				const glow: THREE.MeshStandardMaterial[] = [];
				model.traverse((o) => {
					const mesh = o as THREE.Mesh;
					if (!mesh.isMesh) return;
					const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
					for (const mat of mats) {
						const sm = mat as THREE.MeshStandardMaterial;
						if (sm && sm.isMeshStandardMaterial) {
							sm.emissive = new THREE.Color('#ffd29a');
							sm.emissiveIntensity = 0;
							glow.push(sm);
						}
					}
				});
				lampGlow[key] = glow;
				const isFloorLamp = key === 'floorLamp';
				const lc = modelBox.getCenter(new THREE.Vector3());
				const maxDist = isFloorLamp ? 5.0 : 3.6;
				const light = new THREE.PointLight(isFloorLamp ? '#ffcb85' : '#ffd29a', 0, maxDist, 2);
				const worldLightPos = new THREE.Vector3(lc.x, Math.max(0.45, modelBox.max.y - 0.16), lc.z);
				light.position.copy(model.worldToLocal(worldLightPos.clone()));
				light.castShadow = true;
				light.shadow.mapSize.set(256, 256);
				light.shadow.camera.near = 0.08;
				light.shadow.camera.far = maxDist + 1;
				light.shadow.bias = -0.001;
				light.shadow.normalBias = 0.04;
				light.shadow.radius = 1.5;
				light.visible = false;
				model.add(light);
				lamps[key] = light;
				// Лампа світить навколо себе; власний абажур не має блокувати її світло.
				model.traverse((o) => {
					const m = o as THREE.Mesh;
					if (m.isMesh && !m.userData.isOutline) m.castShadow = false;
				});
			}
			if (prop.collide) {
				const label = prop.label ?? prop.asset;
				const chairParts = CHAIR_PARTS[prop.asset];
				if (chairParts) {
					for (const [partName, local] of [
						['seat', chairParts.seat],
						['back', chairParts.back]
					] as const) {
						const wb = localBoxToWorld(model, local);
						const collider: ApartmentCollider = {
							minX: wb.min.x,
							maxX: wb.max.x,
							minZ: wb.min.z,
							maxZ: wb.max.z,
							minY: wb.min.y,
							maxY: wb.max.y
						};
						colliders.push(collider);
						let support: WingSupportSurface | null = null;
						if (partName === 'seat') {
							support = {
								minX: wb.min.x,
								maxX: wb.max.x,
								minZ: wb.min.z,
								maxZ: wb.max.z,
								topY: wb.max.y,
								label
							};
							supports.push(support);
						}
						colliderBindings.push({ root: model, collider, support, local });
					}
				} else {
					const box = modelBox;
					const collider: ApartmentCollider = {
						minX: box.min.x,
						maxX: box.max.x,
						minZ: box.min.z,
						maxZ: box.max.z,
						minY: box.min.y,
						maxY: box.max.y
					};
					colliders.push(collider);
					const sw = box.max.x - box.min.x;
					const sd = box.max.z - box.min.z;
					const softTop = ['Стілець', 'Диван', 'Фікус', 'Рослина', 'Смітник', 'Торшер'].some((word) => label.includes(word));
					let support: WingSupportSurface | null = null;
					if (sw > 0.12 && sd > 0.12 && !softTop) {
						support = {
							minX: box.min.x,
							maxX: box.max.x,
							minZ: box.min.z,
							maxZ: box.max.z,
							topY: box.max.y,
							label
						};
						supports.push(support);
					}
					colliderBindings.push({ root: model, collider, support });
				}
			}
		}

		// Статичне AO кімнати (1 draw call) + контактні блоб-тіні під меблями (1 instanced draw call)
		const aoMesh = createRoomAOMesh({
			minX: cx - halfW,
			maxX: cx + halfW,
			minZ: cz - halfD,
			maxZ: cz + halfD,
			height: L.height,
			openings: L.doorways.map((d) => {
				const base = d.wall === 'back' || d.wall === 'front' ? cx : cz;
				return { side: d.wall, start: base + d.along - d.width / 2, end: base + d.along + d.width / 2 };
			})
		});
		if (aoMesh) roomGroup.add(aoMesh);
		if (contactEntries.length) {
			const contactMesh = createContactShadowInstancedMesh(contactEntries);
			roomGroup.add(contactMesh);
			for (const binding of contactBindings) {
				if (!binding.entries) {
					binding.mesh = contactMesh;
					binding.entries = contactEntries;
				}
			}
		}

		// Кухонний стельовий світильник (локальне джерело для вечора/ночі)
		if (roomId === 'kitchen') {
			const shadeMat = new THREE.MeshStandardMaterial({
				color: '#f4e1c0',
				roughness: 0.72,
				metalness: 0,
				emissive: new THREE.Color('#ffd8a8'),
				emissiveIntensity: 0,
				side: THREE.DoubleSide
			});
			const bulbMat = new THREE.MeshStandardMaterial({
				color: '#fff4dc',
				roughness: 0.5,
				metalness: 0,
				emissive: new THREE.Color('#ffe3b0'),
				emissiveIntensity: 0
			});
			shadeMat.color.set('#d59a62');
			shadeMat.roughness = 0.8;
			shadeMat.emissiveIntensity = 0;
			shadeMat.userData.lampGlowScale = 0.32;
			bulbMat.color.set('#ffe6bd');
			bulbMat.emissiveIntensity = 0;
			bulbMat.userData.lampGlowScale = 0.95;
			const fixture = new THREE.Group();
			fixture.name = 'kitchen-ceiling-lamp';
			const cordMat = new THREE.MeshStandardMaterial({ color: '#4d4036', roughness: 0.85 });
			const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.52, 6), cordMat);
			cord.position.y = -0.26;
			const shade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 18, 1, true), shadeMat);
			shade.position.y = -0.57;
			const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 12), cordMat);
			cap.position.y = -0.49;
			const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), bulbMat);
			bulb.position.y = -0.63;
			fixture.add(cord, cap, shade, bulb);
			fixture.position.set(cx, L.height - 0.01, cz);
			fixture.userData.inspectMeta = {
				name: 'Кухонний стельовий світильник',
				kind: 'Світильник',
				group: L.title,
				id: 'kitchen-ceiling-lamp',
				interactive: true
			};
			inspectables.push(fixture);
			roomGroup.add(fixture);
			lampGlow.kitchenCeiling = [shadeMat, bulbMat];
			const kitchenLight = new THREE.SpotLight('#ffd29a', 0, 9, 1.45, 0.95, 1.0);
			kitchenLight.position.set(0, -0.66, 0);
			kitchenLight.target.position.set(0, -2.3, 0);
			kitchenLight.visible = false;
			kitchenLight.castShadow = true;
			kitchenLight.shadow.mapSize.set(1024, 1024);
			kitchenLight.shadow.camera.near = 0.12;
			kitchenLight.shadow.camera.far = 6;
			kitchenLight.shadow.bias = -0.0008;
			kitchenLight.shadow.normalBias = 0.035;
			fixture.add(kitchenLight);
			fixture.add(kitchenLight.target);
			lamps.kitchenCeiling = kitchenLight;
		}


	};

	buildRoom('living', PACK_ROOM_LAYOUTS.living, CENTERS.living.x, CENTERS.living.z);
	buildRoom('kitchen', PACK_ROOM_LAYOUTS.kitchen, CENTERS.kitchen.x, CENTERS.kitchen.z);
	buildRoom('bath', PACK_ROOM_LAYOUTS.bath, CENTERS.bath.x, CENTERS.bath.z);


	// ----- Низькополігональне подвір'я навколо квартири -----
	{
		const grassMat = new THREE.MeshStandardMaterial({ color: '#8fb785', roughness: 1, metalness: 0 });
		const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 320), grassMat);
		ground.rotation.x = -Math.PI / 2;
		ground.position.set(130, -0.03, 12);
		ground.receiveShadow = true;
		scene.add(ground);

		const hillMats = [
			new THREE.MeshStandardMaterial({ color: '#83b37e', roughness: 1, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#9bc490', roughness: 1, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#74a476', roughness: 1, flatShading: true })
		];
		const hillGeo = new THREE.IcosahedronGeometry(1, 1);
		const addHill = (x: number, y: number, z: number, sx: number, sy: number, sz: number, mi: number) => {
			const hill = new THREE.Mesh(hillGeo, hillMats[mi % 3]);
			hill.position.set(x, y, z);
			hill.scale.set(sx, sy, sz);
			hill.receiveShadow = true;
			scene.add(hill);
			addOutlines(hill);
		};
		addHill(1.5, -0.4, 9.5, 3.2, 1.15, 2.3, 0);
		addHill(8.5, -0.45, 10.5, 3.8, 1.25, 2.8, 1);
		addHill(14.5, -0.4, 8.2, 3.1, 1.05, 2.4, 0);
		addHill(1.8, -0.45, -12.4, 3.5, 1.2, 2.7, 2);
		addHill(9.8, -0.4, -13.5, 4.0, 1.25, 3.0, 0);
		addHill(18.5, -0.35, -9.5, 3.2, 1.1, 2.4, 1);
		addHill(19.8, -0.4, 4.5, 3.4, 1.2, 2.6, 2);
		addHill(-8.5, -0.45, 7.5, 3.4, 1.15, 2.6, 1);
		addHill(-9.5, -0.45, -7.5, 3.8, 1.25, 2.8, 0);

		const trunkMat = new THREE.MeshStandardMaterial({ color: '#8b6345', roughness: 0.95, flatShading: true });
		const leafMats = [
			new THREE.MeshStandardMaterial({ color: '#5f9d62', roughness: 0.95, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#73b06d', roughness: 0.95, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#8bc47d', roughness: 0.95, flatShading: true })
		];
		const trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 1.4, 6);
		const leafGeo = new THREE.ConeGeometry(1, 1, 6);
		const addTree = (x: number, z: number, sc: number, variant: number) => {
			const g = new THREE.Group();
			const trunk = new THREE.Mesh(trunkGeo, trunkMat);
			trunk.position.y = 0.7;
			g.add(trunk);
			const mat = leafMats[variant % leafMats.length];
			const parts: Array<[number, number, number, number]> = [
				[0, 1.45, 1.25, 1.35],
				[0, 2.15, 0.95, 1.15],
				[0, 2.75, 0.65, 0.95]
			];
			for (const [px, py, rad, h] of parts) {
				const cone = new THREE.Mesh(leafGeo, mat);
				cone.position.set(px, py, 0);
				cone.scale.set(rad, h, rad);
				cone.castShadow = false;
				g.add(cone);
			}
			g.position.set(x, 0, z);
			g.scale.setScalar(sc);
			scene.add(g);
			addOutlines(g);
		};
		const trees: Array<[number, number, number, number]> = [
			[2.1, 4.9, 1.15, 0], [5.5, 5.7, 1.3, 1], [8.1, 4.5, 1.05, 2], [0.1, 7.2, 1.25, 2],
			[2.8, -9.4, 1.2, 1], [6.4, -10.2, 1.35, 0], [8.8, -8.7, 1.05, 2],
			[16.1, 2.1, 1.2, 0], [17.6, -1.2, 1.35, 2], [15.8, 4.1, 1.05, 1],
			[-7.2, 3.8, 1.3, 1], [-8.4, -4.3, 1.15, 0]
		];
		for (const [tx, tz, ts, tv] of trees) addTree(tx, tz, ts, tv);

		const bushGeo = new THREE.IcosahedronGeometry(0.55, 0);
		const addBush = (x: number, z: number, sc: number, mi: number) => {
			const b = new THREE.Mesh(bushGeo, leafMats[mi % 3]);
			b.position.set(x, 0.35 * sc, z);
			b.scale.set(sc, sc * 0.7, sc);
			b.castShadow = false;
			scene.add(b);
			addOutlines(b);
		};
		for (const [bx, bz, bs, bi] of [
			[3.2, 3.1, 1.0, 0], [6.6, 3.0, 1.2, 1], [8.9, 3.2, 0.9, 2],
			[2.4, -7.6, 1.1, 1], [5.2, -7.9, 0.9, 0], [8.0, -7.5, 1.2, 2],
			[14.6, 0.6, 1.1, 0], [14.5, -2.1, 0.9, 2], [15.0, 2.4, 1.0, 1]
		] as Array<[number, number, number, number]>) addBush(bx, bz, bs, bi);

		// Далі — умовні низькополігональні будиночки
		const wallHouseMats = [
			new THREE.MeshStandardMaterial({ color: '#f3e3cd', roughness: 0.92, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#d8e5dd', roughness: 0.92, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#f0d7c2', roughness: 0.92, flatShading: true })
		];
		const roofMats = [
			new THREE.MeshStandardMaterial({ color: '#b5614c', roughness: 0.85, flatShading: true }),
			new THREE.MeshStandardMaterial({ color: '#7e6b5b', roughness: 0.85, flatShading: true })
		];
		const addHouse = (x: number, z: number, w: number, h: number, d: number, mi: number) => {
			const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallHouseMats[mi % 3]);
			body.position.set(x, h / 2, z);
			body.castShadow = false;
			body.receiveShadow = true;
			scene.add(body);
			addOutlines(body);
			const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.55, 4), roofMats[mi % 2]);
			roof.position.set(x, h + h * 0.275, z);
			roof.rotation.y = Math.PI / 4;
			roof.castShadow = false;
			scene.add(roof);
			addOutlines(roof);
		};
		addHouse(0.8, 15.5, 4.2, 2.6, 3.4, 0);
		addHouse(9.8, 16.8, 4.8, 2.9, 3.8, 1);
		addHouse(21.5, 6.5, 4.0, 2.5, 3.4, 2);
		addHouse(1.5, -19.0, 4.6, 2.7, 3.6, 1);
		addHouse(12.5, -18.5, 4.2, 2.6, 3.4, 0);
	}

	const stateBySlot = new Map<string, WingDoorState>();
	for (const st of doorStates) stateBySlot.set(st.slot, st);

	const hasDoor = (slot: DoorSlotId) => Boolean(initialDoors[slot]);
	const isPassable = (slot: DoorSlotId) => {
		const st = stateBySlot.get(slot);
		if (!st) return true;
		if (!st.installed) return true;
		return st.open;
	};

	const insideRoom = (x: number, z: number) => {
		for (const r of WALK_ROOMS) {
			if (x >= r.minX + BODY_R && x <= r.maxX - BODY_R && z >= r.minZ + BODY_R && z <= r.maxZ - BODY_R) return true;
		}
		return false;
	};
	const insideCorridor = (x: number, z: number) => {
		if (isPassable('office-living') && x >= 2.5 && x <= 3.5 && z >= 0.31 + BODY_R && z <= 1.25 - BODY_R) return true;
		if (isPassable('living-kitchen') && x >= 5.26 - 0.47 + BODY_R && x <= 5.26 + 0.47 - BODY_R && z >= -2.8 && z <= -1.95) return true;
		if (isPassable('living-bath') && x >= 8.2 && x <= 9.5 && z >= 0.03 + BODY_R && z <= 0.97 - BODY_R) return true;
		return false;
	};
	const walkable = (x: number, z: number) => insideRoom(x, z) || insideCorridor(x, z);
	const insideFloor = (x: number, z: number, inset = 0.06) => {
		for (const r of WALK_ROOMS) {
			if (x >= r.minX + inset && x <= r.maxX - inset && z >= r.minZ + inset && z <= r.maxZ - inset) return true;
		}
		return false;
	};
	const pointOnFloor = (x: number, z: number) => {
		for (const r of WALK_ROOMS) {
			if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
		}
		// Прорізи між кімнатами (щоб предмети можна було пронести в двері, але не крізь стіни).
		if (x >= 2.9 && x <= 3.06 && z >= 0.31 && z <= 1.25) return true;
		if (x >= 4.79 && x <= 5.73 && z >= -2.44 && z <= -2.3) return true;
		if (x >= 8.86 && x <= 9.0 && z >= 0.03 && z <= 0.97) return true;
		return false;
	};
	const footprintInside = (x: number, z: number, halfX: number, halfZ: number) => {
		const spanX = Math.max(0, halfX) * 2;
		const spanZ = Math.max(0, halfZ) * 2;
		if (spanX < 1e-4 && spanZ < 1e-4) return pointOnFloor(x, z);
		const nx = Math.max(2, Math.min(32, Math.ceil(spanX / 0.06)));
		const nz = Math.max(2, Math.min(32, Math.ceil(spanZ / 0.06)));
		for (let ix = 0; ix <= nx; ix++) {
			const px = x - halfX + (spanX * ix) / nx;
			for (let iz = 0; iz <= nz; iz++) {
				const pz = z - halfZ + (spanZ * iz) / nz;
				if (!pointOnFloor(px, pz)) return false;
			}
		}
		return true;
	};

	const resolveCollisions = (x: number, z: number) => {
		let px = x;
		let pz = z;
		for (let iter = 0; iter < 2; iter++) {
			for (const c of colliders) {
				if (px > c.minX - BODY_R && px < c.maxX + BODY_R && pz > c.minZ - BODY_R && pz < c.maxZ + BODY_R) {
					const dl = px - (c.minX - BODY_R);
					const dr = c.maxX + BODY_R - px;
					const df = pz - (c.minZ - BODY_R);
					const db = c.maxZ + BODY_R - pz;
					const m = Math.min(dl, dr, df, db);
					if (m === dl) px = c.minX - BODY_R;
					else if (m === dr) px = c.maxX + BODY_R;
					else if (m === df) pz = c.minZ - BODY_R;
					else pz = c.maxZ + BODY_R;
				}
			}
		}
		return { x: px, z: pz };
	};

	const leafToState = new WeakMap<THREE.Object3D, WingDoorState>();
	for (const st of doorStates) leafToState.set(st.model.leafPivot, st);

	const raycaster = new THREE.Raycaster();
	const centerNdc = new THREE.Vector2(0, 0);
	const hoverDoor = (camera: THREE.PerspectiveCamera): WingDoorState | null => {
		camera.updateMatrixWorld(true);
		raycaster.setFromCamera(centerNdc, camera);
		const meshes: THREE.Object3D[] = [];
		for (const st of doorStates) if (st.installed) meshes.push(st.model.leafPivot);
		const hits = raycaster.intersectObjects(meshes, true);
		if (!hits.length || hits[0].distance > 3.2) return null;
		let obj: THREE.Object3D | null = hits[0].object;
		while (obj) {
			const st = leafToState.get(obj);
			if (st) return st;
			obj = obj.parent;
		}
		return null;
	};

	let hoveredDoor: WingDoorState | null = null;
	let lastHint = '';

	const setDoors = (next: Partial<Record<DoorSlotId, string>>) => {
		for (const st of doorStates) {
			if (st.isEntrance) continue;
			const slot = st.slot as DoorSlotId;
			const installed = Boolean(next?.[slot]);
			if (installed === st.installed) continue;
			st.installed = installed;
			st.model.leafPivot.visible = installed;
			if (!installed) {
				st.open = false;
				st.current = 0;
				st.model.setOpen(0);
			}
		}
	};

	const dirAwayFromCamera = (st: WingDoorState, camera: THREE.PerspectiveCamera): 1 | -1 => {
		const dx = camera.position.x - st.model.group.position.x;
		const dz = camera.position.z - st.model.group.position.z;
		const rot = st.model.group.rotation.y;
		const localZ = dx * Math.sin(rot) + dz * Math.cos(rot);
		// Камера з боку local +Z — полотно йде в local -Z (dir -1), і навпаки
		return localZ >= 0 ? -1 : 1;
	};

	const update = (dt: number, camera: THREE.PerspectiveCamera) => {
		let doorMoved = false;
		let entranceOpened = false;
		for (const st of doorStates) {
			if (!st.installed) continue;
			const target = st.open ? 1 : 0;
			if (Math.abs(target - st.current) > 0.001) {
				st.current += (target - st.current) * (1 - Math.exp(-dt * 10));
				if (Math.abs(target - st.current) < 0.001) st.current = target;
				st.model.setOpen(st.current, st.dir);
				doorMoved = true;
			}
			if (st.isEntrance) {
				if (st.open && !st.entranceNotified && st.current >= 0.999) {
					st.entranceNotified = true;
					entranceOpened = true;
				}
				if (!st.open) st.entranceNotified = false;
			}
		}
		hoveredDoor = hoverDoor(camera);
		let hint = '';
		if (hoveredDoor) {
			if (hoveredDoor.isEntrance) hint = 'ЛКМ — відчинити вхідні двері';
			else hint = hoveredDoor.open ? 'ЛКМ — зачинити двері' : 'ЛКМ — відчинити двері';
		}
		if (hint !== lastHint) lastHint = hint;
		return { hint, entranceOpened, doorMoved };
	};

	const closeEntranceDoor = () => {
		const entrance = stateBySlot.get('entrance');
		if (entrance) {
			entrance.open = false;
			entrance.entranceNotified = false;
		}
	};

	// Пряме керування вхідними дверима для анімації входу з вулиці (0 — зачинено, 1 — відчинено).
	const setEntranceOpen = (amount: number) => {
		const entrance = stateBySlot.get('entrance');
		if (!entrance) return;
		const clamped = Math.max(0, Math.min(1, amount));
		entrance.open = clamped > 0.001;
		entrance.current = clamped;
		entrance.entranceNotified = false;
		entrance.dir = -1;
		entrance.model.setOpen(clamped, -1);
	};

	const openInternalDoors = (camera?: THREE.PerspectiveCamera) => {
		for (const st of doorStates) {
			if (st.isEntrance || !st.installed) continue;
			if (!st.open) {
				if (camera) st.dir = dirAwayFromCamera(st, camera);
				st.open = true;
			}
		}
	};

	const tryToggleDoorAtCenter = (camera: THREE.PerspectiveCamera) => {
		const st = hoverDoor(camera) ?? hoveredDoor;
		if (!st || !st.installed) return { handled: false, exitRequested: false, entrance: false };
		if (st.isEntrance) {
			if (!st.open) {
				st.dir = dirAwayFromCamera(st, camera);
				st.open = true;
				st.entranceNotified = false;
				return { handled: true, exitRequested: true, entrance: true };
			}
			st.open = false;
			return { handled: true, exitRequested: false, entrance: true };
		}
		if (!st.open) {
			st.dir = dirAwayFromCamera(st, camera);
			st.open = true;
		} else {
			st.open = false;
		}
		return { handled: true, exitRequested: false, entrance: false };
	};

	// Оновлює колайдер, опору та контактну тінь після переміщення/обертання об'єкта.
	const syncObject = (root?: THREE.Object3D) => {
		const dirtyContactMeshes = new Map<THREE.InstancedMesh, ContactShadowEntry[]>();
		for (const binding of colliderBindings) {
			if (root && binding.root !== root) continue;
			const box = binding.local
				? localBoxToWorld(binding.root, binding.local)
				: new THREE.Box3().setFromObject(binding.root);
			if (box.isEmpty()) continue;
			binding.collider.minX = box.min.x;
			binding.collider.maxX = box.max.x;
			binding.collider.minZ = box.min.z;
			binding.collider.maxZ = box.max.z;
			binding.collider.minY = box.min.y;
			binding.collider.maxY = box.max.y;
			if (binding.support) {
				binding.support.minX = box.min.x;
				binding.support.maxX = box.max.x;
				binding.support.minZ = box.min.z;
				binding.support.maxZ = box.max.z;
				binding.support.topY = box.max.y;
			}
		}
		for (const binding of contactBindings) {
			if (root && binding.root !== root) continue;
			if (!binding.mesh || !binding.entries) continue;
			binding.root.updateMatrixWorld(true);
			const box = new THREE.Box3().setFromObject(binding.root);
			if (box.isEmpty()) continue;
			const size = box.getSize(new THREE.Vector3());
			const center = box.getCenter(new THREE.Vector3());
			binding.entry.x = center.x;
			binding.entry.z = center.z;
			binding.entry.y = Math.max(0.014, box.min.y + 0.014);
			binding.entry.width = size.x;
			binding.entry.depth = size.z;
			dirtyContactMeshes.set(binding.mesh, binding.entries);
		}
		for (const [mesh, entries] of dirtyContactMeshes) {
			updateContactShadowInstancedMesh(mesh, entries);
		}
	};

	const collidersRef = colliders;
	void propPickables;
	void hasDoor;
	return {
		colliders: collidersRef,
		supports,
		wallFaces,
		setDoors,
		update,
		tryToggleDoorAtCenter,
		closeEntranceDoor,
		setEntranceOpen,
		openInternalDoors,
		lamps,
		lampGlow,
		inspectables,
		syncObject,
		resolveCollisions,
		walkable,
		insideFloor,
		footprintInside
	};
}
