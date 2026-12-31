import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
	addMerged,
	addMesh,
	extrudedProfileGeometry,
	roundedRectPath,
	roundedRectShape
} from './geometryUtils';

export const DOOR_MODEL_WIDTH = 0.94;
export const DOOR_MODEL_HEIGHT = 2.05;
const DOOR_OPEN_ANGLE = 1.38;

export type DoorModelHandle = {
	group: THREE.Group;
	leafPivot: THREE.Group;
	setOpen: (amount: number, direction?: 1 | -1) => void;
	open: () => void;
	close: () => void;
	dispose: () => void;
};

function makePlaqueTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 640;
	canvas.height = 320;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const bg = ctx.createLinearGradient(0, 0, 640, 320);
		bg.addColorStop(0, '#fff8ec');
		bg.addColorStop(0.55, '#ffefd8');
		bg.addColorStop(1, '#ffe2c2');
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, 640, 320);

		ctx.beginPath();
		ctx.roundRect(14, 14, 612, 292, 46);
		ctx.fillStyle = '#fff9f0';
		ctx.fill();
		ctx.lineWidth = 10;
		ctx.strokeStyle = '#e8a172';
		ctx.stroke();

		ctx.beginPath();
		ctx.roundRect(30, 30, 580, 260, 34);
		ctx.lineWidth = 3;
		ctx.strokeStyle = '#a8d6bf';
		ctx.stroke();

		ctx.beginPath();
		ctx.arc(120, 160, 60, 0, Math.PI * 2);
		ctx.fillStyle = '#ffbd73';
		ctx.fill();
		ctx.lineWidth = 7;
		ctx.strokeStyle = '#fff4e2';
		ctx.stroke();

		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = '#6b442b';
		ctx.font = '900 76px "Baloo 2", "Nunito", Arial, sans-serif';
		ctx.fillText('L', 120, 164);

		ctx.textAlign = 'left';
		ctx.fillStyle = '#5f3e2b';
		ctx.font = '800 62px "Baloo 2", "Nunito", Georgia, serif';
		ctx.fillText('Logika Lab', 208, 132);

		ctx.fillStyle = '#b57958';
		ctx.font = '700 21px "Nunito", "Baloo 2", Arial, sans-serif';
		ctx.fillText('ШКОЛА ПРОГРАМУВАННЯ', 210, 190);

		ctx.beginPath();
		ctx.roundRect(210, 218, 232, 12, 6);
		ctx.fillStyle = '#8ccf9b';
		ctx.fill();
		ctx.beginPath();
		ctx.roundRect(452, 218, 54, 12, 6);
		ctx.fillStyle = '#ffbd73';
		ctx.fill();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

