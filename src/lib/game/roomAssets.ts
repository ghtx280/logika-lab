import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const ROOM_ASSET_URLS = import.meta.glob('/assets/room-models/*.glb', {
	query: '?url',
	import: 'default',
	eager: true
}) as Record<string, string>;

const roomAssetUrls = new Map<string, string>();
for (const [path, url] of Object.entries(ROOM_ASSET_URLS)) {
	const name = path.split('/').pop()?.replace(/\.glb$/i, '');
	if (name) roomAssetUrls.set(name, url);
}

const templates = new Map<string, THREE.Group>();
let preloadPromise: Promise<void> | null = null;
let preloadFinished = false;
const progressListeners = new Set<(loaded: number, total: number, id: string) => void>();

export function roomAssetIds(): string[] {
	return [...roomAssetUrls.keys()];
}

function cloneMaterial(material: THREE.Material): THREE.Material {
	const cloned = material.clone();
	const src = material as THREE.MeshStandardMaterial;
	const dst = cloned as THREE.MeshStandardMaterial;
	if (src.map) {
		dst.map = src.map.clone();
		dst.map.needsUpdate = true;
	}
	return cloned;
}

export function hasRoomAsset(assetId: string): boolean {
	return templates.has(assetId);
}

export function cloneRoomAsset(assetId: string): THREE.Group | null {
	const template = templates.get(assetId);
	if (!template) return null;
	const clone = template.clone(true) as THREE.Group;
	clone.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (!mesh.isMesh) return;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		if (mesh.geometry) mesh.geometry = mesh.geometry.clone();
		mesh.material = Array.isArray(mesh.material)
			? mesh.material.map((material) => cloneMaterial(material))
			: cloneMaterial(mesh.material);
	});
	return clone;
}

export function preloadRoomAssets(
	onProgress?: (loaded: number, total: number, id: string) => void
): Promise<void> {
	if (!preloadPromise) {
		preloadPromise = (async () => {
			const entries = [...roomAssetUrls.entries()];
			const total = entries.length;
			if (!total) {
				preloadFinished = true;
				return;
			}
			let loaded = 0;
			const loader = new GLTFLoader();
			await Promise.all(
				entries.map(async ([assetId, url]) => {
					try {
						const gltf = await loader.loadAsync(url);
						gltf.scene.traverse((obj) => {
							const mesh = obj as THREE.Mesh;
							if (mesh.isMesh) {
								mesh.castShadow = true;
								mesh.receiveShadow = true;
							}
						});
						templates.set(assetId, gltf.scene);
					} catch (error) {
						console.warn('[room-assets] Не вдалося завантажити модель', assetId, error);
					}
					loaded += 1;
					for (const listener of progressListeners) listener(loaded, total, assetId);
				})
			);
			preloadFinished = true;
		})();
	}
	if (onProgress) {
		if (preloadFinished) {
			const ids = [...roomAssetUrls.keys()];
			ids.forEach((id, index) => onProgress(index + 1, ids.length, id));
		} else {
			progressListeners.add(onProgress);
			void preloadPromise.finally(() => progressListeners.delete(onProgress));
		}
	}
	return preloadPromise;
}

if (import.meta.hot) {
	import.meta.hot.accept(() => {
		if (typeof window !== 'undefined') window.location.reload();
	});
}
