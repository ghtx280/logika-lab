<script lang="ts">
	import { onMount } from 'svelte';
	import type { PlantAnswer, PlantOption, PublicPlantQuestion } from './plantTypes';

	let {
		task,
		solved = false,
		submitting = false,
		feedback = null,
		onSubmit,
		onBack = undefined
	}: {
		task: PublicPlantQuestion;
		solved?: boolean;
		submitting?: boolean;
		feedback?: { correct: boolean; message: string } | null;
		onSubmit: (answer: PlantAnswer) => void | Promise<void>;
		onBack?: () => void;
	} = $props();

	let selected = $state<string[]>([]);
	let matches = $state<Record<string, string>>({});
	let activeLeft = $state<string | null>(null);
	let order = $state<PlantOption[]>([]);
	let text = $state('');
	let localError = $state('');

	function shuffle<T>(list: T[]): T[] {
		const arr = [...list];
		for (let i = arr.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[arr[i], arr[j]] = [arr[j], arr[i]];
		}
		return arr;
	}

	onMount(() => {
		if (task.kind === 'sequence') order = shuffle(task.items);
	});

	function toggleOption(id: string) {
		if (solved || submitting) return;
		if (task.kind === 'choice-multi') {
			selected = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
		} else {
			selected = [id];
		}
	}

	function pickRight(rightId: string) {
		if (solved || submitting || !activeLeft) return;
		const next: Record<string, string> = {};
		for (const [lid, rid] of Object.entries(matches)) {
			if (rid !== rightId && lid !== activeLeft) next[lid] = rid;
		}
		next[activeLeft] = rightId;
		matches = next;
		activeLeft = null;
	}

	function move(index: number, delta: number) {
		const swap = index + delta;
		if (swap < 0 || swap >= order.length) return;
		const next = [...order];
		[next[index], next[swap]] = [next[swap], next[index]];
		order = next;
	}

	function assignedForRight(rightId: string): string | null {
		for (const [lid, rid] of Object.entries(matches)) {
			if (rid === rightId) return lid;
		}
		return null;
	}

	function leftLabel(leftId: string): string {
		const rid = matches[leftId];
		if (!rid || task.kind !== 'match') return '';
		const idx = task.right.findIndex((r) => r.id === rid);
		return idx >= 0 ? String.fromCharCode(65 + idx) : '';
	}

	async function submit() {
		localError = '';
		if (submitting || solved) return;
		if (task.kind === 'choice' || task.kind === 'choice-multi') {
			if (!selected.length) {
				localError = 'Обери варіант відповіді.';
				return;
			}
			await onSubmit({ selected });
		} else if (task.kind === 'match') {
			if (Object.keys(matches).length < task.left.length) {
				localError = 'З’єднай усі пари.';
				return;
			}
			await onSubmit({ matches });
		} else if (task.kind === 'sequence') {
			await onSubmit({ order: order.map((item) => item.id) });
		} else if (task.kind === 'fill') {
			if (!text.trim()) {
				localError = 'Впиши відповідь.';
				return;
			}
			await onSubmit({ text });
		}
	}
</script>

