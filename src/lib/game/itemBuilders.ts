import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { itemById } from './items';
import { addMerged, addMesh, extrudedProfileGeometry, extrudedSlabGeometry, roundedRectPath, roundedRectShape, type MergePart } from './geometryUtils';
import { prepareItemInteractions } from './itemInteractions';
import { attachTrophyContent, type TrophyContent } from './trophyContent';

function mat(color: string, roughness = 0.75, metalness = 0, emissive?: string, emissiveIntensity = 0.35) {
	return new THREE.MeshStandardMaterial({
		color,
		roughness,
		metalness,
		...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {})
	});
}

function addBox(
	parent: THREE.Object3D,
	w: number,
	h: number,
	d: number,
	material: THREE.Material,
	x: number,
	y: number,
	z: number,
	radius = Math.min(w, h, d) * 0.22,
	segments = 1
): THREE.Mesh {
	const mesh = new THREE.Mesh(
		new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)),
		material
	);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

function addSimpleBox(
	parent: THREE.Object3D,
	w: number,
	h: number,
	d: number,
	material: THREE.Material,
	x: number,
	y: number,
	z: number
): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

function addCyl(
	parent: THREE.Object3D,
	rTop: number,
	rBottom: number,
	h: number,
	material: THREE.Material,
	x: number,
	y: number,
	z: number,
	segments = 18
): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), material);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

function addSphere(
	parent: THREE.Object3D,
	r: number,
	material: THREE.Material,
	x: number,
	y: number,
	z: number,
	sx = 1,
	sy = 1,
	sz = 1,
	widthSegments = 12,
	heightSegments = 8
): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, widthSegments, heightSegments), material);
	mesh.position.set(x, y, z);
	mesh.scale.set(sx, sy, sz);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

const POSTER_FONT: Record<string, string> = {
	A: '01110/10001/10001/11111/10001/10001/10001',
	B: '11110/10001/10001/11110/10001/10001/11110',
	C: '01111/10000/10000/10000/10000/10000/01111',
	D: '11110/10001/10001/10001/10001/10001/11110',
	E: '11111/10000/10000/11110/10000/10000/11111',
	F: '11111/10000/10000/11110/10000/10000/10000',
	G: '01111/10000/10000/10011/10001/10001/01111',
	H: '10001/10001/10001/11111/10001/10001/10001',
	I: '11111/00100/00100/00100/00100/00100/11111',
	J: '00111/00010/00010/00010/00010/10010/01100',
	K: '10001/10010/10100/11000/10100/10010/10001',
	L: '10000/10000/10000/10000/10000/10000/11111',
	M: '10001/11011/10101/10101/10001/10001/10001',
	N: '10001/11001/10101/10011/10001/10001/10001',
	O: '01110/10001/10001/10001/10001/10001/01110',
	P: '11110/10001/10001/11110/10000/10000/10000',
	Q: '01110/10001/10001/10001/10101/10010/01101',
	R: '11110/10001/10001/11110/10100/10010/10001',
	S: '01111/10000/10000/01110/00001/00001/11110',
	T: '11111/00100/00100/00100/00100/00100/00100',
	U: '10001/10001/10001/10001/10001/10001/01110',
	V: '10001/10001/10001/10001/10001/01010/00100',
	W: '10001/10001/10001/10101/10101/11011/10001',
	X: '10001/10001/01010/00100/01010/10001/10001',
	Y: '10001/10001/01010/00100/00100/00100/00100',
	Z: '11111/00001/00010/00100/01000/10000/11111'
};

