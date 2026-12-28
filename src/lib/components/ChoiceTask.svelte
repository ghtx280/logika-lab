<script lang="ts">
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

	const questions = $derived(task.questionList ?? []);

	function readSelected(raw: unknown): Record<number, string[]> {
		const out: Record<number, string[]> = {};
		if (!raw || typeof raw !== 'object') return out;
		for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
			const idx = Number(key);
			if (!Number.isFinite(idx)) continue;
			if (Array.isArray(value)) out[idx] = value.filter((v): v is string => typeof v === 'string');
		}
		return out;
	}

	// svelte-ignore state_referenced_locally
	let selected = $state<Record<number, string[]>>(readSelected(initial?.selected));
	let checked = $state(false);
	let message = $state('');

	function toggle(qi: number, answerId: string, multiple: boolean) {
		if (checked) {
			checked = false;
			message = '';
		}
		const current = selected[qi] ?? [];
		const next = { ...selected };
		if (multiple) {
			next[qi] = current.includes(answerId)
				? current.filter((id) => id !== answerId)
				: [...current, answerId];
		} else {
			next[qi] = [answerId];
		}
		selected = next;
		onPersist?.({ selected: next });
	}

	function check() {
		if (!questions.length) return;
		let allOk = true;
		for (let qi = 0; qi < questions.length; qi++) {
			const q = questions[qi];
			const correct = (q.answerList ?? [])
				.filter((a) => a.isCorrect)
				.map((a) => a.id)
				.sort();
			const chosen = [...(selected[qi] ?? [])].sort();
			if (correct.length === 0 || JSON.stringify(correct) !== JSON.stringify(chosen)) allOk = false;
		}
		onPersist?.({ selected });
		checked = true;
		if (allOk) {
			message = 'Правильно! Так тримати.';
			onDone('done');
		} else {
			message = 'Не зовсім — перевір вибір і спробуй ще раз.';
		}
	}

	function stateClass(qi: number, answerId: string): string {
		if (!checked) return '';
		const current = questions[qi];
		const chosen = selected[qi] ?? [];
		const answer = (current.answerList ?? []).find((a) => a.id === answerId);
		if (!answer) return '';
		if (chosen.includes(answerId)) return answer.isCorrect ? 'correct' : 'wrong';
		if (answer.isCorrect) return 'missed';
		return '';
	}
</script>

<div class="choice-task">
	{#each questions as q, qi (qi)}
		<section class="question">
			{#if q.title}
				<h3>{q.title}</h3>
			{/if}
			{#if q.question}
				<p class="q-text">{q.question}</p>
			{/if}
			<div class="answers">
				{#each q.answerList ?? [] as answer, ai (answer.id)}
					<button
						type="button"
						class={`answer ${stateClass(qi, answer.id)} ${(selected[qi] ?? []).includes(answer.id) ? 'selected' : ''}`}
						onclick={() => toggle(qi, answer.id, q.choiceType === 'MULTIPLE')}
						aria-pressed={(selected[qi] ?? []).includes(answer.id)}
					>
						<span class="marker" aria-hidden="true">{q.choiceType === 'MULTIPLE' ? '☐' : '○'}</span>
						<span class="answer-text">{answer.text}</span>
					</button>
				{/each}
			</div>
		</section>
	{/each}

	{#if !questions.length}
		<p class="empty">У цьому завданні немає питань для вибору.</p>
	{/if}

	<div class="actions">
		<button class="btn btn-primary" onclick={check} disabled={!questions.length}>Перевірити</button>
		{#if message}
			<span class={`message ${checked && message.startsWith('Правильно') ? 'ok' : ''}`} role="status">{message}</span>
		{/if}
	</div>
</div>

<style>
	.choice-task {
		display: grid;
		gap: 18px;
	}

	.question {
		display: grid;
		gap: 10px;
	}

	.question h3 {
		margin: 0;
		font-size: 1.06rem;
		line-height: 1.4;
	}

	.q-text {
		margin: 0;
		color: #cbd3ea;
	}

	.answers {
		display: grid;
		gap: 9px;
	}

	.answer {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		width: 100%;
		padding: 14px 16px;
		border: 1px solid #263149;
		border-radius: 14px;
		background: rgba(9, 13, 24, 0.45);
		text-align: left;
		line-height: 1.4;
		transition:
			transform 0.14s ease,
			border-color 0.14s ease,
			background 0.14s ease,
			box-shadow 0.14s ease;
	}

	.answer:hover {
		transform: translateX(3px);
		border-color: rgba(139, 124, 246, 0.45);
		background: rgba(24, 33, 55, 0.9);
	}

	.answer.selected {
		border-color: rgba(139, 124, 246, 0.7);
		background: rgba(139, 124, 246, 0.14);
		box-shadow: 0 0 0 1px rgba(139, 124, 246, 0.2);
	}

	.answer.correct {
		border-color: rgba(87, 227, 154, 0.7);
		background: rgba(87, 227, 154, 0.12);
	}

	.answer.wrong {
		border-color: rgba(255, 107, 125, 0.7);
		background: rgba(255, 107, 125, 0.12);
	}

	.answer.missed {
		border-style: dashed;
		border-color: rgba(87, 227, 154, 0.55);
	}

	.marker {
		flex: none;
		color: #8d98b3;
		font-size: 1rem;
		line-height: 1.35;
	}

	.answer.selected .marker {
		color: #c8beff;
	}

	.answer-text {
		font-weight: 550;
		white-space: pre-wrap;
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 14px;
	}

	.message {
		color: #ffb3bd;
		font-size: 0.92rem;
		font-weight: 600;
	}

	.message.ok {
		color: var(--good);
	}

	.empty {
		margin: 0;
		color: var(--muted);
	}
</style>
