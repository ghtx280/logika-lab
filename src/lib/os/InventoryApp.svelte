<script lang="ts">
	import { CATEGORY_LABELS, ITEM_CATALOG, unlockRequirementText, type ItemCategory, type ItemDef } from '#lib/game/items';
	import type { GameState } from '#lib/game/model';
	import ItemIcon from './ItemIcon.svelte';
	import { DOOR_SLOTS, type DoorSlotId } from '#lib/game/apartment';

	let {
		gameState,
		onPlaceItem = undefined,
		onRemovePlacement = undefined,
		onApplySkin = undefined,
		onOpenShop = undefined,
		onPlaceDoor = undefined
	}: {
		gameState: GameState;
		onPlaceItem?: (itemId: string) => void;
		onRemovePlacement?: (uid: string) => void;
		onApplySkin?: (itemId: string) => void;
		onOpenShop?: () => void;
		onPlaceDoor?: (slot: DoorSlotId, itemId: string | null) => void;
	} = $props();

	const tabs: Array<{ id: ItemCategory; label: string }> = [
		{ id: 'table', label: CATEGORY_LABELS.table },
		{ id: 'wall', label: CATEGORY_LABELS.wall },
		{ id: 'floor', label: CATEGORY_LABELS.floor },
		{ id: 'door', label: CATEGORY_LABELS.door },
		{ id: 'surface', label: CATEGORY_LABELS.surface },
		{ id: 'seasonal', label: CATEGORY_LABELS.seasonal }
	];

	let activeTab = $state<ItemCategory>('table');
	let actionMessage = $state('');
	let selectedDoorSlot = $state<DoorSlotId | null>(null);

	const items = $derived(ITEM_CATALOG.filter((item) => item.category === activeTab));
	const doorItems = $derived(ITEM_CATALOG.filter((item) => item.category === 'door'));
	const selectedDoorInfo = $derived(
		selectedDoorSlot ? DOOR_SLOTS.find((slot) => slot.id === selectedDoorSlot) ?? null : null
	);
	const ownedCount = $derived(ITEM_CATALOG.filter((i) => gameState.ownedItems.includes(i.id)).length);
	const placedFor = (itemId: string) => gameState.placed.find((p) => p.itemId === itemId) ?? null;

	function installedDoorFor(slot: DoorSlotId): ItemDef | null {
		const itemId = gameState.doors?.[slot];
		if (!itemId) return null;
		return doorItems.find((item) => item.id === itemId) ?? null;
	}

	function isActiveDoor(itemId: string): boolean {
		return Boolean(selectedDoorSlot) && gameState.doors?.[selectedDoorSlot!] === itemId;
	}

	function openDoorGallery(slot: DoorSlotId) {
		actionMessage = '';
		selectedDoorSlot = slot;
	}

	function chooseDoor(item: ItemDef) {
		if (!selectedDoorSlot || !isOwned(item)) return;
		actionMessage = '';
		onPlaceDoor?.(selectedDoorSlot, item.id);
		actionMessage = 'Двері встановлено: ' + item.title;
		selectedDoorSlot = null;
	}

	function removeDoor(slot: DoorSlotId) {
		actionMessage = 'Двері прибрано з пройому';
		onPlaceDoor?.(slot, null);
		selectedDoorSlot = null;
	}

	function isOwned(item: ItemDef): boolean {
		return gameState.ownedItems.includes(item.id);
	}

	function requestPlace(item: ItemDef) {
		actionMessage = '';
		onPlaceItem?.(item.id);
	}

	function applySkin(item: ItemDef) {
		actionMessage = '';
		onApplySkin?.(item.id);
		actionMessage = `Застосовано: ${item.title}`;
	}

	function removePlacement(uid: string, title: string) {
		if (!uid) return;
		actionMessage = '';
		onRemovePlacement?.(uid);
		actionMessage = `${title} прибрано в інвентар`;
	}
</script>

