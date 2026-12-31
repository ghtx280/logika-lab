<script lang="ts">
	import Rich from './Rich.svelte';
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

	const extra = $derived((task.contentExtra ?? {}) as Record<string, unknown>);
	const questionHtml = $derived(typeof extra.question === 'string' ? extra.question : '');
	const mediaImages = $derived(
		Array.isArray((extra.media as Record<string, unknown> | undefined)?.image)
			? ((extra.media as Record<string, unknown>).image as Array<Record<string, unknown>>)
					.map((img) => {
						const mediaDto = (img.mediaDto ?? {}) as Record<string, unknown>;
						return typeof mediaDto.id === 'number' ? mediaDto.id : null;
					})
					.filter((id): id is number => id !== null)
			: []
	);
	// svelte-ignore state_referenced_locally
	let answer = $state(typeof initial?.text === 'string' ? initial.text : '');
	let sent = $state(false);

	function onAnswerInput(event: Event) {
		answer = (event.currentTarget as HTMLTextAreaElement).value;
		onPersist?.({ text: answer });
	}

	function submit() {
		if (!answer.trim()) return;
		onPersist?.({ text: answer });
		sent = true;
		onDone('review');
	}
</script>

<div class="grid gap-3.5 font-sans">
	{#if questionHtml}
		<div class="rounded-panel border-2 border-crust bg-paper px-4 py-3.5 shadow-card">
			<Rich html={questionHtml} />
		</div>
	{/if}
	{#if mediaImages.length}
		<div class="grid gap-2.5">
			{#each mediaImages as id (id)}
				<img class="max-w-full rounded-xl border-2 border-crust" src={`/api/logika/media/${id}`} alt="Матеріал завдання" />
			{/each}
		</div>
	{/if}
	<textarea
		class="w-full resize-y rounded-panel border-2 border-crust bg-paper px-4 py-3.5 text-base font-semibold leading-relaxed text-ink outline-none transition focus:border-peach-deep focus:shadow-[0_0_0_4px_rgba(227,154,98,0.25)] disabled:opacity-60"
		rows="6"
		placeholder="Напиши свою відповідь тут…"
		value={answer}
		oninput={onAnswerInput}
		disabled={sent}
	></textarea>
	<div class="flex flex-wrap items-center gap-3">
		<button
			class="btn-plush"
			onclick={submit}
			disabled={sent || !answer.trim()}
		>
			{sent ? 'Збережено' : 'Надіслати на перевірку'}
		</button>
		{#if sent}
			<span class="rounded-control border-2 border-mint-ink/20 bg-mint px-3 py-1.5 text-sm font-extrabold text-mint-ink">Відповідь збережено локально. У MVP відправка на платформу вимкнена.</span>
		{/if}
	</div>
</div>
