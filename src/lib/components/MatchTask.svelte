<script lang="ts">
	import { onMount } from 'svelte';
	import type { ParsedTask } from '#lib/types';

	let {
		task,
		initial = null,
		onPersist = undefined,
		onDone
	}: {
		task: ParsedTask;
		initial?: Record<string, unknown> | null;
		onPersist?: (answer: Record<string, unknown>) => void;
		onDone: (status: 'done' | 'review') => void;
	} = $props();

	type SideItem = { kind: 'text' | 'image' | 'unknown'; text: string; mediaId?: number };
	type Pair = { left: SideItem; right: SideItem };

	function readMatches(raw: unknown): Record<number, number> {
		const out: Record<number, number> = {};
		if (!raw || typeof raw !== 'object') return out;
		for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
			const left = Number(k);
			const right = Number(v);
			if (Number.isFinite(left) && Number.isFinite(right)) out[left] = right;
		}
		return out;
	}

	let pairs = $state<Pair[]>([]);
	let rightOrder = $state<number[]>([]);
	let selected = $state<number | null>(null);
	// svelte-ignore state_referenced_locally
	let matches = $state<Record<number, number>>(readMatches(initial?.matches));
	let checked = $state(false);
	let ok = $state(false);
	let message = $state('');

	function toSide(raw: unknown): SideItem {
		const side = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
		const value = (side.value && typeof side.value === 'object' ? side.value : {}) as Record<string, unknown>;
		const media = (value.mediaDto && typeof value.mediaDto === 'object' ? value.mediaDto : {}) as Record<string, unknown>;
		const mediaId = typeof media.id === 'number' ? media.id : undefined;
		const text = typeof value.text === 'string' ? value.text : '';
		if (side.type === 'image' || mediaId !== undefined) {
			return { kind: 'image', text, mediaId };
		}
		return { kind: 'text', text: text || JSON.stringify(value) };
	}

	function shuffle<T>(list: T[]): T[] {
		const arr = [...list];
		for (let i = arr.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[arr[i], arr[j]] = [arr[j], arr[i]];
		}
		return arr;
	}

	onMount(() => {
		const extra = (task.contentExtra ?? {}) as Record<string, unknown>;
		const rawPairs: Pair[] = [];
		if (task.mechanicType === 'DND' && Array.isArray(extra.dndGroupList)) {
			for (const entry of extra.dndGroupList) {
				const e = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
				rawPairs.push({ left: toSide(e.draggableItem), right: toSide(e.droppableItem) });
			}
		} else if (task.mechanicType === 'MATCH' && Array.isArray(extra.matchGroupList)) {
			for (const entry of extra.matchGroupList) {
				const e = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
				rawPairs.push({ left: toSide(e.firstPart), right: toSide(e.secondPart) });
			}
		}
		pairs = rawPairs;
		rightOrder = shuffle(rawPairs.map((_, i) => i));
	});

	function pickLeft(index: number) {
		selected = selected === index ? null : index;
		checked = false;
		message = '';
	}

	function pickRight(originalRight: number) {
		if (selected === null) return;
		const next: Record<number, number> = {};
		for (const [li, ri] of Object.entries(matches)) {
			if (ri !== originalRight) next[Number(li)] = ri;
		}
		next[selected] = originalRight;
		matches = next;
		onPersist?.({ matches: next });
		selected = null;
		checked = false;
		message = '';
	}

	function leftLabel(index: number): string {
		const r = matches[index];
		if (r === undefined) return '';
		const slot = rightOrder.indexOf(r);
		return slot >= 0 ? String.fromCharCode(65 + slot) : '';
	}

	function assignedLeftFor(rightOriginal: number): number | null {
		for (const [li, ri] of Object.entries(matches)) {
			if (ri === rightOriginal) return Number(li);
		}
		return null;
	}

	function check() {
		checked = true;
		onPersist?.({ matches });
		let allOk = pairs.length > 0;
		for (let i = 0; i < pairs.length; i++) {
			if (matches[i] !== i) allOk = false;
		}
		ok = allOk;
		if (allOk) {
			message = 'Пари зібрано правильно!';
			onDone('done');
		} else {
			message = 'Ще не всі пари правильні — спробуй переставити.';
		}
	}
</script>

