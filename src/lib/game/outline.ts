import * as THREE from 'three';

const viewportUniforms = {
	uPx: { value: 2.2 },
	uResolution: { value: new THREE.Vector2(1280, 720) }
};

const outlineMaterials = new Map<string, THREE.ShaderMaterial>();
const textureDataCache = new WeakMap<object, { data: Uint8ClampedArray; width: number; height: number } | null>();
const textureAverageCache = new WeakMap<object, THREE.Color | null>();
const OUTLINE_DARKEN = 0.14;

function createOutlineMaterial(color: THREE.Color): THREE.ShaderMaterial {
	return new THREE.ShaderMaterial({
		uniforms: {
			uColor: { value: color },
			uPx: viewportUniforms.uPx,
			uResolution: viewportUniforms.uResolution
		},
		side: THREE.BackSide,
		depthTest: true,
		depthWrite: true,
		toneMapped: false,
		vertexShader: /* glsl */ `
			uniform float uPx;
			uniform vec2 uResolution;

			void main() {
				vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
				vec4 clip = projectionMatrix * mvPosition;
				vec3 n = normalize(normalMatrix * normal);
				vec2 dir = n.xy;
				float len = length(dir);
				if (len > 0.0001) {
					dir /= len;
					clip.xy += dir * (uPx * 2.0) * clip.w / uResolution;
				}
				gl_Position = clip;
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 uColor;

			void main() {
				gl_FragColor = vec4(uColor, 1.0);
				#include <colorspace_fragment>
			}
		`
	});
}

function getOutlineMaterial(color: THREE.Color): THREE.ShaderMaterial {
	const key = color.getHexString();
	let material = outlineMaterials.get(key);
	if (!material) {
		material = createOutlineMaterial(color);
		outlineMaterials.set(key, material);
	}
	return material;
}

export function setOutlineViewport(width: number, height: number, dpr: number): void {
	if (width <= 0 || height <= 0) return;
	viewportUniforms.uResolution.value.set(width, height);
	viewportUniforms.uPx.value = Math.max(1.5, 3.0 * dpr);
}

function materialSupportsOutline(material: THREE.Material | undefined): boolean {
	if (!material) return false;
	if (material.transparent || material.opacity < 0.99 || material.alphaTest > 0.01) return false;
	return true;
}

type TextureImage = CanvasImageSource & {
	width?: number;
	height?: number;
	videoWidth?: number;
	videoHeight?: number;
	naturalWidth?: number;
	naturalHeight?: number;
};

function getTextureImage(map: THREE.Texture): TextureImage | undefined {
	const source = (map as THREE.Texture & { source?: { data?: unknown } }).source;
	return (source?.data ?? (map as unknown as { image?: unknown }).image) as TextureImage | undefined;
}

function getTexturePixels(map: THREE.Texture): { data: Uint8ClampedArray; width: number; height: number } | null {
	const image = getTextureImage(map);
	if (!image || typeof document === 'undefined') return null;
	const key = image as object;
	if (textureDataCache.has(key)) return textureDataCache.get(key) ?? null;
	let result: { data: Uint8ClampedArray; width: number; height: number } | null = null;
	try {
		const srcW = image.naturalWidth ?? image.videoWidth ?? image.width ?? 0;
		const srcH = image.naturalHeight ?? image.videoHeight ?? image.height ?? 0;
		if (srcW > 0 && srcH > 0) {
			const scale = Math.min(1, 256 / Math.max(srcW, srcH));
			const width = Math.max(1, Math.round(srcW * scale));
			const height = Math.max(1, Math.round(srcH * scale));
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext('2d', { willReadFrequently: true });
			if (ctx) {
				ctx.imageSmoothingEnabled = srcW <= 128;
				ctx.drawImage(image, 0, 0, width, height);
				result = { data: ctx.getImageData(0, 0, width, height).data, width, height };
			}
		}
	} catch {
		result = null;
	}
	textureDataCache.set(key, result);
	return result;
}

function averageTextureColor(map: THREE.Texture | null | undefined): THREE.Color | null {
	if (!map) return null;
	const image = getTextureImage(map);
	if (!image) return null;
	const key = image as object;
	if (textureAverageCache.has(key)) return textureAverageCache.get(key) ?? null;
	let result: THREE.Color | null = null;
	const pixels = getTexturePixels(map);
	if (pixels) {
		let r = 0;
		let g = 0;
		let b = 0;
		let count = 0;
		const { data, width, height } = pixels;
		for (let i = 0; i < width * height; i++) {
			const a = data[i * 4 + 3];
			if (a < 24) continue;
			r += data[i * 4];
			g += data[i * 4 + 1];
			b += data[i * 4 + 2];
			count++;
		}
		if (count > 0) {
			result = new THREE.Color();
			result.setRGB(r / count / 255, g / count / 255, b / count / 255, THREE.SRGBColorSpace);
		}
	}
	textureAverageCache.set(key, result);
	return result;
}

