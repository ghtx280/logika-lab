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

<div class="match-task">
	{#if !pairs.length}
		<p class="empty">Не вдалося прочитати пари для цього завдання.</p>
	{:else}
		<p class="hint">
			Натисни на лівий елемент, а потім на відповідний правий. Можна перепризначати.
		</p>
		<div class="columns">
			<div class="column">
				<h3>Що це?</h3>
				{#each pairs as pair, i (i)}
					<button
						type="button"
						class={`item ${selected === i ? 'active' : ''} ${matches[i] !== undefined ? 'linked' : ''} ${
							checked ? (matches[i] === i ? 'right-pair' : 'wrong-pair') : ''
						}`}
						onclick={() => pickLeft(i)}
					>
						<span class="badge">{i + 1}</span>
						{#if pair.left.kind === 'image' && pair.left.mediaId !== undefined}
							<img src={`/api/logika/media/${pair.left.mediaId}`} alt="Елемент завдання" />
						{:else}
							<span class="item-text">{pair.left.text}</span>
						{/if}
						{#if leftLabel(i)}
							<span class="to-badge">→ {leftLabel(i)}</span>
						{/if}
					</button>
				{/each}
			</div>
			<div class="column">
				<h3>Відповідник</h3>
				{#each rightOrder as ri, slot (ri)}
					<button
						type="button"
						class={`item right ${assignedLeftFor(ri) !== null ? 'filled' : ''} ${
							checked ? (assignedLeftFor(ri) === ri ? 'right-pair' : 'wrong-pair') : ''
						}`}
						onclick={() => pickRight(ri)}
						disabled={selected === null}
					>
						<span class="badge alt">{String.fromCharCode(65 + slot)}</span>
						{#if pairs[ri].right.kind === 'image' && pairs[ri].right.mediaId !== undefined}
							<img src={`/api/logika/media/${pairs[ri].right.mediaId}`} alt="Варіант відповіді" />
						{:else}
							<span class="item-text">{pairs[ri].right.text}</span>
						{/if}
						{#if assignedLeftFor(ri) !== null}
							<span class="assigned">№{(assignedLeftFor(ri) ?? 0) + 1}</span>
						{/if}
					</button>
				{/each}
			</div>
		</div>

		<div class="actions">
			<button class="btn btn-primary" onclick={check}>Перевірити</button>
			<button
				class="btn ghost"
				type="button"
				onclick={() => {
					matches = {};
					onPersist?.({ matches: {} });
					selected = null;
					checked = false;
					message = '';
				}}
				>Скинути</button
			>
			{#if message}
				<span class={`message ${ok ? 'ok' : ''}`} role="status">{message}</span>
			{/if}
		</div>
	{/if}
</div>

<style>
	.match-task {
		display: grid;
		gap: 14px;
	}

	.hint {
		margin: 0;
		color: var(--muted);
		font-size: 0.87rem;
	}

	.columns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}

	.column {
		display: grid;
		align-content: start;
		gap: 9px;
	}

	.column h3 {
		margin: 0 0 3px;
		font-size: 0.78rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.item {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 58px;
		padding: 11px 13px;
		border: 1px solid var(--line);
		border-radius: 13px;
		background: var(--surface);
		text-align: left;
		transition:
			transform 0.14s ease,
			border-color 0.14s ease,
			background 0.14s ease,
			opacity 0.14s ease;
	}

	.item:hover:not(:disabled) {
		transform: translateY(-1px);
		border-color: var(--accent-border);
		background: var(--surface);
	}

	.item:disabled {
		cursor: default;
		opacity: 0.75;
	}

	.item.active {
		border-color: var(--brand);
		background: var(--accent-soft);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}

	.item.linked:not(.right) {
		border-color: var(--cyan-soft);
	}

	.item.filled {
		border-color: var(--cyan-soft);
		background: var(--cyan-soft);
	}

	.item.right-pair {
		border-color: var(--good) !important;
		background: var(--good-soft) !important;
	}

	.item.wrong-pair {
		border-color: var(--bad) !important;
		background: var(--bad-soft) !important;
	}

	.badge {
		display: grid;
		place-items: center;
		flex: none;
		width: 25px;
		height: 25px;
		border-radius: 8px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.75rem;
		font-weight: 800;
	}

	.badge.alt {
		background: var(--cyan-soft);
		color: var(--text);
	}

	.item img {
		max-width: 76px;
		max-height: 52px;
		border-radius: 7px;
		object-fit: contain;
		background: var(--bg-2);
	}

	.item-text {
		flex: 1;
		font-size: 0.9rem;
		line-height: 1.35;
		white-space: pre-wrap;
	overflow-wrap: anywhere;
	}

	.to-badge,
	.assigned {
		flex: none;
		padding: 3px 7px;
		border-radius: 7px;
		background: var(--accent-soft);
		color: var(--text);
		font-size: 0.72rem;
		font-weight: 800;
	}

	.assigned {
		background: var(--cyan-soft);
		color: var(--text);
	}

	.actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
	}

	.ghost {
		background: transparent;
		border: 1px solid var(--line);
	}

	.message {
		color: var(--bad);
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

	@media (max-width: 640px) {
		.columns {
			grid-template-columns: 1fr;
		}
	}
</style>
