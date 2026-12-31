import * as THREE from 'three';
import { addMesh, mergeInstances } from './geometryUtils';
import type { PlantMood, PlantView } from './model';

export type PlantTreeModelHandle = {
	group: THREE.Group;
	foliage: THREE.Group;
	update: (view: PlantView | null) => void;
	dispose: () => void;
};

/** Горщик + лимонне деревце: окрема модель для кімнати й тестової сцени. */
export function createPlantTreeModel(): PlantTreeModelHandle {
	const group = new THREE.Group();
	group.name = 'plant-tree-model';
	const foliage = new THREE.Group();
	group.add(foliage);
	const potMat = new THREE.MeshStandardMaterial({ color: '#d98d6a', roughness: 0.84, metalness: 0 });
	const potRimMat = new THREE.MeshStandardMaterial({ color: '#e8a381', roughness: 0.8, metalness: 0 });
	const soilMat = new THREE.MeshStandardMaterial({ color: '#5f4334', roughness: 0.96, metalness: 0 });
	const potProfile = [
		new THREE.Vector2(0, 0),
		new THREE.Vector2(0.058, 0),
		new THREE.Vector2(0.072, 0.018),
		new THREE.Vector2(0.08, 0.125),
		new THREE.Vector2(0.086, 0.15)
	];
	const potBody = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 26), potMat);
	potBody.castShadow = true;
	potBody.receiveShadow = true;
	group.add(potBody);
	const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.011, 8, 28), potRimMat);
	potRim.rotation.x = Math.PI / 2;
	potRim.position.y = 0.15;
	potRim.castShadow = true;
	potRim.receiveShadow = true;
	group.add(potRim);
	const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.014, 22), soilMat);
	soil.position.y = 0.152;
	soil.receiveShadow = true;
	group.add(soil);
	const leafGeo = new THREE.ExtrudeGeometry(
		(() => {
			const shape = new THREE.Shape();
			shape.moveTo(0, 0);
			shape.quadraticCurveTo(0.055, 0.045, 0.012, 0.17);
			shape.quadraticCurveTo(-0.045, 0.045, 0, 0);
			return shape;
		})(),
		{
			depth: 0.004,
			bevelEnabled: true,
			bevelSize: 0.0015,
			bevelThickness: 0.0015,
			bevelSegments: 1,
			curveSegments: 4,
			steps: 1
		}
	);
	leafGeo.translate(0, 0, -0.002);
	const greenMats = [
		new THREE.MeshStandardMaterial({ color: '#4f9b71', roughness: 0.78 }),
		new THREE.MeshStandardMaterial({ color: '#6db888', roughness: 0.76 }),
		new THREE.MeshStandardMaterial({ color: '#8ccf9b', roughness: 0.78 })
	];
	const yellowMats = [
		new THREE.MeshStandardMaterial({ color: '#c9b457', roughness: 0.82 }),
		new THREE.MeshStandardMaterial({ color: '#dfcd74', roughness: 0.8 })
	];
	const brownMats = [
		new THREE.MeshStandardMaterial({ color: '#9b7648', roughness: 0.86 }),
		new THREE.MeshStandardMaterial({ color: '#b28a55', roughness: 0.84 })
	];
	const stemMats = {
		healthy: new THREE.MeshStandardMaterial({ color: '#7b5a3b', roughness: 0.86 }),
		yellow: new THREE.MeshStandardMaterial({ color: '#8a7245', roughness: 0.86 }),
		brown: new THREE.MeshStandardMaterial({ color: '#7f6042', roughness: 0.9 })
	};
	const lemonMat = new THREE.MeshStandardMaterial({
		color: '#f3cb3f',
		roughness: 0.52,
		metalness: 0,
		emissive: new THREE.Color('#f3cb3f'),
		emissiveIntensity: 0.1
	});

	const trunkGeo = new THREE.CylinderGeometry(0.72, 1, 1, 9, 1);
	const branchGeo = new THREE.CylinderGeometry(0.55, 1, 1, 7, 1);
	const lemonGeo = new THREE.SphereGeometry(1, 14, 10);
	const sharedPlantGeos = new Set<THREE.BufferGeometry>([leafGeo, trunkGeo, branchGeo, lemonGeo]);
	const upAxis = new THREE.Vector3(0, 1, 0);

	const clearGroup = (group: THREE.Object3D) => {
		for (const child of [...group.children]) {
			group.remove(child);
			child.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (mesh.geometry && !sharedPlantGeos.has(mesh.geometry)) mesh.geometry.dispose();
			});
		}
	};

	/** Пишне лимонне деревце: широка крона, багато гілок і дрібних листків, лимони на 60-й день. */
	const buildPlant = (view: PlantView | null) => {
		clearGroup(foliage);
		const day = Math.max(0, Math.min(60, view?.growthDays ?? 0));
		const mood: PlantMood = view?.mood ?? 'pod';
		if (mood === 'dead') return;
		const tone = mood === 'yellow' ? 'yellow' : mood === 'brown' ? 'brown' : 'healthy';
		const leafMats = tone === 'yellow' ? yellowMats : tone === 'brown' ? brownMats : greenMats;
		const stemMat = stemMats[tone];
		const t = day / 60;
		const baseY = 0.158;
		const leafFactor = tone === 'brown' ? 0.72 : 1;
		const droop = tone === 'brown' ? 0.36 : tone === 'yellow' ? 0.16 : 0;

		const trunkMatrices: THREE.Matrix4[] = [];
		const branchMatrices: THREE.Matrix4[] = [];
		const lemonMatrices: THREE.Matrix4[] = [];
		const leafTransforms: THREE.Matrix4[][] = leafMats.map(() => []);

		const addLimb = (
			sink: THREE.Matrix4[],
			start: THREE.Vector3,
			end: THREE.Vector3,
			radius: number
		) => {
			const direction = end.clone().sub(start);
			const length = direction.length();
			if (length < 0.0005) return;
			const quat = new THREE.Quaternion().setFromUnitVectors(upAxis, direction.clone().normalize());
			const pos = start.clone().addScaledVector(direction, 0.5);
			sink.push(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(radius, length, radius)));
		};

		const addLeaf = (
			position: THREE.Vector3,
			angleY: number,
			size: number,
			matIndex: number,
			leafDroop: number,
			seed: number
		) => {
			const euler = new THREE.Euler(
				0.22 * Math.sin(seed * 2.31),
				angleY,
				-(0.46 + 0.3 * Math.abs(Math.sin(seed * 1.73))) - leafDroop,
				'XYZ'
			);
			const quat = new THREE.Quaternion().setFromEuler(euler);
			const matrix = new THREE.Matrix4().compose(position, quat, new THREE.Vector3(size, size, 1));
			leafTransforms[matIndex % leafMats.length].push(matrix);
		};

		const flushTree = () => {
			if (trunkMatrices.length) addMesh(foliage, mergeInstances(trunkGeo, trunkMatrices), stemMat);
			if (branchMatrices.length) addMesh(foliage, mergeInstances(branchGeo, branchMatrices), stemMat);
			leafMats.forEach((material, index) => {
				if (leafTransforms[index]?.length) {
					addMesh(foliage, mergeInstances(leafGeo, leafTransforms[index]), material);
				}
			});
			if (lemonMatrices.length) addMesh(foliage, mergeInstances(lemonGeo, lemonMatrices), lemonMat);
		};

		if (day <= 0) {
			addLimb(trunkMatrices, new THREE.Vector3(0, baseY, 0), new THREE.Vector3(0.008, baseY + 0.036, 0), 0.008);
			addLeaf(new THREE.Vector3(0.006, baseY + 0.024, 0), 0.4, 0.34, 0, droop, 1);
			addLeaf(new THREE.Vector3(0.002, baseY + 0.03, 0.004), 3.1, 0.31, 1, droop, 2);
			flushTree();
			return;
		}

		const trunkH = 0.045 + 0.42 * Math.pow(t, 0.8);
		const trunkR = 0.016 + 0.038 * Math.pow(t, 0.62);
		const trunkPoint = (f: number) => {
			const clamped = Math.max(0, Math.min(1, f));
			return new THREE.Vector3(
				Math.sin(clamped * 2.1 + 0.4) * 0.028 * t * clamped,
				baseY + trunkH * clamped,
				Math.cos(clamped * 1.8) * 0.015 * t * clamped
			);
		};

		const trunkSegments = 3;
		const trunkPts: THREE.Vector3[] = [];
		for (let i = 0; i <= trunkSegments; i++) trunkPts.push(trunkPoint(i / trunkSegments));
		let radius = trunkR;
		for (let i = 0; i < trunkSegments; i++) {
			addLimb(trunkMatrices, trunkPts[i], trunkPts[i + 1], radius);
			radius *= 0.72;
		}

		const pointOnBranch = (
			start: THREE.Vector3,
			joint: THREE.Vector3,
			end: THREE.Vector3,
			u: number
		) => {
			if (u < 0.55) return start.clone().lerp(joint, u / 0.55);
			return joint.clone().lerp(end, (u - 0.55) / 0.45);
		};

		const branchCount = day < 2 ? 0 : Math.min(13, 1 + Math.floor((day - 2) / 4));
		const branchInfos: Array<{
			attach: THREE.Vector3;
			joint: THREE.Vector3;
			end: THREE.Vector3;
			grow: number;
			az: number;
		}> = [];

		for (let i = 0; i < branchCount; i++) {
			const startDay = 2 + i * 4;
			const grow = Math.max(0, Math.min(1, (day - startDay + 1) / Math.max(1, 60 - startDay)));
			const attachF = 0.16 + 0.7 * ((i + 0.5) / 13);
			const attach = trunkPoint(attachF);
			const az = i * 2.39996 + 0.85;
			const shapeFactor = i % 3 === 0 ? 1 : i % 3 === 1 ? 0.9 : 0.8;
			const maxLen = (0.19 + 0.13 * Math.min(1, t * 1.3)) * shapeFactor;
			const len = maxLen * (0.3 + 0.7 * Math.pow(grow, 0.65));
			const dir = new THREE.Vector3(
				Math.cos(az) * 0.88,
				0.34 + (i % 3) * 0.07,
				Math.sin(az) * 0.88
			).normalize();
			const joint = attach.clone().addScaledVector(dir, len * 0.55);
			joint.y += len * 0.08;
			const end = attach.clone().addScaledVector(dir, len);
			end.y += len * 0.12;
			end.z = Math.max(-0.17, Math.min(0.43, end.z));
			end.x = Math.max(-0.44, Math.min(0.44, end.x));
			joint.z = Math.max(-0.13, Math.min(0.34, joint.z));

			const baseR = (0.01 + 0.014 * t) * (i < 2 ? 1.06 : 0.82);
			addLimb(branchMatrices, attach, joint, baseR);
			addLimb(branchMatrices, joint, end, baseR * 0.55);

			if (grow > 0.25) {
				const twigDefs: Array<{ u: number; side: number; scale: number }> = [
					{ u: 0.38, side: 1, scale: 0.42 },
					{ u: 0.7, side: -1, scale: 0.34 }
				];
				for (let ti = 0; ti < twigDefs.length; ti++) {
					const def = twigDefs[ti];
					if (ti === 1 && grow < 0.55) continue;
					const twigStart = pointOnBranch(attach, joint, end, def.u);
					const twigAz = az + def.side * (0.7 + 0.15 * ti);
					const twigDir = new THREE.Vector3(
						Math.cos(twigAz) * 0.85,
						0.5,
						Math.sin(twigAz) * 0.85
					).normalize();
					const twigEnd = twigStart.clone().addScaledVector(twigDir, len * def.scale);
					twigEnd.z = Math.max(-0.17, Math.min(0.45, twigEnd.z));
					twigEnd.x = Math.max(-0.45, Math.min(0.45, twigEnd.x));
					addLimb(branchMatrices, twigStart, twigEnd, baseR * (ti === 0 ? 0.26 : 0.2));
					const twigLeaves = Math.max(1, Math.round((2.4 + 2.4 * grow) * leafFactor));
					for (let k = 0; k < twigLeaves; k++) {
						const p = twigStart.clone().lerp(twigEnd, 0.34 + 0.64 * ((k + 0.5) / twigLeaves));
						const angle = twigAz + k * 1.9 + ti * 0.9;
						const off = 0.012 + 0.022 * grow;
						p.x += Math.cos(angle) * off;
						p.z += Math.sin(angle) * off;
						p.y += 0.009 + 0.008 * Math.sin(k * 1.6 + ti);
						const size = (0.25 + 0.14 * grow) * (0.9 + 0.18 * Math.sin(k * 2.2 + i + ti * 1.3));
						addLeaf(p, angle, size, (i + k + ti) % leafMats.length, droop, k + ti * 9 + i * 5);
					}
				}
			}

			const leafCount = Math.max(2, Math.round((3.5 + 4.5 * grow) * leafFactor));
			for (let k = 0; k < leafCount; k++) {
				const u = 0.25 + 0.72 * ((k + 0.5) / leafCount);
				const p = pointOnBranch(attach, joint, end, Math.min(0.97, u));
				const angle = k * 2.39996 + i * 1.7;
				const off = 0.016 + 0.03 * grow;
				p.x += Math.cos(angle) * off;
				p.z += Math.sin(angle) * off;
				p.y += 0.012 + 0.012 * Math.sin(k * 1.7 + i);
				const size = (0.27 + 0.16 * grow) * (0.9 + 0.18 * Math.sin(k * 2.1 + i * 1.3));
				addLeaf(p, angle, size, (i + k) % leafMats.length, droop, k + i * 7);
			}

			branchInfos.push({ attach, joint, end, grow, az });
		}

		const crownPoint = trunkPoint(1);
		const crownCount = Math.max(3, Math.round((4 + 9 * t) * leafFactor));
		for (let k = 0; k < crownCount; k++) {
			const angle = k * 2.39996 + 0.4;
			const radial = (0.025 + 0.055 * t) * (0.5 + 0.5 * Math.abs(Math.sin(k * 1.37)));
			const p = new THREE.Vector3(
				crownPoint.x + Math.cos(angle) * radial,
				crownPoint.y + 0.01 + (0.008 + 0.035 * t) * Math.max(0, Math.sin(k * 1.1 + 0.5)),
				crownPoint.z + Math.sin(angle) * radial
			);
			addLeaf(
				p,
				angle,
				(0.28 + 0.15 * t) * (0.9 + 0.16 * Math.cos(k * 1.7)),
				k % leafMats.length,
				droop,
				k + 50
			);
		}

		if (tone === 'healthy' && day >= 35 && branchInfos.length > 0) {
			const lemons = Math.min(8, 1 + Math.floor((day - 35) / 3.3));
			const candidates = branchInfos.filter((b) => b.grow >= 0.35);
			const pool = candidates.length ? candidates : branchInfos;
			for (let k = 0; k < lemons; k++) {
				const info = pool[Math.min(pool.length - 1, Math.floor(((k + 0.45) * pool.length) / lemons))];
				const u = Math.min(0.97, 0.7 + (k % 3) * 0.09 + (k % 2) * 0.03);
				const pos = pointOnBranch(info.attach, info.joint, info.end, u);
				pos.y -= 0.03 + (k % 2) * 0.008;
				const ls = 0.03 + 0.008 * t;
				const lemonRot = new THREE.Quaternion().setFromEuler(
					new THREE.Euler(0, 0, (k % 2 === 0 ? 1 : -1) * 0.25)
				);
				lemonMatrices.push(
					new THREE.Matrix4().compose(pos, lemonRot, new THREE.Vector3(ls * 0.95, ls * 1.16, ls * 0.95))
				);
				addLeaf(
					pos.clone().add(new THREE.Vector3(0, ls * 0.75, 0)),
					info.az + 1.15 * k,
					0.29,
					0,
					0,
					k + 70
				);
			}
		}

		flushTree();
	};

	const dispose = () => {
		clearGroup(foliage);
		group.removeFromParent();
		const geos = new Set<THREE.BufferGeometry>();
		const mats = new Set<THREE.Material>();
		[
			potMat,
			potRimMat,
			soilMat,
			lemonMat,
			...greenMats,
			...yellowMats,
			...brownMats,
			stemMats.healthy,
			stemMats.yellow,
			stemMats.brown
		].forEach((material) => mats.add(material));
		group.traverse((obj) => {
			const mesh = obj as THREE.Mesh;
			if (mesh.geometry) geos.add(mesh.geometry);
			const list = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
			for (const material of list) mats.add(material);
		});
		geos.forEach((geo) => geo.dispose());
		sharedPlantGeos.forEach((geo) => geo.dispose());
		mats.forEach((material) => material.dispose());
	};

	return { group, foliage, update: buildPlant, dispose };
}
