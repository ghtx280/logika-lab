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

<article class="task-player">
	<header class="task-head">
		<div>
			<p class="task-type">{labels[task.mechanicType] ?? task.mechanicType}</p>
			<h1>{title}</h1>
			{#if task.name && task.name !== title}
				<p class="task-name">{task.name}</p>
			{/if}
		</div>
		{#if status === 'done'}
			<span class="status done">Виконано ✓</span>
		{:else if status === 'review'}
			<span class="status review">На перевірці</span>
		{:else if status === 'failed'}
			<span class="status failed">Є помилка</span>
		{:else if status === 'in_progress'}
			<span class="status">У процесі</span>
		{/if}
	</header>

	{#if task.descriptionHtml}
		<section class="description">
			<Rich html={task.descriptionHtml} />
		</section>
	{/if}

	{#if task.subTaskList && task.subTaskList.length}
		<details class="subtasks" open={task.subTaskList.length <= 3}>
			<summary>
				Підзавдання
				<span class="count" style="font-variant-numeric: tabular-nums">{task.subTaskList.length}</span>
			</summary>
			<div class="subtask-list">
				{#each task.subTaskList as st, i (st.id || i)}
					<div class="subtask">
						<div class="subtask-head">
							<strong>{st.title || `Підзавдання ${i + 1}`}</strong>
							{#if st.isBonus}<span class="bonus">бонус</span>{/if}
						</div>
						{#if st.descriptionHtml}
							<Rich html={st.descriptionHtml} />
						{/if}
						{#each subtaskMediaImages(st.media) as img (img.id)}
							<div class="subtask-media">
								{#if img.link}
									<a href={img.link} target="_blank" rel="noreferrer">
										<img src={`/api/logika/media/${img.id}`} alt={img.alt} />
									</a>
								{:else}
									<img src={`/api/logika/media/${img.id}`} alt={img.alt} />
								{/if}
								{#if img.title}<span class="subtask-media-caption">{img.title}</span>{/if}
							</div>
						{/each}
					</div>
				{/each}
			</div>
		</details>
	{/if}

	<section class="work-area">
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
			<p class="unsupported">Тип завдання «{task.mechanicType}» поки не підтримується в MVP.</p>
		{/if}
	</section>

	{#if (status === 'done' || status === 'review') && hasNext && onNext}
		<div class="next-row">
			<span class="next-note">
				{status === 'done' ? 'Завдання виконано' : 'Збережено на перевірку'}
			</span>
			<button class="btn btn-primary" onclick={onNext}>Наступне завдання →</button>
		</div>
	{/if}
</article>

<style>
	.task-player {
		display: grid;
		gap: 18px;
	}

	.task-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 18px;
	}

	.task-type {
		margin: 0 0 7px;
		color: var(--text);
		font-size: 0.76rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.task-head h1 {
		margin: 0;
		font-size: clamp(1.35rem, 3vw, 1.75rem);
		line-height: 1.18;
		letter-spacing: -0.025em;
	}

	.task-name {
		margin: 6px 0 0;
		color: var(--muted);
		font-size: 0.86rem;
	}

	.status {
		flex: none;
		padding: 6px 11px;
		border-radius: 999px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.78rem;
		font-weight: 700;
		white-space: nowrap;
	}

	.status.done {
		background: var(--good-soft);
		color: var(--good);
	}

	.status.review {
		background: var(--surface-2); border: 1px solid var(--warn);
		color: var(--warn);
	}

	.status.failed {
		background: var(--bad-soft);
		color: var(--bad);
	}

	.description {
		padding: 16px 18px;
		border: 1px solid var(--line);
		border-radius: 15px;
		background: var(--surface);
	}

	.subtasks {
		border: 1px solid var(--line);
		border-radius: 15px;
		background: var(--surface);
		overflow: hidden;
	}

	.subtasks summary {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 13px 17px;
		font-weight: 700;
		cursor: pointer;
		user-select: none;
	}

	.count {
		padding: 2px 7px;
		border-radius: 999px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.74rem;
		font-variant-numeric: tabular-nums;
	}

	.subtask-list {
		display: grid;
		gap: 10px;
		padding: 0 17px 16px;
	}

	.subtask {
		padding: 12px 14px;
		border: 1px solid #202b42;
		border-radius: 12px;
		background: var(--bg-2);
	}

	.subtask-media {
		display: grid;
		gap: 6px;
		margin-top: 10px;
	}

	.subtask-media img {
		display: block;
		max-width: 100%;
		height: auto;
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--bg-2);
	}

	.subtask-media-caption {
		color: var(--muted);
		font-size: 0.8rem;
	}

	.subtask-head {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 6px;
		font-size: 0.92rem;
	}

	.bonus {
		padding: 2px 7px;
		border-radius: 999px;
		background: var(--surface-2); border: 1px solid var(--warn);
		color: var(--warn);
		font-size: 0.68rem;
		font-weight: 800;
		text-transform: uppercase;
	}

	.work-area {
		padding-top: 2px;
	}

	.unsupported {
		margin: 0;
		color: var(--muted);
	}

	.next-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px;
		padding: 14px 16px;
		border: 1px solid var(--good-soft);
		border-radius: 14px;
		background: var(--good-soft);
	}

	.next-note {
		color: var(--good);
		font-size: 0.9rem;
		font-weight: 600;
	}
</style>
