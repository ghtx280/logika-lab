import * as THREE from 'three';
import { clamp } from 'es-toolkit';

export type LookState = { yaw: number; pitch: number };

export type FirstPersonClickInfo = {
	event: MouseEvent;
	dragDistance: number;
	pointerLocked: boolean;
};

export type FirstPersonControlsOptions = {
	camera: THREE.PerspectiveCamera;
	canvas: HTMLCanvasElement;
	eyeHeight: number;
	initialYaw?: number;
	initialPitch?: number;
	fov?: number;
	walkSpeed?: number;
	sprintMultiplier?: number;
	lookSensitivityX?: number;
	lookSensitivityY?: number;
	dragSensitivityX?: number;
	dragSensitivityY?: number;
	pitchMin?: number;
	pitchMax?: number;
	enabled?: () => boolean;
	canLook?: () => boolean;
	canWalk?: () => boolean;
	clampLook?: (angles: LookState) => LookState;
	clampPosition?: (x: number, z: number) => { x: number; z: number };
	onLockChange?: (locked: boolean) => void;
	onLockRequest?: () => void;
	onClick?: (info: FirstPersonClickInfo) => void;
	onSecondaryClick?: () => void;
	onKeyDown?: (event: KeyboardEvent) => boolean;
	crouch?: {
		enabled?: boolean;
		height?: number;
		speedMultiplier?: number;
	};
	noClip?: {
		enabled: () => boolean;
		speed?: number;
		verticalSpeed?: number;
		gravity?: number;
	};
	zoom?: {
		enabled?: boolean;
		min?: number;
		max?: number;
		step?: number;
		canUse?: () => boolean;
	};
};

export type FirstPersonControls = {
	update: (dt: number) => void;
	requestLock: () => void;
	exitLock: () => void;
	isLocked: () => boolean;
	clearInput: () => void;
	getLook: () => LookState;
	setLook: (yaw: number, pitch: number) => void;
	syncCamera: () => void;
	setFov: (fov: number) => void;
	resetFov: () => void;
	getFov: () => number;
	isFalling: () => boolean;
	dispose: () => void;
};

const MOVEMENT_KEYS = new Set([
	'KeyW',
	'KeyA',
	'KeyS',
	'KeyD',
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight'
]);