function makePosterPixels(kind: 'python' | 'zen'): { width: number; height: number; data: Uint8Array } {
	const W = 256;
	const H = 384;
	const data = new Uint8Array(W * H * 4);
	const parse = (hex: string): [number, number, number] => [
		parseInt(hex.slice(1, 3), 16),
		parseInt(hex.slice(3, 5), 16),
		parseInt(hex.slice(5, 7), 16)
	];
	const put = (x: number, y: number, c: [number, number, number]) => {
		const xi = Math.round(x);
		const yi = Math.round(y);
		if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
		const i = ((H - 1 - yi) * W + xi) * 4;
		data[i] = c[0];
		data[i + 1] = c[1];
		data[i + 2] = c[2];
		data[i + 3] = 255;
	};
	const rect = (x: number, y: number, w: number, h: number, hex: string) => {
		const c = parse(hex);
		for (let yy = Math.round(y); yy < Math.round(y + h); yy++) {
			for (let xx = Math.round(x); xx < Math.round(x + w); xx++) put(xx, yy, c);
		}
	};
	const roundRect = (x: number, y: number, w: number, h: number, r: number, hex: string) => {
		const c = parse(hex);
		const cx = x + w / 2;
		const cy = y + h / 2;
		for (let yy = Math.floor(y); yy <= Math.ceil(y + h); yy++) {
			for (let xx = Math.floor(x); xx <= Math.ceil(x + w); xx++) {
				const qx = Math.max(Math.abs(xx + 0.5 - cx) - (w / 2 - r), 0);
				const qy = Math.max(Math.abs(yy + 0.5 - cy) - (h / 2 - r), 0);
				if (qx * qx + qy * qy <= r * r) put(xx, yy, c);
			}
		}
	};
	const disc = (cx: number, cy: number, r: number, hex: string) => {
		const c = parse(hex);
		for (let yy = Math.floor(cy - r); yy <= Math.ceil(cy + r); yy++) {
			for (let xx = Math.floor(cx - r); xx <= Math.ceil(cx + r); xx++) {
				const dx = xx + 0.5 - cx;
				const dy = yy + 0.5 - cy;
				if (dx * dx + dy * dy <= r * r) put(xx, yy, c);
			}
		}
	};
	const text = (str: string, x: number, y: number, scale: number, hex: string) => {
		const c = parse(hex);
		let cursor = x;
		for (const ch of str.toUpperCase()) {
			const glyph = POSTER_FONT[ch];
			if (glyph) {
				const rows = glyph.split('/');
				for (let ry = 0; ry < rows.length; ry++) {
					for (let rx = 0; rx < rows[ry].length; rx++) {
						if (rows[ry][rx] !== '1') continue;
						for (let sy = 0; sy < scale; sy++) {
							for (let sx = 0; sx < scale; sx++) {
								put(cursor + rx * scale + sx, y + ry * scale + sy, c);
							}
						}
					}
				}
			}
			cursor += 6 * scale;
		}
	};
	const grad = (top: [number, number, number], bottom: [number, number, number]) => {
		for (let y = 0; y < H; y++) {
			const t = y / (H - 1);
			const c: [number, number, number] = [
				Math.round(top[0] + (bottom[0] - top[0]) * t),
				Math.round(top[1] + (bottom[1] - top[1]) * t),
				Math.round(top[2] + (bottom[2] - top[2]) * t)
			];
			for (let x = 0; x < W; x++) put(x, y, c);
		}
	};

	if (kind === 'python') {
		grad([28, 43, 74], [12, 19, 36]);
		roundRect(82, 58, 78, 94, 28, '#4b8bbe');
		roundRect(98, 138, 78, 94, 28, '#ffd43b');
		disc(118, 86, 6, '#f7f8f8');
		disc(142, 204, 6, '#f7f8f8');
		rect(42, 248, 172, 4, '#4b8bbe');
		text('PYTHON', 75, 272, 3, '#f7f8f8');
		text('IMPORT FUTURE', 52, 322, 2, '#9bb8ff');
	} else {
		rect(0, 0, W, H, '#1b2430');
		rect(10, 10, W - 20, 5, '#5e6ad2');
		rect(10, H - 15, W - 20, 5, '#5e6ad2');
		rect(10, 10, 5, H - 20, '#5e6ad2');
		rect(W - 15, 10, 5, H - 20, '#5e6ad2');
		text('ZEN OF PYTHON', 51, 38, 2, '#f7f8f8');
		rect(48, 68, 160, 3, '#5e6ad2');
		const lines = [
			'BEAUTIFUL IS BETTER',
			'THAN UGLY',
			'SIMPLE IS BETTER',
			'THAN COMPLEX',
			'READABILITY COUNTS',
			'NOW IS BETTER',
			'THAN NEVER'
		];
		lines.forEach((line, i) => text(line, 14, 98 + i * 32, 2, '#c7d2e8'));
		text('IMPORT THIS', 76, 340, 2, '#ffd43b');
	}
	return { width: W, height: H, data };
}

function makePosterTexture(kind: 'python' | 'zen'): THREE.DataTexture {
	const pixels = makePosterPixels(kind);
	const tex = new THREE.DataTexture(pixels.data, pixels.width, pixels.height, THREE.RGBAFormat);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.magFilter = THREE.LinearFilter;
	tex.minFilter = THREE.LinearFilter;
	tex.generateMipmaps = false;
	tex.needsUpdate = true;
	return tex;
}

function buildPoster(kind: 'python' | 'zen'): THREE.Group {
	const g = new THREE.Group();
	const frameShape = roundedRectShape(0.64, 0.9, 0.04);
	addMesh(g, extrudedProfileGeometry(frameShape, 0.035, 0.012), mat('#e7e2d8', 0.62));
	const tex = makePosterTexture(kind);
	const art = new THREE.Mesh(
		new THREE.PlaneGeometry(0.57, 0.82),
		new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
	);
	art.position.set(0, 0, 0.0185);
	g.add(art);
	return g;
}

function buildMug(): THREE.Group {
	const g = new THREE.Group();
	const cupMat = mat('#e8e4dc', 0.5);
	const innerMat = mat('#d9d3c8', 0.62);
	innerMat.side = THREE.DoubleSide;
	const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.094, 18, 1, true), cupMat);
	outer.position.y = 0.047;
	outer.castShadow = true;
	outer.receiveShadow = true;
	g.add(outer);
	const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.034, 0.08, 18, 1, true), innerMat);
	inner.position.y = 0.054;
	g.add(inner);
	const bottomOut = new THREE.Mesh(new THREE.CircleGeometry(0.038, 18), cupMat);
	bottomOut.rotation.x = Math.PI / 2;
	bottomOut.position.y = 0.001;
	g.add(bottomOut);
	const innerBottom = new THREE.Mesh(new THREE.CircleGeometry(0.0345, 16), mat('#dcd6cb', 0.65));
	innerBottom.rotation.x = -Math.PI / 2;
	innerBottom.position.y = 0.016;
	g.add(innerBottom);
	const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0426, 0.0028, 6, 18), cupMat);
	rim.rotation.x = Math.PI / 2;
	rim.position.y = 0.094;
	rim.castShadow = true;
	g.add(rim);
	const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.0365, 18), mat('#4f3322', 0.4));
	coffee.rotation.x = -Math.PI / 2;
	coffee.position.y = 0.079;
	g.add(coffee);
	const crema = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 5, 14), mat('#8a5a36', 0.5));
	crema.rotation.x = Math.PI / 2;
	crema.position.y = 0.0798;
	g.add(crema);
	const handleCurve = new THREE.CubicBezierCurve3(
		new THREE.Vector3(0.042, 0.074, 0),
		new THREE.Vector3(0.096, 0.08, 0),
		new THREE.Vector3(0.092, 0.022, 0),
		new THREE.Vector3(0.036, 0.028, 0)
	);
	const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 14, 0.0072, 6, false), cupMat);
	handle.castShadow = true;
	g.add(handle);
	const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.0452, 0.0044, 6, 18), mat('#5e6ad2', 0.5));
	stripe.position.set(0, 0.062, 0.004);
	stripe.rotation.x = Math.PI / 2;
	g.add(stripe);
	return g;
}

