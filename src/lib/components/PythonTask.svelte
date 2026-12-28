<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { hasNativeBridge, runNativePython, sendNativeStdin, stopNativePython } from '#lib/client/nativePython';
	import type { ParsedTask } from '#lib/types';

	let {
		task,
		initial = null,
		onPersist = undefined,
		onDone
	}: {
		task: ParsedTask;
		initial?: Record<string, unknown> | null;
		onPersist?: (answer: Record<string, unknown>) => void;
		onDone: (status: 'done' | 'review') => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let code = $state(
		typeof initial?.code === 'string' ? initial.code : (task.result?.codeTemplate ?? '')
	);
	let stdout = $state('');
	let stderr = $state('');
	let running = $state(false);
	let checking = $state(false);
	let message = $state('');
	let messageKind = $state<'ok' | 'bad' | 'neutral'>('neutral');
	let editor = $state<HTMLTextAreaElement | null>(null);
	let statusText = $state('');
	let destroyed = false;
	let nativeAvailable = $state(false);
	let nativeStdin = $state('');
	let nativeStdinEl = $state<HTMLInputElement | null>(null);

	const usesGraphics = $derived(/\b(?:pygame|turtle)\b/.test(code));
	const busy = $derived(running || checking);

	const resultType = $derived(task.result?.resultType ?? '');
	const resultCheck = $derived(task.result?.resultCheck ?? '');
	const expected = $derived.by(() => {
		for (const st of task.subTaskList ?? []) {
			const title = (st.title ?? '').toLowerCase();
			const text = (st.descriptionHtml ?? st.description ?? '').toLowerCase();
			if (title.includes('очікуван') || text.includes('очікуваний результат')) {
				return htmlToText(st.descriptionHtml ?? st.description ?? '').trim();
			}
		}
		return null;
	});

	function errorText(error: unknown, fallback: string): string {
		if (error instanceof Error) return error.message || fallback;
		if (typeof error === 'string') return error || fallback;
		if (error && typeof error === 'object' && 'message' in error) {
			const message = (error as { message?: unknown }).message;
			if (typeof message === 'string' && message) return message;
		}
		try {
			const text = JSON.stringify(error);
			return text && text !== '{}' ? text : fallback;
		} catch {
			return fallback;
		}
	}

	function htmlToText(html: string): string {
		return html
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/(p|div|pre|li)>/gi, '\n')
			.replace(/<[^>]+>/g, '')
			.replace(/&nbsp;/g, ' ')
			.replace(/&lt;/g, '<')
			.replace(/&gt;/g, '>')
			.replace(/&quot;/g, '"')
			.replace(/&#x27;|&#39;/g, "'")
			.replace(/&amp;/g, '&')
			.replace(/\r\n/g, '\n');
	}

	function normalizeOutput(value: string): string {
		return value.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').replace(/[ \t]+$/gm, '').trim();
	}

	async function execute(timeoutMs?: number): Promise<{ stdout: string; stderr: string; stopped: boolean }> {
		stdout = '';
		stderr = '';
		statusText = '';
		if (!nativeAvailable) {
			throw new Error('Python запускається лише в застосунку Logika Lab');
		}
		const result = await runNativePython({
			code,
			taskId: task.id,
			timeoutMs: timeoutMs ?? null,
			onStdout: (chunk) => {
				if (!destroyed) stdout += chunk;
			},
			onStderr: (chunk) => {
				if (!destroyed) stderr += chunk;
			}
		});
		return { stdout: result.stdout, stderr: result.stderr, stopped: result.stopped };
	}

	function handleStop() {
		stopNativePython();
		if (!busy) {
			messageKind = 'neutral';
			message = 'Виконання зупинено.';
			return;
		}
		statusText = 'Зупиняємо…';
	}

	onMount(() => {
		nativeAvailable = hasNativeBridge();
	});

	onDestroy(() => {
		destroyed = true;
		stopNativePython();
	});

	async function submitStdin(event: SubmitEvent) {
		event.preventDefault();
		const line = nativeStdin;
		nativeStdin = '';
		if (!destroyed) stdout += line + '\n';
		try {
			await sendNativeStdin(line);
		} catch (error) {
			if (!destroyed) stderr += errorText(error, 'Помилка stdin') + '\n';
		}
		nativeStdinEl?.focus();
	}

	async function runCode() {
		if (busy) return;
		running = true;
		message = '';
		onPersist?.({ code });
		try {
			const result = await execute();
			if (result.stopped) {
				messageKind = 'neutral';
				message = 'Виконання зупинено.';
			}
		} catch (error) {
			if (!destroyed) {
				stderr = errorText(error, 'Помилка запуску');
				stdout = '';
			}
		} finally {
			running = false;
			statusText = '';
		}
	}

	async function check() {
		if (busy) return;
		checking = true;
		message = '';
		onPersist?.({ code });
		try {
			if (resultCheck === 'auto') {
				const result = await execute(15000);
				if (result.stopped) {
					messageKind = 'neutral';
					message = 'Виконання зупинено.';
					return;
				}
				stdout = result.stdout;
				stderr = result.stderr;
				if (result.stderr.trim() && result.stdout.trim() === '') {
					messageKind = 'bad';
					message = 'Код завершився з помилкою — подивись у консоль.';
					return;
				}
				if (expected !== null) {
					if (normalizeOutput(result.stdout) === normalizeOutput(expected)) {
						messageKind = 'ok';
						message = 'Правильно! Результат збігається з очікуваним.';
						onDone('done');
					} else {
						messageKind = 'bad';
						message = 'Результат не збігається з очікуваним. Спробуй ще раз.';
					}
				} else {
					messageKind = 'neutral';
					message = 'Очікуваний результат не знайдено — завдання позначено як «на перевірці».';
					onDone('review');
				}
			} else {
				messageKind = 'neutral';
				message = 'Завдання з ручною перевіркою — збережено локально як «на перевірці».';
				onDone('review');
			}
		} catch (error) {
			messageKind = 'bad';
			message = errorText(error, 'Помилка перевірки');
		} finally {
			checking = false;
			statusText = '';
		}
	}

	function onCodeInput(event: Event) {
		code = (event.currentTarget as HTMLTextAreaElement).value;
		onPersist?.({ code });
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Tab') {
			event.preventDefault();
			const el = editor;
			if (!el) return;
			const start = el.selectionStart;
			const end = el.selectionEnd;
			code = code.slice(0, start) + '    ' + code.slice(end);
			onPersist?.({ code });
			queueMicrotask(() => {
				el.selectionStart = el.selectionEnd = start + 4;
			});
		}
	}
