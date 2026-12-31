<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { apiFetch } from '#lib/api';
	import { ensureSession, session } from '#lib/session.svelte';
	import {
		loadLocalProgress,
		mergeProgress,
		saveLocalTaskStatus,
		type TaskStatus
	} from '#lib/progress';
	import TaskPlayer from '#lib/components/TaskPlayer.svelte';
	import { getLessonContext, recordTaskCompletionForUser } from '#lib/game/store';
	import { itemById } from '#lib/game/items';
	import type { LessonDetail, ParsedTask, StoredTaskState } from '#lib/types';

	const lessonId = $derived(Number(page.params.id));
	const embedded = $derived(page.url.searchParams.get('embed') === '1');

	let lesson = $state<LessonDetail | null>(null);
	let loading = $state(true);
	let error = $state('');
	let progress = $state<Record<string, TaskStatus>>({});
	let selectedTaskId = $state<number | null>(null);
	let selectedState = $state<StoredTaskState | null>(null);
	let stateLoading = $state(false);
	let stateError = $state('');
	let stateRequestId = 0;
	let saveStatus = $state<'idle' | 'saving' | 'saved' | 'error'>('idle');
	let saveTimer: ReturnType<typeof setTimeout> | null = null;
	let gameNotice = $state<{ title: string; text: string; link?: boolean } | null>(null);
	let gameNoticeTimer: ReturnType<typeof setTimeout> | null = null;
	let pendingSave: { taskId: number; answer: unknown } | null = null;
	let lastAnswer: Record<string, unknown> | null = null;
	let taskBox = $state<HTMLDivElement | null>(null);

	type FlatTask = { task: ParsedTask; unitId: number; unitName: string };
	const flatTasks = $derived<FlatTask[]>(
		lesson
			? lesson.units.flatMap((unit) =>
					unit.tasks.map((task) => ({ task, unitId: unit.id, unitName: unit.name }))
				)
			: []
	);
	const selectedIndex = $derived(flatTasks.findIndex((item) => item.task.id === selectedTaskId));
	const selectedItem = $derived(selectedIndex >= 0 ? flatTasks[selectedIndex] : null);
	const initialAnswer = $derived<Record<string, unknown> | null>(
		selectedState?.answer &&
			typeof selectedState.answer === 'object' &&
			!Array.isArray(selectedState.answer)
			? (selectedState.answer as Record<string, unknown>)
			: null
	);
	const doneCount = $derived(
		flatTasks.filter(({ task }) => {
			const s = progress[String(task.id)];
			return s === 'done' || s === 'review';
		}).length
	);

	function currentCourseId(): number | null {
		const cur = session.current;
		if (!cur) return null;
		const group =
			cur.groups.find((g) => g.groupId === cur.selectedGroupId) ??
			cur.groups.find((g) => g.courseName.toLowerCase().includes('python start')) ??
			cur.groups[0];
		return group?.courseId ?? null;
	}

	function handlePageHide() {
		void flushPendingSave(true);
	}

	onMount(async () => {
		const current = await ensureSession();
		if (!current) {
			goto('/login', { replace: true });
			return;
		}
		window.addEventListener('pagehide', handlePageHide);
		loadLesson();
	});

	onDestroy(() => {
		if (typeof window !== 'undefined') window.removeEventListener('pagehide', handlePageHide);
		if (saveTimer) clearTimeout(saveTimer);
		if (gameNoticeTimer) clearTimeout(gameNoticeTimer);
		void flushPendingSave(true);
	});

	async function loadLesson() {
		if (!Number.isFinite(lessonId) || lessonId <= 0) {
			error = 'Некоректний урок';
			loading = false;
			return;
		}
		loading = true;
		error = '';
		stateError = '';
		selectedState = null;
		lastAnswer = null;
		stateRequestId++;
		try {
			const data = await apiFetch<LessonDetail>(`/api/logika/lesson/${lessonId}`);
			lesson = data;
			const tasks = data.units.flatMap((u) => u.tasks);
			selectedTaskId = tasks[0]?.id ?? null;
			loading = false;
			if (selectedTaskId) void loadTaskState(selectedTaskId);
			void loadProgress();
		} catch (err) {
			error = err instanceof Error ? err.message : 'Не вдалося завантажити урок';
		} finally {
			loading = false;
		}
	}

	async function loadProgress() {
		const cur = session.current;
		const courseId = currentCourseId();
		if (!cur || !courseId) return;
		const local = loadLocalProgress(cur.user.id, courseId);
		progress = mergeProgress(local, {});
		try {
			const remote = await apiFetch<{ tasks: Record<string, string> }>(
				`/api/student/progress?courseId=${courseId}`
			);
			progress = mergeProgress(local, remote.tasks ?? {});
		} catch {
			progress = mergeProgress(local, {});
		}
	}

	async function loadTaskState(taskId: number) {
		const courseId = currentCourseId();
		const requestId = ++stateRequestId;
		if (!courseId) {
			selectedState = null;
			lastAnswer = null;
			stateLoading = false;
			return;
		}
		stateLoading = true;
		stateError = '';
		try {
			const data = await apiFetch<{ state: StoredTaskState | null }>(
				`/api/student/tasks/${taskId}?courseId=${courseId}`
			);
			if (requestId !== stateRequestId || selectedTaskId !== taskId) return;
			selectedState = data.state;
			const answer = data.state?.answer;
			lastAnswer =
				answer && typeof answer === 'object' && !Array.isArray(answer)
					? (answer as Record<string, unknown>)
					: null;
			if (data.state?.status) {
				progress = { ...progress, [String(taskId)]: data.state.status as TaskStatus };
			}
		} catch (err) {
			if (requestId === stateRequestId) {
				stateError = err instanceof Error ? err.message : 'Не вдалося завантажити стан завдання';
				selectedState = null;
				lastAnswer = null;
			}
		} finally {
			if (requestId === stateRequestId) stateLoading = false;
		}
	}

	async function selectTask(id: number) {
		if (id === selectedTaskId && selectedState !== null) {
			taskBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			return;
		}
		await flushPendingSave();
		selectedTaskId = id;
		selectedState = null;
		lastAnswer = null;
		await loadTaskState(id);
		taskBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	function queueAnswerPersist(answer: Record<string, unknown>) {
		if (!selectedItem) return;
		const taskId = selectedItem.task.id;
		const obj =
			answer && typeof answer === 'object' && !Array.isArray(answer) ? answer : {};
		lastAnswer = obj;
		pendingSave = { taskId, answer: obj };
		saveStatus = 'idle';
		if (saveTimer) clearTimeout(saveTimer);
		saveTimer = setTimeout(() => {
			saveTimer = null;
			void flushPendingSave();
		}, 600);
	}

	async function flushPendingSave(keepalive = false): Promise<void> {
		if (saveTimer) {
			clearTimeout(saveTimer);
			saveTimer = null;
		}
		if (!pendingSave) return;
		const cur = session.current;
		const courseId = currentCourseId();
		if (!cur || !courseId) {
			pendingSave = null;
			return;
		}
		const payload = pendingSave;
		pendingSave = null;
		const task = flatTasks.find((item) => item.task.id === payload.taskId)?.task;
		const answer = payload.answer ?? {};
		saveStatus = 'saving';
		try {
			const res = await apiFetch<{ ok: boolean; state: StoredTaskState }>(
				`/api/student/tasks/${payload.taskId}`,
				{
					method: 'PUT',
					body: JSON.stringify({
						courseId,
						mechanicType: task?.mechanicType,
						answer
					}),
					keepalive
				}
			);
			if (selectedTaskId === payload.taskId) selectedState = res.state;
			saveStatus = 'saved';
		} catch {
			saveStatus = 'error';
			if (!keepalive) pendingSave = payload;
		}
	}

	async function reportGameProgress(
		taskId: number,
		mechanicType: string | null | undefined,
		status: 'done' | 'review'
	) {
		const cur = session.current;
		const courseId = currentCourseId();
		if (!cur || !courseId) return;
		try {
			const ctx = await getLessonContext(cur.user.id, courseId, lessonId);
			if (!ctx) return;
			const result = await recordTaskCompletionForUser(cur.user.id, {
				courseId,
				lessonId,
				moduleId: ctx.moduleId,
				moduleIndex: ctx.moduleIndex,
				lessonIndex: ctx.lessonIndex,
				moduleLessonCount: ctx.moduleLessonCount,
				taskCount: flatTasks.length,
				taskId,
				mechanicType: mechanicType ?? null,
				status
			});
			if (result.newItems.length) {
				const titles = result.newItems
					.map((id) => itemById(id)?.title ?? id)
					.join(' · ');
				gameNotice = { title: 'Нова нагорода для кімнати!', text: titles, link: !embedded };
				if (gameNoticeTimer) clearTimeout(gameNoticeTimer);
				gameNoticeTimer = setTimeout(() => {
					gameNotice = null;
					gameNoticeTimer = null;
				}, 9000);
			}
		} catch {
			/* нагороди не повинні ламати навчання */
		}
	}

	async function handleDone(status: 'done' | 'review') {
		if (!selectedItem) return;
		const taskId = selectedItem.task.id;
		const mechanicType = selectedItem.task.mechanicType;
		const cur = session.current;
		const courseId = currentCourseId();
		if (!cur || !courseId) return;
		if (saveTimer) {
			clearTimeout(saveTimer);
			saveTimer = null;
		}
		const answer =
			pendingSave && pendingSave.taskId === taskId
				? pendingSave.answer
				: (lastAnswer ?? initialAnswer ?? {});
		pendingSave = null;
		progress = { ...progress, [String(taskId)]: status };
		saveLocalTaskStatus(cur.user.id, courseId, taskId, status);
		void reportGameProgress(taskId, mechanicType, status);
		saveStatus = 'saving';
		try {
			const res = await apiFetch<{ ok: boolean; state: StoredTaskState }>(
				`/api/student/tasks/${taskId}`,
				{
					method: 'PUT',
					body: JSON.stringify({
						courseId,
						mechanicType: selectedItem.task.mechanicType,
						answer,
						status
					})
				}
			);
			if (selectedTaskId === taskId) selectedState = res.state;
			saveStatus = 'saved';
		} catch {
			saveStatus = 'error';
			pendingSave = { taskId, answer };
		}
	}

	function goNext() {
		if (selectedIndex < 0 || selectedIndex + 1 >= flatTasks.length) return;
		void selectTask(flatTasks[selectedIndex + 1].task.id);
	}

	function statusIcon(id: number): string {
		const s = progress[String(id)];
		if (s === 'done') return '✓';
		if (s === 'review') return '◔';
		if (s === 'failed') return '!';
		if (s === 'in_progress') return '•';
		return '';
	}

	function statusLabel(id: number): string {
		const s = progress[String(id)];
		if (s === 'done') return 'виконано';
		if (s === 'review') return 'на перевірці';
		if (s === 'failed') return 'помилка';
		if (s === 'in_progress') return 'у процесі';
		return '';
	}
</script>

<svelte:head>
	<title>{lesson ? lesson.name : 'Урок'} · Logika Lab</title>
</svelte:head>

<div class="mx-auto w-[min(1280px,100%-28px)] pb-16 pt-6 font-sans text-ink-soft">
	{#if !embedded}
		<header class="mb-5 flex items-center justify-between gap-4">
			<a class="inline-flex items-center gap-2.5 text-lg font-extrabold text-ink no-underline" href="/app">
				<span class="grid h-10 w-10 place-items-center rounded-control bg-peach font-display text-lg font-extrabold text-peach-ink shadow-btn-sm">G</span>
				<span>Logika Lab</span>
			</a>
			<a
				class="inline-flex min-h-10 items-center rounded-control border-2 border-crust bg-paper px-3.5 text-sm font-extrabold text-ink no-underline transition hover:border-peach active:translate-y-px"
				href="/app"
			>← До кімнати</a>
		</header>
	{/if}

	{#if loading}
		<div class="flex items-center gap-3.5 rounded-panel border-2 border-crust bg-paper p-6 text-sm font-bold text-cocoa shadow-card">
			<span class="h-5 w-5 animate-spin rounded-full border-[3px] border-crust border-t-peach-deep" aria-hidden="true"></span>
			Завантажуємо урок…
		</div>
	{:else if error}
		<div class="flex flex-col items-start gap-3 rounded-panel border-2 border-danger-border bg-danger-bg p-6 text-sm font-bold text-danger-ink">
			<p class="m-0">{error}</p>
			<button class="min-h-10 rounded-control bg-peach px-4 text-sm font-extrabold text-peach-ink shadow-btn-sm" onclick={loadLesson}>Спробувати ще раз</button>
			{#if !embedded}
				<a class="inline-flex min-h-10 items-center rounded-control border-2 border-crust bg-paper px-3.5 text-sm font-extrabold text-ink no-underline" href="/app">← Назад до курсу</a>
			{/if}
		</div>
	{:else if lesson}
		<header class="mb-3.5 flex flex-wrap items-end justify-between gap-5">
			<div>
				<p class="mb-1.5 mt-0 text-xs font-extrabold uppercase tracking-widest text-peach-shadow">Урок</p>
				<h1 class="m-0 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">{lesson.name}</h1>
			</div>
			<div class="flex flex-col items-end gap-1.5">
				{#if saveStatus !== 'idle'}
					<span
						class={`text-xs font-extrabold ${saveStatus === 'saved' ? 'text-mint-ink' : saveStatus === 'error' ? 'text-danger-ink' : 'text-cocoa'}`}
						role="status"
					>
						{saveStatus === 'saving' ? 'Зберігаємо…' : saveStatus === 'saved' ? 'Збережено ✓' : 'Не вдалося зберегти'}
					</span>
				{/if}
				<div class="flex items-baseline gap-2 whitespace-nowrap">
					<span class="font-display text-3xl font-extrabold tabular-nums text-ink">{doneCount}<span class="text-base font-bold text-cocoa">/{flatTasks.length}</span></span>
					<span class="text-sm font-bold text-cocoa">завдань</span>
				</div>
			</div>
		</header>
		{#if gameNotice}
			<div class="mb-4 flex flex-wrap items-center justify-between gap-3.5 rounded-panel border-2 border-lavender bg-lavender/70 px-4 py-3" role="status">
				<div class="grid gap-0.5">
					<strong class="font-display text-base font-bold text-ink">{gameNotice.title}</strong>
					<span class="text-sm font-semibold text-cocoa">{gameNotice.text}</span>
				</div>
				<div class="flex items-center gap-2">
					{#if gameNotice.link}
						<a class="inline-flex min-h-9 items-center rounded-control bg-peach px-3 text-xs font-extrabold text-peach-ink no-underline shadow-btn-sm" href="/app">До кімнати</a>
					{/if}
					<button
						type="button"
						class="min-h-9 rounded-control border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink"
						onclick={() => {
							gameNotice = null;
							if (gameNoticeTimer) clearTimeout(gameNoticeTimer);
						}}
					>Ок</button>
				</div>
			</div>
		{/if}

		<div class="grid items-start gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
			<aside
				class="rounded-panel border-2 border-crust bg-paper p-4 shadow-card lg:sticky lg:top-4 lg:max-h-[calc(100vh_-_32px)] lg:overflow-y-auto"
				aria-label="Завдання уроку"
			>
				<p class="mb-3 mt-0 px-2 text-xs font-extrabold uppercase tracking-widest text-cocoa">Завдання</p>
				{#each lesson.units as unit (unit.id)}
					<div class="mb-4 last:mb-0">
						<p class="mb-2 mt-0 px-2 text-sm font-extrabold text-cocoa">{unit.name}</p>
						<div class="grid gap-1.5">
							{#each unit.tasks as task, i (task.id)}
								<button
									type="button"
									class={`flex w-full items-center gap-2.5 rounded-control border-2 px-2.5 py-2 text-left text-sm font-bold leading-snug transition active:translate-y-px ${
										task.id === selectedTaskId
											? 'border-peach bg-lemon text-peach-ink'
											: progress[String(task.id)] === 'done' || progress[String(task.id)] === 'review'
												? 'border-transparent bg-mint/40 text-mint-ink hover:border-mint-ink/30'
												: 'border-transparent text-cocoa hover:border-crust hover:bg-cream-tint hover:text-ink'
									}`}
									onclick={() => selectTask(task.id)}
									title={statusLabel(task.id) || task.name}
								>
									<span
										class={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${
											progress[String(task.id)] === 'done' || progress[String(task.id)] === 'review'
												? 'bg-mint text-mint-ink'
												: 'bg-cream-tint text-cocoa'
										}`}
										aria-label={statusLabel(task.id)}
									>
										{statusIcon(task.id) || i + 1}
									</span>
									<span class="line-clamp-2 min-w-0 flex-1">{task.title?.trim() || task.name}</span>
								</button>
							{/each}
						</div>
					</div>
				{/each}
			</aside>

			<div class="scroll-mt-5" bind:this={taskBox}>
				{#if stateLoading}
					<div class="flex items-center gap-3.5 rounded-panel border-2 border-crust bg-paper p-6 text-sm font-bold text-cocoa shadow-card">
						<span class="h-5 w-5 animate-spin rounded-full border-[3px] border-crust border-t-peach-deep" aria-hidden="true"></span>
						Завантажуємо завдання…
					</div>
				{:else if stateError}
					<div class="flex flex-col items-start gap-3 rounded-panel border-2 border-danger-border bg-danger-bg p-6 text-sm font-bold text-danger-ink">
						<p class="m-0">{stateError}</p>
						<button class="min-h-10 rounded-control bg-peach px-4 text-sm font-extrabold text-peach-ink shadow-btn-sm" onclick={() => selectedTaskId && loadTaskState(selectedTaskId)}>
							Спробувати ще раз
						</button>
					</div>
				{:else if selectedItem}
					<div class="rounded-panel border-2 border-crust bg-paper p-5 shadow-card sm:p-7">
						{#key selectedItem.task.id}
							<TaskPlayer
								task={selectedItem.task}
								status={progress[String(selectedItem.task.id)]}
								initial={initialAnswer}
								onPersist={queueAnswerPersist}
								onDone={handleDone}
								onNext={goNext}
								hasNext={selectedIndex >= 0 && selectedIndex + 1 < flatTasks.length}
							/>
						{/key}
					</div>
				{:else}
					<div class="rounded-panel border-2 border-crust bg-paper p-6 text-sm font-bold text-cocoa shadow-card">У цьому уроці немає завдань.</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