function buildRuler(): THREE.Group {
	const g = new THREE.Group();
	addMesh(g, extrudedSlabGeometry(0.3, 0.05, 0.014, 0.01, 0.003), mat('#f2d27a', 0.62), 0, 0.008, 0);
	const ticks: MergePart[] = [];
	for (let i = 0; i < 12; i++) {
		const len = i % 4 === 0 ? 0.032 : 0.02;
		ticks.push({
			geo: new THREE.BoxGeometry(0.003, 0.004, len),
			pos: [-0.132 + i * 0.024, 0.0165, -0.01 + len / 2]
		});
	}
	addMerged(g, ticks, mat('#6b4d2e', 0.7));
	return g;
}

function buildBooks(): THREE.Group {
	const g = new THREE.Group();
	const colors = ['#c86a5a', '#5e80b8', '#6fa37a'];
	colors.forEach((color, i) => {
		const book = new THREE.Group();
		const w = 0.26 - i * 0.018;
		const d = 0.19 - i * 0.008;
		const th = 0.05;
		const baseY = 0.002 + i * 0.053;
		const cover = mat(color, 0.82);
		const pages = mat('#f4ead4', 0.92);
		const pageLine = mat('#d8c8aa', 0.95);
		addBox(book, w, 0.006, d, cover, 0, baseY + 0.003, 0, 0.002);
		addBox(book, w, 0.006, d, cover, 0, baseY + th - 0.003, 0, 0.002);
		addBox(book, 0.008, th, d, cover, -w / 2 + 0.004, baseY + th / 2, 0, 0.002);
		addBox(book, w - 0.018, th - 0.012, d - 0.012, pages, 0.004, baseY + th / 2, 0, 0.0015);
		// тонкі смужки-сторінки на зрізі
		for (let line = 0; line < 3; line++) {
			addSimpleBox(
				book,
				w - 0.02,
				0.0012,
				0.002,
				pageLine,
				0.004,
				baseY + 0.017 + line * 0.008,
				d / 2 - 0.005
			);
		}
		if (i === 2) {
			addSimpleBox(book, 0.014, 0.0016, 0.07, mat('#e9b84c', 0.8), 0.035, baseY + th + 0.001, d / 2 - 0.026);
		}
		book.position.x = (i - 1) * 0.005;
		book.rotation.y = (i - 1) * 0.14;
		g.add(book);
	});
	return g;
}

function shapeFromSvgPath(path: string, s: number, baseY: number): THREE.Shape {
	const tokens = path.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [];
	let shape: THREE.Shape | null = null;
	let cmd = '';
	let i = 0;
	const mx = (x: number) => (x - 55) * s;
	const my = (y: number) => (110 - y) * s + baseY;
	while (i < tokens.length) {
		const token = tokens[i];
		if (/[a-zA-Z]/.test(token)) {
			cmd = token;
			i++;
			if (cmd === 'Z' || cmd === 'z') {
				shape?.closePath();
				continue;
			}
		}
		if (cmd === 'M') {
			const x = Number(tokens[i++]);
			const y = Number(tokens[i++]);
			shape = new THREE.Shape();
			shape.moveTo(mx(x), my(y));
			cmd = 'L';
		} else if (cmd === 'L') {
			const x = Number(tokens[i++]);
			const y = Number(tokens[i++]);
			shape?.lineTo(mx(x), my(y));
		} else if (cmd === 'C') {
			const x1 = Number(tokens[i++]);
			const y1 = Number(tokens[i++]);
			const x2 = Number(tokens[i++]);
			const y2 = Number(tokens[i++]);
			const x = Number(tokens[i++]);
			const y = Number(tokens[i++]);
			shape?.bezierCurveTo(mx(x1), my(y1), mx(x2), my(y2), mx(x), my(y));
		} else {
			throw new Error('Unsupported SVG path command: ' + cmd);
		}
	}
	if (!shape) throw new Error('Empty SVG path');
	return shape;
}

