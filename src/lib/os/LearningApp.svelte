<script lang="ts">
	import { onMount } from 'svelte';
	import { apiFetch } from '#lib/api';
	import { patchSession, session } from '#lib/session.svelte';
	import type { CourseSummary } from '#lib/types';
	import Select from '#lib/ui/Select.svelte';

	let {
		selectedGroupId = null,
		onSelectGroup = undefined
	}: {
		selectedGroupId?: number | null;
		onSelectGroup?: (groupId: number) => void;
	} = $props();

	let localGroupId = $state<number | null>(null);
	let course = $state<CourseSummary | null>(null);
	let loading = $state(false);
	let error = $state('');
	let activeLessonId = $state<number | null>(null);
	let activeLessonName = $state('');

	const groups = $derived(session.current?.groups ?? []);
	const activeGroup = $derived(groups.find((g) => g.groupId === localGroupId) ?? groups[0] ?? null);
	const courseOptions = $derived(
		groups.map((group) => ({ value: String(group.groupId), label: group.courseName }))
	);

	onMount(() => {
		localGroupId = selectedGroupId ?? activeGroup?.groupId ?? null;
		void loadCourse();
	});

	async function loadCourse() {
		const group = activeGroup;
		if (!group?.courseId) {
			course = null;
			error = group ? 'Для цієї групи немає прив’язаного курсу' : 'Немає доступних курсів';
			return;
		}
		loading = true;
		error = '';
		activeLessonId = null;
		try {
			course = await apiFetch<CourseSummary>(`/api/logika/course/${group.courseId}`);
		} catch (err) {
			course = null;
			error = err instanceof Error ? err.message : 'Не вдалося завантажити курс';
		} finally {
			loading = false;
		}
	}

	function chooseGroup(groupId: number) {
		if (groupId === localGroupId) return;
		localGroupId = groupId;
		if (onSelectGroup) onSelectGroup(groupId);
		else patchSession({ selectedGroupId: groupId });
		void loadCourse();
	}

	function openLesson(id: number, name: string) {
		activeLessonId = id;
		activeLessonName = name;
	}

	function backToList() {
		activeLessonId = null;
	}

	function countLessons(value: CourseSummary): number {
		return value.modules.reduce((sum, m) => sum + m.lessons.length, 0);
	}
</script>

<div class="flex h-full min-h-0 flex-col bg-paper font-sans text-ink-soft">
	{#if activeLessonId !== null}
		<div class="flex h-full min-h-0 flex-col">
			<div class="flex shrink-0 items-center gap-3 border-b-2 border-crust bg-cream-tint px-3 py-2">
				<button
					type="button"
					class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-sm font-bold text-ink transition hover:border-peach hover:bg-white"
					onclick={backToList}
				>
					← До списку уроків
				</button>
				<span class="truncate font-display text-base font-bold text-ink">{activeLessonName}</span>
			</div>
			<iframe
				class="min-h-0 flex-1 w-full border-0 bg-paper"
				title={activeLessonName}
				src={`/app/lesson/${activeLessonId}?embed=1`}
			></iframe>
		</div>
	{:else}
		<div class="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b-2 border-crust bg-cream-tint px-5 py-4">
			<div class="min-w-0">
				<h2 class="m-0 font-display text-2xl font-bold leading-tight text-ink">Навчання</h2>
				<p class="m-0 mt-1 text-sm font-semibold text-cocoa">Курси, модулі та уроки Logika</p>
			</div>
			{#if groups.length > 1}
				<Select
					class="w-[240px] max-w-full shrink-0"
					value={localGroupId !== null ? String(localGroupId) : ''}
					options={courseOptions}
					ariaLabel="Курс"
					onChange={(value) => chooseGroup(Number(value))}
				/>
			{/if}
		</div>

		{#if loading}
			<div class="flex items-center gap-3 px-5 py-7 text-sm font-semibold text-cocoa">
				<span class="h-4 w-4 animate-spin rounded-full border-2 border-crust border-t-peach-deep" aria-hidden="true"></span>
				<span>Завантажуємо курс…</span>
			</div>
		{:else if error}
			<div class="flex flex-col items-start gap-3 px-5 py-7 text-sm font-semibold text-danger-ink">
				<p class="m-0">{error}</p>
				<button
					type="button"
					class="min-h-9 rounded-full border-2 border-crust bg-paper px-3 text-ink transition hover:border-peach"
					onclick={loadCourse}
				>
					Спробувати ще раз
				</button>
			</div>
		{:else if course}
			<div class="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 pt-4 pb-1 text-sm font-semibold text-cocoa">
				<strong class="m-0 font-display text-base leading-snug text-ink">{course.name}</strong>
				<span class="rounded-full border-2 border-crust bg-cream-tint px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-cocoa">
					{course.modules.length} модулів · {course.totalLessonsCount ?? countLessons(course)} уроків
				</span>
			</div>
			<div class="grid content-start gap-4 overflow-auto p-5">
				{#each course.modules as module, mi (module.id)}
					<section class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card">
						<div class="flex min-w-0 items-center gap-3 border-b-2 border-crust bg-cream-tint px-4 py-3">
							<span class="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl bg-lemon px-2 font-display text-sm font-extrabold leading-none text-peach-ink shadow-chip">
								М{mi + 1}
							</span>
							<h3 class="m-0 min-w-0 flex-1 break-words font-display text-base font-bold leading-snug text-ink">{module.name}</h3>
							<span class="inline-flex h-7 shrink-0 items-center justify-center rounded-full border-2 border-crust bg-paper px-2.5 text-xs font-extrabold leading-none tabular-nums text-cocoa">
								{module.lessons.length} ур.
							</span>
						</div>
						<div class="grid">
							{#each module.lessons as lesson, li (lesson.id)}
								<button
									type="button"
									class="group flex min-h-11 w-full min-w-0 items-center gap-3 border-b-2 border-crust/60 bg-paper px-4 py-2 text-left text-sm font-bold text-ink-soft transition last:border-b-0 hover:bg-lemon/50 active:translate-y-px"
									onclick={() => openLesson(lesson.id, lesson.name)}
								>
									<span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-cream-tint text-xs font-extrabold leading-none tabular-nums text-cocoa">
										{li + 1}
									</span>
									<span class="min-w-0 flex-1 truncate leading-snug">{lesson.name}</span>
									<span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-base font-extrabold leading-none text-peach-shadow transition group-hover:translate-x-0.5" aria-hidden="true">→</span>
								</button>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		{/if}
	{/if}
</div>
