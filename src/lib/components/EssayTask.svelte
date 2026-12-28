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

<div class="essay-task">
	{#if questionHtml}
		<div class="question card-inner">
			<Rich html={questionHtml} />
		</div>
	{/if}
	{#if mediaImages.length}
		<div class="essay-media">
			{#each mediaImages as id (id)}
				<img src={`/api/logika/media/${id}`} alt="Матеріал завдання" />
			{/each}
		</div>
	{/if}
	<textarea
		class="essay-input"
		rows="6"
		placeholder="Напиши свою відповідь тут…"
		value={answer}
		oninput={onAnswerInput}
		disabled={sent}
	></textarea>
	<div class="actions">
		<button class="btn btn-primary" onclick={submit} disabled={sent || !answer.trim()}>
			{sent ? 'Збережено' : 'Надіслати на перевірку'}
		</button>
		{#if sent}
			<span class="message ok">Відповідь збережено локально. У MVP відправка на платформу вимкнена.</span>
		{/if}
	</div>
</div>

<style>
	.essay-task {
		display: grid;
		gap: 13px;
	}

	.card-inner {
		padding: 15px 17px;
		border: 1px solid var(--line);
		border-radius: 13px;
		background: var(--surface);
	}

	.essay-media {
		display: grid;
		gap: 10px;
	}

	.essay-media img {
		max-width: 100%;
		height: auto;
		border-radius: 12px;
		border: 1px solid var(--line);
	}

	.essay-input {
		width: 100%;
		padding: 14px 16px;
		border: 1px solid var(--surface-2);
		border-radius: 14px;
		background: var(--bg);
		color: var(--text);
		font-size: 0.96rem;
		line-height: 1.5;
		outline: none;
		resize: vertical;
	}

	.essay-input:focus {
		border-color: var(--brand);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12px;
	}

	.message {
		font-size: 0.87rem;
		font-weight: 600;
	}

	.message.ok {
		color: var(--text);
	}
</style>