function buildLogoPython(): THREE.Group {
	const g = new THREE.Group();
	const s = 0.00205;
	const baseY = 0.032;
	const depth = 0.022;
	const blue = mat('#4b8bbe', 0.58);
	const yellow = mat('#ffd43b', 0.58);
	const bluePath =
		'M54.918 0 C24.94 0 26.36 12.98 26.36 12.98 L26.41 26.35 L55.08 26.35 L55.08 31.6 L15.24 31.6 C15.24 31.6 0 30.1 0 55.11 C0 80.12 13.29 79.25 13.29 79.25 L21.25 79.25 L21.25 65.5 C21.25 65.5 20.81 52.11 34.49 52.11 L63.28 52.11 C63.28 52.11 76.16 51.9 76.16 39.27 L76.16 15.3 C76.16 15.3 77.48 0 54.918 0 Z';
	const yellowPath =
		'M55.082 110 C85.06 110 83.64 97.02 83.64 97.02 L83.59 83.65 L54.92 83.65 L54.92 78.4 L94.76 78.4 C94.76 78.4 110 79.9 110 54.89 C110 29.88 96.71 30.75 96.71 30.75 L88.75 30.75 L88.75 44.5 C88.75 44.5 89.19 57.89 75.51 57.89 L46.72 57.89 C46.72 57.89 33.84 58.1 33.84 70.73 L33.84 94.7 C33.84 94.7 32.52 110 55.082 110 Z';
	const extrudeOpts = { depth, bevelEnabled: true, bevelSize: 0.0035, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 3 };
	const blueGeo = new THREE.ExtrudeGeometry(shapeFromSvgPath(bluePath, s, baseY), extrudeOpts);
	blueGeo.translate(0, 0, -depth / 2);
	const blueMesh = new THREE.Mesh(blueGeo, blue);
	blueMesh.castShadow = true;
	blueMesh.receiveShadow = true;
	g.add(blueMesh);
	const yellowGeo = new THREE.ExtrudeGeometry(shapeFromSvgPath(yellowPath, s, baseY), extrudeOpts);
	yellowGeo.translate(0, 0, -depth / 2);
	const yellowMesh = new THREE.Mesh(yellowGeo, yellow);
	yellowMesh.castShadow = true;
	yellowMesh.receiveShadow = true;
	g.add(yellowMesh);
	const eyeMat = mat('#ffffff', 0.5);
	const eyeGeo = new THREE.CircleGeometry(5.3 * s, 12);
	const blueEye = new THREE.Mesh(eyeGeo, eyeMat);
	blueEye.position.set((42.9 - 55) * s, (110 - 15.6) * s + baseY, depth / 2 + 0.004);
	g.add(blueEye);
	const yellowEye = new THREE.Mesh(eyeGeo, eyeMat);
	yellowEye.position.set((67.1 - 55) * s, (110 - 94.4) * s + baseY, depth / 2 + 0.004);
	g.add(yellowEye);
	addCyl(g, 0.135, 0.145, 0.022, mat('#f6f1e7', 0.7), 0, 0.011, 0, 20);
	return g;
}

function buildHeadphones(): THREE.Group {
	const g = new THREE.Group();
	const body = mat('#39404d', 0.55);
	const pad = mat('#6b7384', 0.85);
	const arc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 20, Math.PI), body);
	arc.position.set(0, 0.02, 0);
	arc.castShadow = true;
	g.add(arc);
	const cups: MergePart[] = [];
	const cushions: MergePart[] = [];
	for (const side of [-1, 1]) {
		cups.push({
			geo: new RoundedBoxGeometry(0.09, 0.14, 0.06, 1, 0.045),
			pos: [side * 0.12, -0.035, 0],
			rot: [0, 0, side * -0.15]
		});
		cushions.push({
			geo: new RoundedBoxGeometry(0.07, 0.11, 0.025, 1, 0.03),
			pos: [side * 0.12, -0.035, 0.035],
			rot: [0, 0, side * -0.15]
		});
	}
	addMerged(g, cups, body);
	addMerged(g, cushions, pad);
	addSimpleBox(g, 0.04, 0.04, 0.01, mat('#e6e2d8', 0.6), 0, 0.15, 0.01);
	return g;
}

function buildStarGeometry(outer = 0.09, inner = 0.042): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	for (let i = 0; i < 10; i++) {
		const r = i % 2 === 0 ? outer : inner;
		const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
		const x = Math.cos(a) * r;
		const y = Math.sin(a) * r;
		if (i === 0) shape.moveTo(x, y);
		else shape.lineTo(x, y);
	}
	shape.closePath();
	const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
	geo.center();
	return geo;
}

function buildTrophyStar(): THREE.Group {
	const g = new THREE.Group();
	addCyl(g, 0.075, 0.085, 0.035, mat('#e7d9ad', 0.5, 0.2), 0, 0.018, 0, 24);
	addCyl(g, 0.018, 0.024, 0.06, mat('#d9b95c', 0.4, 0.35), 0, 0.065, 0, 16);
	const star = new THREE.Mesh(buildStarGeometry(0.085, 0.04), mat('#f2c14a', 0.35, 0.5));
	star.position.set(0, 0.17, 0);
	star.castShadow = true;
	g.add(star);
	return g;
}

function shadedColor(color: string, factor: number): string {
	const c = new THREE.Color(color).multiplyScalar(factor);
	return '#' + c.getHexString();
}

