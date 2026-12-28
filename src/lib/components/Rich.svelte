<script lang="ts">
	let { html = '' }: { html?: string } = $props();
</script>

{#if html}
	<div class="rich">{@html html}</div>
{/if}

<style>
	.rich {
		color: #cbd3ea;
		line-height: 1.6;
		font-size: 0.98rem;
		overflow-wrap: anywhere;
	}

	.rich :global(p) {
		margin: 0 0 0.75em;
	}

	.rich :global(p:last-child) {
		margin-bottom: 0;
	}

	.rich :global(h2),
	.rich :global(h3) {
		margin: 0.9em 0 0.45em;
		color: #eef2ff;
		font-size: 1.05rem;
	}

	.rich :global(pre) {
		margin: 0.7em 0;
		padding: 12px 14px;
		border-radius: 12px;
		background: #0a0e18;
		border: 1px solid #24304a;
		overflow-x: auto;
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.88rem;
		line-height: 1.5;
		white-space: pre-wrap;
	}

	.rich :global(code) {
		padding: 1px 5px;
		border-radius: 5px;
		background: rgba(139, 124, 246, 0.14);
		color: #d9d2ff;
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.9em;
	}

	.rich :global(pre code) {
		padding: 0;
		background: transparent;
	}

	.rich :global(img) {
		max-width: 100%;
		height: auto;
		border-radius: 12px;
		border: 1px solid #263149;
		margin: 8px 0;
	}

	.rich :global(a) {
		color: #8fbcff;
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.rich :global(ul),
	.rich :global(ol) {
		margin: 0.5em 0;
		padding-left: 1.35em;
	}

	.rich :global(li) {
		margin: 0.25em 0;
	}

	.rich :global(strong) {
		color: #fff;
	}
</style>
