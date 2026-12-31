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

<div class="grid gap-4 font-sans">
	{#each questions as q, qi (qi)}
		<section class="grid gap-2.5">
			{#if q.title}
				<h3 class="m-0 font-display text-lg font-bold leading-snug text-ink">{q.title}</h3>
			{/if}
			{#if q.question}
				<p class="m-0 text-sm font-semibold leading-relaxed text-ink-soft">{q.question}</p>
			{/if}
			<div class="grid gap-2">
				{#each q.answerList ?? [] as answer, ai (answer.id)}
					<button
						type="button"
						class={`flex w-full items-start gap-3 rounded-control border-2 px-4 py-3 text-left text-sm font-bold leading-snug transition active:translate-y-px ${
							stateClass(qi, answer.id) === 'correct'
								? 'border-mint-ink/30 bg-mint text-mint-ink'
								: stateClass(qi, answer.id) === 'wrong'
									? 'border-danger-border bg-danger-bg text-danger-ink'
									: stateClass(qi, answer.id) === 'missed'
										? 'border-dashed border-mint-ink/40 bg-mint/40 text-ink'
										: (selected[qi] ?? []).includes(answer.id)
											? 'border-peach bg-lemon text-peach-ink'
											: 'border-crust bg-paper text-ink-soft hover:border-peach hover:bg-cream-tint'
						}`}
						onclick={() => toggle(qi, answer.id, isMultipleQuestion(q))}
						aria-pressed={(selected[qi] ?? []).includes(answer.id)}
					>
						<span class="shrink-0 text-base font-extrabold text-peach-shadow" aria-hidden="true">{isMultipleQuestion(q) ? ((selected[qi] ?? []).includes(answer.id) ? '☑' : '☐') : (selected[qi] ?? []).includes(answer.id) ? '●' : '○'}</span>
						{#if answerMediaId(answer) !== null}
							<img
								class="block max-h-60 max-w-full rounded-xl border-2 border-crust bg-paper object-contain"
								src={`/api/logika/media/${answerMediaId(answer)}`}
								alt={answer.text || `Варіант відповіді ${ai + 1}`}
							/>
						{:else}
							<span class="min-w-0 whitespace-pre-wrap break-words">{answer.text}</span>
						{/if}
					</button>
				{/each}
			</div>
		</section>
	{/each}

	{#if !questions.length}
		<p class="m-0 text-sm font-semibold text-cocoa">У цьому завданні немає питань для вибору.</p>
	{/if}

	<div class="flex flex-wrap items-center gap-3.5">
		<button
			class="btn-plush"
			onclick={check}
			disabled={!questions.length}
		>Перевірити</button>
		{#if message}
			<span
				class={`rounded-control border-2 px-3 py-1.5 text-sm font-extrabold ${checked && message.startsWith('Правильно') ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
				role="status"
			>{message}</span>
		{/if}
	</div>
</div>