function buildCup(color: string, scale = 1): THREE.Group {
	const g = new THREE.Group();
	const metal = mat(color, 0.3, 0.42);
	metal.side = THREE.DoubleSide;
	const metalDark = mat(shadedColor(color, 0.68), 0.38, 0.38);
	const plinth = mat('#2d2824', 0.72, 0.05);
	const cream = mat('#f7efdf', 0.55, 0.06);
	addBox(g, 0.22, 0.056, 0.17, plinth, 0, 0.028, 0, 0.012);
	addBox(g, 0.19, 0.018, 0.145, metalDark, 0, 0.065, 0, 0.008);
	addBox(g, 0.194, 0.048, 0.005, metalDark, 0, 0.03, 0.086, 0.008);
	addBox(g, 0.182, 0.038, 0.004, cream, 0, 0.03, 0.089, 0.006);

	const points: THREE.Vector2[] = [];
	points.push(new THREE.Vector2(0.0001, 0.074));
	points.push(new THREE.Vector2(0.038, 0.074));
	points.push(new THREE.Vector2(0.034, 0.082));
	points.push(new THREE.Vector2(0.022, 0.094));
	points.push(new THREE.Vector2(0.021, 0.112));
	const steps = 8;
	const outerR = (t: number) => 0.03 + 0.075 * Math.pow(Math.sin((t * Math.PI) / 2), 0.85);
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		points.push(new THREE.Vector2(outerR(t), 0.118 + t * 0.15));
	}
	points.push(new THREE.Vector2(0.103, 0.272));
	points.push(new THREE.Vector2(0.096, 0.272));
	for (let i = steps; i >= 1; i--) {
		const t = i / steps;
		const r = Math.max(0.021, outerR(t) - 0.0065);
		points.push(new THREE.Vector2(r, 0.118 + t * 0.15));
	}
	points.push(new THREE.Vector2(0.0001, 0.119));
	const latheGeo = new THREE.LatheGeometry(points, 18);
	latheGeo.computeVertexNormals();
	const bowl = new THREE.Mesh(latheGeo, metal);
	bowl.castShadow = true;
	bowl.receiveShadow = true;
	g.add(bowl);

	for (const side of [-1, 1]) {
		const curve = new THREE.CubicBezierCurve3(
			new THREE.Vector3(side * 0.088, 0.236, 0),
			new THREE.Vector3(side * 0.158, 0.252, 0),
			new THREE.Vector3(side * 0.165, 0.168, 0),
			new THREE.Vector3(side * 0.055, 0.156, 0)
		);
		const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0088, 6, false), metal);
		handle.castShadow = true;
		handle.receiveShadow = true;
		g.add(handle);
		addSphere(g, 0.011, metal, side * 0.088, 0.236, 0, 1, 1, 1, 6, 4);
		addSphere(g, 0.01, metal, side * 0.058, 0.157, 0, 1, 1, 1, 6, 4);
	}

	const medalY = 0.205;
	const tMedal = (medalY - 0.118) / 0.15;
	const slope =
		(outerR(Math.min(1, tMedal + 0.01)) - outerR(Math.max(0, tMedal - 0.01))) /
		((Math.min(1, tMedal + 0.01) - Math.max(0, tMedal - 0.01)) * 0.15);
	const medalTilt = Math.atan(slope);
	const medalNormal = new THREE.Vector3(0, -Math.sin(medalTilt), Math.cos(medalTilt));
	const medalSurface = new THREE.Vector3(0, medalY, outerR(tMedal));
	const medalBack = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.007, 18), metalDark);
	medalBack.rotation.x = Math.PI / 2 + medalTilt;
	medalBack.position.copy(medalSurface).addScaledVector(medalNormal, 0.0015);
	medalBack.castShadow = true;
	g.add(medalBack);
	const medalCream = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.0075, 18), cream);
	medalCream.rotation.x = Math.PI / 2 + medalTilt;
	medalCream.position.copy(medalSurface).addScaledVector(medalNormal, 0.004);
	g.add(medalCream);

	const logoAnchor = new THREE.Object3D();
	logoAnchor.name = 'logo_anchor';
	logoAnchor.position.copy(medalSurface).addScaledVector(medalNormal, 0.0085);
	logoAnchor.rotation.x = medalTilt;
	logoAnchor.scale.set(0.082, 0.082, 1);
	g.add(logoAnchor);

	const plaqueAnchor = new THREE.Object3D();
	plaqueAnchor.name = 'plaque_anchor';
	plaqueAnchor.position.set(0, 0.03, 0.0918);
	plaqueAnchor.scale.set(0.17, 0.0304, 1);
	g.add(plaqueAnchor);

	g.scale.setScalar(scale);
	return g;
}

function buildNightstand(): THREE.Group {
	const g = new THREE.Group();
	const wood = mat('#c89a6f', 0.76);
	const woodLight = mat('#d9ad80', 0.74);
	const woodInner = mat('#b7875e', 0.84);
	const dark = mat('#9d6f49', 0.8);
	const gold = mat('#f0c36b', 0.35, 0.3);
	const W = 0.52;
	const H = 0.4;
	const D = 0.42;
	const bottomY = 0.05;
	const sideT = 0.026;
	const panelT = 0.022;
	const bodyD = D - 0.03;
	const innerW = W - sideT * 2;
	const bodyParts: MergePart[] = [
		{
			geo: new RoundedBoxGeometry(sideT, H, bodyD, 1, 0.008),
			pos: [-W / 2 + sideT / 2, bottomY + H / 2, 0]
		},
		{
			geo: new RoundedBoxGeometry(sideT, H, bodyD, 1, 0.008),
			pos: [W / 2 - sideT / 2, bottomY + H / 2, 0]
		},
		{
			geo: new RoundedBoxGeometry(innerW, panelT, bodyD, 1, 0.006),
			pos: [0, bottomY + panelT / 2, 0]
		},
		{
			geo: new RoundedBoxGeometry(innerW, panelT, bodyD, 1, 0.006),
			pos: [0, bottomY + H - panelT / 2, 0]
		},
		{
			geo: new RoundedBoxGeometry(innerW, H - panelT * 2, 0.02, 1, 0.004),
			pos: [0, bottomY + H / 2, -bodyD / 2 + 0.012]
		},
		{
			geo: new RoundedBoxGeometry(innerW, 0.018, bodyD - 0.03, 1, 0.003),
			pos: [0, bottomY + H / 2, -0.01]
		}
	];
	addMerged(g, bodyParts, wood);
	addMesh(g, extrudedSlabGeometry(W + 0.06, D + 0.06, 0.045, 0.04, 0.008), woodLight, 0, 0.475, 0);
	addMerged(
		g,
		[
			[-0.2, -0.16],
			[0.2, -0.16],
			[-0.2, 0.16],
			[0.2, 0.16]
		].map(([x, z]) => ({
			geo: new THREE.CylinderGeometry(0.022, 0.028, 0.08, 8),
			pos: [x, 0.04, z]
		})),
		dark
	);

	const drawerCenters = [0.345, 0.155];
	const drawerNames = ['drawer_top', 'drawer_bottom'];
	drawerCenters.forEach((yc, index) => {
		const drawer = new THREE.Group();
		drawer.name = drawerNames[index];
		drawer.position.set(0, yc, 0);
		drawer.userData.interact = 'drawer';
		drawer.userData.openOffset = 0.17;
		drawer.userData.openAxis = 'z';
		addBox(drawer, 0.48, 0.164, 0.028, woodLight, 0, 0, 0.204, 0.013);
		const boxParts: MergePart[] = [
			{ geo: new THREE.BoxGeometry(0.43, 0.012, 0.33), pos: [0, -0.068, 0.02] },
			{ geo: new THREE.BoxGeometry(0.012, 0.12, 0.33), pos: [-0.209, -0.012, 0.02] },
			{ geo: new THREE.BoxGeometry(0.012, 0.12, 0.33), pos: [0.209, -0.012, 0.02] },
			{ geo: new THREE.BoxGeometry(0.43, 0.12, 0.012), pos: [0, -0.012, -0.14] }
		];
		addMerged(drawer, boxParts, woodInner);
		addSphere(drawer, 0.021, gold, 0, 0, 0.232, 1, 1, 0.62, 8, 6);
		g.add(drawer);
	});
	return g;
}

