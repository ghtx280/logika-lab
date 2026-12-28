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

<div class="seq-task">
	{#if !items.length}
		<p class="empty">Не вдалося прочитати елементи завдання.</p>
	{:else if columns.length <= 1}
		<p class="hint">Розстав елементи у правильному порядку стрілками.</p>
		<div class="order-list">
			{#each order as item, index (item.key)}
				<div
					class={`seq-row ${checked ? (ok ? 'right-pair' : 'wrong-pair') : ''}`}
				>
					<span class="num">{index + 1}</span>
					{#if item.mediaId !== undefined}
						<img src={`/api/logika/media/${item.mediaId}`} alt="Елемент" />
					{:else}
						<span class="text code-font">{item.text}</span>
					{/if}
					<div class="arrows">
						<button type="button" onclick={() => move(index, -1)} disabled={index === 0} aria-label="Вище">↑</button>
						<button type="button" onclick={() => move(index, 1)} disabled={index === order.length - 1} aria-label="Нижче">↓</button>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<p class="hint">Для кожного елемента вибери колонку, до якої він належить.</p>
		<div class="sort-grid">
			{#each order as item (item.key)}
				<div
					class={`sort-card ${
						checked
							? assignment[item.key] === item.columnIndex
								? 'right-pair'
								: 'wrong-pair'
							: ''
					}`}
				>
					<div class="sort-value">
						{#if item.mediaId !== undefined}
							<img src={`/api/logika/media/${item.mediaId}`} alt="Елемент" />
						{:else}
							<span>{item.text}</span>
						{/if}
					</div>
					<div class="col-buttons">
						{#each columns as col, ci (ci)}
							<button
								type="button"
								class={assignment[item.key] === ci ? 'active' : ''}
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
		<div class="actions">
			<button class="btn btn-primary" onclick={check}>Перевірити</button>
			{#if message}
				<span class={`message ${ok ? 'ok' : ''}`} role="status">{message}</span>
			{/if}
		</div>
	{/if}
</div>

<style>
	.seq-task {
		display: grid;
		gap: 13px;
	}

	.hint {
		margin: 0;
		color: var(--muted);
		font-size: 0.87rem;
	}

	.order-list,
	.sort-grid {
		display: grid;
		gap: 9px;
	}

	.seq-row,
	.sort-card {
		display: flex;
		align-items: center;
		gap: 11px;
		padding: 11px 13px;
		border: 1px solid #263149;
		border-radius: 13px;
		background: rgba(9, 13, 24, 0.45);
	}

	.seq-row.right-pair,
	.sort-card.right-pair {
		border-color: var(--good);
		background: rgba(87, 227, 154, 0.09);
	}

	.seq-row.wrong-pair,
	.sort-card.wrong-pair {
		border-color: var(--bad);
		background: rgba(255, 107, 125, 0.08);
	}

	.num {
		display: grid;
		place-items: center;
		flex: none;
		width: 25px;
		height: 25px;
		border-radius: 8px;
		background: rgba(139, 124, 246, 0.16);
		color: #c4baff;
		font-size: 0.75rem;
		font-weight: 800;
	}

	.text {
		flex: 1;
		font-size: 0.88rem;
		line-height: 1.4;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	img {
		max-width: 100px;
		max-height: 60px;
		border-radius: 8px;
		object-fit: contain;
	}

	.arrows {
		display: flex;
		gap: 6px;
		margin-left: auto;
	}

	.arrows button {
		width: 32px;
		height: 32px;
		border: 1px solid var(--line);
		border-radius: 9px;
		background: rgba(20, 27, 43, 0.9);
		font-weight: 800;
	}

	.arrows button:hover:not(:disabled) {
		border-color: var(--brand);
		background: rgba(139, 124, 246, 0.15);
	}

	.arrows button:disabled {
		opacity: 0.3;
	}

	.sort-card {
		flex-direction: column;
		align-items: stretch;
	}

	.sort-value {
		font-size: 0.9rem;
		line-height: 1.4;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.col-buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 7px;
	}

	.col-buttons button {
		padding: 6px 11px;
		border: 1px solid #2d3b5b;
		border-radius: 999px;
		background: rgba(20, 27, 43, 0.7);
		color: #aeb8d4;
		font-size: 0.78rem;
		font-weight: 700;
	}

	.col-buttons button.active {
		border-color: rgba(139, 124, 246, 0.75);
		background: rgba(139, 124, 246, 0.18);
		color: #e3ddff;
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12px;
	}

	.message {
		color: #ffb3bd;
		font-weight: 600;
		font-size: 0.92rem;
	}

	.message.ok {
		color: var(--good);
	}

	.empty {
		margin: 0;
		color: var(--muted);
	}
</style>
