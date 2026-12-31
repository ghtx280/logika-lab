import * as THREE from 'three';

export type WallSide = 'back' | 'front' | 'left' | 'right';

export type AORoomOpening = {
	side: WallSide;
	start: number;
	end: number;
};

export type ContactShadowEntry = {
	x: number;
	y: number;
	z: number;
	width: number;
	depth: number;
};

let edgeTexture: THREE.CanvasTexture | null = null;
let contactTexture: THREE.CanvasTexture | null = null;
let edgeMaterial: THREE.MeshBasicMaterial | null = null;
let contactMaterial: THREE.MeshBasicMaterial | null = null;
let contactGeometry: THREE.PlaneGeometry | null = null;

function getEdgeMaterial(): THREE.MeshBasicMaterial {
	if (edgeMaterial) return edgeMaterial;
	if (!edgeTexture) {
		const canvas = document.createElement('canvas');
		canvas.width = 64;
		canvas.height = 8;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const grad = ctx.createLinearGradient(0, 0, 64, 0);
			grad.addColorStop(0, 'rgba(32, 22, 14, 0.52)');
			grad.addColorStop(0.42, 'rgba(32, 22, 14, 0.21)');
			grad.addColorStop(1, 'rgba(32, 22, 14, 0)');
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, 64, 8);
		}
		edgeTexture = new THREE.CanvasTexture(canvas);
		edgeTexture.colorSpace = THREE.SRGBColorSpace;
		edgeTexture.minFilter = THREE.LinearFilter;
		edgeTexture.magFilter = THREE.LinearFilter;
		edgeTexture.wrapS = THREE.ClampToEdgeWrapping;
		edgeTexture.wrapT = THREE.ClampToEdgeWrapping;
	}
	edgeMaterial = new THREE.MeshBasicMaterial({
		map: edgeTexture,
		transparent: true,
		depthWrite: false,
		side: THREE.DoubleSide,
		toneMapped: false
	});
	edgeMaterial.userData.noOutline = true;
	return edgeMaterial;
}

function getContactMaterial(): THREE.MeshBasicMaterial {
	if (contactMaterial) return contactMaterial;
	if (!contactTexture) {
		const canvas = document.createElement('canvas');
		canvas.width = 128;
		canvas.height = 128;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
			grad.addColorStop(0, 'rgba(28, 19, 12, 0.68)');
			grad.addColorStop(0.45, 'rgba(28, 19, 12, 0.46)');
			grad.addColorStop(0.78, 'rgba(28, 19, 12, 0.16)');
			grad.addColorStop(1, 'rgba(28, 19, 12, 0)');
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, 128, 128);
		}
		contactTexture = new THREE.CanvasTexture(canvas);
		contactTexture.colorSpace = THREE.SRGBColorSpace;
		contactTexture.minFilter = THREE.LinearFilter;
		contactTexture.magFilter = THREE.LinearFilter;
		contactTexture.wrapS = THREE.ClampToEdgeWrapping;
		contactTexture.wrapT = THREE.ClampToEdgeWrapping;
	}
	contactMaterial = new THREE.MeshBasicMaterial({
		map: contactTexture,
		transparent: true,
		depthWrite: false,
		toneMapped: false
	});
	contactMaterial.userData.noOutline = true;
	return contactMaterial;
}

function getContactGeometry(): THREE.PlaneGeometry {
	if (!contactGeometry) {
		contactGeometry = new THREE.PlaneGeometry(1, 1);
		contactGeometry.rotateX(-Math.PI / 2);
	}
	return contactGeometry;
}

export function createContactShadowInstancedMesh(
	entries: ContactShadowEntry[] = [],
	capacity = 64
): THREE.InstancedMesh {
	const mesh = new THREE.InstancedMesh(getContactGeometry(), getContactMaterial(), Math.max(1, capacity));
	mesh.castShadow = false;
	mesh.receiveShadow = false;
	mesh.renderOrder = 2;
	mesh.frustumCulled = false;
	mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	updateContactShadowInstancedMesh(mesh, entries);
	return mesh;
}

