<script lang="ts">
	import type { ParsedTask } from '#lib/types';

	let {
		task,
		onDone
	}: {
		task: ParsedTask;
		onDone: (status: 'done' | 'review') => void;
	} = $props();

	const extra = $derived((task.contentExtra ?? {}) as Record<string, unknown>);
	const media = $derived((extra.media ?? {}) as Record<string, unknown>);
	const googleSlides = $derived(
		Array.isArray(media.google)
			? (media.google as Array<Record<string, unknown>>).filter((g) => typeof g.url === 'string')
			: []
	);
	let viewed = $state(false);

	function markViewed() {
		viewed = true;
		onDone('done');
	}
</script>

<div class="grid gap-3.5 font-sans">
	{#if googleSlides.length}
		<div class="grid gap-3">
			{#each googleSlides as slide, i (i)}
				<iframe
					class="h-[420px] w-full rounded-panel border-2 border-crust bg-white"
					src={String(slide.url)}
					title={`Матеріал ${i + 1}`}
					loading="lazy"
					allowfullscreen
				></iframe>
			{/each}
		</div>
	{:else}
		<p class="m-0 text-sm font-semibold text-cocoa">
			Це довідковий матеріал. Переглянь його та познач як опрацьований.
		</p>
	{/if}
	<div class="flex gap-2.5">
		<button
			class="btn-plush disabled:cursor-default disabled:opacity-50 disabled:shadow-none"
			onclick={markViewed}
			disabled={viewed}
		>
			{viewed ? 'Опрацьовано ✓' : 'Готово, ознайомився'}
		</button>
	</div>
</div>
