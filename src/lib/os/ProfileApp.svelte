<script lang="ts">
	import type { SessionGroup, SessionUser } from '#lib/types';
	import type { LogiksData } from './types';

	let {
		user = null,
		groups = [],
		logiks = null,
		loading = false,
		error = '',
		onRetry = undefined
	}: {
		user?: SessionUser | null;
		groups?: SessionGroup[];
		logiks?: LogiksData | null;
		loading?: boolean;
		error?: string;
		onRetry?: () => void;
	} = $props();

	const initial = $derived(
		(user?.firstName ?? user?.fullName ?? user?.login ?? '?').trim().charAt(0).toUpperCase()
	);
</script>

<div class="grid h-full content-start gap-4 overflow-auto bg-paper p-5 font-sans text-ink-soft">
	<div class="flex items-center gap-4">
		<div
			class="grid h-16 w-16 shrink-0 place-items-center rounded-[20px] border-2 border-white/70 bg-peach font-display text-3xl font-extrabold text-peach-ink shadow-btn-sm"
			aria-hidden="true"
		>
			{initial}
		</div>
		<div>
			<h2 class="m-0 font-display text-2xl font-bold leading-tight text-ink">{user?.fullName ?? 'Учень'}</h2>
			<p class="mt-1 text-sm font-semibold text-cocoa">Логін: <b class="text-ink">{user?.login ?? '—'}</b></p>
		</div>
	</div>

	<div class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card">
		<div class="flex items-baseline justify-between gap-3 border-b-2 border-crust bg-cream-tint px-4 py-2.5">
			<h3 class="m-0 font-display text-base font-bold text-ink">Логіки</h3>
			{#if loading}<span class="text-xs font-semibold text-cocoa">оновлюємо…</span>{/if}
		</div>
		{#if error}
			<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-danger-ink">
				<span>{error}</span>
				{#if onRetry}
					<button
						type="button"
						class="min-h-9 rounded-full border-2 border-danger-border bg-danger-bg px-3 text-xs font-bold text-danger-ink"
						onclick={onRetry}
					>
						Спробувати ще раз
					</button>
				{/if}
			</div>
		{:else if loading && !logiks}
			<div class="px-4 py-4 text-sm font-semibold text-cocoa">Завантажуємо логіки…</div>
		{:else if !logiks || logiks.groups.length === 0}
			<div class="px-4 py-4 text-sm font-semibold text-cocoa">Немає курсів для відображення.</div>
		{:else}
			<ul class="m-0 list-none p-0">
				{#each logiks.groups as row (row.groupId)}
					<li class="flex items-center justify-between gap-3 border-b-2 border-crust/60 px-4 py-2.5 last:border-b-0">
						<div class="grid min-w-0 gap-0.5">
							<span class="truncate text-sm font-bold text-ink">{row.courseName}</span>
							<span class="truncate text-xs font-semibold text-cocoa">{row.groupName}</span>
						</div>
						<span class="rounded-full bg-mint px-3 py-1 text-base font-extrabold tabular-nums text-mint-ink" title={row.error ?? ''}>
							{#if row.logiks === null}—{:else}{row.logiks}{/if}
						</span>
					</li>
				{/each}
			</ul>
			<div class="flex items-center justify-between border-t-2 border-crust bg-cream-tint px-4 py-2.5 text-sm font-extrabold text-ink">
				<span>Усього</span>
				<span class="font-display text-2xl font-extrabold tabular-nums text-peach-shadow">{logiks.total}</span>
			</div>
		{/if}
	</div>

	<div class="overflow-hidden rounded-panel border-2 border-crust bg-paper shadow-card">
		<div class="border-b-2 border-crust bg-cream-tint px-4 py-2.5">
			<h3 class="m-0 font-display text-base font-bold text-ink">Курси</h3>
		</div>
		<ul class="m-0 list-none p-0">
			{#each groups as g (g.groupId)}
				<li class="grid gap-0.5 border-b-2 border-crust/60 px-4 py-2.5 text-sm font-bold text-ink last:border-b-0">
					<span>{g.courseName}</span>
					<span class="text-xs font-semibold text-cocoa">{g.groupName}</span>
				</li>
			{:else}
				<li class="px-4 py-4 text-sm font-semibold text-cocoa">Курсів немає</li>
			{/each}
		</ul>
	</div>
</div>
