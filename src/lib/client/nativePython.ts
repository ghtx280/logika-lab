export type NativePollResult = {
	run_id: number;
	stdout: string;
	stderr: string;
	done: boolean;
	exit_code: number | null;
	killed: boolean;
	error?: string | null;
};

export type NativeBridge = {
	version: string;
	platform: string;
	info(): Promise<Record<string, unknown>>;
	start(payload: {
		code: string;
		taskId?: number | null;
		courseId?: number | null;
		timeoutMs?: number | null;
	}): Promise<{ run_id: number; workspace: string; python: string }>;
	poll(): Promise<NativePollResult>;
	stdin(line: string): Promise<void>;
	stop(): Promise<void>;
	openExternal(url: string): Promise<void>;
};

declare global {
	interface Window {
		__LOGIKA_NATIVE__?: NativeBridge;
	}
}

let stopRequested = false;

export function hasNativeBridge(): boolean {
	return typeof window !== 'undefined' && Boolean(window.__LOGIKA_NATIVE__);
}

export function getNativeBridge(): NativeBridge | null {
	if (typeof window === 'undefined') return null;
	return window.__LOGIKA_NATIVE__ ?? null;
}

export function stopNativePython(): void {
	stopRequested = true;
	getNativeBridge()
		?.stop()
		.catch(() => {
			/* ignore */
		});
}

export async function sendNativeStdin(line: string): Promise<void> {
	const bridge = getNativeBridge();
	if (!bridge) throw new Error('Немає Tauri-моста');
	await bridge.stdin(line);
}

export type NativeRunOptions = {
	code: string;
	taskId?: number | null;
	courseId?: number | null;
	timeoutMs?: number | null;
	onStdout?: (chunk: string) => void;
	onStderr?: (chunk: string) => void;
};

export async function runNativePython(options: NativeRunOptions): Promise<{
	stdout: string;
	stderr: string;
	stopped: boolean;
	exitCode: number | null;
}> {
	const bridge = getNativeBridge();
	if (!bridge) throw new Error('Tauri-міст недоступний');
	stopRequested = false;
	await bridge.start({
		code: options.code,
		taskId: options.taskId ?? null,
		courseId: options.courseId ?? null,
		timeoutMs: options.timeoutMs ?? null
	});
	let stdout = '';
	let stderr = '';
	let timedOut = false;
	for (;;) {
		let poll: NativePollResult;
		try {
			poll = await bridge.poll();
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			if (message.includes('Немає активного запуску')) break;
			throw error;
		}
		if (poll.stdout) {
			stdout += poll.stdout;
			options.onStdout?.(poll.stdout);
		}
		if (poll.stderr) {
			stderr += poll.stderr;
			options.onStderr?.(poll.stderr);
		}
		if (poll.error) {
			const msg = '\n[' + poll.error + ']\n';
			stderr += msg;
			options.onStderr?.(msg);
		}
		if (poll.done) {
			if (poll.killed && !stopRequested) {
				timedOut = true;
				const msg = '\n[час виконання вичерпано]\n';
				stderr += msg;
				options.onStderr?.(msg);
			}
			return {
				stdout,
				stderr,
				stopped: Boolean(poll.killed && stopRequested),
				exitCode: poll.exit_code
			};
		}
		await new Promise((resolve) => setTimeout(resolve, 35));
	}
	return { stdout, stderr, stopped: stopRequested, exitCode: null };
}

export async function openExternalUrl(url: string): Promise<boolean> {
	const bridge = getNativeBridge();
	if (bridge && typeof bridge.openExternal === 'function') {
		await bridge.openExternal(url);
		return true;
	}
	return false;
}