function sampleMeshSurfaceColor(mesh: THREE.Mesh, material: THREE.MeshStandardMaterial): THREE.Color | null {
	const map = material.map;
	if (!map) return null;
	const geo = mesh.geometry as THREE.BufferGeometry;
	const uv = geo.attributes.uv;
	if (uv && uv.count > 0) {
		const pixels = getTexturePixels(map);
		if (pixels) {
			const { data, width, height } = pixels;
			const step = Math.max(1, Math.floor(uv.count / 32));
			let r = 0;
			let g = 0;
			let b = 0;
			let count = 0;
			for (let i = 0; i < uv.count; i += step) {
				let u = uv.getX(i) * map.repeat.x + map.offset.x;
				let v = uv.getY(i) * map.repeat.y + map.offset.y;
				u = ((u % 1) + 1) % 1;
				v = ((v % 1) + 1) % 1;
				const px = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
				const rawY = map.flipY ? 1 - v : v;
				const py = Math.min(height - 1, Math.max(0, Math.floor(rawY * height)));
				const idx = (py * width + px) * 4;
				if (data[idx + 3] < 24) continue;
				r += data[idx];
				g += data[idx + 1];
				b += data[idx + 2];
				count++;
			}
			if (count > 0) {
				const color = new THREE.Color();
				color.setRGB(r / count / 255, g / count / 255, b / count / 255, THREE.SRGBColorSpace);
				return color;
			}
		}
	}
	return averageTextureColor(map);
}

function outlineColorForMesh(mesh: THREE.Mesh, material: THREE.Material): THREE.Color {
	const standard = material as THREE.MeshStandardMaterial;
	const base = standard.color ?? new THREE.Color(0.7, 0.7, 0.7);
	let r = base.r;
	let g = base.g;
	let b = base.b;
	const sampled = sampleMeshSurfaceColor(mesh, standard);
	if (sampled) {
		r *= sampled.r;
		g *= sampled.g;
		b *= sampled.b;
	}
	const vc = mesh.geometry?.attributes?.color;
	if (vc && vc.count > 0) {
		const step = Math.max(1, Math.floor(vc.count / 24));
		let vr = 0;
		let vg = 0;
		let vb = 0;
		let n = 0;
		for (let i = 0; i < vc.count; i += step) {
			vr += vc.getX(i);
			vg += vc.getY(i);
			vb += vc.getZ(i);
			n++;
		}
		if (n > 0) {
			r *= vr / n;
			g *= vg / n;
			b *= vb / n;
		}
	}
	return new THREE.Color(r, g, b).multiplyScalar(OUTLINE_DARKEN);
}

/**
 * Додає інвертований hull-контур до кожного суцільного меша моделі.
 * Колір контуру — затемнений базовий колір поверхні (для текстур/палітр — колір,
 * усереднений за UV самої геометрії). Контур — дочірній меш із тією самою геометрією,
 * тому автоматично рухається, обертається й ховається разом з батьківським мешем.
 */
export function addOutlines(root: THREE.Object3D): void {
	const targets: Array<{ mesh: THREE.Mesh; material: THREE.ShaderMaterial }> = [];
	root.traverse((obj) => {
		const mesh = obj as THREE.Mesh;
		if (!mesh.isMesh || mesh.userData.isOutline || mesh.userData.hasOutline) return;
		if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) return;
		if (mesh.userData.noOutline) return;
		if (!mesh.geometry?.attributes?.normal) return;
		const geo = mesh.geometry as THREE.BufferGeometry;
		if (!geo.boundingBox) geo.computeBoundingBox();
		const bb = geo.boundingBox;
		if (bb) {
			const sx = bb.max.x - bb.min.x;
			const sy = bb.max.y - bb.min.y;
			const sz = bb.max.z - bb.min.z;
			const mn = Math.min(sx, sy, sz);
			const mx = Math.max(sx, sy, sz);
			if (mn < 1e-4 || (mn < 0.015 && mx > 0.45)) return;
		}
		const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
		if (!mats.length || !mats.every((m) => materialSupportsOutline(m))) return;
		const color = outlineColorForMesh(mesh, mats[0]);
		targets.push({ mesh, material: getOutlineMaterial(color) });
	});
	for (const { mesh, material } of targets) {
		const hull = new THREE.Mesh(mesh.geometry, material);
		hull.userData.isOutline = true;
		hull.castShadow = false;
		hull.receiveShadow = false;
		hull.frustumCulled = mesh.frustumCulled;
		hull.raycast = () => {};
		mesh.userData.hasOutline = true;
		mesh.add(hull);
	}
}
