<script lang="ts">
	import { ITEM_CATALOG, type ItemDef } from '#lib/game/items';
	import type { GameState } from '#lib/game/model';
	import ItemIcon from './ItemIcon.svelte';

	let {
		gameState,
		onBuyItem = undefined
	}: {
		gameState: GameState;
		onBuyItem?: (itemId: string) => Promise<{ ok: boolean; message: string }>;
	} = $props();

	let busyId = $state<string | null>(null);
	let message = $state('');
	let messageOk = $state(false);

	const goods = $derived(ITEM_CATALOG.filter((item) => item.kind === 'shop'));
	const furniture = $derived(goods.filter((item) => item.category === 'floor'));
	const skins = $derived(goods.filter((item) => item.category === 'surface'));

	function owned(item: ItemDef): boolean {
		return gameState.ownedItems.includes(item.id);
	}

	async function buy(item: ItemDef) {
		if (!onBuyItem || busyId || owned(item)) return;
		busyId = item.id;
		message = '';
		try {
			const res = await onBuyItem(item.id);
			message = res.message;
			messageOk = res.ok;
		} catch {
			message = 'Не вдалося купити. Спробуй ще раз.';
			messageOk = false;
		} finally {
			busyId = null;
		}
	}
</script>

<div class="h-full overflow-auto bg-paper font-sans text-ink-soft">
	<header class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-crust bg-cream-tint px-5 py-4">
		<div>
			<h2 class="m-0 font-display text-2xl font-bold leading-tight text-ink">Магазин меблів</h2>
			<p class="mt-1 text-sm font-semibold text-cocoa">Меблі купуються за коїни із щоденних задачок з кодування</p>
		</div>
		<div
			class="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-peach/70 bg-lemon px-3.5 py-1.5 font-extrabold tabular-nums text-peach-ink shadow-chip"
			aria-label="Баланс коїнів"
		>
			<span class="inline-block h-2.5 w-2.5 rounded-full bg-peach-shadow" aria-hidden="true"></span>
			<span class="text-base">{gameState.coins}</span>
			<span class="text-xs font-bold">коїнів</span>
		</div>
	</header>

	{#if message}
		<p
			class={`mx-5 mt-3 rounded-control border-2 px-3 py-2 text-sm font-bold ${messageOk ? 'border-mint-ink/20 bg-mint text-mint-ink' : 'border-danger-border bg-danger-bg text-danger-ink'}`}
			role="status"
		>
			{message}
		</p>
	{/if}

	<section class="px-5 pt-4">
		<h3 class="mb-2.5 font-display text-base font-bold text-cocoa">Меблі</h3>
		<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
			{#each furniture as item (item.id)}
				<article
					class={`flex flex-col gap-2.5 rounded-panel border-2 p-3.5 shadow-card transition ${owned(item) ? 'border-mint-ink/30 bg-mint/30' : 'border-crust bg-paper'}`}
				>
					<div class="flex items-start gap-2.5">
						<span class="grid h-12 w-12 shrink-0 place-items-center rounded-control border-2 border-crust bg-cream-tint text-ink shadow-chip">
							<ItemIcon icon={item.icon} size={26} />
						</span>
						<div class="min-w-0">
							<div class="break-words text-sm font-extrabold text-ink">{item.title}</div>
							<div class="mt-0.5 text-xs font-semibold leading-relaxed text-cocoa">{item.hint}</div>
						</div>
					</div>
					{#if item.slots}
						<div class="text-xs font-bold text-cocoa">Місця під нагороди: {item.slots}</div>
					{/if}
					<div class="mt-auto flex items-center justify-between gap-2">
						<span class="text-sm font-extrabold tabular-nums text-peach-shadow">{item.price} коїнів</span>
						{#if owned(item)}
							<span class="rounded-full border-2 border-mint-ink/20 bg-mint px-2.5 py-1 text-xs font-extrabold text-mint-ink">Куплено ✓</span>
						{:else}
							<button
								type="button"
								class="btn-plush-sm disabled:cursor-default disabled:opacity-50 disabled:shadow-none"
								disabled={busyId !== null || gameState.coins < (item.price ?? 0)}
								onclick={() => buy(item)}
							>
								{busyId === item.id ? 'Купуємо…' : gameState.coins < (item.price ?? 0) ? 'Бракує коїнів' : 'Купити'}
							</button>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	</section>

	<section class="px-5 pt-5">
		<h3 class="mb-2.5 font-display text-base font-bold text-cocoa">Фарби для стін</h3>
		<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
			{#each skins as item (item.id)}
				<article
					class={`flex flex-col gap-2.5 rounded-panel border-2 p-3.5 shadow-card ${owned(item) ? 'border-mint-ink/30 bg-mint/30' : 'border-crust bg-paper'}`}
				>
					<div class="flex items-start gap-2.5">
						<span class="grid h-12 w-12 shrink-0 place-items-center rounded-control border-2 border-crust bg-cream-tint p-1.5 shadow-chip">
							<span class="block h-full w-full rounded-lg border-2 border-white/80" style={`background:${item.skinValue ?? '#8ea7bf'}`}></span>
						</span>
						<div class="min-w-0">
							<div class="break-words text-sm font-extrabold text-ink">{item.title}</div>
							<div class="mt-0.5 text-xs font-semibold leading-relaxed text-cocoa">{item.hint}</div>
						</div>
					</div>
					<div class="mt-auto flex items-center justify-between gap-2">
						<span class="text-sm font-extrabold tabular-nums text-peach-shadow">{item.price} коїнів</span>
						{#if owned(item)}
							<span class="rounded-full border-2 border-mint-ink/20 bg-mint px-2.5 py-1 text-xs font-extrabold text-mint-ink">Куплено ✓</span>
						{:else}
							<button
								type="button"
								class="btn-plush-sm disabled:cursor-default disabled:opacity-50 disabled:shadow-none"
								disabled={busyId !== null || gameState.coins < (item.price ?? 0)}
								onclick={() => buy(item)}
							>
								{busyId === item.id ? 'Купуємо…' : gameState.coins < (item.price ?? 0) ? 'Бракує коїнів' : 'Купити'}
							</button>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	</section>

	<p class="mx-5 mb-5 mt-4 text-xs font-semibold text-cocoa">
		Порада: меблі з’являться в «Інвентарі» — після покупки їх можна поставити в кімнаті.
	</p>
</div>
