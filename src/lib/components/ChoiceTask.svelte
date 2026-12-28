<script lang="ts">
	import type { ParsedTask, TaskQuestion, TaskQuestionAnswer } from '#lib/types';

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

	function choiceTypeValue(q: TaskQuestion): string {
		const ct = q.choiceType;
		if (ct && typeof ct === 'object' && typeof ct.value === 'string') return ct.value.toUpperCase();
		if (typeof ct === 'string') return ct.toUpperCase();
		return '';
	}

	function isMultipleQuestion(q: TaskQuestion): boolean {
		const ct = choiceTypeValue(q);
		if (ct === 'SINGLE') return false;
		if (ct === 'MANUAL' || ct === 'MULTIPLE' || ct === 'MULTI') return true;
		if (q.answerType === 'multiple') return true;
		return (q.answerList ?? []).filter((a) => a.isCorrect).length > 1;
	}

	function answerMediaId(answer: TaskQuestionAnswer): number | null {
		const id = answer.mediaDto && typeof answer.mediaDto.id === 'number' ? answer.mediaDto.id : null;
		return id !== null && Number.isFinite(id) && id > 0 ? id : null;
	}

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
						onclick={() => toggle(qi, answer.id, isMultipleQuestion(q))}
						aria-pressed={(selected[qi] ?? []).includes(answer.id)}
					>
						<span class="marker" aria-hidden="true">{isMultipleQuestion(q) ? '☐' : '○'}</span>
						{#if answerMediaId(answer) !== null}
							<img
								class="answer-image"
								src={`/api/logika/media/${answerMediaId(answer)}`}
								alt={answer.text || `Варіант відповіді ${ai + 1}`}
							/>
						{:else}
							<span class="answer-text">{answer.text}</span>
						{/if}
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
		color: var(--text);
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
		border: 1px solid var(--line);
		border-radius: 14px;
		background: var(--surface);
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
		border-color: var(--accent-border);
		background: var(--surface);
	}

	.answer.selected {
		border-color: var(--accent-border);
		background: var(--accent-soft);
		box-shadow: 0 0 0 1px var(--accent-soft);
	}

	.answer.correct {
		border-color: var(--good-soft);
		background: var(--good-soft);
	}

	.answer.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}

	.answer.missed {
		border-style: dashed;
		border-color: var(--good-soft);
	}

	.marker {
		flex: none;
		color: var(--muted);
		font-size: 1rem;
		line-height: 1.35;
	}

	.answer.selected .marker {
		color: var(--text);
	}

	.answer-text {
		font-weight: 550;
		white-space: pre-wrap;
	}

	.answer-image {
		display: block;
		max-width: min(100%, 420px);
		max-height: 240px;
		object-fit: contain;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--bg-2);
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 14px;
	}

	.message {
		color: var(--bad);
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
