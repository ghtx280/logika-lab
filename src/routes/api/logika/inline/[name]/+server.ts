import type { RequestHandler } from './$types';

export const config = { maxDuration: 60 };
import { requireSession } from '#lib/server/auth';
import { readInlineMedia } from '#lib/server/logika';

const NAME_RE = /^[a-f0-9]{32,64}\.(png|jpg|jpeg|gif|webp|svg|bmp)$/;

export const GET: RequestHandler = async ({ params, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return new Response('Потрібен вхід', { status: 401 });
	const name = params.name ?? '';
	if (!NAME_RE.test(name)) return new Response('Bad name', { status: 400 });
	const media = await readInlineMedia(name);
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
};
