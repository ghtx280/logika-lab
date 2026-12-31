<script lang="ts">
	let { icon, size = 22 }: { icon: string; size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	{#if icon === 'mug'}
		<path d="M5 7h11v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" />
		<path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16" />
		<path d="M8 3.5c0 1-1 1.3-1 2.5M12 3.5c0 1-1 1.3-1 2.5" />
	{:else if icon === 'ruler'}
		<rect x="2.5" y="8" width="19" height="8" rx="2" />
		<path d="M7 8v3M11 8v4M15 8v3M19 8v4" />
	{:else if icon === 'poster'}
		<rect x="5" y="3" width="14" height="18" rx="2" />
		<path d="M8.5 8h7M8.5 11h5M8.5 15h7" />
	{:else if icon === 'books'}
		<rect x="4" y="15" width="16" height="4" rx="1.5" />
		<rect x="5.5" y="10.5" width="13" height="4" rx="1.5" />
		<rect x="7" y="6" width="10" height="4" rx="1.5" />
	{:else if icon === 'logo'}
		<path d="M9 4h4a4 4 0 0 1 4 4v3h-4a4 4 0 0 0-4 4v1" />
		<path d="M15 20h-4a4 4 0 0 1-4-4v-3h4a4 4 0 0 0 4-4V8" />
		<circle cx="10.5" cy="8" r="0.9" fill="currentColor" stroke="none" />
		<circle cx="13.5" cy="16" r="0.9" fill="currentColor" stroke="none" />
	{:else if icon === 'headphones'}
		<path d="M4 14v-2a8 8 0 0 1 16 0v2" />
		<rect x="3" y="13" width="4" height="7" rx="2" />
		<rect x="17" y="13" width="4" height="7" rx="2" />
	{:else if icon === 'trophy' || icon === 'cup' || icon === 'stand'}
		<path d="M7 4h10v5a5 5 0 0 1-10 0z" />
		<path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" />
		<path d="M12 14v4M8 20h8M9 18h6" />
	{:else if icon === 'key'}
		<rect x="3" y="9" width="18" height="6" rx="2" />
		<path d="M8 12h8" />
	{:else if icon === 'rug'}
		<ellipse cx="12" cy="12" rx="9" ry="6" />
		<ellipse cx="12" cy="12" rx="5" ry="3" />
	{:else if icon === 'nightstand'}
		<rect x="5" y="4" width="14" height="14" rx="2" />
		<path d="M5 11h14M12 8v1M12 14v1M7 18v2M17 18v2" />
	{:else if icon === 'table'}
		<rect x="3" y="9" width="18" height="3" rx="1.5" />
		<path d="M6 12v8M18 12v8" />
	{:else if icon === 'lamp'}
		<path d="M8 4h8l2 6H6z" />
		<path d="M12 10v9M8 21h8" />
	{:else if icon === 'shelf'}
		<rect x="4" y="3" width="16" height="18" rx="2" />
		<path d="M4 9h16M4 15h16" />
	{:else if icon === 'door'}
		<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17" />
		<path d="M4 21h16M9.5 12.5h.01" />
	{:else if icon === 'paint'}
		<rect x="5" y="4" width="10" height="5" rx="1.5" />
		<path d="M10 9v4h5v7" />
		<rect x="13" y="14" width="4" height="6" rx="1.5" />
	{:else if icon === 'pumpkin'}
		<ellipse cx="12" cy="14" rx="7" ry="6" />
		<path d="M12 8c0-2 1-4 3-4M9 13l1.5 1M15 13l-1.5 1M9 17c2 1.2 4 1.2 6 0" />
	{:else if icon === 'star'}
		<path d="m12 3 2.7 5.5 6 .9-4.3 4.3 1 6L12 17l-5.4 2.7 1-6L3.3 9.4l6-.9z" />
	{:else if icon === 'secret'}
		<path d="M12 3l8 4v5c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V7z" />
		<path d="M9.5 11.5a2.5 2.5 0 0 1 5 0c0 2-2.5 3-2.5 4.5M12 18h.01" />
	{:else}
		<rect x="4" y="4" width="16" height="16" rx="3" />
		<path d="M8 12h8M12 8v8" />
	{/if}
</svg>
