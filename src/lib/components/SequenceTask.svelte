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

	type SeqItem = { key: number; text: string; mediaId?: number; originalIndex: number; columnIndex: number };

	function readAssignment(raw: unknown): Record<number, number> {
		const out: Record<number, number> = {};
		if (!raw || typeof raw !== 'object') return out;
		for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
			const key = Number(k);
			const col = Number(v);
			if (Number.isFinite(key) && Number.isFinite(col)) out[key] = col;
		}
		return out;
	}

	let columns = $state<Array<{ name: string; items: number[] }>>([]);
	let items = $state<SeqItem[]>([]);
	let order = $state<SeqItem[]>([]);
	// svelte-ignore state_referenced_locally
	let assignment = $state<Record<number, number>>(readAssignment(initial?.assignment));
	let checked = $state(false);
	let ok = $state(false);
	let message = $state('');

	function shuffle<T>(list: T[]): T[] {
		const arr = [...list];
		for (let i = arr.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[arr[i], arr[j]] = [arr[j], arr[i]];
		}
		return arr;
	}

	function itemFromValue(raw: unknown, fallback: string): { text: string; mediaId?: number } {
		const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
		const value = (obj.value && typeof obj.value === 'object' ? obj.value : {}) as Record<string, unknown>;
		const media = (value.mediaDto && typeof value.mediaDto === 'object' ? value.mediaDto : {}) as Record<string, unknown>;
		const mediaId = typeof media.id === 'number' ? media.id : undefined;
		const text = typeof value.text === 'string' ? value.text : '';
		return { text: text || (mediaId !== undefined ? '' : fallback), mediaId };
	}

	onMount(() => {
		const extra = (task.contentExtra ?? {}) as Record<string, unknown>;
		const rawColumns = Array.isArray(extra.columns) ? extra.columns : [];
		const builtItems: SeqItem[] = [];
		const builtColumns: Array<{ name: string; items: number[] }> = [];
		rawColumns.forEach((col, ci) => {
			const c = (col && typeof col === 'object' ? col : {}) as Record<string, unknown>;
			const colItems = Array.isArray(c.items) ? c.items : [];
			const keys: number[] = [];
			colItems.forEach((rawItem, itemIndex) => {
				const key = builtItems.length;
				const parsed = itemFromValue(rawItem, `Елемент ${key + 1}`);
				builtItems.push({
					key,
					text: parsed.text,
					mediaId: parsed.mediaId,
					originalIndex: itemIndex,
					columnIndex: ci
				});
				keys.push(key);
			});
			builtColumns.push({
				name: typeof c.name === 'string' && c.name.trim() ? c.name : '',
				items: keys
			});
		});
		columns = builtColumns;
		items = builtItems;
		const shuffled = shuffle(builtItems);
		const savedOrder = Array.isArray(initial?.orderKeys)
			? initial.orderKeys.filter((k): k is number => typeof k === 'number')
			: [];
		if (savedOrder.length) {
			const byKey = new Map(shuffled.map((it) => [it.key, it]));
			const restored: SeqItem[] = [];
			const used = new Set<number>();
			for (const key of savedOrder) {
				const found = byKey.get(key);
				if (found && !used.has(key)) {
					restored.push(found);
					used.add(key);
				}
			}
			for (const item of shuffled) {
				if (!used.has(item.key)) restored.push(item);
			}
			order = restored;
		} else {
			order = shuffled;
		}
		if (builtColumns.length <= 1) assignment = {};
	});

	function move(index: number, delta: number) {
		const swap = index + delta;
		if (index < 0 || swap < 0 || swap >= order.length) return;
		const next = [...order];
		[next[index], next[swap]] = [next[swap], next[index]];
		order = next;
		onPersist?.({ orderKeys: next.map((it) => it.key), assignment });
		checked = false;
		message = '';
	}

	function assign(key: number, columnIndex: number) {
		const next = { ...assignment, [key]: columnIndex };
		assignment = next;
		onPersist?.({ orderKeys: order.map((it) => it.key), assignment: next });
		checked = false;
		message = '';
	}

	function check() {
		checked = true;
		onPersist?.({ orderKeys: order.map((it) => it.key), assignment });
		if (columns.length <= 1) {
			const expected = [...items].sort((a, b) => a.originalIndex - b.originalIndex).map((it) => it.key);
			const allOk = order.length > 0 && order.every((item, i) => item.key === expected[i]);
			ok = allOk;
			if (allOk) {
				message = 'Порядок правильний!';
				onDone('done');
			} else {
				message = 'Порядок ще не той — перестав елементи.';
			}
			return;
		}
		const allOk = items.length > 0 && items.every((it) => assignment[it.key] === it.columnIndex);
		ok = allOk;
		if (allOk) {
			message = 'Усі елементи в правильних колонках!';
			onDone('done');
		} else {
			message = 'Ще не всі елементи розсортовані правильно.';
		}
	}
