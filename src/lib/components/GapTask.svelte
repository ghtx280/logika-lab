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

<div class="grid gap-4 font-sans">
	<div
		class={`overflow-x-auto rounded-panel border-2 border-crust bg-paper px-4 py-4 font-mono text-[0.94rem] leading-loose [&_p]:mb-1 [&_p]:whitespace-pre-wrap [&_p:last-child]:mb-0 [&_.gap-input]:mx-1 [&_.gap-input]:inline-block [&_.gap-input]:h-8 [&_.gap-input]:min-w-[76px] [&_.gap-input]:max-w-[240px] [&_.gap-input]:rounded-lg [&_.gap-input]:border-2 [&_.gap-input]:border-crust [&_.gap-input]:bg-cream [&_.gap-input]:px-2 [&_.gap-input]:font-mono [&_.gap-input]:text-sm [&_.gap-input]:font-bold [&_.gap-input]:text-ink [&_.gap-input]:outline-none [&_.gap-input:focus]:border-peach-deep [&_.gap-input.wrong]:border-danger-border [&_.gap-input.wrong]:bg-danger-bg [&_.gap-input.right]:border-mint-ink/50 [&_.gap-input.right]:bg-mint ${count === 0 ? 'hidden' : ''}`}
		bind:this={container}
	></div>
	{#if count === 0}
		<p class="m-0 text-sm font-semibold text-cocoa">Не вдалося прочитати завдання з пропусками.</p>
	{/if}

	{#if count > 0}
		<div class="flex flex-wrap items-center gap-3.5">
			<button
				class="btn-plush"
				onclick={check}
			>Перевірити</button>
			{#if message}
				<span
					class={`rounded-control border-2 px-3 py-1.5 text-sm font-extrabold ${ok ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
					role="status"
				>{message}</span>
			{/if}
		</div>
	{/if}
</div>
