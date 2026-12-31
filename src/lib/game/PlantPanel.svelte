<script lang="ts">
	import type { PlantView } from './model';
	import type { PlantAnswer, PublicPlantQuestion } from './plantTypes';
	import PlantTaskView from './PlantTaskView.svelte';

	let {
		plant,
		busy = false,
		message = '',
		onWater = undefined,
		onClose = undefined,
		tasks = [],
		solved = [],
		tasksLoading = false,
		tasksError = '',
		submittingTaskId = null,
		onSubmitAnswer = undefined,
		onRetryTasks = undefined
	}: {
		plant: PlantView;
		busy?: boolean;
		message?: string;
		onWater?: () => void;
		onClose?: () => void;
		tasks?: PublicPlantQuestion[];
		solved?: string[];
		tasksLoading?: boolean;
		tasksError?: string;
		submittingTaskId?: string | null;
		onSubmitAnswer?: (taskId: string, answer: PlantAnswer) => Promise<{ correct: boolean; already?: boolean }>;
		onRetryTasks?: () => void;
	} = $props();

	const moodTitle: Record<string, string> = {
		pod: 'Паросток лимонного деревця',
		sprout: 'Молоде деревце',
		healthy: 'Лимонне деревце',
		yellow: 'Деревцю бракує води',
		brown: 'Деревце майже засохло',
		dead: 'Порожній горщик'
	};

	const moodHint: Record<string, string> = {
		pod: 'Полий деревце — і з’явиться перший паросток.',
		sprout: 'Росте щодня, коли його поливати.',
		healthy: 'Гарний ріст! Поливай щодня — з’являться гілки й лимони.',
		yellow: 'Ти пропустив день. Полий сьогодні, щоб урятувати деревце!',
		brown: 'Ще один пропуск — і деревце загине.',
		dead: 'Виконай 5 завдань і полити горщик — з’явиться новий зелений паросток.'
	};

	let activeTaskId = $state<string | null>(null);
	let feedback = $state<{ taskId: string; correct: boolean; message: string } | null>(null);

	const title = $derived(moodTitle[plant.mood] ?? 'Рослинка');
	const hint = $derived(moodHint[plant.mood] ?? '');
	const canWaterNow = $derived(plant.canWater && !busy);
	const activeTask = $derived(tasks.find((t) => t.id === activeTaskId) ?? null);
	const nextUnsolved = $derived(tasks.find((t) => !solved.includes(t.id) && t.id !== activeTaskId) ?? null);

	function openTask(id: string) {
		activeTaskId = id;
		feedback = null;
	}

	function backToTasks() {
		activeTaskId = null;
		feedback = null;
	}

	async function handleSubmit(taskId: string, answer: PlantAnswer) {
		if (!onSubmitAnswer) return { correct: false };
		try {
			const result = await onSubmitAnswer(taskId, answer);
			feedback = {
				taskId,
				correct: result.correct,
				message: result.correct
					? result.already
						? 'Це завдання вже зараховано.'
						: 'Правильно! Завдання зараховано.'
					: 'Не зовсім — спробуй ще раз.'
			};
			return result;
		} catch {
			feedback = { taskId, correct: false, message: 'Не вдалося перевірити. Спробуй ще раз.' };
			return { correct: false };
		}
	}

	function goNext() {
		if (nextUnsolved) openTask(nextUnsolved.id);
		else backToTasks();
	}

	const moodDotClass: Record<string, string> = {
		pod: 'bg-mint-ink',
		sprout: 'bg-mint-ink',
		healthy: 'bg-mint-ink',
		yellow: 'bg-peach-deep',
		brown: 'bg-amber-700',
		dead: 'bg-latte'
	};
</script>

<div
	class="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[rgba(82,51,33,0.35)] p-4 backdrop-blur-sm sm:p-5"
	role="presentation"
	onclick={(event) => {
		if (event.target === event.currentTarget) onClose?.();
	}}
