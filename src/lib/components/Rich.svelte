<script lang="ts">
	import { hasNativeBridge, openExternalUrl } from '#lib/client/nativePython';

	let { html = '' }: { html?: string } = $props();

	function externalLinks(node: HTMLElement) {
		const onClick = (event: MouseEvent) => {
			const target = event.target as HTMLElement | null;
			const anchor = target?.closest?.('a');
			if (!anchor || !hasNativeBridge()) return;
			const href = anchor.getAttribute('href') ?? '';
			if (!/^https?:\/\//i.test(href)) return;
			event.preventDefault();
			openExternalUrl(href).catch(() => {
				/* ignore */
			});
		};
		node.addEventListener('click', onClick);
		return () => node.removeEventListener('click', onClick);
	}
</script>

{#if html}
	<div class="rich" {@attach externalLinks}>{@html html}</div>
{/if}

<style>
	.rich {
		color: var(--text);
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
		color: var(--text);
		font-size: 1.05rem;
	}

	.rich :global(pre) {
		margin: 0.7em 0;
		padding: 12px 14px;
		border-radius: 12px;
		background: var(--bg-2);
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
		background: var(--accent-soft);
		color: var(--text);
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
		border: 1px solid var(--line);
		margin: 8px 0;
	}

	.rich :global(a) {
		color: var(--text);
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
		color: var(--accent-text);
	}
</style>