/** Єдиний модуль переміщення персонажа від першої особи для кімнати й тестової сцени. */
export function createFirstPersonControls(options: FirstPersonControlsOptions): FirstPersonControls {
	const { camera, canvas, eyeHeight } = options;
	const enabled = options.enabled ?? (() => true);
	const canLook = options.canLook ?? enabled;
	const canWalk = options.canWalk ?? enabled;
	const lookSensitivityX = options.lookSensitivityX ?? 0.0024;
	const lookSensitivityY = options.lookSensitivityY ?? 0.0021;
	const dragSensitivityX = options.dragSensitivityX ?? 0.003;
	const dragSensitivityY = options.dragSensitivityY ?? 0.0025;
	const pitchMin = options.pitchMin ?? -1.02;
	const pitchMax = options.pitchMax ?? 0.78;
	const walkSpeed = options.walkSpeed ?? 1.65;
	const sprintMultiplier = options.sprintMultiplier ?? 1.7;
	const crouchEnabled = options.crouch?.enabled ?? Boolean(options.crouch);
	const crouchHeight = options.crouch?.height ?? eyeHeight * 0.62;
	const crouchSpeedMultiplier = options.crouch?.speedMultiplier ?? 0.58;
	const noClipEnabled = options.noClip?.enabled ?? (() => false);
	const noClipSpeed = options.noClip?.speed ?? 5.2;
	const noClipGravity = options.noClip?.gravity ?? 18;
	let currentEyeHeight = eyeHeight;
	let wasNoClip = false;
	let falling = false;
	let fallVelocity = 0;
	const baseFov = options.fov ?? 64;
	const zoomEnabled = Boolean(options.zoom?.enabled);
	const zoomMin = options.zoom?.min ?? 24;
	const zoomMax = options.zoom?.max ?? 78;
	const zoomStep = options.zoom?.step ?? 3;

	let yaw = options.initialYaw ?? 0;
	let pitch = options.initialPitch ?? 0;
	let targetFov = baseFov;
	let currentFov = baseFov;

	camera.up.set(0, 1, 0);
	camera.rotation.order = 'YXZ';
	camera.fov = currentFov;
	camera.updateProjectionMatrix();

	const syncCamera = () => {
		// Roll завжди 0: горизонт не нахиляється (YXZ: спочатку pitch, потім yaw)
		camera.rotation.set(pitch, yaw, 0, 'YXZ');
	};
	syncCamera();

	const keys = new Set<string>();
	const velocity = new THREE.Vector3();
	let pointerLocked = false;
	let isDragging = false;
	let lastX = 0;
	let lastY = 0;
	let dragDistance = 0;
	let ignoreNextLockMove = false;
	let disposed = false;

	const applyLook = (dx: number, dy: number) => {
		if (!canLook()) return;
		let nextYaw = yaw - dx;
		let nextPitch = clamp(pitch - dy, pitchMin, pitchMax);
		if (options.clampLook) {
			const clamped = options.clampLook({ yaw: nextYaw, pitch: nextPitch });
			nextYaw = clamped.yaw;
			nextPitch = clamped.pitch;
		}
		yaw = nextYaw;
		pitch = nextPitch;
		syncCamera();
	};

	const requestLock = () => {
		if (disposed || !enabled()) return;
		options.onLockRequest?.();
		try {
			const maybe = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
			if (maybe && typeof maybe.catch === 'function') maybe.catch(() => {});
		} catch {
			/* drag-фолбек */
		}
	};

	const exitLock = () => {
		if (document.pointerLockElement === canvas) document.exitPointerLock?.();
		if (pointerLocked) {
			pointerLocked = false;
			options.onLockChange?.(false);
		}
	};

	const clearInput = () => {
		keys.clear();
		velocity.set(0, 0, 0);
		isDragging = false;
		dragDistance = 0;
	};

	const onPointerDown = (event: PointerEvent) => {
		if (disposed || !enabled()) return;
		if (event.button === 2) {
			options.onSecondaryClick?.();
			return;
		}
		if (event.button !== 0) return;
		dragDistance = 0;
		lastX = event.clientX;
		lastY = event.clientY;
		isDragging = true;
		if (!pointerLocked) requestLock();
	};

	const onPointerUp = () => {
		isDragging = false;
	};

	const onPointerMoveFallback = (event: PointerEvent) => {
		if (disposed || !enabled() || pointerLocked || !isDragging) return;
		if (!canLook()) return;
		const dx = event.clientX - lastX;
		const dy = event.clientY - lastY;
		lastX = event.clientX;
		lastY = event.clientY;
		dragDistance += Math.abs(dx) + Math.abs(dy);
		applyLook(dx * dragSensitivityX, dy * dragSensitivityY);
	};

	const onMouseMove = (event: MouseEvent) => {
		if (disposed || !enabled() || !pointerLocked || !canLook()) return;
		if (ignoreNextLockMove) {
			ignoreNextLockMove = false;
			return;
		}
		const mx = clamp(event.movementX || 0, -180, 180);
		const my = clamp(event.movementY || 0, -180, 180);
		applyLook(mx * lookSensitivityX, my * lookSensitivityY);
	};

	const onPointerLockChange = () => {
		pointerLocked = document.pointerLockElement === canvas;
		if (pointerLocked) ignoreNextLockMove = true;
		options.onLockChange?.(pointerLocked);
	};

	const onClick = (event: MouseEvent) => {
		if (disposed || !enabled()) return;
		options.onClick?.({ event, dragDistance, pointerLocked });
	};

	const onContextMenu = (event: MouseEvent) => {
		if (disposed || !enabled()) return;
		event.preventDefault();
		options.onSecondaryClick?.();
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (disposed || !enabled()) return;
		if (event.defaultPrevented) return;
		const isControlKey = event.code === 'ControlLeft' || event.code === 'ControlRight';
		if ((event.ctrlKey || event.metaKey || event.altKey) && !isControlKey) return;
		if (event.shiftKey && event.code.startsWith('Arrow')) return;
		const target = event.target as HTMLElement | null;
		if (
			target &&
			(['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
		) {
			return;
		}
		if (options.onKeyDown?.(event)) return;
		if (noClipEnabled() && (event.code === 'KeyQ' || event.code === 'KeyE')) {
			event.preventDefault();
			keys.add(event.code);
			return;
		}
		if (
			event.code === 'ShiftLeft' ||
			event.code === 'ShiftRight' ||
			event.code === 'ControlLeft' ||
			event.code === 'ControlRight'
		) {
			keys.add(event.code);
			return;
		}
		if (MOVEMENT_KEYS.has(event.code)) {
			event.preventDefault();
			keys.add(event.code);
		}
	};

	const onKeyUp = (event: KeyboardEvent) => {
		keys.delete(event.code);
	};

	const onBlur = () => {
		keys.clear();
		isDragging = false;
	};

	const onWheel = (event: WheelEvent) => {
		if (disposed || !zoomEnabled || !enabled()) return;
		if (options.zoom?.canUse && !options.zoom.canUse()) return;
		event.preventDefault();
		const delta = event.deltaY > 0 ? zoomStep : event.deltaY < 0 ? -zoomStep : 0;
		if (!delta) return;
		targetFov = clamp(targetFov + delta, zoomMin, zoomMax);
	};

	canvas.addEventListener('pointerdown', onPointerDown);
	canvas.addEventListener('click', onClick);
	canvas.addEventListener('contextmenu', onContextMenu);
	if (zoomEnabled) canvas.addEventListener('wheel', onWheel, { passive: false });
	window.addEventListener('pointerup', onPointerUp);
	window.addEventListener('pointercancel', onPointerUp);
	window.addEventListener('pointermove', onPointerMoveFallback);
	document.addEventListener('pointerlockchange', onPointerLockChange);
	document.addEventListener('mousemove', onMouseMove);
	window.addEventListener('keydown', onKeyDown);
	window.addEventListener('keyup', onKeyUp);
	window.addEventListener('blur', onBlur);

	const update = (dt: number) => {
		if (disposed) return;
		if (zoomEnabled && Math.abs(currentFov - targetFov) > 0.02) {
			currentFov += (targetFov - currentFov) * (1 - Math.exp(-dt * 14));
			if (Math.abs(currentFov - targetFov) < 0.02) currentFov = targetFov;
			camera.fov = currentFov;
			camera.updateProjectionMatrix();
		}
		if (!enabled() || !canWalk()) {
			const idleDamp = Math.exp(-dt * 12);
			velocity.x *= idleDamp;
			velocity.y *= idleDamp;
			velocity.z *= idleDamp;
			currentEyeHeight += (eyeHeight - currentEyeHeight) * (1 - Math.exp(-dt * 10));
			if (Math.abs(eyeHeight - currentEyeHeight) < 0.001) currentEyeHeight = eyeHeight;
			return;
		}
		if (noClipEnabled()) {
			wasNoClip = true;
			falling = false;
			fallVelocity = 0;
			const cosPitch = Math.cos(pitch);
			const forward = new THREE.Vector3(-Math.sin(yaw) * cosPitch, Math.sin(pitch), -Math.cos(yaw) * cosPitch);
			const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
			const wish = new THREE.Vector3();
			if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(forward);
			if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(forward);
			if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
			if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
			if (keys.has('KeyE')) wish.y += 1;
			if (keys.has('KeyQ')) wish.y -= 1;
			const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
			const boost = keys.has('ControlLeft') || keys.has('ControlRight');
			const speed = boost ? noClipSpeed * 8 : sprint ? noClipSpeed * 2 : noClipSpeed;
			if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
			const damping = 1 - Math.exp(-dt * 10);
			velocity.x += (wish.x - velocity.x) * damping;
			velocity.y += (wish.y - velocity.y) * damping;
			velocity.z += (wish.z - velocity.z) * damping;
			camera.position.x += velocity.x * dt;
			camera.position.y += velocity.y * dt;
			camera.position.z += velocity.z * dt;
			currentEyeHeight = camera.position.y;
			return;
		}
		if (wasNoClip) {
			wasNoClip = false;
			fallVelocity = 0;
			if (camera.position.y > eyeHeight + 0.02) {
				falling = true;
				currentEyeHeight = camera.position.y;
			} else {
				falling = false;
				currentEyeHeight = eyeHeight;
			}
			velocity.y = 0;
		}
		const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
		const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
		const wish = new THREE.Vector3();
		if (keys.has('KeyW') || keys.has('ArrowUp')) wish.add(forward);
		if (keys.has('KeyS') || keys.has('ArrowDown')) wish.sub(forward);
		if (keys.has('KeyD') || keys.has('ArrowRight')) wish.add(right);
		if (keys.has('KeyA') || keys.has('ArrowLeft')) wish.sub(right);
		const crouching = !falling && crouchEnabled && (keys.has('ControlLeft') || keys.has('ControlRight'));
		const targetEye = crouching ? crouchHeight : eyeHeight;
		if (falling) {
			currentEyeHeight = camera.position.y;
		} else {
			currentEyeHeight += (targetEye - currentEyeHeight) * (1 - Math.exp(-dt * 14));
			if (Math.abs(targetEye - currentEyeHeight) < 0.001) currentEyeHeight = targetEye;
		}
		const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
		const speed = (sprint ? walkSpeed * sprintMultiplier : walkSpeed) * (crouching ? crouchSpeedMultiplier : 1);
		if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
		const damping = 1 - Math.exp(-dt * 11);
		velocity.x += (wish.x - velocity.x) * damping;
		velocity.z += (wish.z - velocity.z) * damping;
		let nextX = camera.position.x + velocity.x * dt;
		let nextZ = camera.position.z + velocity.z * dt;
		if (options.clampPosition) {
			const clamped = options.clampPosition(nextX, nextZ);
			nextX = clamped.x;
			nextZ = clamped.z;
		}
		if (falling) {
			fallVelocity -= noClipGravity * dt;
			let nextY = camera.position.y + fallVelocity * dt;
			if (nextY <= eyeHeight) {
				nextY = eyeHeight;
				currentEyeHeight = eyeHeight;
				fallVelocity = 0;
				falling = false;
			} else {
				currentEyeHeight = nextY;
			}
			camera.position.set(nextX, nextY, nextZ);
		} else {
			camera.position.set(nextX, currentEyeHeight, nextZ);
		}
	};

	const getLook = (): LookState => ({ yaw, pitch });

	const setLook = (nextYaw: number, nextPitch: number) => {
		yaw = nextYaw;
		pitch = clamp(nextPitch, pitchMin, pitchMax);
		if (options.clampLook) {
			const clamped = options.clampLook({ yaw, pitch });
			yaw = clamped.yaw;
			pitch = clamped.pitch;
		}
		syncCamera();
	};

	const setFov = (fov: number) => {
		currentFov = fov;
		targetFov = fov;
		camera.fov = fov;
		camera.updateProjectionMatrix();
	};

	const resetFov = () => {
		setFov(baseFov);
	};

	const dispose = () => {
		if (disposed) return;
		disposed = true;
		clearInput();
		if (document.pointerLockElement === canvas) document.exitPointerLock?.();
		canvas.removeEventListener('pointerdown', onPointerDown);
		canvas.removeEventListener('click', onClick);
		canvas.removeEventListener('contextmenu', onContextMenu);
		if (zoomEnabled) canvas.removeEventListener('wheel', onWheel);
		window.removeEventListener('pointerup', onPointerUp);
		window.removeEventListener('pointercancel', onPointerUp);
		window.removeEventListener('pointermove', onPointerMoveFallback);
		document.removeEventListener('pointerlockchange', onPointerLockChange);
		document.removeEventListener('mousemove', onMouseMove);
		window.removeEventListener('keydown', onKeyDown);
		window.removeEventListener('keyup', onKeyUp);
		window.removeEventListener('blur', onBlur);
	};

	return {
		update,
		requestLock,
		exitLock,
		isLocked: () => pointerLocked,
		clearInput,
		getLook,
		setLook,
		syncCamera,
		setFov,
		resetFov,
		getFov: () => currentFov,
		isFalling: () => falling,
		dispose
	};
}
