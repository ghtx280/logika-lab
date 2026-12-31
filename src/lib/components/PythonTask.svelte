<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { basicSetup } from 'codemirror';
	import { EditorState } from '@codemirror/state';
	import { EditorView, keymap } from '@codemirror/view';
	import { indentWithTab } from '@codemirror/commands';
	import { python } from '@codemirror/lang-python';
	import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
	import { tags as t } from '@lezer/highlight';
	import { hasNativeBridge, runNativePython, sendNativeStdin, stopNativePython } from '#lib/client/nativePython';
	import type { ParsedTask } from '#lib/types';

	let {
		task,
		initial = null,
		onPersist = undefined,
		onDone,
		testCases = undefined
	}: {
		task: ParsedTask;
		initial?: Record<string, unknown> | null;
		onPersist?: (answer: Record<string, unknown>) => void;
		onDone: (status: 'done' | 'review') => void;
		testCases?: Array<{ data: string; expected: string }>;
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
	let editorHost = $state<HTMLDivElement | null>(null);
	let editorView: EditorView | null = null;

	const pythonHighlight = HighlightStyle.define([
		{ tag: [t.keyword, t.modifier, t.operatorKeyword], color: '#b14b23', fontWeight: '700' },
		{ tag: [t.string, t.special(t.string)], color: '#2f7f55' },
		{ tag: [t.comment, t.lineComment, t.blockComment], color: '#a58c7a', fontStyle: 'italic' },
		{ tag: [t.number, t.bool, t.null], color: '#a2674a' },
		{ tag: [t.function(t.variableName), t.definition(t.variableName)], color: '#2c5f9e' },
		{ tag: [t.className, t.typeName, t.standard(t.variableName)], color: '#7a4fa0' },
		{ tag: t.propertyName, color: '#2c5f9e' }
	]);

	const editorTheme = EditorView.theme(
		{
			'&': { backgroundColor: '#fffdf8', color: '#4a3a31', fontSize: '0.92rem' },
			'.cm-content': {
				fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
				padding: '14px 0',
				caretColor: '#4a3a31'
			},
			'.cm-scroller': {
				fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
				lineHeight: '1.55'
			},
			'.cm-gutters': {
				backgroundColor: '#fff2df',
				color: '#8d6d5a',
				borderRight: '2px solid #ead6c2'
			},
			'.cm-activeLine': { backgroundColor: 'rgba(255, 189, 115, 0.16)' },
			'.cm-activeLineGutter': { backgroundColor: 'rgba(255, 189, 115, 0.22)' },
			'&.cm-focused': { outline: 'none' },
			'.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
				backgroundColor: 'rgba(255, 189, 115, 0.45) !important'
			},
			'.cm-cursor': { borderLeftColor: '#4a3a31' }
		},
		{ dark: false }
	);

	function createEditor() {
		if (!editorHost) return;
		editorView?.destroy();
		editorView = new EditorView({
			state: EditorState.create({
				doc: code,
				extensions: [
					basicSetup,
					python(),
					syntaxHighlighting(pythonHighlight),
					editorTheme,
					EditorView.contentAttributes.of({
						'aria-label': 'Редактор коду Python',
						spellcheck: 'false',
						autocapitalize: 'off',
						autocomplete: 'off'
					}),
					keymap.of([indentWithTab]),
					EditorView.updateListener.of((update) => {
						if (!update.docChanged) return;
						const next = update.state.doc.toString();
						if (next !== code) {
							code = next;
							onPersist?.({ code });
						}
					})
				]
			}),
			parent: editorHost
		});
	}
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

	const DATA_START = '# --- ДАНІ (не змінюй ці рядки) ---';
	const DATA_END = '# --- КІНЕЦЬ ДАНИХ ---';

	function withTestData(userCode: string, data: string): string {
		const startIdx = userCode.indexOf(DATA_START);
		const endIdx = userCode.indexOf(DATA_END);
		let body = userCode;
		if (startIdx >= 0 && endIdx > startIdx) {
			body = userCode.slice(0, startIdx) + userCode.slice(endIdx + DATA_END.length);
		}
		body = body.replace(/^\s*\n/, '');
		if (!data.trim()) return body;
		return `${DATA_START}\n${data.trimEnd()}\n${DATA_END}\n\n${body}`;
	}

	type ExecuteResult = {
		stdout: string;
		stderr: string;
		stopped: boolean;
		exitCode: number | null;
	};

	async function execute(
		source: string,
		timeoutMs?: number,
		live = false
	): Promise<ExecuteResult> {
		if (!nativeAvailable) {
			throw new Error('Python запускається лише в застосунку Logika Lab');
		}
		const result = await runNativePython({
			code: source,
			taskId: task.id,
			timeoutMs: timeoutMs ?? null,
			onStdout: (chunk) => {
				if (live && !destroyed) stdout += chunk;
			},
			onStderr: (chunk) => {
				if (live && !destroyed) stderr += chunk;
			}
		});
		return {
			stdout: result.stdout,
			stderr: result.stderr,
			stopped: result.stopped,
			exitCode: result.exitCode
		};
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
		createEditor();
	});

	onDestroy(() => {
		destroyed = true;
		editorView?.destroy();
		editorView = null;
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
		stdout = '';
		stderr = '';
		statusText = '';
		onPersist?.({ code });
		try {
			const result = await execute(code, undefined, true);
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
		stdout = '';
		stderr = '';
		statusText = '';
		onPersist?.({ code });
		try {
			if (resultCheck === 'auto') {
				if (testCases && testCases.length > 0) {
					let passed = 0;
					let failed: { index: number; stdout: string; stderr: string; runtime: boolean } | null = null;
					let firstOut: { stdout: string; stderr: string } | null = null;
					for (let index = 0; index < testCases.length; index++) {
						if (destroyed) return;
						statusText = `Тест ${index + 1}/${testCases.length}`;
						const source = withTestData(code, testCases[index].data);
						const result = await execute(source, 15000, false);
						if (result.stopped) {
							messageKind = 'neutral';
							message = 'Виконання зупинено.';
							return;
						}
						if (!firstOut) firstOut = { stdout: result.stdout, stderr: result.stderr };
						const timedOut = result.stderr.includes('[час виконання вичерпано]');
						const runtime =
							timedOut ||
							(result.exitCode !== null && result.exitCode !== 0) ||
							(result.stderr.trim().length > 0 && result.stdout.trim() === '');
						const ok =
							!runtime &&
							normalizeOutput(result.stdout) === normalizeOutput(testCases[index].expected);
						if (ok) {
							passed++;
							continue;
						}
						failed = { index, stdout: result.stdout, stderr: result.stderr, runtime };
						break;
					}
					if (failed) {
						stdout = failed.stdout;
						stderr = failed.stderr;
						messageKind = 'bad';
						if (failed.runtime) {
							message = `Помилка виконання на тесті ${failed.index + 1} із ${testCases.length} — подивись у консоль.`;
						} else if (failed.index === 0) {
							message = 'Результат не збігається з очікуваним. Спробуй ще раз.';
						} else {
							message = `Пройдено ${passed} з ${testCases.length} тестів. На прихованому тесті з іншими даними результат інший — код має працювати для будь-яких значень у блоці ДАНИХ.`;
						}
						return;
					}
					stdout = firstOut?.stdout ?? '';
					stderr = firstOut?.stderr ?? '';
					messageKind = 'ok';
					message =
						testCases.length > 1
							? `Правильно! Усі тести (${testCases.length}) пройдено.`
							: 'Правильно! Результат збігається з очікуваним.';
					onDone('done');
					return;
				}
				const result = await execute(code, 15000, false);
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

</script>

<div class="grid gap-3.5 font-sans">
	<div class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card">
		<div class="flex items-center gap-2 border-b-2 border-crust bg-cream-tint px-3.5 py-2">
			<span class="mr-7 flex gap-1.5" aria-hidden="true">
				<span class="h-2.5 w-2.5 rounded-full bg-coral"></span>
				<span class="h-2.5 w-2.5 rounded-full bg-lemon"></span>
				<span class="h-2.5 w-2.5 rounded-full bg-mint"></span>
			</span>
			<span class="font-mono text-sm font-bold text-cocoa">main.py</span>
			<span class="ml-auto rounded-full border-2 border-white/60 bg-lavender px-2.5 py-0.5 text-xs font-extrabold text-ink">Python</span>
		</div>
		<div class="bg-paper" bind:this={editorHost}></div>
	</div>

	{#if !nativeAvailable}
		<p class="m-0 rounded-control border-2 border-mint-ink/20 bg-mint px-3.5 py-2.5 text-sm font-bold text-mint-ink">
			Щоб запускати Python-код, відкрий сайт у застосунку <strong>Logika Lab</strong>.
		</p>
	{/if}

	{#if nativeAvailable && usesGraphics && busy}
		<p class="m-0 rounded-control border-2 border-peach/60 bg-lemon px-3.5 py-2.5 text-sm font-bold text-peach-ink">
			▶ Гра відкриється в окремому нативному вікні Python
		</p>
	{/if}

	{#if nativeAvailable && busy}
		<form class="flex items-center gap-2 rounded-control border-2 border-crust bg-paper p-2" onsubmit={submitStdin}>
			<span class="whitespace-nowrap font-mono text-sm font-bold text-ink">stdin ›</span>
			<input
				class="min-w-0 flex-1 rounded-xl border-2 border-crust bg-cream px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-peach-deep"
				bind:this={nativeStdinEl}
				bind:value={nativeStdin}
				placeholder="Введи відповідь програмі й натисни Enter"
				autocomplete="off"
				aria-label="Ввід для програми"
			/>
			<button class="min-h-9 rounded-control border-2 border-crust bg-paper px-3 text-sm font-extrabold text-ink" type="submit">Надіслати</button>
		</form>
	{/if}

	<div class="flex flex-wrap items-center gap-2.5">
		<button
			class="inline-flex min-h-10 items-center gap-2 rounded-control border-2 border-crust bg-paper px-4 text-sm font-extrabold text-ink transition hover:border-peach active:translate-y-px disabled:cursor-default disabled:opacity-50"
			onclick={runCode}
			disabled={busy || !nativeAvailable}
		>
			{running ? statusText || 'Запускаємо…' : '▶ Запустити код'}
		</button>
		<button
			class="inline-flex min-h-10 items-center gap-2 rounded-control bg-peach px-4 text-sm font-extrabold text-peach-ink shadow-btn-sm transition hover:bg-peach-light active:translate-y-[2px] active:shadow-none disabled:cursor-default disabled:opacity-45 disabled:shadow-none"
			onclick={check}
			disabled={busy || !nativeAvailable}
		>
			{checking ? statusText || 'Перевіряємо…' : 'Перевірити'}
		</button>
		{#if busy}
			<button
				class="min-h-10 rounded-control border-2 border-danger-border bg-danger-bg px-4 text-sm font-extrabold text-danger-ink transition hover:brightness-95 active:translate-y-px"
				onclick={handleStop}
			>■ Зупинити</button>
		{/if}
		{#if expected !== null}
			<span class="text-xs font-semibold text-cocoa">
				{#if testCases && testCases.length > 1}Перевірка на {testCases.length} наборах даних{:else}Очікуваний результат є в підзавданнях{/if}
			</span>
		{/if}
	</div>

	{#if message}
		<p
			class={`m-0 rounded-control border-2 px-3.5 py-2.5 text-sm font-extrabold ${messageKind === 'ok' ? 'border-mint-ink/20 bg-mint text-mint-ink' : messageKind === 'bad' ? 'border-danger-border bg-danger-bg text-danger-ink' : 'border-crust bg-cream-tint text-ink'}`}
			role="status"
		>
			{message}
		</p>
	{/if}

	<div class="overflow-hidden rounded-panel border-2 border-crust bg-cream-tint">
		<div class="flex items-center justify-between border-b-2 border-crust px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-cocoa">
			<span>Консоль</span>
			{#if stdout || stderr}
				<button
					class="rounded-full border-2 border-crust bg-paper px-2.5 py-0.5 text-[11px] font-extrabold normal-case tracking-normal text-ink transition hover:border-peach"
					onclick={() => { stdout = ''; stderr = ''; }}
				>Очистити</button>
			{/if}
		</div>
		{#if stdout || stderr}
			<pre class="m-0 min-h-14 overflow-x-auto whitespace-pre-wrap bg-paper px-3.5 py-3 font-mono text-sm leading-relaxed text-ink">{#if stdout}{stdout}{/if}{#if stderr}<span class="text-danger-ink">{stderr}</span>{/if}</pre>
		{:else}
			<p class="m-0 bg-paper px-3.5 py-3 text-sm font-semibold text-cocoa">Натисни «Запустити код», щоб побачити результат тут.</p>
		{/if}
	</div>

	{#if !code.trim()}
		<p class="m-0 text-xs font-semibold text-cocoa">Код порожній — напиши розв’язок у редакторі.</p>
	{/if}
</div>