function roundedBox(
	parent: THREE.Object3D,
	w: number,
	h: number,
	d: number,
	material: THREE.Material,
	x: number,
	y: number,
	z: number,
	radius = 0.03,
	segments = 3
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

/** Самостійна модель дверей: отвір, рама, наличник, полотно, фурнітура й табличка. */
export function createDoorModel(): DoorModelHandle {
	const group = new THREE.Group();
	group.name = 'door-model';

	const doorMat = new THREE.MeshStandardMaterial({ color: '#cf8e63', roughness: 0.72, metalness: 0 });
	const doorPanelMat = new THREE.MeshStandardMaterial({ color: '#edc09c', roughness: 0.7, metalness: 0 });
	const doorTrimMat = new THREE.MeshStandardMaterial({ color: '#fff0dc', roughness: 0.6, metalness: 0 });
	const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#f3e7d7', roughness: 0.62, metalness: 0 });
	const plaqueBoardMat = new THREE.MeshStandardMaterial({ color: '#fff0d8', roughness: 0.5, metalness: 0 });
	const knobMat = new THREE.MeshStandardMaterial({ color: '#e4b866', roughness: 0.3, metalness: 0.28 });
	const darkMat = new THREE.MeshStandardMaterial({ color: '#4b4038', roughness: 0.8 });
	const plaqueTex = makePlaqueTexture();

	// Рама в товщі стіни (глибина 0.3, центр трохи назовні)
	const frameZ = 0.01;
	addMerged(
		group,
		[
			{
				geo: new RoundedBoxGeometry(DOOR_MODEL_WIDTH + 0.14, 0.085, 0.3, 3, 0.03),
				pos: [0, DOOR_MODEL_HEIGHT + 0.028, frameZ]
			},
			{
				geo: new RoundedBoxGeometry(0.085, DOOR_MODEL_HEIGHT + 0.02, 0.3, 3, 0.03),
				pos: [DOOR_MODEL_WIDTH / 2 + 0.028, (DOOR_MODEL_HEIGHT + 0.02) / 2, frameZ]
			},
			{
				geo: new RoundedBoxGeometry(0.085, DOOR_MODEL_HEIGHT + 0.02, 0.3, 3, 0.03),
				pos: [-DOOR_MODEL_WIDTH / 2 - 0.028, (DOOR_MODEL_HEIGHT + 0.02) / 2, frameZ]
			}
		],
		doorFrameMat
	);

	// Зовнішній наличник із боку +Z (фасад)
	const casingZ = 0.23;
	addMerged(
		group,
		[
			{ geo: new RoundedBoxGeometry(0.12, 2.16, 0.06, 3, 0.04), pos: [DOOR_MODEL_WIDTH / 2 + 0.095, 1.09, casingZ] },
			{ geo: new RoundedBoxGeometry(0.12, 2.16, 0.06, 3, 0.04), pos: [-DOOR_MODEL_WIDTH / 2 - 0.095, 1.09, casingZ] },
			{ geo: new RoundedBoxGeometry(DOOR_MODEL_WIDTH + 0.42, 0.14, 0.075, 3, 0.05), pos: [0, DOOR_MODEL_HEIGHT + 0.19, casingZ + 0.02] }
		],
		doorTrimMat
	);
	const keyStone = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), knobMat);
	keyStone.scale.set(1.35, 0.8, 0.55);
	keyStone.position.set(0, DOOR_MODEL_HEIGHT + 0.19, casingZ + 0.07);
	keyStone.castShadow = true;
	group.add(keyStone);

	// Полотно: шарнір на +X (правий край, якщо дивитися ззовні)
	const leafW = DOOR_MODEL_WIDTH - 0.004;
	const leafH = DOOR_MODEL_HEIGHT - 0.004;
	const leafPivot = new THREE.Group();
	leafPivot.position.set(leafW / 2, 0, 0);
	group.add(leafPivot);
	const leafCenterX = -leafW / 2;

	roundedBox(leafPivot, leafW, leafH, 0.065, doorMat, leafCenterX, leafH / 2, 0, 0.045, 4);

	const doorFaceZ = 0.0325;
	const doorPanels = [
		{ y: 1.46, h: 0.52, w: 0.6 },
		{ y: 0.62, h: 0.6, w: 0.6 }
	];
	for (const side of [-1, 1]) {
		for (const panel of doorPanels) {
			roundedBox(leafPivot, panel.w, panel.h, 0.022, doorPanelMat, leafCenterX, panel.y, side * 0.04, 0.022, 2);
			const moldingShape = roundedRectShape(panel.w + 0.085, panel.h + 0.085, 0.045);
			moldingShape.holes.push(roundedRectPath(panel.w + 0.015, panel.h + 0.015, 0.03));
			const molding = new THREE.Mesh(extrudedProfileGeometry(moldingShape, 0.016, 0.004), doorTrimMat);
			molding.position.set(leafCenterX, panel.y, side * (doorFaceZ + 0.008));
			molding.castShadow = true;
			molding.receiveShadow = true;
			leafPivot.add(molding);
		}

		const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.016, 18), knobMat);
		plate.rotation.x = Math.PI / 2;
		plate.position.set(leafCenterX - 0.35, 1.06, side * (doorFaceZ + 0.008));
		plate.castShadow = true;
		leafPivot.add(plate);
		const knob = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 12), knobMat);
		knob.position.set(leafCenterX - 0.35, 1.06, side * (doorFaceZ + 0.046));
		knob.castShadow = true;
		leafPivot.add(knob);

		const peep = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 18), knobMat);
		peep.rotation.x = Math.PI / 2;
		peep.position.set(leafCenterX, 1.62, side * (doorFaceZ + 0.008));
		peep.castShadow = true;
		leafPivot.add(peep);
		const peepDark = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), darkMat);
		peepDark.rotation.x = Math.PI / 2;
		peepDark.position.set(leafCenterX, 1.62, side * (doorFaceZ + 0.012));
		leafPivot.add(peepDark);
	}

	// Зовнішній бік (+Z): латунна накладка й табличка
	roundedBox(leafPivot, 0.72, 0.2, 0.014, knobMat, leafCenterX, 0.16, doorFaceZ + 0.007, 0.02, 2);
	for (const [sy, sx] of [
		[0.085, -0.31],
		[0.085, 0.31],
		[0.235, -0.31],
		[0.235, 0.31]
	] as const) {
		const screw = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), doorTrimMat);
		screw.position.set(leafCenterX + sx, sy, doorFaceZ + 0.015);
		leafPivot.add(screw);
	}
	roundedBox(leafPivot, 0.43, 0.225, 0.026, plaqueBoardMat, leafCenterX, 1.9, doorFaceZ + 0.013, 0.032, 3);
	const plaque = new THREE.Mesh(
		new THREE.PlaneGeometry(0.39, 0.195),
		new THREE.MeshStandardMaterial({
			map: plaqueTex,
			roughness: 0.55,
			metalness: 0,
			emissive: new THREE.Color('#fff3df'),
			emissiveMap: plaqueTex,
			emissiveIntensity: 0.28
		})
	);
	plaque.position.set(leafCenterX, 1.9, doorFaceZ + 0.0265);
	leafPivot.add(plaque);

	const setOpen = (amount: number, direction: 1 | -1 = -1) => {
		const clamped = Math.max(0, Math.min(1, amount));
		leafPivot.rotation.y = direction * clamped * DOOR_OPEN_ANGLE;
	};

	const dispose = () => {
		group.removeFromParent();
		plaqueTex.dispose();
		group.traverse((obj) => {
			const mesh = obj as THREE.Mesh;
			if (mesh.geometry) mesh.geometry.dispose();
			const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
			for (const material of materials) {
				const mat = material as THREE.MeshStandardMaterial;
				if (mat.map && mat.map !== plaqueTex) mat.map.dispose();
				if (mat.emissiveMap && mat.emissiveMap !== plaqueTex) mat.emissiveMap.dispose();
				mat.dispose();
			}
		});
	};

	return {
		group,
		leafPivot,
		setOpen,
		open: () => setOpen(1),
		close: () => setOpen(0),
		dispose
	};
}
