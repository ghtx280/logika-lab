<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ensureSession } from '#lib/session.svelte';

	onMount(async () => {
		const current = await ensureSession();
		goto(current ? '/app' : '/login', { replaceState: true });
	});
</script>

<svelte:head>
	<title>Logika Lab</title>
</svelte:head>

<main class="boot">
	<div class="orb"></div>
	<p>Завантаження…</p>
</main>

<style>
	.boot {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 18px;
		min-height: 100vh;
		color: var(--muted);
	}

	.orb {
		width: 54px;
		height: 54px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #c8beff, var(--brand) 55%, #3a2f8a);
		box-shadow: 0 0 40px rgba(139, 124, 246, 0.55);
		animation: pulse 1.2s ease-in-out infinite alternate;
	}

	@keyframes pulse {
		to {
			transform: scale(1.12);
			filter: brightness(1.18);
		}
	}
</style>
