import type { RequestHandler } from './$types';
import { fetchMedia } from '#lib/server/logika';

export const config = { maxDuration: 30 };

export const GET: RequestHandler = async ({ params }) => {
	const id = Number(params.id);
	if (!Number.isFinite(id) || id <= 0) return new Response('Bad id', { status: 400 });
	const media = await fetchMedia(id).catch(() => null);
	if (!media) return new Response('Not found', { status: 404 });
	const ab = media.bytes.buffer.slice(
		media.bytes.byteOffset,
		media.bytes.byteOffset + media.bytes.byteLength
	) as ArrayBuffer;
	return new Response(ab, {
		headers: {
			'content-type': media.contentType || 'application/octet-stream',
			'cache-control': 'public, max-age=3600'
		}
	});
};
