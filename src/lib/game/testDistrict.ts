import * as THREE from 'three';
import { ITEM_CATALOG, itemById } from './items';
import { createItemModel } from './itemBuilders';
import { createDoorModel, type DoorModelHandle } from './doorModel';
import { createPlantTreeModel, type PlantTreeModelHandle } from './plantTreeModel';
import { cloneRoomAsset, roomAssetIds } from './roomAssets';
import { PACK_CATALOG, type PackCatalogEntry } from './packCatalog';
import { loadPackAsset } from './packAssets';
import { prepareItemInteractions, toggleDrawerAt, updateItemInteractions, drawerStateFor } from './itemInteractions';
import type { PlantView } from './model';
import type { TestProgress } from './lightingParams';

export type InspectMeta = {
	name: string;
	kind: string;
	group?: string;
	id?: string;
	bytes?: number;
	interactive?: boolean;
};

export type TestFloorRect = { minX: number; maxX: number; minZ: number; maxZ: number };

type InteractiveEntry =
	| { type: 'nightstand'; root: THREE.Group; booth: BoothRuntime; drawers: ReturnType<typeof prepareItemInteractions> }
	| {
			type: 'door';
			root: THREE.Group;
			booth: BoothRuntime;
			model: DoorModelHandle;
			open: boolean;
			current: number;
			dir: 1 | -1;
	  }
	| {
			type: 'plant';
			root: THREE.Group;
			booth: BoothRuntime;
			model: PlantTreeModelHandle;
			stages: number[];
			stageIndex: number;
	  };

type BoothItemSpec = {
	title: string;
	kind: string;
	group: string;
	id?: string;
	bytes?: number;
	interactive?: boolean;
	width: number;
	depth: number;
	model?: THREE.Object3D;
	loader?: () => Promise<THREE.Object3D | null>;
};

type BoothSpec = {
	key: string;
	title: string;
	subtitle: string;
	items: BoothItemSpec[];
};

type Slot = { item: BoothItemSpec; x: number; z: number };

type BoothRuntime = {
	spec: BoothSpec;
	group: THREE.Group;
	roots: THREE.Object3D[];
	box: THREE.Box3;
	rect: TestFloorRect;
};

export type TestDistrictHandle = {
	group: THREE.Group;
	update: (dt: number, camera: THREE.PerspectiveCamera, now: number) => { hint: string };
	tryInteractAtCenter: (camera: THREE.PerspectiveCamera) => boolean;
	getVisibleRoots: () => THREE.Object3D[];
	getAllRoots: () => THREE.Object3D[];
	getFloorRects: () => TestFloorRect[];
	getFloorY: () => number;
	nearestFloorPoint: (x: number, z: number) => { x: number; z: number; inside: boolean } | null;
	getSpawnPoint: () => { x: number; y: number; z: number; yaw: number; pitch: number };
	getCullingStats: () => { boothsVisible: number; boothsTotal: number; rootsVisible: number; rootsTotal: number };
	dispose: () => void;
};

const GRID_STEP = 0.5;
const FLOOR_Y = 0.03;
const FLOOR_ITEM_Y = FLOOR_Y + 0.002;
const WALL_H = 3.0;
const BOOTH_MARGIN = 1.1;
const BOOTH_GAP = 0.55;
const BOOTH_PACK_GAP = 2.2;
const LINE_MAX_WIDTH = 160;
const LINE_GAP = 9;
const APARTMENT_CENTER_Z = -2;
const DISTRICT_NEAR_X = 70.0;

function makePlantView(days: number): PlantView {
	const growth = Math.max(0, Math.min(60, Math.round(days)));
	return {
		mood: 'healthy',
		leaves: growth <= 0 ? 0 : Math.min(12, 1 + Math.floor(growth / 5)),
		scale: 0.42 + Math.min(growth, 60) * 0.012,
		growthDays: growth,
		dead: false,
		wateredToday: false,
		solved: 0,
		needed: 5,
		canWater: false,
		missedDays: 0,
		nextLeafIn: 5,
		progressPct: Math.round((growth / 60) * 100)
	};
}

function makeGridTexture(base: string, line: string): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 64;
	canvas.height = 64;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, 64, 64);
		ctx.strokeStyle = line;
		ctx.lineWidth = 2;
		ctx.strokeRect(1, 1, 62, 62);
		ctx.strokeStyle = line;
		ctx.globalAlpha = 0.35;
		ctx.beginPath();
		ctx.moveTo(32, 0);
		ctx.lineTo(32, 64);
		ctx.moveTo(0, 32);
		ctx.lineTo(64, 32);
		ctx.stroke();
		ctx.globalAlpha = 1;
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.wrapS = THREE.RepeatWrapping;
	tex.wrapT = THREE.RepeatWrapping;
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	tex.userData.gridStep = GRID_STEP;
	return tex;
}

