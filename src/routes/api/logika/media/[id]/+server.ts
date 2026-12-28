import type { RequestHandler } from './$types';

export const config = { maxDuration: 60 };
import { fetchMedia } from '#lib/server/logika';
import { requireSession } from '#lib/server/auth';

export const GET: RequestHandler = async ({ params, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return new Response('Потрібен вхід', { status: 401 });
	const id = Number(params.id);
	if (!Number.isFinite(id) || id <= 0) return new Response('Bad id', { status: 400 });
	try {
		const media = await fetchMedia(id);
		if (!media) return new Response('Not found', { status: 404 });
		const ab = media.bytes.buffer.slice(
			media.bytes.byteOffset,
			media.bytes.byteOffset + media.bytes.byteLength
		) as ArrayBuffer;
		return new Response(ab, {
			headers: {
				'content-type': media.contentType,
				'cache-control': 'private, max-age=86400'
			}
		});
	} catch {
		return new Response('Media error', { status: 502 });
	}
};
