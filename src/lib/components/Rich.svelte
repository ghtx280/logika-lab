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
	<div
		class="break-words text-[0.98rem] leading-relaxed text-ink-soft [&_a]:font-bold [&_a]:text-peach-shadow [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded-md [&_code]:bg-lemon [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em] [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mb-1.5 [&_h3]:mt-3.5 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-ink [&_img]:my-2 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_img]:border-2 [&_img]:border-crust [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-3 [&_p:last-child]:mb-0 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_pre]:rounded-xl [&_pre]:border-2 [&_pre]:border-crust [&_pre]:bg-cream-tint [&_pre]:px-3.5 [&_pre]:py-3 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:font-extrabold [&_strong]:text-ink [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6"
		{@attach externalLinks}
	>{@html html}</div>
{/if}