function scalePlaneGrid(geo: THREE.BufferGeometry, widthAlongU: number, lengthAlongV: number) {
	const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
	if (!uv) return;
	const su = Math.max(1, Math.round((widthAlongU / GRID_STEP) * 2) / 2);
	const sv = Math.max(1, Math.round((lengthAlongV / GRID_STEP) * 2) / 2);
	for (let i = 0; i < uv.count; i++) {
		uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
	}
	uv.needsUpdate = true;
}

function makeSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 160;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const grad = ctx.createLinearGradient(0, 0, 640, 160);
		grad.addColorStop(0, 'rgba(255,248,236,0.98)');
		grad.addColorStop(1, 'rgba(255,235,211,0.98)');
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.roundRect(4, 4, 632, 152, 34);
		ctx.fill();
		ctx.lineWidth = 7;
		ctx.strokeStyle = '#e8a172';
		ctx.stroke();
		ctx.fillStyle = '#5f3e2b';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = '800 38px "Nunito", Arial, sans-serif';
		ctx.fillText(title.length > 34 ? title.slice(0, 33) + '…' : title, 320, 62);
		ctx.fillStyle = '#9a6b4e';
		ctx.font = '700 25px "Nunito", Arial, sans-serif';
		ctx.fillText(subtitle, 320, 110);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

function bboxOf(root: THREE.Object3D): THREE.Box3 {
	root.updateMatrixWorld(true);
	return new THREE.Box3().setFromObject(root);
}

function setMeta(root: THREE.Object3D, meta: InspectMeta) {
	root.userData.inspectMeta = meta;
}

function markShadows(root: THREE.Object3D, cast = true, receive = true) {
	root.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (!mesh.isMesh) return;
		mesh.castShadow = cast;
		mesh.receiveShadow = receive;
	});
}

type BoothLayout = { slots: Slot[]; width: number; depth: number };

// Кожна тестова кімнатка — довга зала, предмети вишикувані в один рядок з відступами.
function chooseBoothLayout(items: BoothItemSpec[]): BoothLayout {
	let cursorX = 0;
	let maxDepth = 0;
	const raw: Array<{ item: BoothItemSpec; cx: number }> = [];
	for (const item of items) {
		const cw = Math.max(item.width, 0.18);
		const cd = Math.max(item.depth, 0.18);
		raw.push({ item, cx: cursorX + cw / 2 });
		cursorX += cw + BOOTH_GAP;
		maxDepth = Math.max(maxDepth, cd);
	}
	const contentW = Math.max(0.5, cursorX - BOOTH_GAP);
	const width = Math.max(3.2, contentW + BOOTH_MARGIN * 2);
	const depth = Math.max(2.7, maxDepth + BOOTH_MARGIN * 2);
	const left = -width / 2;
	return {
		width,
		depth,
		slots: raw.map((entry) => ({
			item: entry.item,
			x: left + BOOTH_MARGIN + entry.cx,
			z: BOOTH_MARGIN + maxDepth / 2
		}))
	};
}

type FreeRect = { x: number; y: number; w: number; h: number };
type PackedRect = { index: number; x: number; y: number };

function maxRectsPack(rects: Array<{ w: number; d: number }>, gap: number): { placed: PackedRect[]; maxX: number; maxY: number } {
	let best: { score: number; placed: PackedRect[]; maxX: number; maxY: number } | null = null;
	const base = rects.map((r, index) => ({ ...r, index }));
	for (let binW = 34; binW <= 64; binW += 2) {
		let free: FreeRect[] = [{ x: 0, y: 0, w: binW, h: 400 }];
		const placed: PackedRect[] = [];
		let ok = true;
		const order = [...base].sort((a, b) => Math.max(b.w, b.d) - Math.max(a.w, a.d) || b.w * b.d - a.w * a.d);
		for (const item of order) {
			const w = item.w + gap;
			const d = item.d + gap;
			let bi = -1;
			let bestY = Infinity;
			let bestX = Infinity;
			for (let i = 0; i < free.length; i++) {
				const r = free[i];
				if (w <= r.w + 1e-6 && d <= r.h + 1e-6) {
					if (r.y < bestY - 1e-6 || (Math.abs(r.y - bestY) <= 1e-6 && r.x < bestX)) {
						bestY = r.y;
						bestX = r.x;
						bi = i;
					}
				}
			}
			if (bi < 0) {
				ok = false;
				break;
			}
			const px = bestX;
			const py = bestY;
			placed.push({ index: item.index, x: px, y: py });
			const nextFree: FreeRect[] = [];
			for (const r of free) {
				if (px >= r.x + r.w - 1e-6 || px + w <= r.x + 1e-6 || py >= r.y + r.h - 1e-6 || py + d <= r.y + 1e-6) {
					nextFree.push(r);
					continue;
				}
				if (px > r.x + 1e-6) nextFree.push({ x: r.x, y: r.y, w: px - r.x, h: r.h });
				if (px + w < r.x + r.w - 1e-6) nextFree.push({ x: px + w, y: r.y, w: r.x + r.w - (px + w), h: r.h });
				if (py > r.y + 1e-6) nextFree.push({ x: r.x, y: r.y, w: r.w, h: py - r.y });
				if (py + d < r.y + r.h - 1e-6) nextFree.push({ x: r.x, y: py + d, w: r.w, h: r.y + r.h - (py + d) });
			}
			const keep = new Array(nextFree.length).fill(true);
			for (let a = 0; a < nextFree.length; a++) {
				for (let b = 0; b < nextFree.length; b++) {
					if (a === b) continue;
					const ra = nextFree[a];
					const rb = nextFree[b];
					if (
						ra.x >= rb.x - 1e-6 &&
						ra.y >= rb.y - 1e-6 &&
						ra.x + ra.w <= rb.x + rb.w + 1e-6 &&
						ra.y + ra.h <= rb.y + rb.h + 1e-6
					) {
						const same =
							Math.abs(ra.x - rb.x) <= 1e-6 &&
							Math.abs(ra.y - rb.y) <= 1e-6 &&
							Math.abs(ra.w - rb.w) <= 1e-6 &&
							Math.abs(ra.h - rb.h) <= 1e-6;
						if (!same || a > b) {
							keep[a] = false;
							break;
						}
					}
				}
			}
			free = nextFree.filter((_r, idx) => keep[idx]);
		}
		if (!ok) continue;
		let maxX = 0;
		let maxY = 0;
		for (const p of placed) {
			const it = rects[p.index];
			maxX = Math.max(maxX, p.x + it.w);
			maxY = Math.max(maxY, p.y + it.d);
		}
		const score = maxX * maxY + 0.08 * (maxX + maxY);
		if (!best || score < best.score) best = { score, placed, maxX, maxY };
	}
	return best ?? { placed: [], maxX: 0, maxY: 0 };
}

