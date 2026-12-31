<script lang="ts">
	import { onMount } from 'svelte';
	import { apiFetch } from '#lib/api';
	import { session } from '#lib/session.svelte';
	import LearningApp from './LearningApp.svelte';
	import InventoryApp from './InventoryApp.svelte';
	import ProfileApp from './ProfileApp.svelte';
	import ShopApp from './ShopApp.svelte';
	import DailyTasksApp from './DailyTasksApp.svelte';
	import type { LogiksData } from './types';
	import type { GameState } from '#lib/game/model';

	type AppId = 'learning' | 'inventory' | 'profile' | 'daily' | 'shop';

	type AppDef = {
		id: AppId;
		title: string;
		w: number;
		h: number;
		tile: string;
	};

	type Win = {
		id: string;
		appId: AppId;
		title: string;
		x: number;
		y: number;
		w: number;
		h: number;
		z: number;
		minimized: boolean;
		maximized: boolean;
		restore: { x: number; y: number; w: number; h: number } | null;
	};

	let {
		onPowerOff = undefined,
		gameState = null,
		onStateSync = undefined,
		onPlaceItemRequest = undefined,
		onRemovePlacement = undefined,
		onApplySkin = undefined,
		onBuyItem = undefined,
		onPlaceDoor = undefined
	}: {
		onPowerOff?: () => void;
		gameState?: GameState | null;
		onStateSync?: (state: GameState) => void;
		onPlaceItemRequest?: (itemId: string) => void;
		onRemovePlacement?: (uid: string) => void;
		onApplySkin?: (itemId: string) => void;
		onPlaceDoor?: (slot: import('#lib/game/apartment').DoorSlotId, itemId: string | null) => void;
		onBuyItem?: (itemId: string) => Promise<{ ok: boolean; message: string }>;
	} = $props();

	const TASKBAR_H = 64;

	const APPS: AppDef[] = [
		{ id: 'learning', title: 'Навчання', w: 960, h: 660, tile: 'bg-lemon' },
		{ id: 'daily', title: 'Задачі дня', w: 880, h: 660, tile: 'bg-mint' },
		{ id: 'inventory', title: 'Інвентар', w: 860, h: 600, tile: 'bg-lavender' },
		{ id: 'shop', title: 'Магазин', w: 860, h: 620, tile: 'bg-coral' },
		{ id: 'profile', title: 'Профіль', w: 540, h: 540, tile: 'bg-sky-pastel' }
	];

	let wins = $state<Win[]>([]);
	let topZ = $state(10);
	let activeId = $state<string | null>(null);
	let drag = $state<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
	let cascade = 0;
	let now = $state(new Date());
	let clockTimer: ReturnType<typeof setInterval> | null = null;

	let logiks = $state<LogiksData | null>(null);
	let logiksLoading = $state(false);
	let logiksError = $state('');

	const user = $derived(session.current?.user ?? null);
	const groups = $derived(session.current?.groups ?? []);
	const anyMaximized = $derived(wins.some((w) => w.maximized && !w.minimized));

	function appDef(id: AppId): AppDef {
		return APPS.find((a) => a.id === id) ?? APPS[0];
	}

	function clampWindow(w: Win) {
		const vw = window.innerWidth;
		const vh = window.innerHeight - TASKBAR_H;
		w.w = Math.max(360, Math.min(w.w, vw - 16));
		w.h = Math.max(260, Math.min(w.h, vh - 16));
		w.x = Math.max(-w.w + 140, Math.min(w.x, vw - 140));
		w.y = Math.max(0, Math.min(w.y, vh - 44));
	}

	function openApp(appId: AppId) {
		const existing = wins.find((w) => w.appId === appId);
		if (existing) {
			existing.minimized = false;
			focusWin(existing.id);
			return;
		}
		const def = appDef(appId);
		const vw = window.innerWidth;
		const vh = window.innerHeight - TASKBAR_H;
		const w = Math.min(def.w, Math.max(360, vw - 40));
		const h = Math.min(def.h, Math.max(280, vh - 40));
		const offset = (cascade % 5) * 26;
		cascade++;
		const x = Math.max(12, Math.round((vw - w) / 2) + offset - 40);
		const y = Math.max(12, Math.round((vh - h) / 2) + offset - 40);
		topZ += 1;
		const win: Win = {
			id: `${appId}-${Date.now()}`,
			appId,
			title: def.title,
			x,
			y,
			w,
			h,
			z: topZ,
			minimized: false,
			maximized: false,
			restore: null
		};
		clampWindow(win);
		wins = [...wins, win];
		activeId = win.id;
	}

	function focusWin(id: string) {
		const win = wins.find((w) => w.id === id);
		if (!win) return;
		if (win.z < topZ) {
			topZ += 1;
			win.z = topZ;
		}
		activeId = id;
	}

	function minimizeWin(id: string) {
		const win = wins.find((w) => w.id === id);
		if (!win) return;
		win.minimized = true;
		if (activeId === id) activeId = null;
	}

	function toggleMaximize(id: string) {
		const win = wins.find((w) => w.id === id);
		if (!win) return;
		if (win.maximized) {
			win.maximized = false;
			if (win.restore) {
				win.x = win.restore.x;
				win.y = win.restore.y;
				win.w = win.restore.w;
				win.h = win.restore.h;
				win.restore = null;
			}
			clampWindow(win);
		} else {
			win.restore = { x: win.x, y: win.y, w: win.w, h: win.h };
			win.maximized = true;
		}
		focusWin(id);
	}

	function closeWin(id: string) {
		const idx = wins.findIndex((w) => w.id === id);
		if (idx < 0) return;
		const closed = wins[idx];
		wins = wins.filter((w) => w.id !== id);
		if (activeId === id) {
			const rest = wins.filter((w) => !w.minimized);
			if (rest.length) {
				const top = rest.reduce((a, b) => (a.z > b.z ? a : b));
				activeId = top.id;
			} else {
				activeId = null;
			}
		}
		if (closed.restore) closed.restore = null;
	}

	function startDrag(event: PointerEvent, win: Win) {
		if (event.button !== 0 || win.maximized) return;
		const target = event.target as HTMLElement | null;
		if (target?.closest('button')) return;
		event.preventDefault();
		focusWin(win.id);
		drag = { id: win.id, startX: event.clientX, startY: event.clientY, origX: win.x, origY: win.y };
		(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
	}

	function onDragMove(event: PointerEvent) {
		if (!drag) return;
		const win = wins.find((w) => w.id === drag!.id);
		if (!win) return;
		const vw = window.innerWidth;
		const vh = window.innerHeight - TASKBAR_H;
		win.x = Math.max(-win.w + 140, Math.min(drag.origX + (event.clientX - drag.startX), vw - 140));
		win.y = Math.max(0, Math.min(drag.origY + (event.clientY - drag.startY), vh - 44));
	}

	function endDrag() {
		drag = null;
	}

	async function loadLogiks() {
		logiksLoading = true;
		logiksError = '';
		try {
			const data = await apiFetch<LogiksData>('/api/student/logiks');
			logiks = data;
		} catch (err) {
			logiksError = err instanceof Error ? err.message : 'Не вдалося отримати логіки';
		} finally {
			logiksLoading = false;
		}
	}

	function onWindowResize() {
		for (const win of wins) {
			if (!win.maximized) clampWindow(win);
		}
	}

	onMount(() => {
		void loadLogiks();
		clockTimer = setInterval(() => {
			now = new Date();
		}, 20_000);
		window.addEventListener('resize', onWindowResize);
		return () => {
			if (clockTimer) clearInterval(clockTimer);
			window.removeEventListener('resize', onWindowResize);
		};
	});

	const clockText = $derived(now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }));

	function openProfile() {
		openApp('profile');
	}
