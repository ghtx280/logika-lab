<script lang="ts">
	import { onMount } from 'svelte';
	import { completeDailyTask, fetchDailyTasks } from '#lib/game/store';
	import type { GameState } from '#lib/game/model';
	import type { DailyCodingTask } from '#lib/game/dailyTypes';
	import type { ParsedTask } from '#lib/types';
	import PythonTask from '#lib/components/PythonTask.svelte';

	let {
		userId,
		coins = 0,
		gameState = null,
		onStateSync = undefined
	}: {
		userId: number;
		coins?: number;
		gameState?: GameState | null;
		onStateSync?: (state: GameState) => void;
	} = $props();

	let tasks = $state<DailyCodingTask[]>([]);
	let solved = $state<string[]>([]);
	let loading = $state(true);
	let error = $state('');
	let activeId = $state<string | null>(null);
	let completingId = $state<string | null>(null);
	let message = $state('');
	let messageOk = $state(false);

	const activeTask = $derived(tasks.find((t) => t.id === activeId) ?? null);

	$effect(() => {
		const ids = gameState?.daily.miniSolved;
		if (!ids || tasks.length === 0) return;
		const next = ids.filter((id) => tasks.some((task) => task.id === id));
		if (next.length !== solved.length || next.some((id, i) => id !== solved[i])) {
			solved = next;
		}
	});

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await fetchDailyTasks(userId);
			tasks = res.tasks;
			solved = res.solved;
			onStateSync?.(res.state);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Не вдалося завантажити задачі дня';
		} finally {
			loading = false;
		}
	}

	const difficultyLabel: Record<string, string> = { easy: 'Легке', medium: 'Середнє', hard: 'Важке' };
	const difficultyClass: Record<string, string> = {
		easy: 'border-mint-ink/20 bg-mint text-mint-ink',
		medium: 'border-peach/70 bg-lemon text-peach-ink',
		hard: 'border-danger-border bg-danger-bg text-danger-ink'
	};

	function openTask(task: DailyCodingTask) {
		activeId = task.id;
		message = '';
	}

	async function finishTask(task: DailyCodingTask) {
		if (completingId || solved.includes(task.id)) return;
		completingId = task.id;
		message = '';
		try {
			const res = await completeDailyTask(userId, task.id);
			onStateSync?.(res.state);
			if (res.ok && !res.already) {
				solved = [...solved, task.id];
				message = `Задачу зараховано! +${res.awarded} коїнів`;
				messageOk = true;
			} else {
				message = 'Цю задачу вже зараховано сьогодні.';
				messageOk = false;
			}
		} catch {
			message = 'Не вдалося зарахувати задачу. Спробуй ще раз.';
			messageOk = false;
		} finally {
			completingId = null;
		}
	}

	function asParsed(task: DailyCodingTask): ParsedTask {
		const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		return {
			id: task.taskId,
			name: task.title,
			title: task.title,
			mechanicType: 'PYTHON',
			description: task.description,
			result: {
				resultType: 'input_data',
				resultCheck: 'auto',
				codeTemplate: task.template
			},
			subTaskList: [
				{
					id: 'expected',
					title: 'Очікуваний результат',
					descriptionHtml: `<pre>${escapeHtml(task.expected)}</pre>`,
					isBonus: false
				}
			]
		};
	}
</script>