// Стенди розставляються довгими лініями (рядами) вздовж X, а не двовимірною сіткою.
function packBooths(specs: BoothSpec[]): Array<{ spec: BoothSpec; layout: BoothLayout; width: number; depth: number; x: number; z: number }> {
	const prepared = specs.map((spec) => ({ spec, layout: chooseBoothLayout(spec.items) }));
	const offsetX = DISTRICT_NEAR_X;
	const positions: Array<{ x: number; z: number }> = [];
	let cursorX = 0;
	let rowZ = 0;
	let rowDepth = 0;
	for (const entry of prepared) {
		const w = entry.layout.width;
		const d = entry.layout.depth;
		if (cursorX > 0 && cursorX + w > LINE_MAX_WIDTH) {
			rowZ += rowDepth + LINE_GAP;
			cursorX = 0;
			rowDepth = 0;
		}
		positions.push({ x: offsetX + cursorX + w / 2, z: rowZ });
		cursorX += w + BOOTH_PACK_GAP;
		rowDepth = Math.max(rowDepth, d);
	}
	const totalDepth = rowZ + rowDepth;
	const offsetZ = APARTMENT_CENTER_Z - totalDepth / 2;
	return prepared.map((entry, index) => ({
		spec: entry.spec,
		layout: entry.layout,
		width: entry.layout.width,
		depth: entry.layout.depth,
		x: positions[index].x,
		z: positions[index].z + offsetZ
	}));
}

