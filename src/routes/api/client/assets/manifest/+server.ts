import type { RequestHandler } from './$types';
import { json } from '#lib/server/http';
import { getPlatformAssets } from '#lib/server/platformAssets';

export const config = { maxDuration: 60 };

export const GET: RequestHandler = async ({ url }) => {
	try {
		const force = url.searchParams.get('refresh') === '1';
		const result = await getPlatformAssets(force);
		return json(result);
	} catch (error) {
		return json({ assets: [], updatedAt: null, error: error instanceof Error ? error.message : String(error) }, 500);
	}
};
