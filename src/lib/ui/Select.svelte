<script lang="ts">
	import { tick } from 'svelte';

	type SelectOption = { value: string; label: string };

	let {
		value,
		options,
		onChange,
		ariaLabel = '',
		placeholder = 'Оберіть…',
		class: className = ''
	}: {
		value: string;
		options: SelectOption[];
		onChange: (value: string) => void;
		ariaLabel?: string;
		placeholder?: string;
		class?: string;
	} = $props();

	let open = $state(false);
	let activeIndex = $state(0);
	let rootEl = $state<HTMLDivElement | null>(null);
	let triggerEl = $state<HTMLButtonElement | null>(null);
	let listEl = $state<HTMLDivElement | null>(null);

	const selected = $derived(options.find((option) => option.value === value) ?? null);

	function openList() {
		if (options.length === 0) return;
		open = true;
		activeIndex = Math.max(0, options.findIndex((option) => option.value === value));
		void tick().then(() => {
			const active = listEl?.querySelector<HTMLElement>('[data-active="true"]');
			active?.scrollIntoView({ block: 'nearest' });
		});
	}

	function closeList(focusTrigger = false) {
		open = false;
		if (focusTrigger) triggerEl?.focus();
	}

	function choose(option: SelectOption) {
		closeList(true);
		if (option.value !== value) onChange(option.value);
	}

	function handleTriggerKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!open) {
				openList();
				return;
			}
			const dir = event.key === 'ArrowDown' ? 1 : -1;
			activeIndex = (activeIndex + dir + options.length) % options.length;
			void tick().then(() => {
				const active = listEl?.querySelector<HTMLElement>('[data-active="true"]');
				active?.scrollIntoView({ block: 'nearest' });
			});
			return;
		}
		if (event.key === 'Home' || event.key === 'End') {
			if (!open) return;
			event.preventDefault();
			activeIndex = event.key === 'Home' ? 0 : Math.max(0, options.length - 1);
			return;
		}
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (!open) {
				openList();
			} else {
				const option = options[activeIndex];
				if (option) choose(option);
			}
			return;
		}
		if (event.key === 'Escape') {
			if (open) {
				event.preventDefault();
				closeList(true);
			}
			return;
		}
		if (event.key === 'Tab' && open) closeList(false);
	}

	function handleWindowPointerDown(event: PointerEvent) {
		if (!open) return;
		const target = event.target as Node | null;
		if (target && rootEl?.contains(target)) return;
		closeList(false);
	}
</script>

<svelte:window onpointerdown={handleWindowPointerDown} />

<div class={`relative min-w-0 ${className}`} bind:this={rootEl}>
	<button
		type="button"
		bind:this={triggerEl}
		class={`flex min-h-10 w-full min-w-0 items-center justify-between gap-2.5 rounded-control border-2 bg-paper px-3.5 py-1.5 text-left text-sm font-extrabold text-ink shadow-chip transition hover:border-peach hover:bg-white active:translate-y-px focus:border-peach-deep focus:outline-none ${open ? 'border-peach-deep bg-white' : 'border-crust'}`}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-label={ariaLabel || undefined}
		onclick={() => (open ? closeList(false) : openList())}
		onkeydown={handleTriggerKeydown}
	>
		<span class="min-w-0 truncate">{selected?.label ?? placeholder}</span>
		<span class={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-crust bg-cream-tint text-cocoa transition-transform duration-150 ${open ? 'rotate-180 border-peach bg-lemon text-peach-ink' : ''}`} aria-hidden="true">
			<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
			</svg>
		</span>
	</button>

	{#if open}
		<div
			bind:this={listEl}
			class="absolute right-0 z-40 mt-2 grid max-h-64 w-full min-w-[230px] gap-1 overflow-y-auto overflow-x-hidden overscroll-contain rounded-panel border-2 border-crust bg-paper p-1.5 shadow-plush"
			role="listbox"
			aria-label={ariaLabel || undefined}
		>
			{#each options as option, index (option.value)}
				<button
					type="button"
					role="option"
					aria-selected={option.value === value}
					data-active={index === activeIndex}
					class={`flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm font-bold transition ${option.value === value ? 'border-peach/70 bg-lemon text-peach-ink' : index === activeIndex ? 'border-peach/50 bg-cream-tint text-ink' : 'border-transparent bg-paper text-ink-soft hover:border-peach/40 hover:bg-lemon/40'}`}
					onmouseenter={() => (activeIndex = index)}
					onclick={() => choose(option)}
				>
					<span class="min-w-0 break-words leading-snug">{option.label}</span>
					{#if option.value === value}
						<span class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-peach text-peach-ink shadow-chip" aria-hidden="true">
							<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
								<path d="m2.2 6.2 2.4 2.4 5.2-5.2" />
							</svg>
						</span>
					{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>