<div class="grid min-w-0 gap-2.5">
	<div class="flex flex-wrap items-center justify-between gap-2.5">
		{#if onBack}
			<button
				type="button"
				class="min-h-8 rounded-full border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink transition hover:border-peach disabled:opacity-50"
				onclick={onBack}
				disabled={submitting}
			>
				← До завдань
			</button>
		{/if}
		<span class="ml-auto rounded-full border-2 border-crust bg-cream-tint px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
			{#if task.kind === 'choice'}Один варіант
			{:else if task.kind === 'choice-multi'}Кілька варіантів
			{:else if task.kind === 'match'}Пари
			{:else if task.kind === 'sequence'}Послідовність
			{:else}Заповни пропуск{/if}
		</span>
	</div>

	<p class="m-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-display text-base font-bold leading-snug text-ink">{task.prompt}</p>

	{#if task.kind === 'choice' || task.kind === 'choice-multi'}
		<p class="m-0 text-xs font-semibold text-cocoa">
			{task.kind === 'choice-multi' ? 'Познач усі правильні варіанти.' : 'Обери правильний варіант.'}
		</p>
		<div class="grid min-w-0 gap-2" role="group" aria-label="Варіанти відповіді">
			{#each task.options as option (option.id)}
				<button
					type="button"
					class={`flex w-full min-w-0 items-start gap-2.5 rounded-control border-2 px-3.5 py-2.5 text-left text-sm font-bold leading-snug transition active:translate-y-px ${selected.includes(option.id) ? 'border-peach bg-lemon text-peach-ink' : 'border-crust bg-paper text-ink-soft hover:border-peach/70'}`}
					aria-pressed={selected.includes(option.id)}
					disabled={solved || submitting}
					onclick={() => toggleOption(option.id)}
				>
					<span class="shrink-0 text-base font-extrabold text-peach-shadow" aria-hidden="true">
						{task.kind === 'choice-multi' ? (selected.includes(option.id) ? '☑' : '☐') : selected.includes(option.id) ? '●' : '○'}
					</span>
					<span class="min-w-0 flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{option.text}</span>
				</button>
			{/each}
		</div>
	{:else if task.kind === 'match'}
		<p class="m-0 text-xs font-semibold text-cocoa">Натисни елемент ліворуч, потім відповідний праворуч.</p>
		<div class="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2.5">
			<div class="grid min-w-0 content-start gap-2">
				{#each task.left as item (item.id)}
					<button
						type="button"
						class={`flex min-h-10 w-full min-w-0 items-center gap-2 rounded-control border-2 px-2.5 py-1.5 text-left text-sm font-bold leading-snug transition active:translate-y-px ${activeLeft === item.id ? 'border-peach bg-lemon' : matches[item.id] ? 'border-peach/60 bg-lemon/30' : 'border-crust bg-paper hover:border-peach/70'}`}
						disabled={solved || submitting}
						onclick={() => (activeLeft = activeLeft === item.id ? null : item.id)}
					>
						<span class="min-w-0 flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{item.text}</span>
						{#if leftLabel(item.id)}
							<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-peach text-xs font-extrabold text-peach-ink shadow-chip">{leftLabel(item.id)}</span>
						{/if}
					</button>
				{/each}
			</div>
			<div class="grid min-w-0 content-start gap-2">
				{#each task.right as item, idx (item.id)}
					<button
						type="button"
						class={`flex min-h-10 w-full min-w-0 items-center gap-2 rounded-control border-2 px-2.5 py-1.5 text-left text-sm font-bold leading-snug transition active:translate-y-px ${assignedForRight(item.id) ? 'border-peach/60 bg-lemon/30' : 'border-crust bg-paper hover:border-peach/70'}`}
						disabled={solved || submitting}
						onclick={() => pickRight(item.id)}
					>
						<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-cream-tint text-xs font-extrabold text-cocoa">{String.fromCharCode(65 + idx)}</span>
						<span class="min-w-0 flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{item.text}</span>
					</button>
				{/each}
			</div>
		</div>
	{:else if task.kind === 'sequence'}
		<p class="m-0 text-xs font-semibold text-cocoa">Розставте кроки в правильному порядку стрілками.</p>
		<ol class="m-0 grid list-none gap-2 p-0">
			{#each order as item, i (item.id)}
				<li class="flex items-center gap-2.5 rounded-control border-2 border-crust bg-paper px-2.5 py-2 text-sm font-bold">
					<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-cream-tint text-xs font-extrabold tabular-nums text-cocoa">{i + 1}</span>
					<span class="min-w-0 flex-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-snug">{item.text}</span>
					<span class="flex shrink-0 gap-1">
						<button
							type="button"
							class="grid h-8 w-8 place-items-center rounded-lg border-2 border-crust bg-cream-tint text-base font-extrabold text-ink transition hover:border-peach disabled:opacity-35"
							aria-label="Вгору"
							disabled={i === 0 || solved || submitting}
							onclick={() => move(i, -1)}
						>↑</button>
						<button
							type="button"
							class="grid h-8 w-8 place-items-center rounded-lg border-2 border-crust bg-cream-tint text-base font-extrabold text-ink transition hover:border-peach disabled:opacity-35"
							aria-label="Вниз"
							disabled={i === order.length - 1 || solved || submitting}
							onclick={() => move(i, 1)}
						>↓</button>
					</span>
				</li>
			{/each}
		</ol>
	{:else if task.kind === 'fill'}
		<p class="m-0 text-xs font-semibold text-cocoa">Впиши пропущене слово або вираз.</p>
		<div class="flex min-w-0 flex-wrap items-center gap-1.5">
			<span class="min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-mono text-sm text-ink">{task.before}</span>
			<input
				type="text"
				class="min-h-10 w-full min-w-[140px] flex-1 rounded-control border-2 border-crust bg-paper px-3 py-1.5 font-mono text-sm font-bold text-ink outline-none transition focus:border-peach-deep focus:shadow-[0_0_0_4px_rgba(227,154,98,0.25)] sm:w-auto"
				aria-label="Відповідь"
				bind:value={text}
				disabled={solved || submitting}
				autocomplete="off"
				spellcheck="false"
				placeholder="…"
			/>
			<span class="min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-mono text-sm text-ink">{task.after}</span>
		</div>
	{/if}

	{#if localError}
		<p class="m-0 rounded-control border-2 border-danger-border bg-danger-bg px-3 py-2 text-sm font-bold text-danger-ink" role="alert">{localError}</p>
	{/if}
	{#if feedback}
		<p
			class={`m-0 rounded-control border-2 px-3 py-2 text-sm font-bold ${feedback.correct ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
			role="status"
		>
			{feedback.message}
		</p>
	{/if}

	<div class="flex flex-wrap items-center justify-end gap-2">
		{#if solved}
			<span class="rounded-full border-2 border-mint-ink/20 bg-mint px-3 py-1.5 text-sm font-extrabold text-mint-ink">✓ Виконано</span>
		{:else}
			<button
				type="button"
				class="min-h-10 rounded-control bg-peach px-5 text-sm font-extrabold text-peach-ink shadow-btn-sm transition hover:bg-peach-light active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:shadow-none"
				onclick={submit}
				disabled={submitting}
			>
				{submitting ? 'Перевіряємо…' : 'Перевірити'}
			</button>
		{/if}
	</div>
</div>
