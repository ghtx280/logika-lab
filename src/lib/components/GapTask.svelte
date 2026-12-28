<script lang="ts">
	import { onMount } from 'svelte';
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
	const initialValues = Array.isArray(initial?.values)
		? initial.values.filter((v): v is string => typeof v === 'string')
		: [];
	let container = $state<HTMLDivElement | null>(null);
	let expected: string[] = [];
	let count = $state(0);
	let message = $state('');
	let ok = $state(false);

	onMount(() => {
		if (!container) return;
		const extra = (task.contentExtra ?? {}) as Record<string, unknown>;
		const html = typeof extra.html === 'string' ? extra.html : '';
		if (!html) return;
		const doc = new DOMParser().parseFromString(html, 'text/html');
		const spans = Array.from(doc.querySelectorAll('span[data-gap]'));
		expected = spans.map((span) => span.getAttribute('data-gap') ?? '');
		spans.forEach((span, index) => {
			const input = doc.createElement('input');
			input.type = 'text';
			input.className = 'gap-input';
			input.dataset.index = String(index);
			input.autocomplete = 'off';
			input.spellcheck = false;
			input.setAttribute('aria-label', `Пропуск ${index + 1}`);
			input.value = initialValues[index] ?? '';
			input.addEventListener('input', () => {
				input.classList.remove('wrong', 'right');
				message = '';
				ok = false;
				const values = Array.from(
					container?.querySelectorAll<HTMLInputElement>('input.gap-input') ?? []
				).map((el) => el.value);
				onPersist?.({ values });
			});
			span.replaceWith(input);
		});
		container.replaceChildren(...Array.from(doc.body.childNodes));
		count = spans.length;
	});

	function normalize(value: string): string {
		const extra = (task.contentExtra ?? {}) as Record<string, unknown>;
		const trim = value.replace(/\u00a0/g, ' ').trim().replace(/[ \t]+/g, ' ');
		return extra.notCheckSpelling ? trim.toLowerCase() : trim;
	}

	function check() {
		if (!container) return;
		const inputs = Array.from(container.querySelectorAll<HTMLInputElement>('input.gap-input'));
		if (!inputs.length) return;
		let allOk = true;
		inputs.forEach((input, index) => {
			const right = normalize(input.value) === normalize(expected[index] ?? '');
			input.classList.toggle('right', right);
			input.classList.toggle('wrong', !right);
			if (!right) allOk = false;
		});
		ok = allOk;
		onPersist?.({ values: inputs.map((input) => input.value) });
		if (allOk) {
			message = 'Усі пропуски заповнені правильно!';
			onDone('done');
		} else {
			message = 'Десь є помилка — перевір підсвічені пропуски.';
		}
	}
</script>

<div class="gap-task">
	<div class={`gap-editor ${count === 0 ? 'hidden' : ''}`} bind:this={container}></div>
	{#if count === 0}
		<p class="empty">Не вдалося прочитати завдання з пропусками.</p>
	{/if}

	{#if count > 0}
		<div class="actions">
			<button class="btn btn-primary" onclick={check}>Перевірити</button>
			{#if message}
				<span class={`message ${ok ? 'ok' : ''}`} role="status">{message}</span>
			{/if}
		</div>
	{/if}
</div>

<style>
	.gap-task {
		display: grid;
		gap: 16px;
	}

	.hidden {
		display: none;
	}

	.gap-editor {
		padding: 16px 18px;
		border: 1px solid var(--line);
		border-radius: 14px;
		background: var(--bg-2);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.94rem;
		line-height: 1.8;
		overflow-x: auto;
	}

	.gap-editor :global(p) {
		margin: 0 0 0.35em;
		white-space: pre-wrap;
	}

	.gap-editor :global(p:last-child) {
		margin-bottom: 0;
	}

	.gap-editor :global(.gap-input) {
		display: inline-block;
		min-width: 76px;
		max-width: 240px;
		height: 30px;
		margin: 0 4px;
		padding: 0 9px;
		border: 1.5px solid #3a4767;
		border-radius: 8px;
		background: var(--bg-2);
		color: var(--warn);
		font: inherit;
		font-size: 0.92rem;
		outline: none;
		vertical-align: baseline;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.gap-editor :global(.gap-input:focus) {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}

	.gap-editor :global(.gap-input.wrong) {
		border-color: var(--bad);
		background: var(--bad-soft);
	}

	.gap-editor :global(.gap-input.right) {
		border-color: var(--good);
		background: var(--good-soft);
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 14px;
	}

	.message {
		color: var(--bad);
		font-weight: 600;
		font-size: 0.92rem;
	}

	.message.ok {
		color: var(--good);
	}

	.empty {
		margin: 0;
		color: var(--muted);
	}
</style>