function buildSmallTable(): THREE.Group {
	const g = new THREE.Group();
	const wood = mat('#d6a878', 0.72);
	const dark = mat('#a27049', 0.78);
	addMesh(g, extrudedSlabGeometry(0.78, 0.5, 0.05, 0.06, 0.01), wood, 0, 0.39, 0);
	const legs: MergePart[] = [];
	for (const [x, z] of [[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]] as const) {
		legs.push({
			geo: new THREE.CylinderGeometry(0.026, 0.032, 0.37, 12),
			pos: [x, 0.185, z]
		});
	}
	addMerged(g, legs, dark);
	return g;
}

function buildShelf(): THREE.Group {
	const g = new THREE.Group();
	const wood = mat('#c99a6d', 0.75);
	const W = 0.88;
	const H = 1.32;
	const D = 0.32;
	const shape = roundedRectShape(W, H, 0.03);
	const cy = H / 2;
	const holes: Array<[number, number]> = [
		[0.05, 0.385],
		[0.42, 0.705],
		[0.74, 1.035],
		[1.07, 1.27]
	];
	for (const [y1, y2] of holes) {
		shape.holes.push(roundedRectPath(W - 0.1, y2 - y1, 0.012, 0, (y1 + y2) / 2 - cy));
	}
	addMesh(g, extrudedProfileGeometry(shape, D, 0.012), wood, 0, cy, 0);
	addSimpleBox(g, W - 0.06, H - 0.08, 0.02, mat('#d8c3a8', 0.9), 0, cy, -D / 2 + 0.025);
	return g;
}

function buildTrophyStand(): THREE.Group {
	const g = new THREE.Group();
	const wood = mat('#b98557', 0.72);
	const gold = mat('#e2bd62', 0.35, 0.45);
	const profile = new THREE.Shape();
	const pts: Array<[number, number]> = [
		[-0.24, 0],
		[0.24, 0],
		[0.24, 0.11],
		[0.19, 0.11],
		[0.19, 0.2],
		[0.24, 0.2],
		[0.24, 0.27],
		[0.1, 0.27],
		[0.1, 0.345],
		[0.22, 0.345],
		[0.22, 0.403],
		[-0.22, 0.403],
		[-0.22, 0.345],
		[-0.1, 0.345],
		[-0.1, 0.27],
		[-0.24, 0.27],
		[-0.24, 0.2],
		[-0.19, 0.2],
		[-0.19, 0.11],
		[-0.24, 0.11]
	];
	pts.forEach(([x, y], i) => {
		if (i === 0) profile.moveTo(x, y);
		else profile.lineTo(x, y);
	});
	profile.closePath();
	addMesh(g, extrudedProfileGeometry(profile, 0.36, 0.012), wood);
	addSimpleBox(g, 0.16, 0.045, 0.014, gold, 0, 0.235, 0.184);
	const mini = buildCup('#d9b455', 0.55);
	mini.position.set(-0.12, 0.415, 0);
	g.add(mini);
	return g;
}

function buildFloorLamp(): THREE.Group {
	const g = new THREE.Group();
	const metal = mat('#4b4d58', 0.5, 0.35);
	addCyl(g, 0.14, 0.16, 0.025, metal, 0, 0.0125, 0, 14);
	addCyl(g, 0.016, 0.018, 1.15, metal, 0, 0.6, 0, 8);
	const shadeMat = mat('#f2d8a7', 0.86, 0, '#ffdca0', 0.45);
	const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.25, 16, 1, true), shadeMat);
	shade.position.set(0, 1.24, 0);
	shade.castShadow = true;
	shade.material.side = THREE.DoubleSide;
	g.add(shade);
	addSphere(g, 0.06, mat('#fff1cc', 0.4, 0, '#ffe6a8', 0.9), 0, 1.2, 0, 1, 1, 1, 10, 6);
	return g;
}

function buildRugRound(): THREE.Group {
	const g = new THREE.Group();
	addCyl(g, 0.64, 0.64, 0.018, mat('#8fbfb0', 0.95), 0, 0.009, 0, 24);
	const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 6, 24), mat('#f0e2c6', 0.95));
	ring.rotation.x = Math.PI / 2;
	ring.position.y = 0.02;
	ring.receiveShadow = true;
	g.add(ring);
	return g;
}