>
	<div class="pointer-events-none flex min-h-full items-center justify-center">
	<div
		class="pointer-events-auto max-h-[calc(100dvh_-_2rem)] w-full min-w-0 max-w-[560px] overflow-y-auto overflow-x-hidden overscroll-contain rounded-card border-2 border-crust bg-paper p-5 font-sans text-ink-soft shadow-plush"
		style="max-height: calc(100vh - 2rem); max-height: calc(100dvh - 2rem);"
		role="dialog"
		aria-modal="true"
		aria-labelledby="plant-title"
		tabindex="-1"
	>
		<header class="mb-3.5 flex min-w-0 items-start justify-between gap-3">
			<div class="flex min-w-0 flex-1 items-start gap-3">
				<span class={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white/70 shadow-chip ${moodDotClass[plant.mood] ?? 'bg-mint-ink'}`} aria-hidden="true"></span>
				<div class="min-w-0 flex-1">
					<h2 id="plant-title" class="m-0 break-words font-display text-2xl font-bold leading-tight text-ink">{title}</h2>
					<p class="m-0 mt-1 break-words text-sm font-semibold leading-relaxed text-cocoa">{hint}</p>
				</div>
			</div>
			<button
				type="button"
				class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-coral bg-coral/70 text-xl font-extrabold leading-none text-danger-ink transition hover:bg-coral active:translate-y-px"
				onclick={() => onClose?.()}
				aria-label="Закрити"
			>×</button>
		</header>

		<div class="mb-3 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
			<div class="grid min-w-0 gap-0.5 rounded-control border-2 border-crust bg-cream-tint px-2.5 py-2">
				<span class="text-[11px] font-bold text-cocoa">Ріст</span>
				<strong class="break-words text-sm font-extrabold tabular-nums text-ink">{plant.growthDays} / 60 дн.</strong>
			</div>
			<div class="grid min-w-0 gap-0.5 rounded-control border-2 border-crust bg-cream-tint px-2.5 py-2">
				<span class="text-[11px] font-bold text-cocoa">Пропущено</span>
				<strong class="break-words text-sm font-extrabold tabular-nums text-ink">{plant.missedDays} дн.</strong>
			</div>
			<div class="grid min-w-0 gap-0.5 rounded-control border-2 border-crust bg-cream-tint px-2.5 py-2">
				<span class="text-[11px] font-bold text-cocoa">Наступний листок</span>
				<strong class="break-words text-sm font-extrabold tabular-nums text-ink">через {plant.nextLeafIn} дн.</strong>
			</div>
		</div>

		<div class="mb-3">
			<div class="mb-1.5 flex justify-between text-xs font-bold text-cocoa">
				<span>Ріст деревця</span>
				<span class="tabular-nums">{plant.progressPct}%</span>
			</div>
			<div class="h-2.5 overflow-hidden rounded-full border-2 border-crust bg-cream-tint" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={plant.progressPct}>
				<span class="block h-full rounded-full bg-mint-ink transition-all duration-150" style={`width:${plant.progressPct}%`}></span>
			</div>
		</div>

		<div class="rounded-panel border-2 border-crust bg-cream/70 p-3">
			<div class="mb-2 flex justify-between gap-2.5 text-sm font-extrabold text-ink">
				<span>Завдання дня для поливу</span>
				<span class="tabular-nums text-cocoa">{plant.solved} / {plant.needed}</span>
			</div>
			<div class="mb-2.5 flex gap-1.5" aria-hidden="true">
				{#each Array(plant.needed) as _, i}
					<span class={`h-2 w-6 rounded-full border-2 ${i < plant.solved ? 'border-transparent bg-peach' : 'border-crust bg-paper'}`}></span>
				{/each}
			</div>

			{#if activeTask}
				<div class={'rounded-panel border-2 bg-paper p-3 ' + (feedback?.correct || solved.includes(activeTask.id) ? 'border-mint-ink/30' : 'border-crust')}>
					<PlantTaskView
						task={activeTask}
						solved={solved.includes(activeTask.id) || Boolean(feedback?.correct)}
						submitting={submittingTaskId === activeTask.id}
						feedback={feedback && feedback.taskId === activeTask.id ? feedback : null}
						onSubmit={async (answer) => {
							await handleSubmit(activeTask.id, answer);
						}}
						onBack={backToTasks}
					/>
				</div>
				{#if (feedback && feedback.taskId === activeTask.id && feedback.correct) || solved.includes(activeTask.id)}
					<div class="mt-2 flex justify-end">
						<button
							type="button"
							class="btn-plush-sm"
							onclick={goNext}
						>
							{nextUnsolved ? 'Наступне завдання →' : 'До списку завдань'}
						</button>
					</div>
				{/if}
			{:else if tasksLoading}
				<div class="flex flex-wrap items-center gap-2 py-2 text-sm font-semibold text-cocoa">
					<span class="h-4 w-4 animate-spin rounded-full border-2 border-crust border-t-peach-deep" aria-hidden="true"></span>
					<span>Готуємо 5 завдань на сьогодні…</span>
				</div>
			{:else if tasksError}
				<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm font-semibold text-danger-ink">
					<span>{tasksError}</span>
					{#if onRetryTasks}
						<button type="button" class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink" onclick={onRetryTasks}>Спробувати ще раз</button>
					{/if}
				</div>
			{:else if tasks.length === 0}
				<div class="flex flex-wrap items-center gap-2 py-2 text-sm font-semibold text-cocoa">
					<span>Завдання дня ще не завантажені.</span>
					{#if onRetryTasks}
						<button type="button" class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink" onclick={onRetryTasks}>Отримати завдання</button>
					{/if}
				</div>
			{:else}
				<ul class="m-0 mb-2.5 grid list-none gap-1.5 p-0">
					{#each tasks as item, i (item.id)}
						<li>
							<button
								type="button"
								class={`flex w-full items-center gap-2.5 rounded-control border-2 px-2.5 py-2 text-left text-sm font-bold transition active:translate-y-px ${solved.includes(item.id) ? 'border-mint-ink/30 bg-mint/50 text-mint-ink' : 'border-crust bg-paper text-ink-soft hover:border-peach/70'}`}
								onclick={() => openTask(item.id)}
							>
								<span class={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-extrabold tabular-nums ${solved.includes(item.id) ? 'bg-mint text-mint-ink' : 'bg-cream-tint text-cocoa'}`}>
									{solved.includes(item.id) ? '✓' : i + 1}
								</span>
								<span class="min-w-0 flex-1 truncate">{item.prompt}</span>
								<span class="shrink-0 text-[11px] font-bold text-cocoa">
									{#if item.kind === 'choice'}вибір
									{:else if item.kind === 'choice-multi'}кілька
									{:else if item.kind === 'match'}пари
									{:else if item.kind === 'sequence'}порядок
									{:else}пропуск{/if}
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			{#if plant.wateredToday}
				<p class="m-0 mt-2 text-sm font-bold text-mint-ink">Сьогодні деревце вже полито. Повертайся завтра!</p>
			{:else if plant.solved < plant.needed}
				<p class="m-0 mt-2 text-sm font-semibold leading-relaxed text-cocoa">
					Виконай {plant.needed} простих завдань (вибір відповіді, кілька відповідей, пари,
					послідовність) — і зможеш полити рослинку.
				</p>
			{:else}
				<p class="m-0 mt-2 text-sm font-extrabold text-mint-ink">Усі {plant.needed} завдань виконано — можна полити!</p>
			{/if}
		</div>

		{#if message}
			<p class="mb-0 mt-3 rounded-control border-2 border-crust bg-cream-tint px-3 py-2 text-sm font-bold text-ink" role="status">{message}</p>
		{/if}

		<div class="mt-4 flex justify-end gap-2">
			<button
				type="button"
				class="min-h-11 rounded-control border-2 border-crust bg-paper px-4 text-sm font-extrabold text-ink transition hover:border-peach active:translate-y-px"
				onclick={() => onClose?.()}
			>Закрити</button>
			<button
				type="button"
				class="inline-flex min-h-11 items-center gap-2 rounded-control bg-peach px-5 text-sm font-extrabold text-peach-ink shadow-btn-sm transition hover:bg-peach-light active:translate-y-[2px] active:shadow-none disabled:cursor-default disabled:opacity-50 disabled:shadow-none"
				onclick={() => onWater?.()}
				disabled={!canWaterNow}
			>
				{#if busy}
					<span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-peach-ink/30 border-t-peach-ink" aria-hidden="true"></span>
					Поливаємо…
				{:else if plant.dead}
					Полити горщик
				{:else}
					Полити деревце
				{/if}
			</button>
		</div>
	</div>
	</div>
</div>
