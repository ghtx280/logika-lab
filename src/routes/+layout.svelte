<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { loadSession } from '#lib/session.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		loadSession();
	});
</script>

<svelte:head>
	<title>Logika Lab</title>
	<meta name="theme-color" content="var(--bg)" />
</svelte:head>

{@render children()}