<div class="grid gap-3.5 font-sans">
	{#if !pairs.length}
		<p class="m-0 text-sm font-semibold text-cocoa">Не вдалося прочитати пари для цього завдання.</p>
	{:else}
		<p class="m-0 text-xs font-semibold text-cocoa">
			Натисни на лівий елемент, а потім на відповідний правий. Можна перепризначати.
		</p>
		<div class="grid grid-cols-2 gap-3.5 max-sm:grid-cols-1">
			<div class="grid content-start gap-2.5">
				<h3 class="m-0 mb-0.5 text-xs font-extrabold uppercase tracking-wider text-cocoa">Що це?</h3>
				{#each pairs as pair, i (i)}
					<button
						type="button"
						class={`flex min-h-12 items-center gap-2.5 rounded-control border-2 bg-paper px-3 py-2.5 text-left text-sm font-bold leading-snug transition active:translate-y-px ${
							checked
								? matches[i] === i
									? 'border-mint-ink/40 bg-mint text-mint-ink'
									: 'border-danger-border bg-danger-bg text-danger-ink'
								: selected === i
									? 'border-peach bg-lemon text-peach-ink'
									: matches[i] !== undefined
										? 'border-peach/60 bg-lemon/30 text-ink'
										: 'border-crust text-ink-soft hover:border-peach/70'
						}`}
						onclick={() => pickLeft(i)}
					>
						<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-cream-tint text-xs font-extrabold text-cocoa">{i + 1}</span>
						{#if pair.left.kind === 'image' && pair.left.mediaId !== undefined}
							<img class="max-h-14 max-w-24 rounded-lg border-2 border-crust bg-paper object-contain" src={`/api/logika/media/${pair.left.mediaId}`} alt="Елемент завдання" />
						{:else}
							<span class="min-w-0 flex-1 whitespace-pre-wrap">{pair.left.text}</span>
						{/if}
						{#if leftLabel(i)}
							<span class="shrink-0 rounded-lg bg-peach px-1.5 py-0.5 text-[11px] font-extrabold text-peach-ink">→ {leftLabel(i)}</span>
						{/if}
					</button>
				{/each}
			</div>
			<div class="grid content-start gap-2.5">
				<h3 class="m-0 mb-0.5 text-xs font-extrabold uppercase tracking-wider text-cocoa">Відповідник</h3>
				{#each rightOrder as ri, slot (ri)}
					<button
						type="button"
						class={`flex min-h-12 items-center gap-2.5 rounded-control border-2 bg-paper px-3 py-2.5 text-left text-sm font-bold leading-snug transition active:translate-y-px disabled:cursor-default ${
							checked
								? assignedLeftFor(ri) === ri
									? 'border-mint-ink/40 bg-mint text-mint-ink'
									: 'border-danger-border bg-danger-bg text-danger-ink'
								: assignedLeftFor(ri) !== null
									? 'border-peach/60 bg-lemon/30 text-ink'
									: 'border-crust text-ink-soft hover:border-peach/70'
						}`}
						onclick={() => pickRight(ri)}
						disabled={selected === null}
					>
						<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 border-crust bg-paper text-xs font-extrabold text-cocoa">{String.fromCharCode(65 + slot)}</span>
						{#if pairs[ri].right.kind === 'image' && pairs[ri].right.mediaId !== undefined}
							<img class="max-h-14 max-w-24 rounded-lg border-2 border-crust bg-paper object-contain" src={`/api/logika/media/${pairs[ri].right.mediaId}`} alt="Варіант відповіді" />
						{:else}
							<span class="min-w-0 flex-1 whitespace-pre-wrap">{pairs[ri].right.text}</span>
						{/if}
						{#if assignedLeftFor(ri) !== null}
							<span class="shrink-0 rounded-lg bg-mint px-1.5 py-0.5 text-[11px] font-extrabold text-mint-ink">№{(assignedLeftFor(ri) ?? 0) + 1}</span>
						{/if}
					</button>
				{/each}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-3.5">
			<button
				class="btn-plush"
				onclick={check}
			>Перевірити</button>
			<button
				class="inline-flex min-h-10 items-center rounded-control border-2 border-crust bg-paper px-4 text-sm font-extrabold text-ink transition hover:border-peach active:translate-y-px"
				type="button"
				onclick={() => {
					matches = {};
					onPersist?.({ matches: {} });
					selected = null;
					checked = false;
					message = '';
				}}
			>Скинути</button>
			{#if message}
				<span
					class={`rounded-control border-2 px-3 py-1.5 text-sm font-extrabold ${ok ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
					role="status"
				>{message}</span>
			{/if}
		</div>
	{/if}
</div>
