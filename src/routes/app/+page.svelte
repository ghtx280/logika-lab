<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { clearSession, ensureSession, patchSession, session } from '#lib/session.svelte';
	import { loadLocalProgress, mergeProgress, type TaskStatus } from '#lib/progress';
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
	const doneCount = $derived(
		Object.values(progress).filter((s) => s === 'done' || s === 'review').length
	);

	onMount(async () => {
		const current = await ensureSession();
		if (!current) {
			goto('/login', { replaceState: true });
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
		} catch (error) {
			course = null;
			courseError = error instanceof Error ? error.message : 'Не вдалося завантажити курс';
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
		goto('/login', { replaceState: true });
	}
</script>

<svelte:head>
	<title>{course ? course.name : 'Навчання'} · Logika Lab</title>
</svelte:head>

<div class="page">
	<header class="topbar">
		<a class="brand-link" href="/app">
			<span class="brand-mark">G</span>
			<span>Logika Lab</span>
		</a>
		<div class="user-box">
			{#if user}
				<span class="hello">Привіт, <strong>{user.firstName ?? user.fullName}</strong>!</span>
			{/if}
			<button class="btn ghost" onclick={logout}>Вийти</button>
		</div>
	</header>

	{#if groups.length > 1}
		<div class="groups" aria-label="Вибір курсу">
			{#each groups as group (group.groupId)}
				<button
					class={`group-chip ${group.groupId === selectedGroupId ? 'active' : ''}`}
					onclick={() => chooseGroup(group)}
				>
					<span class="group-dot" aria-hidden="true"></span>
					{group.courseName}
				</button>
			{/each}
		</div>
	{/if}

	<section class="hero card">
		<div>
			<p class="eyebrow">Твій навчальний простір</p>
			<h1>{user ? `Привіт, ${user.firstName ?? user.fullName}!` : 'Привіт!'}</h1>
			<p class="sub">
				{#if selectedGroup}
					{selectedGroup.courseName} · {selectedGroup.groupName}
				{:else}
					Обери курс і продовжуй навчання.
				{/if}
			</p>
		</div>
		<div class="stat">
			<span class="stat-value" style="font-variant-numeric: tabular-nums">{loadingProgress ? '…' : doneCount}</span>
			<span class="stat-label">завдань виконано</span>
		</div>
	</section>

	{#if loadingCourse}
		<div class="loading card">
			<span class="loader" aria-hidden="true"></span>
			Завантажуємо модулі…
		</div>
	{:else if courseError}
		<div class="error card">
			<p>{courseError}</p>
			<button class="btn" onclick={loadEverything}>Спробувати ще раз</button>
		</div>
	{:else if course}
		<div class="modules">
			{#each course.modules as module, mi (module.id)}
				<section class="module card" style={`--delay:${mi * 45}ms`}>
					<header class="module-head">
						<div>
							<span class="module-num">Модуль {mi + 1}</span>
							<h2>{module.name.replace(/^М\d+\s*/, '')}</h2>
						</div>
						<span class="pill">{module.lessons.length} уроків</span>
					</header>
					<div class="lessons">
						{#each module.lessons as lesson, li (lesson.id)}
							<button class="lesson" onclick={() => openLesson(lesson.id)}>
								<span class="lesson-index code-font">{String(li + 1).padStart(2, '0')}</span>
								<span class="lesson-name">{lesson.name}</span>
								{#if lesson.type && lesson.type !== 'REGULAR'}
									<span class="tiny-pill">{lesson.type}</span>
								{/if}
								<span class="lesson-arrow" aria-hidden="true">→</span>
							</button>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}
</div>

<style>
	.user-box {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.hello {
		color: var(--muted);
		font-size: 0.94rem;
	}

	.hello strong {
		color: var(--text);
	}

	.ghost {
		padding: 9px 14px;
		background: transparent;
		border: 1px solid var(--line);
		font-size: 0.85rem;
	}

	.groups {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 18px;
	}

	.group-chip {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		padding: 10px 15px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text);
		font-size: 0.88rem;
		font-weight: 600;
		transition:
			transform 0.16s ease,
			border-color 0.16s ease,
			background 0.16s ease;
	}

	.group-chip:hover {
		transform: translateY(-1px);
		border-color: var(--line-strong);
	}

	.group-chip.active {
		border-color: var(--accent-border);
		background: var(--accent-soft);
		color: var(--text);
	}

	.group-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--interactive);
	}

	.group-chip.active .group-dot {
		background: var(--brand);
		box-shadow: 0 0 12px var(--brand);
	}

	.hero {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
		padding: 28px 30px;
		margin-bottom: 22px;
		background:
			radial-gradient(circle at 90% 10%, var(--cyan-soft), transparent 38%),
			radial-gradient(circle at 10% 100%, var(--accent-soft), transparent 42%),
			var(--surface);
	}

	.eyebrow {
		margin: 0 0 8px;
		color: var(--text);
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		font-size: clamp(1.7rem, 4vw, 2.55rem);
		letter-spacing: -0.04em;
	}

	.sub {
		margin: 10px 0 0;
		color: var(--muted);
	}

	.stat {
		display: grid;
		justify-items: end;
		gap: 2px;
		padding: 14px 18px;
		border-radius: 18px;
		background: var(--surface);
		border: 1px solid var(--accent-soft);
		white-space: nowrap;
	}

	.stat-value {
		font-variant-numeric: tabular-nums;
		font-size: 2rem;
		font-weight: 900;
		line-height: 1;
		background: linear-gradient(135deg, var(--accent-text), var(--text));
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}

	.stat-label {
		color: var(--muted);
		font-size: 0.78rem;
	}

	.loading,
	.error {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 24px;
		color: var(--muted);
	}

	.error {
		flex-direction: column;
		align-items: flex-start;
		color: var(--bad);
	}

	.error p {
		margin: 0;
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

	.modules {
		display: grid;
		gap: 16px;
	}

	.module {
		padding: 22px;
		animation: rise 0.4s ease both;
		animation-delay: var(--delay, 0ms);
	}

	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}

	.module-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 16px;
	}

	.module-num {
		display: block;
		margin-bottom: 5px;
		color: var(--muted);
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.module-head h2 {
		margin: 0;
		font-size: 1.25rem;
		letter-spacing: -0.02em;
	}

	.lessons {
		display: grid;
		gap: 8px;
	}

	.lesson {
		display: flex;
		align-items: center;
		gap: 14px;
		width: 100%;
		padding: 13px 16px;
		border: 1px solid transparent;
		border-radius: 14px;
		background: var(--surface);
		text-align: left;
		transition:
			transform 0.16s ease,
			background 0.16s ease,
			border-color 0.16s ease;
	}

	.lesson:hover {
		transform: translateX(4px);
		background: var(--surface);
		border-color: var(--accent-border);
	}

	.lesson-index {
		display: grid;
		place-items: center;
		flex: none;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.82rem;
		font-weight: 700;
	}

	.lesson-name {
		flex: 1;
		font-weight: 600;
		line-height: 1.3;
	}

	.tiny-pill {
		padding: 3px 8px;
		border-radius: 999px;
		background: var(--cyan-soft);
		color: var(--text);
		font-size: 0.7rem;
		font-weight: 800;
	}

	.lesson-arrow {
		color: var(--muted);
		transition:
			transform 0.16s ease,
			color 0.16s ease;
	}

	.lesson:hover .lesson-arrow {
		transform: translateX(3px);
		color: var(--text);
	}

	@media (max-width: 640px) {
		.hero {
			flex-direction: column;
			align-items: flex-start;
		}

		.stat {
			justify-items: start;
		}

		.hello {
			display: none;
		}
	}
</style>
