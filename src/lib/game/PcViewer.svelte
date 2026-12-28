<script lang="ts">
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { createPcModel, disposeObject3D } from './pcModels';
	import type { ModuleTheme } from './model';

	let { moduleIndex, theme }: { moduleIndex: number; theme: ModuleTheme } = $props();

	let stageEl = $state<HTMLDivElement | null>(null);
	let failed = $state(false);

	onMount(() => {
		if (!stageEl) return;
		let cleanup = () => {};
		try {
			const stage = stageEl;
			const scene = new THREE.Scene();
			const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
			const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = THREE.PCFShadowMap;
			renderer.toneMapping = THREE.ACESFilmicToneMapping;
			renderer.toneMappingExposure = 1.06;
			renderer.outputColorSpace = THREE.SRGBColorSpace;
			renderer.domElement.className = 'pc-viewer-canvas';
			renderer.domElement.setAttribute('aria-label', '3D-модель комп’ютера: ' + theme.name);
			stage.appendChild(renderer.domElement);

			const hemi = new THREE.HemisphereLight('#fff8ef', '#c8a98f', 1.05);
			scene.add(hemi);
			const ambient = new THREE.AmbientLight('#ffe8d2', 0.25);
			scene.add(ambient);
			const key = new THREE.DirectionalLight('#fff1d6', 2.7);
			key.position.set(-1.5, 2.3, 2.1);
			key.castShadow = true;
			key.shadow.mapSize.set(1024, 1024);
			key.shadow.camera.near = 0.1;
			key.shadow.camera.far = 8;
			key.shadow.camera.left = -1.4;
			key.shadow.camera.right = 1.4;
			key.shadow.camera.top = 1.8;
			key.shadow.camera.bottom = -1.2;
			key.shadow.bias = -0.0005;
			scene.add(key);
			const fill = new THREE.DirectionalLight(theme.accent, 0.9);
			fill.position.set(1.4, 1.0, 1.4);
			scene.add(fill);

			const pivot = new THREE.Group();
			scene.add(pivot);
			const model = createPcModel(moduleIndex, theme);
			const rawBox = new THREE.Box3().setFromObject(model);
			const rawCenter = rawBox.getCenter(new THREE.Vector3());
			const rawSize = rawBox.getSize(new THREE.Vector3());
			model.position.set(-rawCenter.x, -rawBox.min.y + 0.025, -rawCenter.z);
			pivot.add(model);

			const pedR = Math.max(0.25, Math.max(rawSize.x, rawSize.z) * 0.72);
			const pedestalMat = new THREE.MeshStandardMaterial({ color: '#f2d8bc', roughness: 0.85, metalness: 0 });
			const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(pedR, pedR * 0.93, 0.045, 48), pedestalMat);
			pedestal.position.y = -0.0225;
			pedestal.receiveShadow = true;
			pedestal.castShadow = true;
			scene.add(pedestal);
			const ringMat = new THREE.MeshStandardMaterial({
				color: theme.accent,
				emissive: theme.accent,
				emissiveIntensity: 0.45,
				roughness: 0.5
			});
			const ring = new THREE.Mesh(new THREE.TorusGeometry(pedR * 0.82, 0.007, 8, 48), ringMat);
			ring.rotation.x = Math.PI / 2;
			ring.position.y = 0.003;
			scene.add(ring);

			const targetY = rawSize.y * 0.5;
			const radius = Math.hypot(rawSize.x, rawSize.y, rawSize.z) * 0.5;
			const fitCamera = (aspect: number) => {
				const vFov = THREE.MathUtils.degToRad(32);
				const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(aspect, 0.35));
				const fitFov = Math.min(vFov, hFov);
				const dist = (radius / Math.sin(fitFov / 2)) * 1.04;
				camera.position.set(0, targetY + radius * 0.25, dist);
				camera.lookAt(0, targetY, 0);
			};
			fitCamera(1);
			pivot.rotation.y = 0.55;

			const resize = () => {
				const w = stage.clientWidth || 480;
				const h = stage.clientHeight || 300;
				camera.aspect = w / Math.max(h, 1);
				fitCamera(camera.aspect);
				camera.updateProjectionMatrix();
				renderer.setSize(w, h, false);
			};
			resize();
			const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
			observer?.observe(stage);
			window.addEventListener('resize', resize);

			let dragging = false;
			let lastX = 0;
			const onDown = (event: PointerEvent) => {
				if (event.button !== 0) return;
				dragging = true;
				lastX = event.clientX;
				renderer.domElement.setPointerCapture?.(event.pointerId);
			};
			const onMove = (event: PointerEvent) => {
				if (!dragging) return;
				pivot.rotation.y += (event.clientX - lastX) * 0.012;
				lastX = event.clientX;
			};
			const onUp = (event: PointerEvent) => {
				dragging = false;
				renderer.domElement.releasePointerCapture?.(event.pointerId);
			};
			const canvas = renderer.domElement;
			canvas.addEventListener('pointerdown', onDown);
			window.addEventListener('pointermove', onMove);
			window.addEventListener('pointerup', onUp);
			window.addEventListener('pointercancel', onUp);

			let raf = 0;
			let lastTime = performance.now();
			const loop = (now: number) => {
				raf = requestAnimationFrame(loop);
				const dt = Math.min((now - lastTime) / 1000, 0.05);
				lastTime = now;
				if (!dragging) pivot.rotation.y += dt * 0.55;
				renderer.render(scene, camera);
			};
			raf = requestAnimationFrame(loop);

			cleanup = () => {
				cancelAnimationFrame(raf);
				observer?.disconnect();
				window.removeEventListener('resize', resize);
				canvas.removeEventListener('pointerdown', onDown);
				window.removeEventListener('pointermove', onMove);
				window.removeEventListener('pointerup', onUp);
				window.removeEventListener('pointercancel', onUp);
				renderer.dispose();
				disposeObject3D(scene);
				if (canvas.parentElement === stage) stage.removeChild(canvas);
			};
		} catch (error) {
			console.error('[pc-viewer]', error);
			failed = true;
		}
		return () => cleanup();
	});
</script>

<div class="pc-viewer">
	{#if failed}
		<div class="viewer-fallback">3D-перегляд зараз недоступний</div>
	{:else}
		<div class="viewer-stage" bind:this={stageEl}></div>
		<div class="viewer-hint">Потягни мишею, щоб покрутити</div>
	{/if}
</div>

<style>
	.pc-viewer {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.viewer-stage {
		width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		border: 2px solid rgba(188, 132, 96, 0.28);
		border-radius: 24px;
		background:
			radial-gradient(circle at 50% 28%, rgba(255, 250, 240, 0.96), rgba(246, 220, 194, 0.92) 62%, rgba(232, 190, 160, 0.95));
		cursor: grab;
		touch-action: none;
	}

	.viewer-stage:active {
		cursor: grabbing;
	}

	.viewer-stage :global(.pc-viewer-canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}

	.viewer-hint {
		position: absolute;
		right: 16px;
		bottom: 14px;
		padding: 6px 12px;
		border-radius: 999px;
		background: rgba(255, 250, 240, 0.88);
		color: #7d6253;
		font-size: 0.78rem;
		font-weight: 700;
		pointer-events: none;
	}

	.viewer-fallback {
		display: grid;
		place-items: center;
		height: 100%;
		min-height: 220px;
		border: 2px dashed rgba(188, 132, 96, 0.34);
		border-radius: 20px;
		color: #8a6c5c;
		font-weight: 700;
	}

</style>