function roundedTrianglePoints(halfW: number, topY: number, bottomY: number, radius: number): Array<[number, number]> {
	const corners: Array<[number, number]> = [
		[0, topY],
		[-halfW, bottomY],
		[halfW, bottomY]
	];
	const points: Array<[number, number]> = [];
	const n = corners.length;
	for (let i = 0; i < n; i++) {
		const prev = corners[(i - 1 + n) % n];
		const cur = corners[i];
		const next = corners[(i + 1) % n];
		const vPrev = new THREE.Vector2(prev[0] - cur[0], prev[1] - cur[1]);
		const vNext = new THREE.Vector2(next[0] - cur[0], next[1] - cur[1]);
		const lenPrev = vPrev.length();
		const lenNext = vNext.length();
		const d = Math.min(radius, lenPrev * 0.35, lenNext * 0.35);
		vPrev.multiplyScalar(d / lenPrev);
		vNext.multiplyScalar(d / lenNext);
		const a = new THREE.Vector2(cur[0] + vPrev.x, cur[1] + vPrev.y);
		const b = new THREE.Vector2(cur[0] + vNext.x, cur[1] + vNext.y);
		const c = new THREE.Vector2(cur[0], cur[1]);
		for (let step = 0; step <= 4; step++) {
			const t = step / 4;
			const mt = 1 - t;
			const x = mt * mt * a.x + 2 * mt * t * c.x + t * t * b.x;
			const y = mt * mt * a.y + 2 * mt * t * c.y + t * t * b.y;
			points.push([x, y]);
		}
	}
	return points;
}

function buildPumpkin(): THREE.Group {
	const g = new THREE.Group();
	const orange = mat('#df7b2f', 0.8);
	const RX = 0.108;
	const RY = 0.089;
	const CY = 0.089;
	const RIB_COUNT = 8;
	const RIB_AMP = 0.062;

	const surfacePoint = (phi: number, y: number, lift = 0): THREE.Vector3 => {
		const t = Math.max(-1, Math.min(1, (y - CY) / RY));
		const sinTheta = Math.sqrt(Math.max(0, 1 - t * t));
		const rib = 1 + RIB_AMP * Math.cos(phi * RIB_COUNT) * Math.pow(sinTheta, 0.7);
		const r = RX * sinTheta * rib;
		return new THREE.Vector3((r + lift) * Math.sin(phi), y, (r + lift) * Math.cos(phi));
	};

	// Низькополігональний ребристий гарбуз: 32 сегменти навколо, 14 по висоті.
	const bodyGeo = new THREE.SphereGeometry(1, 32, 14);
	const pos = bodyGeo.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const sx = pos.getX(i);
		const sy = pos.getY(i);
		const sz = pos.getZ(i);
		const sinTheta = Math.sqrt(Math.max(0, sx * sx + sz * sz));
		const phi = Math.atan2(sx, sz);
		const rib = 1 + RIB_AMP * Math.cos(phi * RIB_COUNT) * Math.pow(sinTheta, 0.7);
		const r = RX * sinTheta * rib;
		pos.setXYZ(i, r * Math.sin(phi), CY + RY * sy, r * Math.cos(phi));
	}
	bodyGeo.computeVertexNormals();
	const body = new THREE.Mesh(bodyGeo, orange);
	body.castShadow = true;
	body.receiveShadow = true;
	g.add(body);

	const stem = addCyl(g, 0.009, 0.014, 0.058, mat('#5f7f45', 0.85), 0.004, 0.198, 0, 8);
	stem.rotation.z = -0.22;
	const leafShape = new THREE.Shape();
	leafShape.moveTo(-0.026, 0);
	leafShape.quadraticCurveTo(-0.008, 0.017, 0.026, 0);
	leafShape.quadraticCurveTo(-0.008, -0.017, -0.026, 0);
	const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.003, bevelEnabled: false, curveSegments: 4 });
	leafGeo.translate(0, 0, -0.0015);
	const leaf = new THREE.Mesh(leafGeo, mat('#6b9a4f', 0.82));
	leaf.position.set(-0.038, 0.184, 0.012);
	leaf.rotation.set(-0.5, 0.25, 0.5);
	leaf.castShadow = true;
	g.add(leaf);

	const faceMat = mat('#3b2416', 0.85);
	faceMat.polygonOffset = true;
	faceMat.polygonOffsetFactor = -2;
	faceMat.polygonOffsetUnits = -2;
	const LIFT = 0.0022;

	// Очі: заокруглені трикутники, накладені на кривизну гарбуза.
	const eyePts = roundedTrianglePoints(0.015, 0.016, -0.012, 0.0035);
	for (const side of [-1, 1]) {
		const eyePhi = side * 0.29;
		const eyeY = 0.118;
		const verts: number[] = [];
		const center = surfacePoint(eyePhi, eyeY, LIFT);
		verts.push(center.x, center.y, center.z);
		for (const [u, v] of eyePts) {
			const phi = eyePhi + u / 0.101;
			const p = surfacePoint(phi, eyeY + v, LIFT);
			verts.push(p.x, p.y, p.z);
		}
		const indices: number[] = [];
		for (let i = 0; i < eyePts.length; i++) {
			const next = (i + 1) % eyePts.length;
			indices.push(0, 1 + i, 1 + next);
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
		geo.setIndex(indices);
		geo.computeVertexNormals();
		g.add(new THREE.Mesh(geo, faceMat));
	}

	// Усмішка: стрічка, що повторює округлу поверхню гарбуза.
	const smileSegments = 24;
	const spread = 0.43;
	const yCorner = 0.096;
	const depth = 0.027;
	const maxHalf = 0.0092;
	const smileVerts: number[] = [];
	const smileIndices: number[] = [];
	for (let i = 0; i <= smileSegments; i++) {
		const s = -1 + (2 * i) / smileSegments;
		const phi = s * spread;
		const yCenter = yCorner - depth * (1 - s * s);
		const half = maxHalf * Math.pow(Math.max(0, 1 - s * s), 0.45);
		const top = surfacePoint(phi, yCenter + half, LIFT);
		const bottom = surfacePoint(phi, yCenter - half, LIFT);
		smileVerts.push(top.x, top.y, top.z, bottom.x, bottom.y, bottom.z);
		if (i < smileSegments) {
			const a = i * 2;
			const b = a + 1;
			const c = a + 2;
			const d = a + 3;
			smileIndices.push(a, b, d, a, d, c);
		}
	}
	const smileGeo = new THREE.BufferGeometry();
	smileGeo.setAttribute('position', new THREE.Float32BufferAttribute(smileVerts, 3));
	smileGeo.setIndex(smileIndices);
	smileGeo.computeVertexNormals();
	g.add(new THREE.Mesh(smileGeo, faceMat));

	return g;
}

