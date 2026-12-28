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
	let lineNumbers = $state<HTMLDivElement | null>(null);
	let highlightEl = $state<HTMLPreElement | null>(null);

	function syncEditorScroll() {
		if (lineNumbers && editor) lineNumbers.scrollTop = editor.scrollTop;
		if (highlightEl && editor) {
			highlightEl.scrollTop = editor.scrollTop;
			highlightEl.scrollLeft = editor.scrollLeft;
		}
	}

	const PY_KEYWORDS = new Set([
		'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
		'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in',
		'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
	]);
	const PY_BUILTINS = new Set([
		'print', 'input', 'len', 'range', 'str', 'int', 'float', 'bool', 'list', 'tuple', 'dict', 'set',
		'open', 'super', 'self', 'isinstance', 'enumerate', 'zip', 'map', 'filter', 'abs', 'min', 'max',
		'sum', 'sorted', 'reversed', 'round', 'type', 'Exception', 'ValueError', 'TypeError', 'NameError',
		'IndexError', 'KeyError', 'True', 'False', 'None'
	]);

	function escapeHtml(value: string): string {
		return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	}

	function highlightPython(source: string): string {
		let out = '';
		let i = 0;
		const isIdent = (ch: string) => /[A-Za-z0-9_\u0400-\u04FF]/.test(ch);
		while (i < source.length) {
			const ch = source[i];
			if (ch === '#') {
				let j = source.indexOf('\n', i);
				if (j === -1) j = source.length;
				out += `<span class="tok-comment">${escapeHtml(source.slice(i, j))}</span>`;
				i = j;
				continue;
			}
			if (ch === '"' || ch === "'") {
				const quote = ch;
				const triple = source.startsWith(quote.repeat(3), i);
				let j = i + (triple ? 3 : 1);
				while (j < source.length) {
					if (source[j] === '\\') {
						j += 2;
						continue;
					}
					if (triple) {
						if (source.startsWith(quote.repeat(3), j)) {
							j += 3;
							break;
						}
					} else {
						if (source[j] === quote) {
							j++;
							break;
						}
						if (source[j] === '\n') break;
					}
					j++;
				}
				out += `<span class="tok-str">${escapeHtml(source.slice(i, j))}</span>`;
				i = j;
				continue;
			}
			if (isIdent(ch)) {
				let j = i + 1;
				while (j < source.length && isIdent(source[j])) j++;
				const word = source.slice(i, j);
				let cls = '';
				if (PY_KEYWORDS.has(word)) cls = 'tok-kw';
				else if (PY_BUILTINS.has(word)) cls = 'tok-bi';
				else if (source[j] === '(') cls = 'tok-fn';
				out += cls ? `<span class="${cls}">${escapeHtml(word)}</span>` : escapeHtml(word);
				i = j;
				continue;
			}
			if (/[0-9]/.test(ch)) {
				let j = i + 1;
				while (j < source.length && /[0-9a-fA-FxXoObB_.]/.test(source[j])) j++;
				out += `<span class="tok-num">${escapeHtml(source.slice(i, j))}</span>`;
				i = j;
				continue;
			}
			out += escapeHtml(ch);
			i++;
		}
		return out + (source.endsWith('\n') ? ' ' : '');
	}

	const highlightedCode = $derived(highlightPython(code));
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

	function applyCode(next: string, selStart: number, selEnd: number) {
		const el = editor;
		code = next;
		onPersist?.({ code });
		queueMicrotask(() => {
			if (!el) return;
			el.selectionStart = selStart;
			el.selectionEnd = selEnd;
		});
	}

	function selectedLineRange(value: string, start: number, end: number) {
		const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
		let lineEnd = value.indexOf('\n', end);
		if (lineEnd === -1) lineEnd = value.length;
		if (end > start && value[end - 1] === '\n') lineEnd = end - 1;
		return { lineStart, lineEnd };
	}

	function onKeydown(event: KeyboardEvent) {
		const el = editor;
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		if (event.key === 'Tab') {
			event.preventDefault();
			const shift = event.shiftKey;
			const { lineStart, lineEnd } = selectedLineRange(code, start, end);
			const block = code.slice(lineStart, lineEnd);
			const lines = block.split('\n');
			if (shift) {
				const nextLines = lines.map((line) => {
					if (line.startsWith('\t')) return line.slice(1);
					return line.replace(/^ {1,4}/, '');
				});
				const nextBlock = nextLines.join('\n');
				const removed = block.length - nextBlock.length;
				const next = code.slice(0, lineStart) + nextBlock + code.slice(lineEnd);
				applyCode(next, Math.max(lineStart, start - Math.min(4, start - lineStart)), Math.max(lineStart, end - removed));
				return;
			}
			if (block.includes('\n') || start !== end) {
				const nextBlock = lines.map((line) => '    ' + line).join('\n');
				const added = nextBlock.length - block.length;
				const next = code.slice(0, lineStart) + nextBlock + code.slice(lineEnd);
				applyCode(next, start + 4, end + added);
				return;
			}
			const next = code.slice(0, start) + '    ' + code.slice(end);
			applyCode(next, start + 4, start + 4);
			return;
		}
		if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
			event.preventDefault();
			const before = code.slice(0, start);
			const lineStart = before.lastIndexOf('\n') + 1;
			const currentLine = before.slice(lineStart);
			const leading = (currentLine.match(/^[ \t]*/) ?? [''])[0];
			const extra = currentLine.trimEnd().endsWith(':') ? '    ' : '';
			const insert = '\n' + leading + extra;
			const next = code.slice(0, start) + insert + code.slice(end);
			const pos = start + insert.length;
			applyCode(next, pos, pos);
			return;
		}
		if ((event.ctrlKey || event.metaKey) && event.key === '/') {
			event.preventDefault();
			const { lineStart, lineEnd } = selectedLineRange(code, start, end);
			const block = code.slice(lineStart, lineEnd);
			const lines = block.split('\n');
			const allCommented = lines.every((line) => line.trim() === '' || line.trimStart().startsWith('#'));
			const nextLines = lines.map((line) => {
				if (!line.trim()) return line;
				if (allCommented) return line.replace(/^(\s*)# ?/, '$1');
				return line.replace(/^(\s*)/, '$1# ');
			});
			const nextBlock = nextLines.join('\n');
			const next = code.slice(0, lineStart) + nextBlock + code.slice(lineEnd);
			applyCode(next, lineStart, lineStart + nextBlock.length);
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
		<div class="editor-body">
			<div class="line-numbers" bind:this={lineNumbers} aria-hidden="true">
				{#each Array.from({ length: Math.max(1, code.split('\n').length) }) as _, i (i)}
					<span>{i + 1}</span>
				{/each}
			</div>
			<textarea
				class="code-editor code-font"
				bind:this={editor}
				value={code}
				oninput={onCodeInput}
				onkeydown={onKeydown}
				spellcheck="false"
				autocapitalize="off"
				autocomplete="off"
				aria-label="Редактор коду Python"
			></textarea>
		</div>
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

	.editor-body {
		display: flex;
		align-items: stretch;
		height: 320px;
		background: var(--bg);
	}

	.line-numbers {
		display: flex;
		flex-direction: column;
		flex: none;
		min-width: 42px;
		padding: 16px 8px 16px 12px;
		border-right: 1px solid #1c263b;
		color: #4f5d7a;
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.82rem;
		line-height: 1.55;
		text-align: right;
		user-select: none;
		tab-size: 4;
		white-space: pre;
		overflow: hidden;
	}

	.code-wrap {
		position: relative;
		flex: 1;
		min-width: 0;
		height: 100%;
	}

	.code-highlight,
	.code-editor {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 16px;
		border: 0;
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.92rem;
		line-height: 1.55;
		tab-size: 4;
		white-space: pre;
		word-break: normal;
		overflow-wrap: normal;
	}

	.code-highlight {
		z-index: 0;
		overflow: auto;
		pointer-events: none;
		color: var(--text);
		background: transparent;
		scrollbar-width: none;
	}

	.code-highlight::-webkit-scrollbar {
		display: none;
	}

	.code-highlight :global(.tok-comment) {
		color: #6b7894;
		font-style: italic;
	}

	.code-highlight :global(.tok-kw) {
		color: #c7a2ff;
	}

	.code-highlight :global(.tok-str) {
		color: #9ad48f;
	}

	.code-highlight :global(.tok-num) {
		color: #e8b86d;
	}

	.code-highlight :global(.tok-bi) {
		color: #6fb8ff;
	}

	.code-highlight :global(.tok-fn) {
		color: #7fd1ff;
	}

	.code-editor {
		z-index: 1;
		background: transparent;
		color: transparent;
		-webkit-text-fill-color: transparent;
		caret-color: var(--text);
		outline: none;
		resize: none;
		overflow: auto;
	}

	.code-editor::selection {
		background: rgba(111, 184, 255, 0.28);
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
