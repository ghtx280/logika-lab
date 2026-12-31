import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 30 };

export const GET: RequestHandler = async ({ params }) => {
	const id = String(params.id ?? '');
	if (!/^[a-z0-9_]+$/.test(id)) return new Response('Bad id', { status: 400 });
	const filePath = join(process.cwd(), 'static', 'pack-assets', id + '.glb');
	try {
		const bytes = await readFile(filePath);
		return new Response(new Uint8Array(bytes), {
			headers: {
				'content-type': 'model/gltf-binary',
				'content-length': String(bytes.length),
				'cache-control': 'public, max-age=31536000, immutable'
			}
		});
	} catch {
		return new Response('Not found', { status: 404 });
	}
};