function buildRubberDuck(): THREE.Group {
	const g = new THREE.Group();
	const yellow = mat('#f4cf4a', 0.62);
	const yellowDark = mat('#e7bd38', 0.7);
	addSphere(g, 0.085, yellow, 0, 0.075, 0, 1.15, 0.9, 1, 16, 10);
	addSphere(g, 0.055, yellow, 0.045, 0.16, 0, 1, 1, 1, 12, 8);
	const beak = addBox(g, 0.05, 0.022, 0.035, mat('#e8863d', 0.7), 0.1, 0.155, 0, 0.01);
	beak.rotation.z = -0.08;
	const eyeMat = mat('#1e1e24', 0.4);
	for (const side of [-1, 1]) {
		addSphere(g, 0.008, eyeMat, 0.065, 0.178, side * 0.045, 1, 1, 1, 6, 4);
		addSphere(g, 0.04, yellowDark, -0.005, 0.085, side * 0.078, 1.25, 0.62, 0.32, 8, 6);
	}
	return g;
}

let assetModelFactory: ((itemId: string) => THREE.Group | null) | null = null;

export function setAssetModelFactory(factory: ((itemId: string) => THREE.Group | null) | null): void {
	assetModelFactory = factory;
}

export function createItemModel(itemId: string, trophyContent?: TrophyContent | null): THREE.Group | null {
	const def = itemById(itemId);
	const finish = (model: THREE.Group): THREE.Group => {
		model.userData.itemId = itemId;
		prepareItemInteractions(model);
		attachTrophyContent(model, trophyContent ?? null);
		return model;
	};
	if (assetModelFactory) {
		const fromAssets = assetModelFactory(itemId);
		if (fromAssets) return finish(fromAssets);
	}
	let g: THREE.Group;
	switch (itemId) {
		case 'mug-python':
			g = buildMug();
			break;
		case 'ruler':
			g = buildRuler();
			break;
		case 'poster-python':
			g = buildPoster('python');
			break;
		case 'poster-zen':
			g = buildPoster('zen');
			break;
		case 'books':
			g = buildBooks();
			break;
		case 'logo-python':
			g = buildLogoPython();
			break;
		case 'headphones':
			g = buildHeadphones();
			break;
		case 'trophy-star':
			g = buildTrophyStar();
			break;
		case 'trophy-silver':
			g = buildCup('#cfd5de', 1);
			break;
		case 'golden-cup-python':
			g = buildCup('#f2c14a', 1.35);
			break;
		case 'nightstand':
			g = buildNightstand();
			break;
		case 'small-table':
			g = buildSmallTable();
			break;
		case 'shelf':
			g = buildShelf();
			break;
		case 'trophy-stand':
			g = buildTrophyStand();
			break;
		case 'floor-lamp':
			g = buildFloorLamp();
			break;
		case 'rug-round':
			g = buildRugRound();
			break;
		case 'pumpkin':
			g = buildPumpkin();
			break;
		case 'rubber-duck':
			g = buildRubberDuck();
			break;
		case 'holiday-star': {
			g = new THREE.Group();
			const star = new THREE.Mesh(buildStarGeometry(0.12, 0.052), mat('#f2c14a', 0.35, 0.4, '#f2c14a', 0.35));
			star.castShadow = true;
			g.add(star);
			break;
		}
		case 'keyboard-key': {
			g = new THREE.Group();
			addBox(g, 0.14, 0.05, 0.14, mat('#e7e2d8', 0.6), 0, 0.025, 0, 0.022);
			addBox(g, 0.08, 0.018, 0.03, mat('#5e6ad2', 0.5), 0, 0.052, 0, 0.01);
			break;
		}
		default: {
			if (!def) return null;
			g = new THREE.Group();
			addBox(g, 0.18, 0.18, 0.18, mat('#8d95a5', 0.8), 0, 0.09, 0, 0.035);
			break;
		}
	}
	return finish(g);
}

export function disposeItemModel(group: THREE.Object3D): void {
	group.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (mesh.userData.isOutline) return;
		if (mesh.geometry) mesh.geometry.dispose();
		const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
		if (Array.isArray(material)) {
			material.forEach((m) => {
				const map = (m as THREE.MeshBasicMaterial).map;
				map?.dispose();
				m.dispose();
			});
		} else if (material) {
			const map = (material as THREE.MeshBasicMaterial).map;
			map?.dispose();
			material.dispose();
		}
	});
}
