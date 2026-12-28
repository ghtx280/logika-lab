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
	import type { LessonDetail, ParsedTask, StoredTaskState } from '#lib/types';

	const lessonId = $derived(Number(page.params.id));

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
				lessonId,
				moduleId: ctx.moduleId,
				moduleIndex: ctx.moduleIndex,
				lessonIndex: ctx.lessonIndex,
				moduleLessonCount: ctx.moduleLessonCount,
				taskId,
				mechanicType: mechanicType ?? null,
				status
			});
			let title = '';
			let text = '';
			if (result.earnedPart) {
				title = 'Нова деталь комп’ютера!';
				text = result.earnedPart.partName;
			}
			if (result.moduleBuilt) {
				title = 'Модуль зібрано!';
				text = 'Усі деталі на місці — ПК у кімнаті готовий до ввімкнення.';
			}
			if (result.newAchievements.length) {
				const ach = result.newAchievements.map((a) => `${a.icon} ${a.title}`).join(' · ');
				if (!title) title = 'Нова ачівка!';
				text = text ? `${text} · ${ach}` : ach;
			}
			if (!title && result.taskAdded && result.warmupCount === 5) {
				title = 'Денна розминка виконана!';
				text = 'Полив рослинки відкрито — зазирни в кімнату.';
			}
			if (title) {
				gameNotice = { title, text, link: true };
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

<div class="page lesson-page">
	<header class="topbar">
		<a class="brand-link" href="/app">
			<span class="brand-mark">G</span>
			<span>Logika Lab</span>
		</a>
		<a class="btn back-btn" href="/app">← До кімнати</a>
	</header>

	{#if loading}
		<div class="state card">
			<span class="loader" aria-hidden="true"></span>
			Завантажуємо урок…
		</div>
	{:else if error}
		<div class="state card error">
			<p>{error}</p>
			<button class="btn" onclick={loadLesson}>Спробувати ще раз</button>
			<a class="btn back-inline" href="/app">← Назад до курсу</a>
		</div>
	{:else if lesson}
		<header class="lesson-head">
			<div>
				<p class="eyebrow">Урок</p>
				<h1>{lesson.name}</h1>
			</div>
			<div class="lesson-meta">
				{#if saveStatus !== 'idle'}
					<span
						class="save-indicator {saveStatus}"
						role="status"
					>
						{saveStatus === 'saving'
							? 'Зберігаємо…'
							: saveStatus === 'saved'
								? 'Збережено ✓'
								: 'Не вдалося зберегти'}
					</span>
				{/if}
				<div class="lesson-progress">
					<span class="count-big">{doneCount}<span>/{flatTasks.length}</span></span>
					<span class="muted">завдань</span>
				</div>
			</div>
		</header>
		{#if gameNotice}
			<div class="game-notice card" role="status">
				<div class="notice-copy">
					<strong>{gameNotice.title}</strong>
					<span>{gameNotice.text}</span>
				</div>
				<div class="notice-actions">
					{#if gameNotice.link}<a class="btn btn-primary notice-room" href="/app">До кімнати</a>{/if}
					<button
						type="button"
						class="btn"
						onclick={() => {
							gameNotice = null;
							if (gameNoticeTimer) clearTimeout(gameNoticeTimer);
						}}
					>Ок</button>
				</div>
			</div>
		{/if}

		<div class="lesson-layout">
			<aside class="sidebar card" aria-label="Завдання уроку">
				<p class="side-title">Завдання</p>
				{#each lesson.units as unit (unit.id)}
					<div class="unit">
						<p class="unit-name">{unit.name}</p>
						<div class="task-list">
							{#each unit.tasks as task, i (task.id)}
								<button
									type="button"
									class={`task-item ${task.id === selectedTaskId ? 'active' : ''} ${progress[String(task.id)] === 'done' || progress[String(task.id)] === 'review' ? 'done' : ''}`}
									onclick={() => selectTask(task.id)}
									title={statusLabel(task.id) || task.name}
								>
									<span class="task-status" aria-label={statusLabel(task.id)}>
										{statusIcon(task.id) || i + 1}
									</span>
									<span class="task-label">{task.title?.trim() || task.name}</span>
								</button>
							{/each}
						</div>
					</div>
				{/each}
			</aside>

			<div class="task-area" bind:this={taskBox}>
				{#if stateLoading}
					<div class="state card">
						<span class="loader" aria-hidden="true"></span>
						Завантажуємо завдання…
					</div>
				{:else if stateError}
					<div class="state card error">
						<p>{stateError}</p>
						<button
							class="btn"
							onclick={() => selectedTaskId && loadTaskState(selectedTaskId)}
						>
							Спробувати ще раз
						</button>
					</div>
				{:else if selectedItem}
					<div class="task-card card">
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
					<div class="state card">У цьому уроці немає завдань.</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.lesson-page {
		max-width: 1280px;
	}

	.back-btn {
		padding: 9px 14px;
		font-size: 0.85rem;
		border: 1px solid var(--line);
		background: transparent;
	}

	.state {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 24px;
		color: var(--muted);
	}

	.state.error {
		flex-direction: column;
		align-items: flex-start;
		color: var(--bad);
	}

	.state.error p {
		margin: 0;
	}

	.back-inline {
		text-decoration: none;
		background: transparent;
		border: 1px solid var(--line);
	}

	.loader {
		width: 20px;
		height: 20px;
		border: 3px solid var(--accent-soft);
		border-top-color: var(--brand);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.lesson-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 20px;
		margin-bottom: 14px;
	}

	.eyebrow {
		margin: 0 0 6px;
		color: var(--text);
		font-size: 0.76rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.lesson-head h1 {
		margin: 0;
		font-size: clamp(1.5rem, 3.6vw, 2.2rem);
		letter-spacing: -0.035em;
	}

	.lesson-meta {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 6px;
	}

	.save-indicator {
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.01em;
		color: var(--muted);
	}

	.save-indicator.saved {
		color: var(--good);
	}

	.save-indicator.error {
		color: var(--bad);
	}

	.lesson-progress {
		display: flex;
		align-items: baseline;
		gap: 8px;
		white-space: nowrap;
	}

	.count-big {
		font-size: 1.7rem;
		font-weight: 900;
		color: var(--text);
	}

	.count-big span {
		color: var(--muted);
		font-size: 1rem;
	}

	.game-notice {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		flex-wrap: wrap;
		margin-bottom: 16px;
		padding: 13px 16px;
		border-color: rgba(112, 165, 235, 0.35);
		background: var(--cyan-soft);
	}

	.notice-copy {
		display: grid;
		gap: 2px;
	}

	.notice-copy strong {
		font-size: 0.92rem;
	}

	.notice-copy span {
		color: var(--muted);
		font-size: 0.83rem;
	}

	.notice-actions {
		display: flex;
		gap: 8px;
		align-items: center;
	}

	.notice-room {
		text-decoration: none;
		font-size: 0.82rem;
		padding: 8px 12px;
	}

	.lesson-layout {
		display: grid;
		grid-template-columns: 310px minmax(0, 1fr);
		gap: 18px;
		align-items: start;
	}

	.sidebar {
		position: sticky;
		top: 16px;
		max-height: calc(100vh - 32px);
		overflow-y: auto;
		padding: 16px 12px;
	}

	.side-title {
		margin: 0 8px 12px;
		color: var(--muted);
		font-size: 0.74rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.unit {
		margin-bottom: 16px;
	}

	.unit:last-child {
		margin-bottom: 0;
	}

	.unit-name {
		margin: 0 8px 7px;
		color: var(--muted);
		font-size: 0.82rem;
		font-weight: 700;
	}

	.task-list {
		display: grid;
		gap: 5px;
	}

	.task-item {
		display: flex;
		align-items: center;
		gap: 9px;
		width: 100%;
		padding: 8px 9px;
		border: 1px solid transparent;
		border-radius: 10px;
		background: transparent;
		text-align: left;
		color: var(--muted);
		font-size: 0.84rem;
		line-height: 1.3;
		transition:
			background 0.14s ease,
			border-color 0.14s ease,
			color 0.14s ease;
	}

	.task-item:hover {
		background: var(--accent-soft);
		color: var(--text);
	}

	.task-item.active {
		border-color: var(--accent-border);
		background: var(--accent-soft);
		color: var(--accent-text);
	}

	.task-item.done .task-label {
		color: var(--muted);
	}

	.task-status {
		display: grid;
		place-items: center;
		flex: none;
		width: 22px;
		height: 22px;
		border-radius: 7px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.72rem;
		font-weight: 800;
	}

	.task-item.done .task-status {
		background: var(--good-soft);
		color: var(--good);
	}

	.task-label {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
	}

	.task-area {
		scroll-margin-top: 18px;
	}

	.task-card {
		padding: clamp(18px, 3vw, 28px);
	}

	@media (max-width: 900px) {
		.lesson-layout {
			grid-template-columns: 1fr;
		}

		.sidebar {
			position: static;
			max-height: none;
		}
	}
</style>