</script>

<div class="grid gap-3 font-sans">
	{#if !items.length}
		<p class="m-0 text-sm font-semibold text-cocoa">Не вдалося прочитати елементи завдання.</p>
	{:else if columns.length <= 1}
		<p class="m-0 text-xs font-semibold text-cocoa">Розстав елементи у правильному порядку стрілками.</p>
		<div class="grid gap-2">
			{#each order as item, index (item.key)}
				<div
					class={`flex items-center gap-2.5 rounded-control border-2 bg-paper px-3 py-2 text-sm font-bold ${
						checked ? (ok ? 'border-mint-ink/40 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink') : 'border-crust text-ink-soft'
					}`}
				>
					<span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-cream-tint text-xs font-extrabold tabular-nums text-cocoa">{index + 1}</span>
					{#if item.mediaId !== undefined}
						<img class="max-h-16 max-w-24 rounded-lg border-2 border-crust bg-paper object-contain" src={`/api/logika/media/${item.mediaId}`} alt="Елемент" />
					{:else}
						<span class="min-w-0 flex-1 whitespace-pre-wrap font-mono">{item.text}</span>
					{/if}
					<div class="ml-auto flex shrink-0 gap-1.5">
						<button
							type="button"
							class="grid h-8 w-8 place-items-center rounded-lg border-2 border-crust bg-cream-tint text-base font-extrabold text-ink transition hover:border-peach disabled:opacity-35"
							onclick={() => move(index, -1)}
							disabled={index === 0}
							aria-label="Вище"
						>↑</button>
						<button
							type="button"
							class="grid h-8 w-8 place-items-center rounded-lg border-2 border-crust bg-cream-tint text-base font-extrabold text-ink transition hover:border-peach disabled:opacity-35"
							onclick={() => move(index, 1)}
							disabled={index === order.length - 1}
							aria-label="Нижче"
						>↓</button>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<p class="m-0 text-xs font-semibold text-cocoa">Для кожного елемента вибери колонку, до якої він належить.</p>
		<div class="grid gap-2">
			{#each order as item (item.key)}
				<div
					class={`flex flex-col items-stretch gap-2 rounded-control border-2 bg-paper px-3 py-2.5 text-sm font-bold ${
						checked
							? assignment[item.key] === item.columnIndex
								? 'border-mint-ink/40 bg-mint text-mint-ink'
								: 'border-danger-border bg-danger-bg text-danger-ink'
							: 'border-crust text-ink-soft'
					}`}
				>
					<div class="whitespace-pre-wrap">
						{#if item.mediaId !== undefined}
							<img class="max-h-16 max-w-24 rounded-lg border-2 border-crust bg-paper object-contain" src={`/api/logika/media/${item.mediaId}`} alt="Елемент" />
						{:else}
							<span>{item.text}</span>
						{/if}
					</div>
					<div class="flex flex-wrap gap-1.5">
						{#each columns as col, ci (ci)}
							<button
								type="button"
								class={`rounded-full border-2 px-2.5 py-1 text-xs font-extrabold transition ${
									assignment[item.key] === ci
										? 'border-peach bg-lemon text-peach-ink'
										: 'border-crust bg-paper text-cocoa hover:border-peach/70'
								}`}
								onclick={() => assign(item.key, ci)}
							>
								{col.name || `Колонка ${ci + 1}`}
							</button>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/if}

	{#if items.length}
		<div class="flex flex-wrap items-center gap-3.5">
			<button
				class="btn-plush"
				onclick={check}
			>Перевірити</button>
			{#if message}
				<span
					class={`rounded-control border-2 px-3 py-1.5 text-sm font-extrabold ${ok ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
					role="status"
				>{message}</span>
			{/if}
		</div>
	{/if}
</div>
