import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';

function emptySvelteStyleGuard(): Plugin {
	return {
		name: 'empty-svelte-style-guard',
		enforce: 'pre',
		load(id) {
			if (!id.includes('.svelte?svelte&type=style')) return null;
			const file = id.split('?')[0];
			try {
				const source = readFileSync(file, 'utf8');
				if (!source.includes('<style')) return '/* empty */';
			} catch {
				/* ignore */
			}
			return null;
		}
	};
}

export default defineConfig({
	plugins: [
		emptySvelteStyleGuard(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter()
		})
	]
});