export function updateContactShadowInstancedMesh(
	mesh: THREE.InstancedMesh,
	entries: ContactShadowEntry[]
): void {
	const cap = mesh.instanceMatrix.count;
	const count = Math.min(entries.length, cap);
	mesh.count = count;
	mesh.visible = count > 0;
	if (!count) return;
	const matrix = new THREE.Matrix4();
	const quat = new THREE.Quaternion();
	const pos = new THREE.Vector3();
	const scale = new THREE.Vector3();
	for (let i = 0; i < count; i++) {
		const e = entries[i];
		pos.set(e.x, e.y, e.z);
		scale.set(e.width * 1.14, 1, e.depth * 1.14);
		matrix.compose(pos, quat, scale);
		mesh.setMatrixAt(i, matrix);
	}
	mesh.instanceMatrix.needsUpdate = true;
}

function subtractIntervals(min: number, max: number, cuts: Array<[number, number]>): Array<[number, number]> {
	if (!cuts.length) return [[min, max]];
	const sorted = [...cuts]
		.map(([a, b]) => [Math.max(min, Math.min(a, b)), Math.min(max, Math.max(a, b))] as [number, number])
		.filter(([a, b]) => b > a)
		.sort((a, b) => a[0] - b[0]);
	const segments: Array<[number, number]> = [];
	let cursor = min;
	for (const [a, b] of sorted) {
		if (a > cursor + 0.01) segments.push([cursor, a]);
		cursor = Math.max(cursor, b);
	}
	if (cursor < max - 0.01) segments.push([cursor, max]);
	return segments;
}

