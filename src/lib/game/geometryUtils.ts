import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type MergePart = {
	geo: THREE.BufferGeometry;
	pos?: [number, number, number];
	rot?: [number, number, number];
	scale?: [number, number, number];
};

export function mergeParts(parts: MergePart[]): THREE.BufferGeometry {
	const list = parts.map(({ geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] }) => {
		const g = geo.clone();
		const matrix = new THREE.Matrix4().compose(
			new THREE.Vector3(...pos),
			new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
			new THREE.Vector3(...scale)
		);
		g.applyMatrix4(matrix);
		return g;
	});
	const merged = mergeGeometries(list, false);
	list.forEach((g) => g.dispose());
	parts.forEach((p) => p.geo.dispose());
	if (!merged) throw new Error('Не вдалося об’єднати геометрію');
	return merged;
}

export function addMesh(
	parent: THREE.Object3D,
	geometry: THREE.BufferGeometry,
	material: THREE.Material,
	x = 0,
	y = 0,
	z = 0
): THREE.Mesh {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.set(x, y, z);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);
	return mesh;
}

export function addMerged(parent: THREE.Object3D, parts: MergePart[], material: THREE.Material): THREE.Mesh {
	return addMesh(parent, mergeParts(parts), material);
}

/** Об’єднує багато копій однієї геометрії за списком матриць (листя, гілки тощо) в один меш. */
export function mergeInstances(geometry: THREE.BufferGeometry, transforms: THREE.Matrix4[]): THREE.BufferGeometry {
	const list = transforms.map((matrix) => {
		const copy = geometry.clone();
		copy.applyMatrix4(matrix);
		return copy;
	});
	const merged = mergeGeometries(list, false);
	list.forEach((g) => g.dispose());
	if (!merged) throw new Error('Не вдалося об’єднати інстанси геометрії');
	return merged;
}

export function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
	const rr = Math.min(r, w / 2, h / 2);
	const x = -w / 2;
	const y = -h / 2;
	const s = new THREE.Shape();
	s.moveTo(x + rr, y);
	s.lineTo(x + w - rr, y);
	s.quadraticCurveTo(x + w, y, x + w, y + rr);
	s.lineTo(x + w, y + h - rr);
	s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
	s.lineTo(x + rr, y + h);
	s.quadraticCurveTo(x, y + h, x, y + h - rr);
	s.lineTo(x, y + rr);
	s.quadraticCurveTo(x, y, x + rr, y);
	return s;
}

export function roundedRectPath(w: number, h: number, r: number, cx = 0, cy = 0): THREE.Path {
	const rr = Math.min(r, w / 2, h / 2);
	const x = cx - w / 2;
	const y = cy - h / 2;
	const p = new THREE.Path();
	p.moveTo(x + rr, y);
	p.lineTo(x + w - rr, y);
	p.quadraticCurveTo(x + w, y, x + w, y + rr);
	p.lineTo(x + w, y + h - rr);
	p.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
	p.lineTo(x + rr, y + h);
	p.quadraticCurveTo(x, y + h, x, y + h - rr);
	p.lineTo(x, y + rr);
	p.quadraticCurveTo(x, y, x + rr, y);
	return p;
}

/** Горизонтальна плита зі скругленими кутами й м’яким скосом (один ExtrudeGeometry). */
export function extrudedSlabGeometry(w: number, d: number, h: number, cornerR: number, bevel = 0.008): THREE.BufferGeometry {
	const totalBevel = Math.min(bevel, h / 2.5);
	const body = Math.max(0.001, h - totalBevel * 2);
	const shape = roundedRectShape(
		Math.max(0.002, w - totalBevel * 2),
		Math.max(0.002, d - totalBevel * 2),
		Math.max(0.001, cornerR - totalBevel)
	);
	const geo = new THREE.ExtrudeGeometry(shape, {
		depth: body,
		bevelEnabled: totalBevel > 0,
		bevelSize: totalBevel,
		bevelThickness: totalBevel,
		bevelSegments: 1,
		curveSegments: 4
	});
	geo.rotateX(-Math.PI / 2);
	geo.translate(0, -body / 2, 0);
	return geo;
}

/** Вертикальний профіль, екструдований по Z і відцентрований. */
export function extrudedProfileGeometry(shape: THREE.Shape, depth: number, bevel = 0.01): THREE.BufferGeometry {
	const totalBevel = Math.min(bevel, depth / 2.5);
	const body = Math.max(0.002, depth - totalBevel * 2);
	const geo = new THREE.ExtrudeGeometry(shape, {
		depth: body,
		bevelEnabled: totalBevel > 0,
		bevelSize: totalBevel,
		bevelThickness: totalBevel,
		bevelSegments: 1,
		curveSegments: 4
	});
	geo.translate(0, 0, -body / 2);
	return geo;
}
