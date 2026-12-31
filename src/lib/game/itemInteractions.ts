import * as THREE from 'three';

export type DrawerState = {
	node: THREE.Object3D;
	base: THREE.Vector3;
	axis: 'x' | 'y' | 'z';
	offset: number;
	open: boolean;
	current: number;
};

const drawersByRoot = new WeakMap<THREE.Object3D, DrawerState[]>();
const drawerByNode = new WeakMap<THREE.Object3D, DrawerState>();
const tmpPos = new THREE.Vector3();

export function isDrawerNode(obj: THREE.Object3D): boolean {
	const name = (obj.name || '').toLowerCase();
	return obj.userData?.interact === 'drawer' || name === 'drawer_top' || name === 'drawer_bottom' || name.startsWith('drawer_');
}

export function prepareItemInteractions(root: THREE.Object3D): DrawerState[] {
	const cached = drawersByRoot.get(root);
	if (cached) return cached;
	const list: DrawerState[] = [];
	root.traverse((obj) => {
		if (!isDrawerNode(obj)) return;
		const axisRaw = obj.userData?.openAxis;
		const axis: 'x' | 'y' | 'z' = axisRaw === 'x' || axisRaw === 'y' ? axisRaw : 'z';
		const offset = typeof obj.userData?.openOffset === 'number' ? obj.userData.openOffset : 0.17;
		const state: DrawerState = {
			node: obj,
			base: obj.position.clone(),
			axis,
			offset,
			open: false,
			current: 0
		};
		list.push(state);
		drawerByNode.set(obj, state);
	});
	drawersByRoot.set(root, list);
	return list;
}

export function drawerStateFor(node: THREE.Object3D | null): DrawerState | null {
	let cur: THREE.Object3D | null = node;
	while (cur) {
		const state = drawerByNode.get(cur);
		if (state) return state;
		cur = cur.parent;
	}
	return null;
}

export function toggleDrawerAt(node: THREE.Object3D | null): boolean {
	const state = drawerStateFor(node);
	if (!state) return false;
	state.open = !state.open;
	return true;
}

export function updateItemInteractions(root: THREE.Object3D, dt: number): void {
	const list = drawersByRoot.get(root) ?? prepareItemInteractions(root);
	if (!list.length) return;
	const k = 1 - Math.exp(-dt * 12);
	for (const state of list) {
		const target = state.open ? 1 : 0;
		state.current += (target - state.current) * k;
		if (Math.abs(target - state.current) < 0.001) state.current = target;
		tmpPos.copy(state.base);
		tmpPos[state.axis] += state.offset * state.current;
		state.node.position.copy(tmpPos);
	}
}

export function resetItemInteractions(root: THREE.Object3D): void {
	const list = drawersByRoot.get(root) ?? prepareItemInteractions(root);
	for (const state of list) {
		state.open = false;
		state.current = 0;
		state.node.position.copy(state.base);
	}
}