</script>

<svelte:window onpointermove={onDragMove} onpointerup={endDrag} onpointercancel={endDrag} />

<div
	class="fixed inset-0 z-[60] overflow-hidden bg-cream font-sans text-ink select-none"
	role="application"
	aria-label="Комп'ютер Logika Lab"
>
	<!-- Світлий клейовий фон робочого столу -->
	<div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
		<div class="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-peach/35 blur-2xl"></div>
		<div class="absolute -bottom-32 right-[-60px] h-[460px] w-[460px] rounded-full bg-mint/70 blur-2xl"></div>
		<div class="absolute right-[18%] top-[8%] h-[200px] w-[200px] rounded-full bg-lavender/70 blur-2xl"></div>
		<div class="absolute left-[24%] bottom-[10%] h-[220px] w-[220px] rounded-full bg-lemon/70 blur-2xl"></div>
		<div class="absolute left-[46%] top-[4%] h-16 w-36 rounded-full bg-white/80 blur-xl"></div>
		<div class="absolute right-[8%] top-[42%] h-14 w-32 rounded-full bg-white/70 blur-xl"></div>
	</div>

	<div class={'absolute inset-x-0 top-0 overflow-hidden ' + (anyMaximized ? 'bottom-0' : 'bottom-16')}>
		<div class="pointer-events-none relative z-[1] flex flex-col items-start gap-5 p-6">
			<div class="pointer-events-auto flex flex-wrap items-center gap-2.5">
				<div
					class="rounded-control border-2 border-crust bg-paper px-4 py-2 font-display text-lg font-bold text-ink shadow-chip"
				>
					Привіт, <span class="text-peach-shadow">{user?.firstName ?? user?.fullName ?? 'учень'}</span>!
				</div>
				<button
					type="button"
					class="inline-flex min-h-9 items-center gap-2 rounded-full border-2 border-peach/70 bg-lemon/80 px-3.5 py-1.5 text-sm font-extrabold text-peach-ink shadow-chip transition hover:-translate-y-px hover:bg-lemon"
					onclick={() => openApp('shop')}
					title="Магазин меблів"
				>
					<span class="inline-block h-2.5 w-2.5 rounded-full bg-peach-shadow" aria-hidden="true"></span>
					Коїни: {gameState?.coins ?? 0}
				</button>
				<button
					type="button"
					class="inline-flex min-h-9 items-center gap-2 rounded-full border-2 border-mint-ink/20 bg-mint px-3.5 py-1.5 text-sm font-extrabold text-mint-ink shadow-chip transition hover:-translate-y-px"
					onclick={openProfile}
					title="Відкрити профіль"
				>
					<span class="inline-block h-2.5 w-2.5 rounded-full bg-mint-ink" aria-hidden="true"></span>
					{#if logiksLoading && !logiks}
						Логіки: …
					{:else if logiksError && !logiks}
						Логіки: —
					{:else if logiks}
						Логіки: {logiks.total}
					{:else}
						Логіки: —
					{/if}
				</button>
			</div>

			<nav class="pointer-events-auto flex flex-wrap gap-4" aria-label="Ярлики робочого столу">
				{#each APPS as app (app.id)}
					<button
						type="button"
						class="group flex w-[92px] flex-col items-center gap-2 rounded-panel border-2 border-transparent p-2 text-sm font-extrabold text-ink transition hover:border-crust hover:bg-paper/70 active:translate-y-px"
						onclick={() => openApp(app.id)}
					>
						<span
							class={`grid h-16 w-16 place-items-center rounded-[18px] border-2 border-white/80 ${app.tile} text-peach-ink shadow-chip transition group-hover:-translate-y-0.5`}
							aria-hidden="true"
						>
							{#if app.id === 'learning'}
								<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<rect x="3" y="4" width="18" height="12" rx="3" />
									<path d="M8 20h8M12 16v4" />
									<path d="m8.5 9.5 2 2 4-4" />
								</svg>
							{:else if app.id === 'inventory'}
								<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z" />
									<path d="M4 8.5 12 13l8-4.5M12 13v7" />
								</svg>
							{:else if app.id === 'daily'}
								<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
								</svg>
							{:else if app.id === 'shop'}
								<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<path d="M4 9h16l-1.4 10H5.4z" />
									<path d="M8 9V7a4 4 0 0 1 8 0v2" />
								</svg>
							{:else}
								<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
									<circle cx="12" cy="8" r="3.5" />
									<path d="M5 20c.8-3.4 3.4-5.2 7-5.2s6.2 1.8 7 5.2" />
								</svg>
							{/if}
						</span>
						<span class="drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">{app.title}</span>
					</button>
				{/each}
			</nav>
		</div>

		<div class="pointer-events-none absolute inset-0">
			{#each wins as win (win.id)}
					<div
						aria-hidden={win.minimized}
						class={`pointer-events-auto absolute flex-col overflow-hidden border-2 bg-paper shadow-plush ${win.minimized ? 'hidden' : 'flex'} ${win.maximized ? 'rounded-none' : 'rounded-window'} ${activeId === win.id ? 'border-crust-strong' : 'border-crust'}`}
						style={win.maximized
							? `left:0;top:0;width:100%;height:100%;z-index:${win.z};`
							: `left:${win.x}px;top:${win.y}px;width:${win.w}px;height:${win.h}px;z-index:${win.z};`}
						role="dialog"
						aria-label={win.title}
						tabindex="-1"
						onpointerdown={() => focusWin(win.id)}
					>
						<div
							class="flex h-11 shrink-0 cursor-grab items-center justify-between gap-2.5 border-b-2 border-crust bg-cream-tint px-3 pl-4"
							role="toolbar"
							aria-label={`Вікно ${win.title}`}
							tabindex="-1"
							onpointerdown={(event) => startDrag(event, win)}
							ondblclick={() => toggleMaximize(win.id)}
						>
							<span class="pointer-events-none truncate font-display text-base font-bold text-ink">{win.title}</span>
							<div class="flex shrink-0 items-center gap-1.5">
								<button
									type="button"
									class="grid h-8 w-8 place-items-center rounded-full border-2 border-amber-700/15 bg-lemon text-ink transition hover:brightness-95 active:translate-y-px"
									aria-label={`Згорнути ${win.title}`}
									title="Згорнути"
									onclick={() => minimizeWin(win.id)}
								>
									<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 6h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
								</button>
								<button
									type="button"
									class="grid h-8 w-8 place-items-center rounded-full border-2 border-emerald-700/15 bg-mint text-mint-ink transition hover:brightness-95 active:translate-y-px"
									aria-label={win.maximized ? `Відновити ${win.title}` : `Максимізувати ${win.title}`}
									title={win.maximized ? 'Відновити' : 'Максимізувати'}
									onclick={() => toggleMaximize(win.id)}
								>
									<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
										{#if win.maximized}
											<rect x="2.5" y="4" width="5.5" height="5.5" rx="1" />
											<path d="M4.5 4V2.5H10V8H8.5" />
										{:else}
											<rect x="2" y="2" width="8" height="8" rx="2" />
										{/if}
									</svg>
								</button>
								<button
									type="button"
									class="grid h-8 w-8 place-items-center rounded-full border-2 border-red-900/15 bg-coral text-danger-ink transition hover:brightness-95 active:translate-y-px"
									aria-label={`Закрити ${win.title}`}
									title="Закрити"
									onclick={() => closeWin(win.id)}
								>
									<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="m2.5 2.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
								</button>
							</div>
						</div>
						<div class="min-h-0 min-w-0 flex-1 overflow-hidden bg-paper select-text">
							{#if win.appId === 'learning'}
								<LearningApp
									selectedGroupId={session.current?.selectedGroupId ?? null}
									onSelectGroup={(groupId) => {
										if (session.current) {
											session.current = { ...session.current, selectedGroupId: groupId };
											try {
												localStorage.setItem('logika-lab-session-v1', JSON.stringify(session.current));
											} catch {
												/* ignore */
											}
										}
									}}
								/>
							{:else if win.appId === 'inventory'}
								{#if gameState}
									<InventoryApp
										gameState={gameState}
										onPlaceItem={(itemId) => onPlaceItemRequest?.(itemId)}
										onRemovePlacement={(uid) => onRemovePlacement?.(uid)}
										onApplySkin={(itemId) => onApplySkin?.(itemId)}
										onOpenShop={() => openApp('shop')}
										onPlaceDoor={(slot, itemId) => onPlaceDoor?.(slot, itemId)}
									/>
								{:else}
									<div class="grid h-full place-items-center text-sm font-semibold text-cocoa">Завантажуємо інвентар…</div>
								{/if}
							{:else if win.appId === 'shop'}
								{#if gameState}
									<ShopApp gameState={gameState} onBuyItem={(itemId) => onBuyItem?.(itemId) ?? Promise.resolve({ ok: false, message: 'Недоступно' })} />
								{:else}
									<div class="grid h-full place-items-center text-sm font-semibold text-cocoa">Завантажуємо магазин…</div>
								{/if}
							{:else if win.appId === 'daily'}
								{#if user}
									<DailyTasksApp
										userId={user.id}
										coins={gameState?.coins ?? 0}
										{gameState}
										onStateSync={(next) => onStateSync?.(next)}
									/>
								{:else}
									<div class="grid h-full place-items-center text-sm font-semibold text-cocoa">Потрібен вхід</div>
								{/if}
							{:else}
								<ProfileApp
									{user}
									{groups}
									{logiks}
									loading={logiksLoading}
									error={logiksError}
									onRetry={loadLogiks}
								/>
							{/if}
						</div>
					</div>
			{/each}
		</div>
	</div>

	{#if !anyMaximized}
	<footer
		class="absolute inset-x-0 bottom-0 z-30 flex h-16 items-center gap-2.5 border-t-2 border-crust bg-cream/95 px-3 shadow-[0_-8px_24px_rgba(82,51,33,0.08)]"
		aria-label="Панель завдань"
	>
		<button
			type="button"
			class="grid h-11 w-11 place-items-center rounded-control bg-peach text-peach-ink shadow-btn-sm transition hover:bg-peach-light active:translate-y-[2px] active:shadow-none"
			onclick={() => onPowerOff?.()}
			title="Вимкнути комп'ютер"
			aria-label="Вимкнути комп'ютер"
		>
			<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
				<path d="M12 3v8" />
				<path d="M7.2 6.6a7.5 7.5 0 1 0 9.6 0" />
			</svg>
		</button>
		<span class="h-7 w-0.5 rounded-full bg-crust" aria-hidden="true"></span>
		<div class="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
			{#each wins as win (win.id)}
				<button
					type="button"
					class={`inline-flex min-h-9 max-w-[190px] items-center gap-2 truncate rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition ${activeId === win.id && !win.minimized ? 'border-peach bg-lemon text-peach-ink shadow-chip' : 'border-transparent bg-transparent text-cocoa hover:border-crust hover:bg-paper'}`}
					onclick={() => {
						if (win.minimized) {
							win.minimized = false;
							focusWin(win.id);
						} else if (activeId === win.id) {
							minimizeWin(win.id);
						} else {
							focusWin(win.id);
						}
					}}
				>
					<span class="h-2 w-2 shrink-0 rounded-full bg-current opacity-60" aria-hidden="true"></span>
					<span class="truncate">{win.title}</span>
				</button>
			{/each}
		</div>
		<div class="flex shrink-0 items-center gap-3 text-sm font-semibold text-cocoa">
			<span class="hidden max-w-[190px] truncate md:inline">{user?.fullName ?? user?.login ?? ''}</span>
			<span class="rounded-full border-2 border-crust bg-paper px-3 py-1 font-extrabold tabular-nums text-ink">
				{clockText}
			</span>
		</div>
	</footer>
	{/if}
</div>