<div class="flex h-full min-h-0 flex-col bg-paper font-sans text-ink-soft">
	<div class="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-4">
		<div>
			<h2 class="m-0 font-display text-2xl font-bold leading-tight text-ink">Інвентар</h2>
			<p class="mt-1 text-sm font-semibold text-cocoa">Зібрано {ownedCount} із {ITEM_CATALOG.length} предметів каталогу</p>
		</div>
		{#if onOpenShop}
			<button
				type="button"
				class="min-h-9 rounded-full border-2 border-crust bg-cream-tint px-3 text-sm font-extrabold text-ink transition hover:border-peach hover:bg-lemon active:translate-y-px"
				onclick={onOpenShop}
			>
				Магазин меблів →
			</button>
		{/if}
	</div>

	<nav class="flex shrink-0 flex-wrap gap-2 border-b-2 border-crust px-5 pb-3" aria-label="Категорії предметів">
		{#each tabs as tab (tab.id)}
			<button
				type="button"
				class={`inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-extrabold transition active:translate-y-px ${activeTab === tab.id ? 'border-peach bg-lemon text-peach-ink shadow-chip' : 'border-crust bg-paper text-cocoa hover:border-peach/70 hover:text-ink'}`}
				aria-pressed={activeTab === tab.id}
				onclick={() => {
					activeTab = tab.id;
					selectedDoorSlot = null;
					actionMessage = '';
				}}
			>
				{tab.label}
				<span class="text-xs font-bold tabular-nums opacity-75">
					{ITEM_CATALOG.filter((i) => i.category === tab.id && isOwned(i)).length}/{ITEM_CATALOG.filter((i) => i.category === tab.id).length}
				</span>
			</button>
		{/each}
	</nav>

	{#if activeTab === 'seasonal'}
		<p class="mx-5 mt-3 mb-0 rounded-control border-2 border-peach/50 bg-lemon/40 px-3 py-2 text-xs font-semibold leading-relaxed text-ink-soft">
			Тематичні предмети з’являються у свій сезон — у каталозі видно їхні назви, підказки та підпис свята.
		</p>
	{/if}

	{#if actionMessage}
		<p class="mx-5 mt-3 mb-0 rounded-control border-2 border-mint-ink/20 bg-mint px-3 py-2 text-sm font-bold text-mint-ink" role="status">
			{actionMessage}
		</p>
	{/if}

	{#if activeTab === 'door'}
		<div class="min-h-0 flex-1 overflow-auto overflow-x-hidden p-5">
			{#if selectedDoorSlot && selectedDoorInfo}
				<section class="grid gap-4">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div>
							<button
								type="button"
								class="mb-2 inline-flex min-h-8 items-center gap-1.5 rounded-full border-2 border-crust bg-paper px-3 text-xs font-extrabold text-cocoa transition hover:border-peach hover:bg-cream-tint active:translate-y-px"
								onclick={() => (selectedDoorSlot = null)}
							>
								← До пройомів
							</button>
							<h3 class="m-0 font-display text-xl font-bold leading-tight text-ink">Галерея дверей</h3>
							<p class="m-0 mt-1 text-xs font-semibold leading-relaxed text-cocoa">
								Пройом: {selectedDoorInfo.title}
							</p>
						</div>
						{#if gameState.doors?.[selectedDoorSlot]}
							<button
								type="button"
								class="min-h-9 rounded-control border-2 border-coral bg-coral/60 px-3 text-xs font-extrabold text-danger-ink transition hover:bg-coral active:translate-y-px"
								onclick={() => removeDoor(selectedDoorSlot!)}
							>
								Прибрати двері
							</button>
						{/if}
					</div>
					<p class="m-0 text-xs font-semibold leading-relaxed text-cocoa">
						Обери модель дверей — вона одразу стане в обраний пройом. З часом варіантів побільшає.
					</p>
					<div class="grid gap-3 grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
						{#each doorItems as item (item.id)}
							<button
								type="button"
								disabled={!isOwned(item)}
								class={'flex min-w-0 flex-col gap-3 rounded-panel border-2 p-3.5 text-left shadow-card transition active:translate-y-px ' +
									(isActiveDoor(item.id)
										? 'border-mint-ink/30 bg-mint text-mint-ink'
										: isOwned(item)
											? 'border-crust bg-paper text-ink hover:border-peach hover:bg-cream-tint'
											: 'cursor-not-allowed border-crust/60 bg-cream/60 text-cocoa opacity-70')}
								onclick={() => chooseDoor(item)}
							>
								<div class="flex items-start gap-2.5">
									<span class={'grid h-14 w-14 shrink-0 place-items-center rounded-control border-2 shadow-chip ' + (isActiveDoor(item.id) ? 'border-mint-ink/25 bg-paper' : 'border-crust bg-cream-tint')}>
										<ItemIcon icon={item.icon} size={28} />
									</span>
									<span class="min-w-0">
										<span class="block break-words text-sm font-extrabold leading-snug text-ink">{item.title}</span>
										<span class="mt-1 block break-words text-xs font-semibold leading-relaxed text-cocoa">{item.hint}</span>
									</span>
								</div>
								<span class={'mt-auto inline-flex min-h-8 items-center justify-center rounded-control border-2 px-3 text-xs font-extrabold ' + (isActiveDoor(item.id) ? 'border-mint-ink/25 bg-paper text-mint-ink' : 'border-crust bg-cream-tint text-ink')}>
									{isActiveDoor(item.id) ? 'Встановлено ✓' : isOwned(item) ? 'Обрати ці двері' : 'Ще не відкрито'}
								</span>
							</button>
						{/each}
					</div>
				</section>
			{:else}
				<section class="grid gap-4">
					<div>
						<h3 class="m-0 font-display text-xl font-bold leading-tight text-ink">Двері у квартирі</h3>
						<p class="m-0 mt-1 text-xs font-semibold leading-relaxed text-cocoa">
							Обери пройом — відкриється галерея дверей. Можна поставити одну модель у кожен із трьох пройомів.
						</p>
					</div>
					<div class="grid gap-3 grid-cols-[repeat(auto-fit,minmax(185px,1fr))]">
						{#each DOOR_SLOTS as slot (slot.id)}
							<button
								type="button"
								class="group flex min-w-0 flex-col gap-3 rounded-panel border-2 border-crust bg-paper p-3.5 text-left shadow-card transition hover:-translate-y-0.5 hover:border-peach hover:bg-cream-tint active:translate-y-px active:shadow-none"
								onclick={() => openDoorGallery(slot.id)}
								aria-label={'Обрати двері для пройому: ' + slot.title}
							>
								<div class="relative flex h-28 items-end justify-center overflow-hidden rounded-control border-2 border-crust/70 bg-cream-tint">
									<div class={'absolute bottom-0 top-3 w-20 rounded-t-[38px] border-4 shadow-inner transition ' + (installedDoorFor(slot.id) ? 'border-[#fff0dc] bg-gradient-to-b from-[#d9a47c] to-[#b98059]' : 'border-dashed border-crust bg-paper/70')}>
										{#if installedDoorFor(slot.id)}
											<span class="absolute inset-x-2.5 bottom-2.5 top-2.5 rounded-t-[28px] border-2 border-white/40"></span>
											<span class="absolute inset-x-0 top-1/2 grid -translate-y-1/2 place-items-center text-[#fff4e2]">
												<ItemIcon icon={installedDoorFor(slot.id)!.icon} size={28} />
											</span>
											<span class="absolute right-2.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-lemon shadow-chip"></span>
										{:else}
											<span class="absolute inset-x-0 top-1/2 grid -translate-y-1/2 place-items-center text-cocoa/45">
												<ItemIcon icon="door" size={26} />
											</span>
										{/if}
									</div>
								</div>
								<div class="min-w-0">
									<div class="break-words text-sm font-extrabold leading-snug text-ink">{slot.title}</div>
									<div class="mt-1 break-words text-xs font-semibold leading-relaxed text-cocoa">
										{installedDoorFor(slot.id) ? 'Встановлено: ' + installedDoorFor(slot.id)!.title : 'Порожній пройом'}
									</div>
								</div>
								<span class={'mt-auto inline-flex min-h-8 items-center justify-center rounded-control border-2 px-3 text-xs font-extrabold transition ' + (installedDoorFor(slot.id) ? 'border-mint-ink/25 bg-mint text-mint-ink' : 'border-crust bg-cream-tint text-ink group-hover:border-peach')}>
									{installedDoorFor(slot.id) ? 'Змінити двері' : 'Обрати двері'}
								</span>
							</button>
						{/each}
					</div>
				</section>
			{/if}
		</div>
	{:else}
	<div class="grid min-h-0 flex-1 content-start gap-3 overflow-auto overflow-x-hidden p-5 grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
		{#each items as item (item.id)}
			<article
				class={`flex min-w-0 flex-col gap-2.5 rounded-panel border-2 p-3.5 shadow-card transition ${isOwned(item) ? 'border-crust bg-paper' : 'border-crust/70 bg-cream/60'} ${item.hidden && !isOwned(item) ? '[&_.reveal-hint]:blur-[3px] [&_.reveal-hint]:opacity-40 hover:[&_.reveal-hint]:blur-none hover:[&_.reveal-hint]:opacity-100' : ''}`}
			>
				<div class="flex items-start gap-2.5">
					<span
						class={`grid h-12 w-12 shrink-0 place-items-center rounded-control border-2 shadow-chip ${item.kind === 'reward' ? 'border-peach bg-lemon text-peach-ink' : 'border-crust bg-cream-tint text-cocoa'} ${item.hidden && !isOwned(item) ? 'border-dashed' : ''}`}
					>
						{#if item.hidden && !isOwned(item)}
							<span class="font-display text-xl font-extrabold text-cocoa" aria-hidden="true">?</span>
						{:else}
							<ItemIcon icon={item.icon} size={24} />
						{/if}
					</span>
					<div class="min-w-0">
						<div class="break-words text-sm font-extrabold leading-snug text-ink">
							{item.hidden && !isOwned(item) ? 'Таємничий предмет' : item.title}
						</div>
						<div class="mt-1 break-words text-xs font-semibold leading-relaxed text-cocoa">
							{#if item.hidden && !isOwned(item)}
								<span class="reveal-hint transition">Наведи — підказка: {item.hint}</span>
							{:else}
								{item.hint}
							{/if}
						</div>
					</div>
				</div>

				<div class="flex flex-wrap gap-1.5">
					{#if item.kind === 'reward'}
						<span class="rounded-full border-2 border-peach/60 bg-lemon px-2 py-0.5 text-[11px] font-extrabold text-peach-ink">Нагорода</span>
					{:else if item.kind === 'shop'}
						<span class="rounded-full border-2 border-peach/50 bg-lemon/70 px-2 py-0.5 text-[11px] font-extrabold text-peach-ink">{item.price} коїнів</span>
					{:else if item.kind === 'seasonal'}
						<span class="rounded-full border-2 border-purple-300/60 bg-lavender px-2 py-0.5 text-[11px] font-extrabold text-ink">{item.seasonalLabel === 'Хелловін' ? '🎃' : '✨'} {item.seasonalLabel ?? 'Свято'}</span>
					{:else}
						<span class="rounded-full border-2 border-crust bg-cream-tint px-2 py-0.5 text-[11px] font-extrabold text-cocoa">Секрет</span>
					{/if}
					{#if placedFor(item.id)}
						<span class="rounded-full border-2 border-mint-ink/20 bg-mint px-2 py-0.5 text-[11px] font-extrabold text-mint-ink">У кімнаті</span>
					{/if}
				</div>

				<div class="mt-auto">
					{#if isOwned(item)}
						{#if placedFor(item.id)}
							<div class="flex flex-wrap gap-1.5">
								{#if item.placement !== 'none' && item.kind !== 'seasonal'}
									<button
										type="button"
										class="min-h-9 rounded-control border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink transition hover:border-peach hover:bg-white active:translate-y-px"
										onclick={() => requestPlace(item)}
									>
										Перенести
									</button>
								{/if}
								<button
									type="button"
									class="min-h-9 rounded-control border-2 border-coral bg-coral/60 px-3 text-xs font-extrabold text-danger-ink transition hover:bg-coral active:translate-y-px"
									onclick={() => removePlacement(placedFor(item.id)?.uid ?? '', item.title)}
								>
									Прибрати
								</button>
							</div>
						{:else if item.placement === 'none'}
							{#if gameState.surfaces[item.skinSlot ?? 'wall'] === item.skinValue}
								<span class="text-xs font-extrabold text-mint-ink">Застосовано ✓</span>
							{:else}
								<button
									type="button"
									class="btn-plush-sm"
									onclick={() => applySkin(item)}
								>
									Застосувати
								</button>
							{/if}
						{:else if item.kind === 'seasonal'}
							<span class="text-xs font-semibold text-cocoa">Доступно у святковий період</span>
						{:else}
							<button
								type="button"
								class="btn-plush-sm"
								onclick={() => requestPlace(item)}
							>
								Розмістити
							</button>
						{/if}
					{:else if item.kind === 'seasonal'}
						<span class="text-xs font-semibold text-cocoa">З’явиться на свято: {item.seasonalLabel ?? '—'}</span>
					{:else if item.kind === 'secret'}
						<span class="text-xs font-semibold text-cocoa">Секретна умова відкриття</span>
					{:else if item.kind === 'shop'}
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span class="text-xs font-semibold text-cocoa">У магазині · {item.price} коїнів</span>
							{#if onOpenShop}
								<button
									type="button"
									class="min-h-9 rounded-control border-2 border-crust bg-paper px-3 text-xs font-extrabold text-ink transition hover:border-peach"
									onclick={onOpenShop}
								>
									Купити
								</button>
							{/if}
						</div>
					{:else}
						<span class="text-xs font-semibold text-cocoa">{unlockRequirementText(item) || 'Ще не відкрито'}</span>
					{/if}
				</div>
			</article>
		{/each}
	</div>
	{/if}
</div>