export function createRoomAOMesh(opts: {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
	height: number;
	openings?: AORoomOpening[];
	floorY?: number;
	floorWidth?: number;
	wallHeight?: number;
	cornerWidth?: number;
}): THREE.Mesh | null {
	const { minX, maxX, minZ, maxZ, height } = opts;
	const floorY = opts.floorY ?? 0.008;
	const floorW = opts.floorWidth ?? 0.42;
	const wallH = opts.wallHeight ?? 0.34;
	const cornerW = opts.cornerWidth ?? 0.28;
	const off = 0.008;
	const positions: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];

	const addQuad = (
		x0: number, y0: number, z0: number, u0: number, v0: number,
		x1: number, y1: number, z1: number, u1: number, v1: number,
		x2: number, y2: number, z2: number, u2: number, v2: number,
		x3: number, y3: number, z3: number, u3: number, v3: number
	) => {
		const base = positions.length / 3;
		positions.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3);
		uvs.push(u0, v0, u1, v1, u2, v2, u3, v3);
		indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
	};

	const openings = opts.openings ?? [];
	const floorCuts = (side: WallSide) =>
		openings.filter((o) => o.side === side).map((o) => [o.start, o.end] as [number, number]);

	// Floor + wall base + ceiling strips per wall.
	const sides: WallSide[] = ['back', 'front', 'left', 'right'];
	for (const side of sides) {
		const cuts = floorCuts(side);
		const isX = side === 'back' || side === 'front';
		const rangeMin = isX ? minX : minZ;
		const rangeMax = isX ? maxX : maxZ;
		const segments = subtractIntervals(rangeMin + 0.02, rangeMax - 0.02, cuts);
		for (const [a, b] of segments) {
			if (side === 'back') {
				const zWall = minZ + off;
				addQuad(a, floorY, zWall, 0, 0.5, b, floorY, zWall, 0, 0.5, b, floorY, minZ + floorW, 1, 0.5, a, floorY, minZ + floorW, 1, 0.5);
				addQuad(a, floorY, zWall, 0, 0.5, b, floorY, zWall, 0, 0.5, b, floorY + wallH, zWall, 1, 0.5, a, floorY + wallH, zWall, 1, 0.5);
				// стельова смуга додається нижче суцільною — без розривів над дверима
			} else if (side === 'front') {
				const zWall = maxZ - off;
				addQuad(a, floorY, zWall, 0, 0.5, b, floorY, zWall, 0, 0.5, b, floorY, maxZ - floorW, 1, 0.5, a, floorY, maxZ - floorW, 1, 0.5);
				addQuad(a, floorY, zWall, 0, 0.5, b, floorY, zWall, 0, 0.5, b, floorY + wallH, zWall, 1, 0.5, a, floorY + wallH, zWall, 1, 0.5);
				// стельова смуга додається нижче суцільною — без розривів над дверима
			} else if (side === 'left') {
				const xWall = minX + off;
				addQuad(xWall, floorY, a, 0, 0.5, xWall, floorY, b, 0, 0.5, minX + floorW, floorY, b, 1, 0.5, minX + floorW, floorY, a, 1, 0.5);
				addQuad(xWall, floorY, a, 0, 0.5, xWall, floorY, b, 0, 0.5, xWall, floorY + wallH, b, 1, 0.5, xWall, floorY + wallH, a, 1, 0.5);
				// стельова смуга додається нижче суцільною
			} else {
				const xWall = maxX - off;
				addQuad(xWall, floorY, a, 0, 0.5, xWall, floorY, b, 0, 0.5, maxX - floorW, floorY, b, 1, 0.5, maxX - floorW, floorY, a, 1, 0.5);
				addQuad(xWall, floorY, a, 0, 0.5, xWall, floorY, b, 0, 0.5, xWall, floorY + wallH, b, 1, 0.5, xWall, floorY + wallH, a, 1, 0.5);
			}
		}
		// Суцільна стельова смуга по всій стіні (не ріжемо дверними прорізами)
		const ca = rangeMin + 0.02;
		const cb = rangeMax - 0.02;
		if (side === 'back') {
			const zWall = minZ + off;
			addQuad(ca, height - floorY, zWall, 0, 0.5, cb, height - floorY, zWall, 0, 0.5, cb, height - wallH, zWall, 1, 0.5, ca, height - wallH, zWall, 1, 0.5);
		} else if (side === 'front') {
			const zWall = maxZ - off;
			addQuad(ca, height - floorY, zWall, 0, 0.5, cb, height - floorY, zWall, 0, 0.5, cb, height - wallH, zWall, 1, 0.5, ca, height - wallH, zWall, 1, 0.5);
		} else if (side === 'left') {
			const xWall = minX + off;
			addQuad(xWall, height - floorY, ca, 0, 0.5, xWall, height - floorY, cb, 0, 0.5, xWall, height - wallH, cb, 1, 0.5, xWall, height - wallH, ca, 1, 0.5);
		} else {
			const xWall = maxX - off;
			addQuad(xWall, height - floorY, ca, 0, 0.5, xWall, height - floorY, cb, 0, 0.5, xWall, height - wallH, cb, 1, 0.5, xWall, height - wallH, ca, 1, 0.5);
		}
	}

	// Vertical corner strips: затемнення на обох стінах кута (по одному градієнтному кваду на кожну стіну)
	const cw = Math.min(cornerW, Math.min(maxX - minX, maxZ - minZ) * 0.25);
	const y0 = floorY + 0.002;
	const y1 = height - 0.012;
	const addCornerZWall = (xCorner: number, zWall: number, dirX: number) => {
		addQuad(
			xCorner, y0, zWall, 0, 0.5,
			xCorner + dirX * cw, y0, zWall, 1, 0.5,
			xCorner + dirX * cw, y1, zWall, 1, 0.5,
			xCorner, y1, zWall, 0, 0.5
		);
	};
	const addCornerXWall = (xWall: number, zCorner: number, dirZ: number) => {
		addQuad(
			xWall, y0, zCorner, 0, 0.5,
			xWall, y0, zCorner + dirZ * cw, 1, 0.5,
			xWall, y1, zCorner + dirZ * cw, 1, 0.5,
			xWall, y1, zCorner, 0, 0.5
		);
	};
	// Задній-лівий кут
	addCornerZWall(minX, minZ + off, 1);
	addCornerXWall(minX + off, minZ, 1);
	// Задній-правий кут
	addCornerZWall(maxX, minZ + off, -1);
	addCornerXWall(maxX - off, minZ, 1);
	// Передній-лівий кут
	addCornerZWall(minX, maxZ - off, 1);
	addCornerXWall(minX + off, maxZ, -1);
	// Передній-правий кут
	addCornerZWall(maxX, maxZ - off, -1);
	addCornerXWall(maxX - off, maxZ, -1);

	if (!indices.length) return null;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
	geo.setIndex(indices);
	geo.computeBoundingSphere();
	const mesh = new THREE.Mesh(geo, getEdgeMaterial());
	mesh.name = 'room-ao';
	mesh.castShadow = false;
	mesh.receiveShadow = false;
	mesh.renderOrder = 1;
	return mesh;
}