<div class="flex h-full flex-col overflow-auto bg-paper font-sans text-ink-soft">
	<header class="flex shrink-0 flex-wrap items-start justify-between gap-4 border-b-2 border-crust bg-cream-tint px-5 py-4">
		<div>
			<h2 class="m-0 font-display text-2xl font-bold leading-tight text-ink">Задачі дня</h2>
			<p class="mt-1 text-sm font-semibold text-cocoa">Щодня 5 задач: 2 легкі, 2 середні та 1 важка · обирай скільки хочеш · кожна дає коїни</p>
		</div>
		<div
			class="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-peach/70 bg-lemon px-3.5 py-1.5 font-extrabold tabular-nums text-peach-ink shadow-chip"
			aria-label="Баланс коїнів"
		>
			<span class="inline-block h-2.5 w-2.5 rounded-full bg-peach-shadow" aria-hidden="true"></span>
			<span class="text-base">{coins}</span>
			<span class="text-xs font-bold">коїнів</span>
		</div>
	</header>

	{#if activeTask}
		<div class="flex min-h-0 flex-1 flex-col">
			<div class="flex shrink-0 items-center gap-3 border-b-2 border-crust bg-cream-tint/70 px-4 py-2">
				<button
					type="button"
					class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-sm font-bold text-ink transition hover:border-peach"
					onclick={() => (activeId = null)}
				>
					← До задач дня
				</button>
				<span class="min-w-0 flex-1 truncate font-display text-base font-bold text-ink">{activeTask.title}</span>
				<span class={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-extrabold ${difficultyClass[activeTask.difficulty]}`}>
					{difficultyLabel[activeTask.difficulty]}
				</span>
				<span class="shrink-0 rounded-full border-2 border-peach/60 bg-lemon px-3 py-1 text-xs font-extrabold text-peach-ink">
					+{activeTask.coins} коїнів
				</span>
			</div>
			<div class="grid gap-3 overflow-auto px-4 pb-5 pt-4">
				<section class="grid gap-1.5 rounded-panel border-2 border-crust bg-paper px-4 py-3.5 shadow-card">
					<h3 class="m-0 font-display text-lg font-bold text-ink">Опис завдання</h3>
					<p class="m-0 whitespace-pre-wrap break-words text-sm font-semibold leading-relaxed text-ink-soft">{activeTask.description}</p>
				</section>
				<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
					<section class="rounded-panel border-2 border-crust bg-cream-tint px-4 py-3">
						<h4 class="mb-1 mt-0 font-display text-base font-bold text-ink">Що дано на вході</h4>
						<p class="m-0 whitespace-pre-wrap text-sm font-semibold leading-relaxed text-ink-soft">{activeTask.input}</p>
					</section>
					<section class="rounded-panel border-2 border-peach/50 bg-lemon/40 px-4 py-3">
						<h4 class="mb-1 mt-0 font-display text-base font-bold text-ink">Що має бути на виході</h4>
						<p class="m-0 whitespace-pre-wrap text-sm font-semibold leading-relaxed text-ink-soft">{activeTask.output}</p>
					</section>
				</div>
				<details class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card" open>
					<summary class="flex cursor-pointer select-none items-center justify-between gap-3 border-b-2 border-crust bg-cream-tint px-3 py-2 text-xs font-extrabold text-cocoa">
						<span>Точний вивід для перевірки (приклад)</span>
						<button
							type="button"
							class="min-h-8 rounded-full border-2 border-crust bg-paper px-3 text-xs font-bold text-ink transition hover:border-peach"
							onclick={(event) => {
								event.preventDefault();
								void navigator.clipboard?.writeText(activeTask.expected);
							}}
						>
							Копіювати
						</button>
					</summary>
					<pre class="m-0 overflow-auto whitespace-pre-wrap px-3 py-2.5 font-mono text-sm leading-relaxed text-ink">{activeTask.expected}</pre>
				</details>
				<p class="m-0 rounded-control border-2 border-peach/50 bg-lemon/40 px-3 py-2 text-xs font-semibold leading-relaxed text-ink-soft">
					Під час перевірки блок <b class="font-extrabold">ДАНІ</b> тимчасово замінюється іншими значеннями — розв’язок має працювати для будь-яких даних у цьому блоці, а не виводити готову відповідь.
				</p>
				{#if solved.includes(activeTask.id)}
					<p class="m-0 rounded-control border-2 border-mint-ink/20 bg-mint px-3 py-2 text-sm font-bold text-mint-ink">
						✓ Задачу вже виконано сьогодні. Можеш повправлятися ще раз!
					</p>
				{/if}
				{#if message}
					<p
						class={`m-0 rounded-control border-2 px-3 py-2 text-sm font-bold ${messageOk ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
						role="status"
					>
						{message}
					</p>
				{/if}
				{#key activeTask.id}
					<PythonTask
						task={asParsed(activeTask)}
						testCases={activeTask.tests}
						onPersist={undefined}
						onDone={(status) => {
							if (status === 'done' || status === 'review') void finishTask(activeTask);
						}}
					/>
				{/key}
			</div>
		</div>
	{:else}
		{#if message}
			<p
				class={`mx-5 mt-3 mb-0 rounded-control border-2 px-3 py-2 text-sm font-bold ${messageOk ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
				role="status"
			>
				{message}
			</p>
		{/if}
		{#if loading}
			<div class="flex items-center gap-3 px-5 py-7 text-sm font-semibold text-cocoa">
				<span class="h-4 w-4 animate-spin rounded-full border-2 border-crust border-t-peach-deep" aria-hidden="true"></span>
				Завантажуємо задачі дня…
			</div>
		{:else if error}
			<div class="flex flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm font-semibold text-danger-ink">
				<span>{error}</span>
				<button type="button" class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-ink" onclick={load}>Спробувати ще раз</button>
			</div>
		{:else}
			<ul class="m-0 grid list-none gap-2 px-5 pt-4">
				{#each tasks as task, i (task.id)}
					<li>
						<button
							type="button"
							class={`flex w-full items-center gap-2.5 rounded-panel border-2 px-3.5 py-2.5 text-left text-sm transition active:translate-y-px ${solved.includes(task.id) ? 'border-mint-ink/30 bg-mint/40' : 'border-crust bg-paper hover:border-peach hover:bg-lemon/30'}`}
							onclick={() => openTask(task)}
						>
							<span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl border-2 border-crust bg-cream-tint text-xs font-extrabold tabular-nums text-ink">
								{solved.includes(task.id) ? '✓' : i + 1}
							</span>
							<span class="grid min-w-0 flex-1 gap-0.5">
								<span class="flex items-center gap-2">
									<span class="truncate font-extrabold text-ink">{task.title}</span>
									<span class={`shrink-0 rounded-full border-2 px-2 py-0.5 text-[10px] font-extrabold ${difficultyClass[task.difficulty]}`}>{difficultyLabel[task.difficulty]}</span>
								</span>
								<span class="truncate text-xs font-semibold text-cocoa">{task.description}</span>
							</span>
							<span class={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${solved.includes(task.id) ? 'bg-mint text-mint-ink' : 'bg-lemon text-peach-ink'}`}>
								{solved.includes(task.id) ? 'Виконано' : `+${task.coins} коїнів`}
							</span>
							<span class="text-base font-extrabold text-peach-shadow" aria-hidden="true">→</span>
						</button>
					</li>
				{/each}
			</ul>
			<p class="mx-5 mb-5 mt-3.5 text-xs font-semibold leading-relaxed text-cocoa">
				Задачі оновлюються щодня. Якщо пропустиш день — нічого страшного: просто не отримаєш коїнів.
				Купувати меблі можна в «Магазині».
			</p>
		{/if}
	{/if}
</div>
