<script lang="ts">
	import Rich from './Rich.svelte';
	import ChoiceTask from './ChoiceTask.svelte';
	import GapTask from './GapTask.svelte';
	import PythonTask from './PythonTask.svelte';
	import MatchTask from './MatchTask.svelte';
	import SequenceTask from './SequenceTask.svelte';
	import EssayTask from './EssayTask.svelte';
	import AchievementTask from './AchievementTask.svelte';
	import type { ParsedTask } from '#lib/types';

	let {
		task,
		status = undefined,
		onDone,
		onNext = undefined,
		hasNext = false,
		initial = null,
		onPersist = undefined
	}: {
		task: ParsedTask;
		status?: string;
		onDone: (status: 'done' | 'review') => void;
		onNext?: () => void;
		hasNext?: boolean;
		initial?: Record<string, unknown> | null;
		onPersist?: (answer: Record<string, unknown>) => void;
	} = $props();

	const title = $derived(task.title?.trim() || task.name);
	type SubtaskImage = { id: number; link: string; title: string; alt: string };
	function subtaskMediaImages(media: unknown): SubtaskImage[] {
		if (!media || typeof media !== 'object') return [];
		const list = (media as Record<string, unknown>).image;
		if (!Array.isArray(list)) return [];
		const out: SubtaskImage[] = [];
		for (const raw of list) {
			if (!raw || typeof raw !== 'object') continue;
			const item = raw as Record<string, unknown>;
			const mediaDto = item.mediaDto && typeof item.mediaDto === 'object' ? (item.mediaDto as Record<string, unknown>) : null;
			const id = mediaDto && typeof mediaDto.id === 'number' ? mediaDto.id : null;
			if (!id || id <= 0) continue;
			out.push({
				id,
				link: typeof item.link === 'string' ? item.link : '',
				title: typeof item.title === 'string' ? item.title : '',
				alt: typeof item.description === 'string' && item.description ? item.description : typeof item.title === 'string' && item.title ? item.title : 'Матеріал завдання'
			});
		}
		return out;
	}
	const labels: Record<string, string> = {
		CHOICE: 'Вибір відповіді',
		GAP_TEXT: 'Заповни пропуски',
		PYTHON: 'Python-код',
		DND: 'Перетягування',
		MATCH: 'Відповідності',
		SEQUENCE: 'Послідовність',
		ESSAY: 'Розгорнута відповідь',
		ACHIEVEMENT: 'Довідник'
	};
</script>

<article class="grid gap-4 font-sans">
	<header class="flex items-start justify-between gap-4">
		<div class="min-w-0">
			<p class="mb-1.5 mt-0 text-xs font-extrabold uppercase tracking-widest text-peach-shadow">
				{labels[task.mechanicType] ?? task.mechanicType}
			</p>
			<h1 class="m-0 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">{title}</h1>
			{#if task.name && task.name !== title}
				<p class="mb-0 mt-1.5 text-sm font-semibold text-cocoa">{task.name}</p>
			{/if}
		</div>
		{#if status === 'done'}
			<span class="shrink-0 whitespace-nowrap rounded-full border-2 border-mint-ink/20 bg-mint px-3 py-1.5 text-xs font-extrabold text-mint-ink">Виконано ✓</span>
		{:else if status === 'review'}
			<span class="shrink-0 whitespace-nowrap rounded-full border-2 border-peach/70 bg-lemon px-3 py-1.5 text-xs font-extrabold text-peach-ink">На перевірці</span>
		{:else if status === 'failed'}
			<span class="shrink-0 whitespace-nowrap rounded-full border-2 border-danger-border bg-danger-bg px-3 py-1.5 text-xs font-extrabold text-danger-ink">Є помилка</span>
		{:else if status === 'in_progress'}
			<span class="shrink-0 whitespace-nowrap rounded-full border-2 border-crust bg-cream-tint px-3 py-1.5 text-xs font-extrabold text-ink">У процесі</span>
		{/if}
	</header>

	{#if task.descriptionHtml}
		<section class="rounded-panel border-2 border-crust bg-paper px-4 py-3.5 shadow-card">
			<Rich html={task.descriptionHtml} />
		</section>
	{/if}

	{#if task.subTaskList && task.subTaskList.length}
		<details class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card" open={task.subTaskList.length <= 3}>
			<summary class="flex cursor-pointer select-none items-center gap-2 px-4 py-3 font-display text-base font-bold text-ink">
				Підзавдання
				<span class="rounded-full border-2 border-peach/50 bg-lemon px-2 py-0.5 text-xs font-extrabold tabular-nums text-peach-ink">{task.subTaskList.length}</span>
			</summary>
			<div class="grid gap-2.5 px-4 pb-4">
				{#each task.subTaskList as st, i (st.id || i)}
					<div class="rounded-control border-2 border-crust bg-cream/70 px-3.5 py-3">
						<div class="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-ink">
							<strong>{st.title || `Підзавдання ${i + 1}`}</strong>
							{#if st.isBonus}<span class="rounded-full border-2 border-peach/60 bg-lemon px-2 py-0.5 text-[10px] font-extrabold uppercase text-peach-ink">бонус</span>{/if}
						</div>
						{#if st.descriptionHtml}
							<Rich html={st.descriptionHtml} />
						{/if}
						{#each subtaskMediaImages(st.media) as img (img.id)}
							<div class="mt-2.5 grid gap-1.5">
								{#if img.link}
									<a href={img.link} target="_blank" rel="noreferrer">
										<img class="block h-auto max-w-full rounded-xl border-2 border-crust bg-paper" src={`/api/logika/media/${img.id}`} alt={img.alt} />
									</a>
								{:else}
									<img class="block h-auto max-w-full rounded-xl border-2 border-crust bg-paper" src={`/api/logika/media/${img.id}`} alt={img.alt} />
								{/if}
								{#if img.title}<span class="text-xs font-semibold text-cocoa">{img.title}</span>{/if}
							</div>
						{/each}
					</div>
				{/each}
			</div>
		</details>
	{/if}

	<section class="pt-0.5">
		{#if task.mechanicType === 'CHOICE'}
			<ChoiceTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'GAP_TEXT'}
			<GapTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'PYTHON'}
			<PythonTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'DND' || task.mechanicType === 'MATCH'}
			<MatchTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'SEQUENCE'}
			<SequenceTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'ESSAY'}
			<EssayTask {task} {initial} {onPersist} onDone={onDone} />
		{:else if task.mechanicType === 'ACHIEVEMENT'}
			<AchievementTask {task} onDone={onDone} />
		{:else}
			<p class="m-0 text-sm font-semibold text-cocoa">Тип завдання «{task.mechanicType}» поки не підтримується в MVP.</p>
		{/if}
	</section>

	{#if (status === 'done' || status === 'review') && hasNext && onNext}
		<div class="flex flex-wrap items-center justify-between gap-3 rounded-panel border-2 border-mint-ink/25 bg-mint px-4 py-3">
			<span class="text-sm font-extrabold text-mint-ink">
				{status === 'done' ? 'Завдання виконано' : 'Збережено на перевірку'}
			</span>
			<button
				class="btn-plush"
				onclick={onNext}
			>Наступне завдання →</button>
		</div>
	{/if}
</article>