</script>

<div class="python-task">
	<div class="editor-shell">
		<div class="editor-bar">
			<span class="file-dot" aria-hidden="true"></span>
			<span class="file-name code-font">main.py</span>
			<span class="mode-pill">Python</span>
		</div>
		<textarea
			class="code-editor code-font"
			bind:this={editor}
			value={code}
			oninput={onCodeInput}
			spellcheck="false"
			autocapitalize="off"
			autocomplete="off"
			aria-label="Редактор коду Python"
			onkeydown={onKeydown}
		></textarea>
	</div>

	{#if !nativeAvailable}
		<p class="native-hint">
			Щоб запускати Python-код, відкрий сайт у застосунку <strong>Logika Lab</strong>.
		</p>
	{/if}

	{#if nativeAvailable && usesGraphics && busy}
		<p class="native-hint">▶ Гра відкриється в окремому нативному вікні Python</p>
	{/if}

	{#if nativeAvailable && busy}
		<form class="stdin-row" onsubmit={submitStdin}>
			<span class="stdin-label code-font">stdin ›</span>
			<input
				bind:this={nativeStdinEl}
				bind:value={nativeStdin}
				placeholder="Введи відповідь програмі й натисни Enter"
				autocomplete="off"
				aria-label="Ввід для програми"
			/>
			<button class="btn" type="submit">Надіслати</button>
		</form>
	{/if}

	<div class="actions">
		<button class="btn" onclick={runCode} disabled={busy || !nativeAvailable}>
			{running ? statusText || 'Запускаємо…' : '▶ Запустити код'}
		</button>
		<button class="btn btn-primary" onclick={check} disabled={busy || !nativeAvailable}>
			{checking ? statusText || 'Перевіряємо…' : 'Перевірити'}
		</button>
		{#if busy}
			<button class="btn btn-stop" onclick={handleStop}>■ Зупинити</button>
		{/if}
		{#if expected !== null}
			<span class="expected-hint">Очікуваний результат є в підзавданнях</span>
		{/if}
	</div>

	{#if message}
		<p class="message {messageKind}" role="status">{message}</p>
	{/if}

	<div class="terminal">
		<div class="terminal-head">
			<span>Консоль</span>
			{#if stdout || stderr}
				<button class="clear-btn" onclick={() => { stdout = ''; stderr = ''; }}>Очистити</button>
			{/if}
		</div>
		{#if stdout || stderr}
			<pre class="out">{#if stdout}{stdout}{/if}{#if stderr}<span class="err">{stderr}</span>{/if}</pre>
		{:else}
			<p class="empty">Натисни «Запустити код», щоб побачити результат тут.</p>
		{/if}
	</div>

	{#if !code.trim()}
		<p class="empty">Код порожній — напиши розв’язок у редакторі.</p>
	{/if}
</div>

<style>
	.python-task {
		display: grid;
		gap: 14px;
	}

	.editor-shell {
		overflow: hidden;
		border: 1px solid var(--surface-2);
		border-radius: 16px;
		background: var(--bg);
		box-shadow: inset 0 1px 0 var(--line);
	}

	.editor-bar {
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 9px 14px;
		border-bottom: 1px solid #1c263b;
		background: var(--bg-2);
	}

	.file-dot {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--warn);
		box-shadow: 16px 0 0 var(--good), 32px 0 0 var(--bad);
		margin-right: 34px;
	}

	.file-name {
		font-size: 0.82rem;
		color: var(--muted);
	}

	.mode-pill {
		margin-left: auto;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--cyan-soft);
		color: var(--text);
		font-size: 0.7rem;
		font-weight: 700;
	}

	.code-editor {
		display: block;
		width: 100%;
		min-height: 250px;
		padding: 16px;
		border: 0;
		background: transparent;
		color: var(--text);
		font-size: 0.92rem;
		line-height: 1.55;
		outline: none;
		resize: vertical;
		tab-size: 4;
		white-space: pre;
		overflow-x: auto;
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
	}

	.expected-hint {
		color: var(--muted);
		font-size: 0.8rem;
	}

	.message {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 600;
	}

	.message.ok {
		color: var(--good);
	}

	.message.bad {
		color: var(--bad);
	}

	.message.neutral {
		color: var(--text);
	}

	.terminal {
		overflow: hidden;
		border: 1px solid #242f48;
		border-radius: 14px;
		background: var(--bg-2);
	}

	.terminal-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 14px;
		border-bottom: 1px solid #1a2336;
		color: var(--muted);
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.clear-btn {
		border: 0;
		background: transparent;
		color: var(--muted);
		font-size: 0.74rem;
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.clear-btn:hover {
		color: var(--text);
	}

	.out {
		margin: 0;
		padding: 14px;
		min-height: 58px;
		color: var(--text);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.88rem;
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-x: auto;
	}

	.err {
		color: var(--bad);
	}

	.empty {
		margin: 0;
		padding: 14px;
		color: var(--muted);
		font-size: 0.86rem;
	}
	.btn-stop {
		border-color: var(--bad);
		color: var(--bad);
	}

	.native-hint {
		margin: 0;
		padding: 10px 14px;
		border: 1px solid var(--accent-border);
		border-radius: 12px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.9rem;
	}

	.stdin-row {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--surface);
	}

	.stdin-row input {
		flex: 1;
		min-width: 0;
		padding: 8px 10px;
		border: 1px solid var(--line);
		border-radius: 9px;
		background: var(--bg-2);
		color: inherit;
		font: inherit;
		outline: none;
	}

	.stdin-row input:focus {
		border-color: var(--brand);
	}

	.stdin-label {
		color: var(--text);
		font-size: 0.82rem;
		white-space: nowrap;
	}

</style>
