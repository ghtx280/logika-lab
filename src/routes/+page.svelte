<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ensureSession } from '#lib/session.svelte';

	onMount(async () => {
		const current = await ensureSession();
		goto(current ? '/app' : '/login', { replace: true });
	});
</script>

<svelte:head>
	<title>Logika Lab</title>
</svelte:head>

<main class="grid min-h-screen place-content-center justify-items-center gap-4 bg-cream font-sans text-cocoa">
	<div class="h-14 w-14 animate-pulse rounded-full border-4 border-white/70 bg-peach shadow-btn-sm" aria-hidden="true"></div>
	<p class="m-0 text-sm font-extrabold">Завантаження…</p>
</main>