export function buildTestDistrict(
	scene: THREE.Scene,
	renderer: THREE.WebGLRenderer,
	opts: { onProgress?: (progress: TestProgress) => void; onBoundsDirty?: () => void } = {}
): TestDistrictHandle {
	const rootGroup = new THREE.Group();
	rootGroup.name = 'test-district';
	scene.add(rootGroup);

	const floorTex = makeGridTexture('#e6dfd3', '#b9ad9c');
	const wallTex = makeGridTexture('#cfd6da', '#98a3ab');
	const floorMat = new THREE.MeshStandardMaterial({
		map: floorTex,
		roughness: 0.92,
		metalness: 0,
		side: THREE.DoubleSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1
	});
	const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
	const baseMat = new THREE.MeshStandardMaterial({ color: '#4e555f', roughness: 0.95, metalness: 0 });

	const booths: BoothRuntime[] = [];
	const floorRects: TestFloorRect[] = [];
	const districtBox = new THREE.Box3();
	const interactiveEntries: InteractiveEntry[] = [];
	const interactiveRoots: THREE.Object3D[] = [];
	const plantHandles: PlantTreeModelHandle[] = [];
	const signTextures: THREE.CanvasTexture[] = [];
	const packDisposables: THREE.Group[] = [];
	let disposed = false;

	const specsByKey = new Map<string, BoothSpec>();
	const addSpec = (spec: BoothSpec) => {
		const existing = specsByKey.get(spec.key);
		if (existing) existing.items.push(...spec.items);
		else specsByKey.set(spec.key, spec);
	};

	// ----- 1. Каталог Logika Lab -----
	const catalogBuckets: Record<string, BoothSpec> = {
		desk: { key: 'cat-desk', title: 'Каталог · Стіл і дрібниці', subtitle: '', items: [] },
		wall: { key: 'cat-wall', title: 'Каталог · Стіна', subtitle: '', items: [] },
		floor: { key: 'cat-floor', title: 'Каталог · Підлога та меблі', subtitle: '', items: [] },
		paints: { key: 'cat-paints', title: 'Каталог · Скіни стін', subtitle: '', items: [] }
	};
	for (const item of ITEM_CATALOG) {
		if (item.id === 'nightstand' || item.id === 'door-classic') continue;
		if (item.placement === 'none' && item.skinSlot === 'wall' && item.skinValue) {
			const panelGroup = new THREE.Group();
			panelGroup.name = 'paint-' + item.id;
			const board = new THREE.Mesh(
				new THREE.BoxGeometry(0.78, 1.18, 0.06),
				new THREE.MeshStandardMaterial({ color: '#fff0dc', roughness: 0.65, metalness: 0 })
			);
			board.position.y = 0.62;
			board.castShadow = true;
			board.receiveShadow = true;
			panelGroup.add(board);
			const colorPanel = new THREE.Mesh(
				new THREE.PlaneGeometry(0.64, 1.02),
				new THREE.MeshStandardMaterial({ color: item.skinValue, roughness: 0.88, metalness: 0 })
			);
			colorPanel.position.set(0, 0.62, 0.036);
			colorPanel.receiveShadow = true;
			panelGroup.add(colorPanel);
			markShadows(panelGroup);
			setMeta(panelGroup, {
				name: item.title,
				kind: 'Скін стіни',
				group: catalogBuckets.paints.title,
				id: item.id
			});
			const box = bboxOf(panelGroup);
			const size = new THREE.Vector3();
			box.getSize(size);
			catalogBuckets.paints.items.push({
				title: item.title,
				kind: 'Скін стіни',
				group: catalogBuckets.paints.title,
				id: item.id,
				width: size.x,
				depth: Math.max(size.z, 0.2),
				model: panelGroup
			});
			continue;
		}
		const model = createItemModel(item.id, null);
		if (!model) continue;
		markShadows(model);
		const bucketKey = item.placement === 'desk' ? 'desk' : item.placement === 'wall' ? 'wall' : 'floor';
		const bucket = catalogBuckets[bucketKey] ?? catalogBuckets.desk;
		setMeta(model, { name: item.title, kind: 'Каталог Logika Lab', group: bucket.title, id: item.id });
		const box = bboxOf(model);
		const size = new THREE.Vector3();
		box.getSize(size);
		bucket.items.push({
			title: item.title,
			kind: 'Каталог Logika Lab',
			group: bucket.title,
			id: item.id,
			width: size.x,
			depth: size.z,
			model
		});
	}
	for (const bucket of Object.values(catalogBuckets)) {
		if (bucket.items.length) addSpec(bucket);
	}

	// ----- 2. Інтерактивні об'єкти -----
	const interactiveSpec: BoothSpec = {
		key: 'interactive',
		title: 'Інтерактивні об’єкти',
		subtitle: '',
		items: []
	};
	const nightstand = createItemModel('nightstand', null);
	if (nightstand) {
		markShadows(nightstand);
		const drawers = prepareItemInteractions(nightstand);
		setMeta(nightstand, {
			name: 'Тумбочка (шухляди)',
			kind: 'Інтерактивний',
			group: interactiveSpec.title,
			id: 'nightstand',
			interactive: true
		});
		const box = bboxOf(nightstand);
		const size = new THREE.Vector3();
		box.getSize(size);
		interactiveSpec.items.push({
			title: 'Тумбочка (шухляди)',
			kind: 'Інтерактивний',
			group: interactiveSpec.title,
			id: 'nightstand',
			interactive: true,
			width: size.x,
			depth: size.z,
			model: nightstand
		});
		const entry: InteractiveEntry = { type: 'nightstand', root: nightstand, booth: null as unknown as BoothRuntime, drawers };
		interactiveEntries.push(entry);
		interactiveRoots.push(nightstand);
	}
	const testDoor = createDoorModel();
	markShadows(testDoor.group);
	setMeta(testDoor.group, {
		name: 'Двері (окрема модель)',
		kind: 'Інтерактивний',
		group: interactiveSpec.title,
		id: 'test-door',
		interactive: true
	});
	{
		const box = bboxOf(testDoor.group);
		const size = new THREE.Vector3();
		box.getSize(size);
		interactiveSpec.items.push({
			title: 'Двері (окрема модель)',
			kind: 'Інтерактивний',
			group: interactiveSpec.title,
			id: 'test-door',
			interactive: true,
			width: size.x,
			depth: Math.max(size.z, 0.45),
			model: testDoor.group
		});
		const entry: InteractiveEntry = {
			type: 'door',
			root: testDoor.group,
			booth: null as unknown as BoothRuntime,
			model: testDoor,
			open: false,
			current: 0,
			dir: -1
		};
		interactiveEntries.push(entry);
		interactiveRoots.push(testDoor.group);
	}
	const plantStages = [0, 15, 35, 60];
	plantStages.forEach((days, index) => {
		const handle = createPlantTreeModel();
		handle.update(makePlantView(days));
		const g = handle.group;
		const interactive = index === plantStages.length - 1;
		const title = interactive
			? 'Деревце · інтерактивне (клік змінює вік)'
			: `Деревце · ${days} дн.`;
		markShadows(g);
		setMeta(g, {
			name: title,
			kind: interactive ? 'Інтерактивний' : 'Рослина',
			group: interactiveSpec.title,
			interactive
		});
		const box = bboxOf(g);
		const size = new THREE.Vector3();
		box.getSize(size);
		interactiveSpec.items.push({
			title,
			kind: interactive ? 'Інтерактивний' : 'Рослина',
			group: interactiveSpec.title,
			interactive,
			width: Math.max(size.x, 0.45),
			depth: Math.max(size.z, 0.45),
			model: g
		});
		plantHandles.push(handle);
		if (interactive) {
			const entry: InteractiveEntry = {
				type: 'plant',
				root: g,
				booth: null as unknown as BoothRuntime,
				model: handle,
				stages: plantStages,
				stageIndex: plantStages.length - 1
			};
			interactiveEntries.push(entry);
			interactiveRoots.push(g);
		}
	});
	addSpec(interactiveSpec);

	// ----- 3. Anker room models -----
	const ankerBuckets: Record<string, BoothSpec> = {
		bath: { key: 'anker-bath', title: 'Anker · Ванна', subtitle: '', items: [] },
		kitchen: { key: 'anker-kitchen', title: 'Anker · Кухня та їдальня', subtitle: '', items: [] },
		misc: { key: 'anker-misc', title: 'Anker · Меблі та дрібниці', subtitle: '', items: [] }
	};
	for (const id of roomAssetIds().sort()) {
		const model = cloneRoomAsset(id);
		if (!model) continue;
		markShadows(model);
		const bucketKey = id.startsWith('bath_')
			? 'bath'
			: id.startsWith('kitchen_') || id.startsWith('dining_')
				? 'kitchen'
				: 'misc';
		const bucket = ankerBuckets[bucketKey];
		setMeta(model, { name: id, kind: 'Anker room model', group: bucket.title, id });
		const box = bboxOf(model);
		const size = new THREE.Vector3();
		box.getSize(size);
		bucket.items.push({
			title: id,
			kind: 'Anker room model',
			group: bucket.title,
			id,
			width: size.x,
			depth: size.z,
			model
		});
	}
	for (const bucket of Object.values(ankerBuckets)) {
		if (bucket.items.length) addSpec(bucket);
	}

	// ----- 4. VNBP pack assets (719) -----
	const packGroups = new Map<string, PackCatalogEntry[]>();
	for (const entry of PACK_CATALOG) {
		const key = entry.pack + '::' + entry.category;
		const list = packGroups.get(key);
		if (list) list.push(entry);
		else packGroups.set(key, [entry]);
	}
	const packTitleShort: Record<string, string> = {
		home: 'Home',
		gaming: 'Gaming',
		office: 'Office',
		xmas: 'Xmas'
	};
	for (const [key, entries] of packGroups) {
		const [pack, category] = key.split('::');
		const maxPerBooth = 28;
		const chunkCount = Math.max(1, Math.ceil(entries.length / maxPerBooth));
		const chunkSize = Math.ceil(entries.length / chunkCount);
		for (let chunk = 0; chunk < chunkCount; chunk++) {
			const slice = entries.slice(chunk * chunkSize, (chunk + 1) * chunkSize);
			if (!slice.length) continue;
			const label = `VNBP · ${packTitleShort[pack] ?? pack} · ${category}${chunkCount > 1 ? ' #' + (chunk + 1) : ''}`;
			const booth: BoothSpec = { key: `vnbp-${pack}-${category}-${chunk}`, title: label, subtitle: '', items: [] };
			for (const entry of slice) {
				booth.items.push({
					title: entry.name,
					kind: 'VNBP pack asset',
					group: label,
					id: entry.id,
					bytes: entry.bytes,
					width: Math.max(entry.dims[0] * 1.06, 0.28),
					depth: Math.max(entry.dims[1] * 1.06, 0.28),
					loader: async () => {
						const template = await loadPackAsset(entry.id);
						if (!template) return null;
						const clone = template.clone(true) as THREE.Group;
						clone.traverse((obj) => {
							const mesh = obj as THREE.Mesh;
							if (mesh.isMesh) {
								mesh.castShadow = true;
								mesh.receiveShadow = true;
							}
						});
						return clone;
					}
				});
			}
			addSpec(booth);
		}
	}

	const allSpecs = [...specsByKey.values()];
	for (const spec of allSpecs) {
		spec.subtitle = `${spec.items.length} асетів · сітка ${GRID_STEP} м`;
	}

	const placedBooths = packBooths(allSpecs);
	const pendingPackTasks: Array<{ spec: BoothItemSpec; slot: Slot; booth: BoothRuntime; group: THREE.Group }> = [];
	let syncAssetsReady = 0;
	let totalAssets = 0;

	const makeBoothRuntime = (entry: (typeof placedBooths)[number]) => {
		const { spec, width: W, depth: D, x: ox, z: oz } = entry;
		const group = new THREE.Group();
		group.name = 'booth-' + spec.key;
		group.position.set(ox, 0, oz);
		rootGroup.add(group);

		const floorGeo = new THREE.PlaneGeometry(W, D);
		scalePlaneGrid(floorGeo, W, D);
		const floor = new THREE.Mesh(floorGeo, floorMat);
		floor.rotation.x = -Math.PI / 2;
		floor.position.set(0, FLOOR_Y, D / 2);
		floor.receiveShadow = true;
		group.add(floor);

		const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.28, 0.12, D + 0.28), baseMat);
		base.position.set(0, -0.055, D / 2);
		base.castShadow = false;
		base.receiveShadow = true;
		group.add(base);

		const backGeo = new THREE.PlaneGeometry(W, WALL_H);
		scalePlaneGrid(backGeo, W, WALL_H);
		const backWall = new THREE.Mesh(backGeo, wallMat);
		backWall.position.set(0, WALL_H / 2, 0.015);
		backWall.receiveShadow = true;
		backWall.castShadow = true;
		group.add(backWall);

		const leftGeo = new THREE.PlaneGeometry(D, WALL_H);
		scalePlaneGrid(leftGeo, D, WALL_H);
		const leftWall = new THREE.Mesh(leftGeo, wallMat);
		leftWall.rotation.y = Math.PI / 2;
		leftWall.position.set(-W / 2, WALL_H / 2, D / 2);
		leftWall.receiveShadow = true;
		leftWall.castShadow = true;
		group.add(leftWall);

		const rightGeo = new THREE.PlaneGeometry(D, WALL_H);
		scalePlaneGrid(rightGeo, D, WALL_H);
		const rightWall = new THREE.Mesh(rightGeo, wallMat);
		rightWall.rotation.y = -Math.PI / 2;
		rightWall.position.set(W / 2, WALL_H / 2, D / 2);
		rightWall.receiveShadow = true;
		rightWall.castShadow = true;
		group.add(rightWall);

		const signTex = makeSignTexture(spec.title, spec.subtitle);
		signTextures.push(signTex);
		const sign = new THREE.Sprite(
			new THREE.SpriteMaterial({ map: signTex, transparent: true, depthWrite: false, toneMapped: false })
		);
		sign.position.set(0, WALL_H + 0.34, 0.12);
		sign.scale.set(Math.min(Math.max(W * 0.52, 3.2), 5.8), 0.84, 1);
		group.add(sign);

		const box = new THREE.Box3(
			new THREE.Vector3(ox - W / 2, -0.15, oz - 0.1),
			new THREE.Vector3(ox + W / 2, WALL_H + 1.15, oz + D + 0.1)
		);
		const rect: TestFloorRect = {
			minX: ox - W / 2 + 0.45,
			maxX: ox + W / 2 - 0.45,
			minZ: oz + 0.45,
			maxZ: oz + D - 0.45
		};
		const runtime: BoothRuntime = { spec, group, roots: [], box, rect };
		booths.push(runtime);
		floorRects.push(rect);
		districtBox.union(box);
		return runtime;
	};

	const boothBySpec = new Map<BoothSpec, BoothRuntime>();
	for (const entry of placedBooths) {
		const runtime = makeBoothRuntime(entry);
		boothBySpec.set(entry.spec, runtime);
		const { slots } = entry.layout;
		for (const slot of slots) {
			totalAssets++;
			const item = slot.item;
			if (item.model) {
				const runtimeBox = bboxOf(item.model);
				const center = runtimeBox.getCenter(new THREE.Vector3());
				item.model.position.set(slot.x - center.x, FLOOR_ITEM_Y - runtimeBox.min.y, slot.z - center.z);
				item.model.updateMatrixWorld(true);
				runtime.group.add(item.model);
				runtime.roots.push(item.model);
				syncAssetsReady++;
				attachInteractiveBooth(runtime);
			} else if (item.loader) {
				const taskGroup = new THREE.Group();
				// root itself is positioned when clone arrives
				pendingPackTasks.push({ spec: item, slot, booth: runtime, group: taskGroup });
			}
		}
	}

	// Прив'язуємо інтерактивні об'єкти до їхніх стендів (після створення runtime)
	function attachInteractiveBooth(runtime: BoothRuntime) {
		for (const entry of interactiveEntries) {
			if (entry.booth === (null as unknown as BoothRuntime) && entry.root.parent === runtime.group) {
				entry.booth = runtime;
			}
		}
	}
	// Ще раз проходимо інтерактивні об'єкти: якщо вони вже додані — прив'язуємо
	for (const entry of interactiveEntries) {
		for (const booth of booths) {
			if (entry.root.parent === booth.group) {
				entry.booth = booth;
				break;
			}
		}
	}

	const report = (loaded: number, failed: number, label: string, done: boolean) => {
		opts.onProgress?.({ loaded, failed, total: totalAssets, label, done });
	};
	report(syncAssetsReady, 0, 'Синхронні асети готові', pendingPackTasks.length === 0);
	opts.onBoundsDirty?.();

	// Асинхронне завантаження VNBP-асетів
	if (pendingPackTasks.length) {
		const queue = [...pendingPackTasks];
		let loadedPack = 0;
		let failedPack = 0;
		const workerCount = Math.min(8, queue.length);
		const worker = async () => {
			while (!disposed) {
				const task = queue.shift();
				if (!task) return;
				try {
					const model = await task.spec.loader?.();
					if (!model) {
						failedPack++;
					} else {
						setMeta(model, {
							name: task.spec.title,
							kind: task.spec.kind,
							group: task.spec.group,
							id: task.spec.id,
							bytes: task.spec.bytes
						});
						task.group.add(model);
						task.group.position.set(0, 0, 0);
						task.group.updateMatrixWorld(true);
						const b = bboxOf(task.group);
						const c = b.getCenter(new THREE.Vector3());
						task.group.position.set(task.slot.x - c.x, FLOOR_ITEM_Y - b.min.y, task.slot.z - c.z);
						task.booth.group.add(task.group);
						task.booth.roots.push(task.group);
						packDisposables.push(task.group);
					}
				} catch {
					failedPack++;
				}
				loadedPack++;
				if (loadedPack % 24 === 0) opts.onBoundsDirty?.();
				if (loadedPack % 12 === 0 || loadedPack + failedPack === pendingPackTasks.length) {
					report(syncAssetsReady + loadedPack, failedPack, 'Завантаження VNBP…', false);
				}
			}
		};
		void Promise.all(Array.from({ length: workerCount }, () => worker())).then(() => {
			if (disposed) return;
			report(syncAssetsReady + loadedPack, failedPack, 'Усі асети завантажено', true);
			opts.onBoundsDirty?.();
		});
	} else {
		// нічого асинхронно не лишилось
	}

	const raycaster = new THREE.Raycaster();
	const center = new THREE.Vector2(0, 0);
	const frustum = new THREE.Frustum();
	const projView = new THREE.Matrix4();
	let hoverEntry: InteractiveEntry | null = null;
	let hoverHitObject: THREE.Object3D | null = null;
	let hoverHint = '';
	let cullingBoothsVisible = 0;
	let cullingRootsVisible = 0;

	const resolveInteractiveEntry = (obj: THREE.Object3D): InteractiveEntry | null => {
		let cur: THREE.Object3D | null = obj;
		while (cur) {
			for (const entry of interactiveEntries) {
				if (entry.root === cur) return entry;
			}
			cur = cur.parent;
		}
		return null;
	};
	const isEntryVisible = (entry: InteractiveEntry) => entry.booth ? entry.booth.group.visible : true;

	const updateHover = (camera: THREE.PerspectiveCamera) => {
		hoverEntry = null;
		hoverHitObject = null;
		hoverHint = '';
		const roots = interactiveRoots.filter((_root, idx) => {
			const entry = interactiveEntries.find((e) => e.root === _root);
			return !entry || isEntryVisible(entry);
		});
		if (!roots.length) return;
		raycaster.setFromCamera(center, camera);
		const hits = raycaster.intersectObjects(roots, true);
		const first = hits[0];
		if (!first || first.distance > 3.4) return;
		const entry = resolveInteractiveEntry(first.object);
		if (!entry) return;
		hoverEntry = entry;
		hoverHitObject = first.object;
		if (entry.type === 'door') hoverHint = entry.open ? 'ЛКМ — зачинити двері' : 'ЛКМ — відчинити двері';
		else if (entry.type === 'nightstand') hoverHint = 'ЛКМ — відкрити / закрити шухляду';
		else if (entry.type === 'plant') hoverHint = 'ЛКМ — змінити етап деревця';
	};

	const dirAwayFromCamera = (entry: Extract<InteractiveEntry, { type: 'door' }>, camera: THREE.PerspectiveCamera): 1 | -1 => {
		const dx = camera.position.x - entry.root.position.x;
		const dz = camera.position.z - entry.root.position.z;
		const rot = entry.root.rotation.y;
		const localZ = dx * Math.sin(rot) + dz * Math.cos(rot);
		return localZ >= 0 ? -1 : 1;
	};

	const tryInteractAtCenter = (camera: THREE.PerspectiveCamera): boolean => {
		if (!rootGroup.visible) return false;
		updateHover(camera);
		const entry = hoverEntry;
		const hitObj = hoverHitObject;
		if (!entry) return false;
		if (entry.type === 'door') {
			if (!entry.open) {
				entry.dir = dirAwayFromCamera(entry, camera);
				entry.open = true;
			} else {
				entry.open = false;
			}
			return true;
		}
		if (entry.type === 'nightstand') {
			const state = hitObj ? drawerStateFor(hitObj) : null;
			if (state) return toggleDrawerAt(state.node);
			if (entry.drawers.length) return toggleDrawerAt(entry.drawers[0].node);
			return false;
		}
		if (entry.type === 'plant') {
			entry.stageIndex = (entry.stageIndex + 1) % entry.stages.length;
			entry.model.update(makePlantView(entry.stages[entry.stageIndex]));
			return true;
		}
		return false;
	};

	const update = (dt: number, camera: THREE.PerspectiveCamera, now: number) => {
		// анімації інтерактивних об'єктів
		for (const entry of interactiveEntries) {
			if (entry.type === 'nightstand') {
				updateItemInteractions(entry.root, dt);
			} else if (entry.type === 'door') {
				const target = entry.open ? 1 : 0;
				if (Math.abs(target - entry.current) > 0.001) {
					entry.current += (target - entry.current) * (1 - Math.exp(-dt * 10));
					if (Math.abs(target - entry.current) < 0.001) entry.current = target;
					entry.model.setOpen(entry.current, entry.dir);
				}
			}
		}
		const elapsed = now / 1000;
		plantHandles.forEach((handle, idx) => {
			handle.foliage.rotation.z = Math.sin(elapsed * 0.85 + idx * 0.9) * 0.014;
			handle.foliage.rotation.x = Math.cos(elapsed * 0.62 + idx * 0.6) * 0.008;
		});

		// фрустум-калінг стендів (без стелі — коли стенд поза поглядом, він не рендериться)
		camera.updateMatrixWorld(true);
		projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
		frustum.setFromProjectionMatrix(projView);
		let visibleBooths = 0;
		let visibleRoots = 0;
		for (const booth of booths) {
			const visible = frustum.intersectsBox(booth.box);
			if (booth.group.visible !== visible) booth.group.visible = visible;
			if (visible) {
				visibleBooths++;
				visibleRoots += booth.roots.length;
			}
		}
		cullingBoothsVisible = visibleBooths;
		cullingRootsVisible = visibleRoots;
		updateHover(camera);
		return { hint: hoverHint };
	};

	const nearestFloorPoint = (x: number, z: number) => {
		let best: { x: number; z: number; inside: boolean; d2: number } | null = null;
		for (const r of floorRects) {
			const cx = Math.max(r.minX, Math.min(x, r.maxX));
			const cz = Math.max(r.minZ, Math.min(z, r.maxZ));
			const inside = x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
			const dx = x - cx;
			const dz = z - cz;
			const d2 = dx * dx + dz * dz;
			if (inside) return { x, z, inside: true };
			if (!best || d2 < best.d2) best = { x: cx, z: cz, inside: false, d2 };
		}
		return best ? { x: best.x, z: best.z, inside: false } : null;
	};

	const getVisibleRoots = (): THREE.Object3D[] => {
		const result: THREE.Object3D[] = [];
		if (!rootGroup.visible) return result;
		for (const booth of booths) {
			if (!booth.group.visible) continue;
			for (const r of booth.roots) result.push(r);
		}
		return result;
	};

	const getAllRoots = (): THREE.Object3D[] => {
		const result: THREE.Object3D[] = [];
		if (!rootGroup.visible) return result;
		for (const booth of booths) {
			for (const r of booth.roots) result.push(r);
		}
		return result;
	};

	const getSpawnPoint = () => {
		const centerX = (districtBox.min.x + districtBox.max.x) / 2;
		const centerZ = (districtBox.min.z + districtBox.max.z) / 2;
		const x = Math.max(2, districtBox.min.x - 2.5);
		const z = districtBox.max.z + 3.5;
		const dx = centerX - x;
		const dz = centerZ - z;
		return {
			x: Number(x.toFixed(2)),
			y: 5.2,
			z: Number(z.toFixed(2)),
			yaw: Number(Math.atan2(-dx, -dz).toFixed(3)),
			pitch: -0.16
		};
	};

	const dispose = () => {
		disposed = true;
		rootGroup.removeFromParent();
		for (const tex of signTextures) tex.dispose();
		// геометрії клонів VNBP спільні з кешем pack-assets — їх не чіпаємо
		void packDisposables;
	};

	return {
		group: rootGroup,
		update,
		tryInteractAtCenter,
		getVisibleRoots,
		getAllRoots,
		getFloorRects: () => floorRects,
		getFloorY: () => FLOOR_ITEM_Y,
		nearestFloorPoint,
		getSpawnPoint,
		getCullingStats: () => ({
			boothsVisible: rootGroup.visible ? cullingBoothsVisible : 0,
			boothsTotal: booths.length,
			rootsVisible: rootGroup.visible ? cullingRootsVisible : 0,
			rootsTotal: booths.reduce((sum, booth) => sum + booth.roots.length, 0)
		}),
		dispose
	};
}
