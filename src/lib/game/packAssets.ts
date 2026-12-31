import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PACK_CATALOG, type PackCatalogEntry } from './packCatalog';

const byId = new Map<string, PackCatalogEntry>(PACK_CATALOG.map((entry) => [entry.id, entry]));
const templates = new Map<string, THREE.Group>();
const inflight = new Map<string, Promise<THREE.Group | null>>();
const CACHE_NAME = 'logika-pack-assets-v1';

export function packEntry(id: string): PackCatalogEntry | null {
	return byId.get(id) ?? null;
}

async function fetchAssetBytes(entry: PackCatalogEntry): Promise<ArrayBuffer> {
	try {
		if (typeof caches !== 'undefined') {
			const cache = await caches.open(CACHE_NAME);
			const cached = await cache.match(entry.url);
			if (cached) return await cached.arrayBuffer();
		}
	} catch {
		/* Cache API може бути недоступний — завантажуємо напряму */
	}
	let res = await fetch(entry.url);
	if (!res.ok) {
		const direct = await fetch('/pack-assets/' + entry.id + '.glb');
		if (direct.ok) res = direct;
		else throw new Error('Не вдалося завантажити ' + entry.id + ' (' + res.status + ')');
	}
	if (typeof caches !== 'undefined') {
		try {
			const cache = await caches.open(CACHE_NAME);
			await cache.put(entry.url, res.clone());
		} catch {
			/* ignore cache write errors */
		}
	}
	return await res.arrayBuffer();
}

export async function loadPackAsset(id: string): Promise<THREE.Group | null> {
	const existing = templates.get(id);
	if (existing) return existing;
	const running = inflight.get(id);
	if (running) return running;
	const entry = byId.get(id);
	if (!entry) return null;
	const promise = (async () => {
		try {
			const bytes = await fetchAssetBytes(entry);
			const loader = new GLTFLoader();
			const gltf = await loader.parseAsync(bytes, '');
			const root = gltf.scene;
			root.traverse((obj) => {
				const mesh = obj as THREE.Mesh;
				if (mesh.isMesh) {
					mesh.castShadow = true;
					mesh.receiveShadow = true;
				}
			});
			templates.set(id, root);
			return root;
		} catch (error) {
			console.warn('[pack-assets]', id, error);
			return null;
		} finally {
			inflight.delete(id);
		}
	})();
	inflight.set(id, promise);
	return promise;
}

export async function preloadPackAssets(
	ids: string[],
	onProgress?: (loaded: number, total: number, id: string) => void
): Promise<void> {
	const unique = [...new Set(ids)];
	const total = unique.length;
	let loaded = 0;
	await Promise.all(
		unique.map(async (id) => {
			await loadPackAsset(id);
			loaded += 1;
			onProgress?.(loaded, total, id);
		})
	);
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

export function clonePackAsset(id: string): THREE.Group | null {
	const template = templates.get(id);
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
