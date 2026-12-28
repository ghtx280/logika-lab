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

<div class="achievement-task">
	{#if googleSlides.length}
		<div class="slides">
			{#each googleSlides as slide, i (i)}
				<iframe
					src={String(slide.url)}
					title={`Матеріал ${i + 1}`}
					loading="lazy"
					allowfullscreen
				></iframe>
			{/each}
		</div>
	{:else}
		<p class="muted">Це довідковий матеріал. Переглянь його та познач як опрацьований.</p>
	{/if}
	<div class="actions">
		<button class="btn btn-primary" onclick={markViewed} disabled={viewed}>
			{viewed ? 'Опрацьовано ✓' : 'Готово, ознайомився'}
		</button>
	</div>
</div>

<style>
	.achievement-task {
		display: grid;
		gap: 14px;
	}

	.slides {
		display: grid;
		gap: 12px;
	}

	.slides iframe {
		width: 100%;
		height: 420px;
		border: 1px solid var(--line);
		border-radius: 14px;
		background: var(--accent-text);
	}

	.muted {
		margin: 0;
		color: var(--muted);
	}

	.actions {
		display: flex;
		gap: 10px;
	}
</style>
