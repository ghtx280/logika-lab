<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { clearSession, ensureSession, patchSession, session } from '#lib/session.svelte';
	import { loadLocalProgress, mergeProgress, type TaskStatus } from '#lib/progress';
	import { saveCourseMap } from '#lib/game/store';
	import Room3D from '#lib/game/Room3D.svelte';
	import type { CourseSummary, SessionGroup } from '#lib/types';

	let selectedGroupId = $state<number | null>(null);
	let course = $state<CourseSummary | null>(null);
	let loadingCourse = $state(false);
	let courseError = $state('');
	let progress = $state<Record<string, TaskStatus>>({});
	let loadingProgress = $state(false);

	const groups = $derived(session.current?.groups ?? []);
	const selectedGroup = $derived<SessionGroup | null>(
		groups.find((g) => g.groupId === selectedGroupId) ?? groups[0] ?? null
	);
	const user = $derived(session.current?.user ?? null);
	const courseId = $derived(selectedGroup?.courseId ?? null);
	const doneCount = $derived(
		Object.values(progress).filter((s) => s === 'done' || s === 'review').length
	);

	onMount(async () => {
		const current = await ensureSession();
		if (!current) {
			goto('/login', { replace: true });
			return;
		}
		const currentGroups = current.groups;
		const saved = currentGroups.find((g) => g.groupId === current.selectedGroupId);
		const preferred =
			saved ??
			currentGroups.find((g) => g.courseName.toLowerCase().includes('python start')) ??
			currentGroups[0] ??
			null;
		selectedGroupId = preferred?.groupId ?? null;
		loadEverything();
	});

	async function loadEverything() {
		if (!selectedGroup?.courseId) {
			course = null;
			courseError = selectedGroup ? 'Для цієї групи немає прив’язаного курсу' : 'Немає доступних курсів';
			return;
		}
		loadingCourse = true;
		courseError = '';
		try {
			course = await apiFetch<CourseSummary>(`/api/logika/course/${selectedGroup.courseId}`);
			if (course && user) saveCourseMap(user.id, course);
		} catch (error) {
			course = null;
			courseError = error instanceof Error ? error.message : 'Не вдалося завантажити кімнату';
		} finally {
			loadingCourse = false;
		}
		loadProgress();
	}

	async function loadProgress() {
		if (!user || !selectedGroup?.courseId) return;
		loadingProgress = true;
		const local = loadLocalProgress(user.id, selectedGroup.courseId);
		progress = mergeProgress(local, {});
		try {
			const remote = await apiFetch<{ tasks: Record<string, string> }>(
				`/api/student/progress?courseId=${selectedGroup.courseId}`
			);
			progress = mergeProgress(local, remote.tasks ?? {});
		} catch {
			progress = mergeProgress(local, {});
		} finally {
			loadingProgress = false;
		}
	}

	async function chooseGroup(group: SessionGroup) {
		if (group.groupId === selectedGroupId) return;
		selectedGroupId = group.groupId;
		patchSession({ selectedGroupId: group.groupId });
		await loadEverything();
	}

	function openLesson(lessonId: number) {
		goto(`/app/lesson/${lessonId}`);
	}

	async function logout() {
		try {
			await apiFetch('/api/auth/logout', { method: 'POST' });
		} catch {
			/* все одно чистимо локальну сесію */
		}
		clearSession();
		goto('/login', { replace: true });
	}
</script>

<svelte:head>
	<title>Кімната програміста · Logika Lab</title>
</svelte:head>

{#if user}
	<Room3D
		{user}
		{groups}
		{selectedGroupId}
		{course}
		onChooseGroup={chooseGroup}
		onLogout={logout}
	/>
{:else}
	<main class="boot">
		<div class="boot-card">
			{#if loadingCourse}
				<span class="loader" aria-hidden="true"></span>
				<span>Завантажуємо кімнату…</span>
			{:else if courseError}
				<p>{courseError}</p>
				<div class="boot-actions">
					<button type="button" class="btn" onclick={loadEverything}>Спробувати ще раз</button>
					<button type="button" class="btn ghost" onclick={logout}>Вийти</button>
				</div>
			{:else if loadingProgress}
				<span class="loader" aria-hidden="true"></span>
				<span>Готуємо кімнату…</span>
			{:else}
				<span class="loader" aria-hidden="true"></span>
				<span>Завантажуємо…</span>
			{/if}
		</div>
	</main>
{/if}

<style>
	.boot {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		background: radial-gradient(circle at 50% 30%, #131b33, #050812 65%);
		padding: 24px;
	}

	.boot-card {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 14px;
		max-width: 460px;
		padding: 22px 26px;
		border: 1px solid var(--line);
		border-radius: 16px;
		background: rgba(10, 14, 24, 0.85);
		color: var(--muted);
	}

	.boot-card p {
		margin: 0;
		color: var(--bad);
	}

	.boot-actions {
		display: flex;
		gap: 8px;
	}

	.ghost {
		background: transparent;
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
</style>
