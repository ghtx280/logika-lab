import type { RequestHandler } from './$types';
import { getClientAsset } from '#lib/server/db';

export const config = { maxDuration: 30 };

export const GET: RequestHandler = async ({ params }) => {
	const name = decodeURIComponent(params.name ?? '');
	if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
		return new Response('Bad name', { status: 400 });
	}
	const asset = await getClientAsset(name);
	if (!asset) return new Response('Not found', { status: 404 });
	const ab = asset.bytes.buffer.slice(
		asset.bytes.byteOffset,
		asset.bytes.byteOffset + asset.bytes.byteLength
	) as ArrayBuffer;
	return new Response(ab, {
		headers: {
			'content-type': asset.contentType || 'application/octet-stream',
			'cache-control': 'public, max-age=300'
		}
	});
};
