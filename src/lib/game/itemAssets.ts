import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { prepareItemInteractions } from './itemInteractions';
import { setAssetModelFactory } from './itemBuilders';

const ASSET_URLS = import.meta.glob('/assets/models/*.glb', {
	query: '?url',
	import: 'default',
	eager: true
}) as Record<string, string>;

const assetUrls = new Map<string, string>();
for (const [path, url] of Object.entries(ASSET_URLS)) {
	const name = path.split('/').pop()?.replace(/\.glb$/i, '');
	if (name) assetUrls.set(name, url);
}

const templates = new Map<string, THREE.Group>();
let preloadPromise: Promise<void> | null = null;
let preloadFinished = false;
const progressListeners = new Set<(loaded: number, total: number, id: string) => void>();

export function itemAssetIds(): string[] {
	return [...assetUrls.keys()];
}

export function hasItemAsset(itemId: string): boolean {
	return templates.has(itemId);
}

function cloneMaterial(material: THREE.Material): THREE.Material {
	const cloned = material.clone();
	const source = material as THREE.MeshStandardMaterial;
	const target = cloned as THREE.MeshStandardMaterial;
	if (source.map) {
		target.map = source.map.clone();
		target.map.needsUpdate = true;
	}
	if (source.emissiveMap) {
		target.emissiveMap = source.emissiveMap.clone();
		target.emissiveMap.needsUpdate = true;
	}
	return cloned;
}

function cloneItemAsset(itemId: string): THREE.Group | null {
	const template = templates.get(itemId);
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
	prepareItemInteractions(clone);
	return clone;
}

export function preloadItemAssets(
	onProgress?: (loaded: number, total: number, id: string) => void
): Promise<void> {
	if (!preloadPromise) {
		preloadPromise = (async () => {
			const entries = [...assetUrls.entries()];
			const total = entries.length;
			if (!total) {
				preloadFinished = true;
				return;
			}
			let loaded = 0;
			const loader = new GLTFLoader();
			await Promise.all(
				entries.map(async ([itemId, url]) => {
					try {
						const gltf = await loader.loadAsync(url);
						gltf.scene.traverse((obj) => {
							const mesh = obj as THREE.Mesh;
							if (mesh.isMesh) {
								mesh.castShadow = true;
								mesh.receiveShadow = true;
							}
						});
						templates.set(itemId, gltf.scene);
					} catch (error) {
						console.warn('[item-assets] Не вдалося завантажити модель', itemId, error);
					}
					loaded += 1;
					for (const listener of progressListeners) listener(loaded, total, itemId);
				})
			);
			preloadFinished = true;
		})();
	}
	if (onProgress) {
		if (preloadFinished) {
			const ids = [...assetUrls.keys()];
			ids.forEach((id, index) => onProgress(index + 1, ids.length, id));
		} else {
			progressListeners.add(onProgress);
			void preloadPromise.finally(() => progressListeners.delete(onProgress));
		}
	}
	return preloadPromise;
}

setAssetModelFactory(cloneItemAsset);

if (import.meta.hot) {
	import.meta.hot.accept(() => {
		if (typeof window !== 'undefined') window.location.reload();
	});
}
