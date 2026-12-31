let scopeCount = 0;
const visibleReasons = new Set<string>();
let pointerLocked = false;
let listenerAttached = false;
type InteractionResumer = () => void;
const resumers: InteractionResumer[] = [];
let unlockTimers: ReturnType<typeof setTimeout>[] = [];

function clearUnlockTimers(): void {
	for (const timer of unlockTimers) clearTimeout(timer);
	unlockTimers = [];
}

function attachPointerLockListener(): void {
	if (listenerAttached || typeof document === 'undefined') return;
	listenerAttached = true;
	pointerLocked = Boolean(document.pointerLockElement);
	document.addEventListener('pointerlockchange', () => {
		pointerLocked = Boolean(document.pointerLockElement);
		applyCursor();
	});
}

function applyCursor(): void {
	if (typeof document === 'undefined') return;
	const shouldHide = scopeCount > 0 && visibleReasons.size === 0 && pointerLocked;
	document.documentElement.classList.toggle('game-cursor-hidden', shouldHide);
}

function forceUnlockPointer(): void {
	if (typeof document === 'undefined') return;
	const unlock = () => {
		if (visibleReasons.size === 0) return;
		try {
			if (document.pointerLockElement) document.exitPointerLock?.();
		} catch {
			/* ignore */
		}
	};
	if (document.pointerLockElement) {
		clearUnlockTimers();
		unlock();
		unlockTimers = [setTimeout(unlock, 40), setTimeout(unlock, 120)];
	}
}

/** Реєструє активну 3D-сцену: поки сцена є, курсор прихований тільки при активному pointer lock. */
export function acquireCursorScope(): () => void {
	attachPointerLockListener();
	scopeCount++;
	if (typeof document !== 'undefined') pointerLocked = Boolean(document.pointerLockElement);
	applyCursor();
	return () => {
		scopeCount = Math.max(0, scopeCount - 1);
		applyCursor();
	};
}

/** Показує/ховає курсор для конкретної причини (модалка, панель, ОС тощо). */
export function setCursorVisible(reason: string, visible: boolean): void {
	attachPointerLockListener();
	if (visible) {
		visibleReasons.add(reason);
		forceUnlockPointer();
	} else {
		visibleReasons.delete(reason);
		if (visibleReasons.size === 0) clearUnlockTimers();
	}
	applyCursor();
}

/** Сцена реєструє спосіб повернути керування (pointer lock) після закриття оверлея. */
export function registerInteractionResumer(resumer: InteractionResumer): () => void {
	resumers.push(resumer);
	return () => {
		const index = resumers.lastIndexOf(resumer);
		if (index >= 0) resumers.splice(index, 1);
	};
}

/** Викликати синхронно з обробника кліку, коли закривається панель/комп'ютер/модалка. */
export function resumeGameInteraction(): void {
	resumers[resumers.length - 1]?.();
}
