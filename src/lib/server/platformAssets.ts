import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import staticManifest from '../../../static/python-assets/manifest.json';
import {
	getClientMeta,
	listClientAssets,
	saveClientAssets,
	setClientMeta
} from './db';
import { serviceGet } from './logika';

const COURSE_ID = 1508;
const MANIFEST_KEY = 'platformManifestV1';
const TASK_MEDIA_KEY = 'taskMediaMapV1';
const MANIFEST_TTL_MS = 10 * 60 * 1000;
const TASK_MEDIA_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ASSET_BYTES = 12_000_000;
const MAX_TOTAL_BYTES = 40_000_000;
const UA =
	'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const STATIC_NAMES = new Set(Array.isArray(staticManifest) ? (staticManifest as string[]) : []);

const ASSET_EXTENSIONS = new Set([
	'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico',
	'wav', 'mp3', 'ogg', 'flac',
	'ttf', 'otf',
	'json', 'txt', 'csv', 'xml', 'py'
]);

type ManifestAsset = {
	name: string;
	url: string;
	sha256?: string;
	contentType?: string;
	source?: string;
};

type ManifestFile = {
	generatedAt: number;
	assets: ManifestAsset[];
	warnings: string[];
};

type DbAsset = {
	name: string;
	bytes: Uint8Array;
	contentType: string;
	sha256: string;
	source: string;
};

type Collector = {
	assets: Map<string, DbAsset>;
	manifest: ManifestAsset[];
	usedNames: Set<string>;
	warnings: string[];
	totalBytes: number;
};

function sha256Hex(bytes: Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex');
}

function sanitizeAssetName(raw: string): string | null {
	let name = String(raw || '').replace(/\\/g, '/');
	name = name.split('/').filter(Boolean).pop() || '';
	try {
		name = decodeURIComponent(name);
	} catch {
		/* ignore */
	}
	name = name.replace(/[<>:"|?*\x00-\x1f]/g, '_').trim();
	while (name.startsWith('.')) name = '_' + name.slice(1);
	if (!name) return null;
	if (name.length > 120) {
		const dot = name.lastIndexOf('.');
		const ext = dot > 0 ? name.slice(dot).slice(0, 20) : '';
		name = name.slice(0, 120 - ext.length) + ext;
	}
	return name;
}

function extOf(name: string): string {
	const dot = name.lastIndexOf('.');
	return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function isAllowedAssetName(name: string): boolean {
	return ASSET_EXTENSIONS.has(extOf(name));
}

function contentTypeForExt(ext: string): string {
	const clean = ext.toLowerCase();
	if (clean === 'png') return 'image/png';
	if (clean === 'jpg' || clean === 'jpeg') return 'image/jpeg';
	if (clean === 'gif') return 'image/gif';
	if (clean === 'webp') return 'image/webp';
	if (clean === 'bmp') return 'image/bmp';
	if (clean === 'svg') return 'image/svg+xml';
	if (clean === 'ico') return 'image/x-icon';
	if (clean === 'mp3') return 'audio/mpeg';
	if (clean === 'wav') return 'audio/wav';
	if (clean === 'ogg') return 'audio/ogg';
	if (clean === 'flac') return 'audio/flac';
	if (clean === 'ttf') return 'font/ttf';
	if (clean === 'otf') return 'font/otf';
	if (clean === 'json') return 'application/json';
	if (clean === 'csv') return 'text/csv';
	if (clean === 'xml') return 'application/xml';
	if (clean === 'py' || clean === 'txt') return 'text/plain; charset=utf-8';
	return 'application/octet-stream';
}

function extFromContentType(ct: string): string | null {
	const clean = ct.split(';')[0].trim().toLowerCase();
	if (clean === 'image/png') return 'png';
	if (clean === 'image/jpeg' || clean === 'image/jpg') return 'jpg';
	if (clean === 'image/gif') return 'gif';
	if (clean === 'image/webp') return 'webp';
	if (clean === 'image/bmp') return 'bmp';
	if (clean === 'image/svg+xml') return 'svg';
	if (clean === 'image/x-icon' || clean === 'image/vnd.microsoft.icon') return 'ico';
	if (clean === 'audio/mpeg') return 'mp3';
	if (clean === 'audio/wav' || clean === 'audio/x-wav') return 'wav';
	if (clean === 'audio/ogg') return 'ogg';
	return null;
}

function claimName(baseName: string, collector: Collector): string | null {
	const safe = sanitizeAssetName(baseName);
	if (!safe) return null;
	if (STATIC_NAMES.has(safe)) return null;
	if (collector.usedNames.has(safe)) {
		const dot = safe.lastIndexOf('.');
		const stem = dot > 0 ? safe.slice(0, dot) : safe;
		const ext = dot > 0 ? safe.slice(dot) : '';
		for (let i = 2; i < 100; i++) {
			const candidate = `${stem}-${i}${ext}`;
			if (!collector.usedNames.has(candidate) && !STATIC_NAMES.has(candidate)) {
				collector.usedNames.add(candidate);
				return candidate;
			}
		}
		return null;
	}
	collector.usedNames.add(safe);
	return safe;
}

function addDbAsset(collector: Collector, nameRaw: string, bytes: Uint8Array, contentType: string, source: string): void {
	if (!bytes.length || bytes.length > MAX_ASSET_BYTES) {
		collector.warnings.push(`Пропущено ${nameRaw} (розмір ${bytes.length})`);
		return;
	}
	if (collector.totalBytes + bytes.length > MAX_TOTAL_BYTES) return;
	const base = sanitizeAssetName(nameRaw);
	if (!base) return;
	let candidate = base;
	if (!extOf(candidate)) {
		const ext = extFromContentType(contentType);
		if (ext) candidate = `${candidate}.${ext}`;
	}
	if (!isAllowedAssetName(candidate)) return;
	const name = claimName(candidate, collector);
	if (!name) return;
	collector.totalBytes += bytes.length;
	collector.assets.set(name, {
		name,
		bytes,
		contentType: contentType && contentType !== 'application/octet-stream' ? contentType : contentTypeForExt(extOf(name)),
		sha256: sha256Hex(bytes),
		source
	});
	collector.manifest.push({
		name,
		url: `/api/client/assets/file/${encodeURIComponent(name)}`,
		sha256: sha256Hex(bytes),
		contentType: contentTypeForExt(extOf(name)),
		source
	});
}

function processZip(collector: Collector, nameHint: string, bytes: Uint8Array, source: string): boolean {
	if (!(bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05))) {
		return false;
	}
	try {
		const entries = unzipSync(bytes);
		for (const [entryPath, data] of Object.entries(entries)) {
			if (entryPath.endsWith('/')) continue;
			const base = entryPath.split('/').filter(Boolean).pop() || '';
			if (!base || base.startsWith('._') || base === '.DS_Store') continue;
			const clean = sanitizeAssetName(base);
			if (!clean || !isAllowedAssetName(clean)) continue;
			addDbAsset(collector, clean, data, contentTypeForExt(extOf(clean)), `${source}:${entryPath}`);
		}
		return true;
	} catch (error) {
		collector.warnings.push(`Не вдалося розпакувати zip ${nameHint}: ${String(error)}`);
		return true;
	}
}

function decodeDriveIvd(raw: string): unknown {
	const s = raw
		.replace(/\\x([0-9a-fA-F]{2})/g, (_m, h) => String.fromCharCode(parseInt(h, 16)))
		.replace(/\\u([0-9a-fA-F]{4})/g, (_m, h) => String.fromCharCode(parseInt(h, 16)))
		.replace(/\\([^"\\\/bfnrtu])/g, '$1');
	try {
		return JSON.parse(s);
	} catch {
		return null;
	}
}

function parseDriveLink(url: string): { kind: 'file' | 'folder'; id: string } | null {
	if (!/drive\.google\.com|docs\.google\.com/i.test(url)) return null;
	const folder = url.match(/\/folders\/([A-Za-z0-9_-]+)/);
	if (folder) return { kind: 'folder', id: folder[1] };
	if (url.includes('docs.google.com/')) {
		const m = url.match(/\/(?:document|presentation|spreadsheets)\/d\/([A-Za-z0-9_-]+)/);
		if (m) return { kind: 'file', id: m[1], doc: true } as unknown as { kind: 'file'; id: string };
	}
	const file = url.match(/\/file\/d\/([A-Za-z0-9_-]+)/) || url.match(/[?&]id=([A-Za-z0-9_-]+)/);
	if (file && (url.includes('/file/') || url.includes('drive.google.com/open') || url.includes('uc?'))) {
		return { kind: 'file', id: file[1] };
	}
	return null;
}

function isDriveDocLink(url: string): boolean {
	return /docs\.google\.com\/(document|presentation|spreadsheets|forms)/i.test(url);
}

function materialLooksLikeAssets(name: string): boolean {
	return /картин|малюн|зображ|ілюстр|звук|музик|шрифт|ресурс|asset|image|picture|sprite|sound|font/i.test(name);
}

async function fetchWithTimeout(url: string, timeoutMs = 20_000): Promise<Response> {
	return fetch(url, {
		headers: { 'User-Agent': UA, Accept: '*/*' },
		redirect: 'follow',
		signal: AbortSignal.timeout(timeoutMs)
	});
}

async function fetchDriveFile(id: string): Promise<{ bytes: Uint8Array; filename: string | null; contentType: string } | null> {
	const baseUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
	try {
		let res = await fetchWithTimeout(baseUrl);
		let contentType = res.headers.get('content-type') || '';
		let disposition = res.headers.get('content-disposition') || '';
		let bytes = new Uint8Array(await res.arrayBuffer());
		if (contentType.includes('text/html') && bytes.length < 200_000) {
			const html = Buffer.from(bytes).toString('utf8');
			const confirm = html.match(/name="confirm"\s+value="([^"]+)"/) || html.match(/confirm=([a-zA-Z0-9_-]+)/);
			if (confirm) {
				res = await fetchWithTimeout(`${baseUrl}&confirm=${encodeURIComponent(confirm[1])}`);
				contentType = res.headers.get('content-type') || '';
				disposition = res.headers.get('content-disposition') || '';
				bytes = new Uint8Array(await res.arrayBuffer());
			}
		}
		if (!res.ok || !bytes.length || (contentType.includes('text/html') && bytes.length < 200_000)) return null;
		let filename: string | null = null;
		const m = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
		if (m) {
			const raw = m[1].replace(/"/g, '').trim();
			try {
				filename = decodeURIComponent(raw);
			} catch {
				filename = raw;
			}
		}
		return { bytes, filename, contentType };
	} catch {
		return null;
	}
}

async function listDriveFolder(
	folderId: string,
	depth: number,
	seen: Set<string>,
	sourcePrefix: string,
	collector: Collector
): Promise<void> {
	if (depth < 0 || seen.has(folderId)) return;
	seen.add(folderId);
	let html = '';
	try {
		const res = await fetchWithTimeout(`https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}?usp=drive_link`);
		if (!res.ok) return;
		html = await res.text();
	} catch {
		return;
	}
	const m = html.match(/window\['_DRIVE_ivd'\]\s*=\s*'((?:[^'\\]|\\.)*)'/s);
	if (!m) return;
	const data = decodeDriveIvd(m[1]);
	if (!Array.isArray(data) || !Array.isArray(data[0])) return;
	for (const item of data[0] as unknown[]) {
		if (!Array.isArray(item)) continue;
		const id = item[0];
		const name = item[2];
		const mime = item[3];
		if (typeof id !== 'string' || typeof name !== 'string' || typeof mime !== 'string') continue;
		if (mime === 'application/vnd.google-apps.folder') {
			await listDriveFolder(id, depth - 1, seen, `${sourcePrefix}/${name}`, collector);
			continue;
		}
		if (mime.startsWith('application/vnd.google-apps.')) continue;
		const safeName = sanitizeAssetName(name);
		if (!safeName) continue;
		if (!isAllowedAssetName(safeName) && !mime.startsWith('image/') && !mime.startsWith('audio/') && !mime.startsWith('font/')) {
			continue;
		}
		const nameClaim = claimName(safeName, collector);
		if (!nameClaim) continue;
		collector.manifest.push({
			name: nameClaim,
			url: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`,
			contentType: mime !== 'application/octet-stream' ? mime : contentTypeForExt(extOf(nameClaim)),
			source: `${sourcePrefix}/${name}`
		});
	}
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
	const results: R[] = new Array(items.length);
	let next = 0;
	async function worker() {
		for (;;) {
			const idx = next++;
			if (idx >= items.length) return;
			results[idx] = await fn(items[idx]);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
	return results;
}

type LessonRef = { id: number };

async function getCourseLessons(): Promise<LessonRef[]> {
	const course = (await serviceGet(`/courses/${COURSE_ID}`)) as Record<string, unknown>;
	const out: LessonRef[] = [];
	const modules = Array.isArray(course.modules) ? course.modules : [];
	for (const mod of modules) {
		const m = (mod && typeof mod === 'object' ? mod : {}) as Record<string, unknown>;
		const lessons = Array.isArray(m.lessons) ? m.lessons : [];
		for (const lesson of lessons) {
			const l = (lesson && typeof lesson === 'object' ? lesson : {}) as Record<string, unknown>;
			const id = Number(l.id);
			if (Number.isFinite(id) && id > 0) out.push({ id });
		}
	}
	return out;
}

async function syncMaterials(collector: Collector): Promise<void> {
	const lessons = await getCourseLessons();
	const metas = await mapLimit(lessons, 6, async (lesson) => {
		try {
			return (await serviceGet(`/lessons/${lesson.id}`)) as Record<string, unknown>;
		} catch {
			return null;
		}
	});
	const links = new Map<string, { name: string; lessonId: number }>();
	for (let i = 0; i < lessons.length; i++) {
		const raw = metas[i];
		if (!raw) continue;
		const materials = Array.isArray(raw.lessonMaterials) ? raw.lessonMaterials : [];
		for (const item of materials) {
			const m = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
			const link = typeof m.link === 'string' ? m.link.trim() : '';
			if (!link) continue;
			const name = typeof m.name === 'string' ? m.name : 'матеріал';
			if (!links.has(link)) links.set(link, { name, lessonId: lessons[i].id });
		}
	}
	const seenFolders = new Set<string>();
	const folderLinks: Array<{ id: string; prefix: string }> = [];
	const fileJobs: Array<{ id: string; name: string; source: string }> = [];
	for (const [link, info] of links) {
		if (isDriveDocLink(link)) {
			continue;
		}
		const drive = parseDriveLink(link);
		if (!drive) continue;
		const prefix = `lesson:${info.lessonId}/${info.name}`;
		if (drive.kind === 'folder') {
			folderLinks.push({ id: drive.id, prefix });
		} else if (materialLooksLikeAssets(info.name)) {
			fileJobs.push({ id: drive.id, name: info.name, source: prefix });
		}
	}
	await mapLimit(folderLinks, 4, async (folder) => {
		await listDriveFolder(folder.id, 2, seenFolders, folder.prefix, collector);
	});
	await mapLimit(fileJobs, 4, async (job) => {
		const file = await fetchDriveFile(job.id);
		if (!file) return;
		const hint = file.filename || sanitizeAssetName(job.name) || `drive-${job.id}`;
		if (processZip(collector, hint, file.bytes, job.source)) return;
		if (isAllowedAssetName(hint) || file.contentType.startsWith('image/') || file.contentType.startsWith('audio/') || file.contentType.startsWith('font/')) {
			addDbAsset(collector, hint, file.bytes, file.contentType, job.source);
		}
	});
}

function collectMediaIds(value: unknown, out: Set<number>): void {
	if (Array.isArray(value)) {
		for (const item of value) collectMediaIds(item, out);
		return;
	}
	if (value && typeof value === 'object') {
		const obj = value as Record<string, unknown>;
		const md = obj.mediaDto;
		if (md && typeof md === 'object') {
			const id = Number((md as Record<string, unknown>).id);
			if (Number.isFinite(id) && id > 0) out.add(id);
		}
		for (const v of Object.values(obj)) collectMediaIds(v, out);
	}
}

async function getTaskMediaList(collector: Collector): Promise<Array<{ id: number; ext: string; contentType: string }>> {
	const cached = await getClientMeta(TASK_MEDIA_KEY);
	if (cached && Date.now() - cached.updatedAt < TASK_MEDIA_TTL_MS) {
		try {
			const parsed = JSON.parse(cached.value) as Array<{ id: number; ext: string; contentType: string }>;
			if (Array.isArray(parsed)) return parsed;
		} catch {
			/* rebuild */
		}
	}
	const lessons = await getCourseLessons();
	const lessonMetas = await mapLimit(lessons, 6, async (lesson) => {
		try {
			return (await serviceGet(`/lessons/${lesson.id}`)) as Record<string, unknown>;
		} catch {
			return null;
		}
	});
	const taskIds: number[] = [];
	for (const raw of lessonMetas) {
		if (!raw) continue;
		const units = Array.isArray(raw.units) ? raw.units : [];
		for (const u of units) {
			const unit = (u && typeof u === 'object' ? u : {}) as Record<string, unknown>;
			const tasks = Array.isArray(unit.tasks) ? unit.tasks : [];
			for (const t of tasks) {
				const task = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
				const id = Number(task.id);
				if (Number.isFinite(id) && id > 0) taskIds.push(id);
			}
		}
	}
	const mediaIds = new Set<number>();
	await mapLimit(taskIds, 8, async (taskId) => {
		try {
			const raw = (await serviceGet(`/tasks/${taskId}`)) as Record<string, unknown>;
			let content: unknown = raw.content;
			if (typeof content === 'string') {
				try {
					content = JSON.parse(content);
				} catch {
					content = null;
				}
			}
			if (content) collectMediaIds(content, mediaIds);
		} catch {
			/* ignore */
		}
	});
	const metas = await mapLimit([...mediaIds], 8, async (id) => {
		try {
			const meta = (await serviceGet(`/media/${id}`)) as Record<string, unknown>;
			let ext = String(meta.extension ?? '').toLowerCase().replace(/^\./, '');
			if (!ext) ext = 'png';
			if (ext === 'jpeg') ext = 'jpg';
			return { id, ext, contentType: contentTypeForExt(ext) };
		} catch {
			return null;
		}
	});
	const list = metas.filter((x): x is { id: number; ext: string; contentType: string } => Boolean(x));
	await setClientMeta(TASK_MEDIA_KEY, JSON.stringify(list));
	return list;
}

async function buildManifest(collector: Collector): Promise<ManifestFile> {
	// 1. Material assets extracted into DB (zip/images)
	const existingDb = await listClientAssets();
	for (const rec of existingDb) {
		if (rec.name.startsWith('media-')) continue;
		if (!collector.usedNames.has(rec.name)) {
			collector.usedNames.add(rec.name);
			collector.manifest.push({
				name: rec.name,
				url: `/api/client/assets/file/${encodeURIComponent(rec.name)}`,
				sha256: rec.sha256,
				contentType: rec.contentType,
				source: 'cache'
			});
		}
	}
	await syncMaterials(collector);
	if (collector.assets.size) {
		await saveClientAssets([...collector.assets.values()]);
	}
	// 2. Task media (proxied from platform via our API)
	const mediaList = await getTaskMediaList(collector);
	for (const item of mediaList) {
		const name = `media-${item.id}.${item.ext}`;
		if (collector.usedNames.has(name) || STATIC_NAMES.has(name)) continue;
		collector.usedNames.add(name);
		collector.manifest.push({
			name,
			url: `/api/client/assets/media/${item.id}`,
			contentType: item.contentType,
			source: `media:${item.id}`
		});
	}
	return {
		generatedAt: Date.now(),
		assets: collector.manifest,
		warnings: collector.warnings.slice(0, 30)
	};
}

let syncPromise: Promise<ManifestFile> | null = null;

async function refreshManifest(force: boolean): Promise<ManifestFile> {
	const cached = await getClientMeta(MANIFEST_KEY);
	if (!force && cached && Date.now() - cached.updatedAt < MANIFEST_TTL_MS) {
		try {
			const parsed = JSON.parse(cached.value) as ManifestFile;
			if (parsed && Array.isArray(parsed.assets)) return parsed;
		} catch {
			/* rebuild */
		}
	}
	const collector: Collector = {
		assets: new Map(),
		manifest: [],
		usedNames: new Set<string>(),
		warnings: [],
		totalBytes: 0
	};
	const manifest = await buildManifest(collector);
	await setClientMeta(MANIFEST_KEY, JSON.stringify(manifest));
	if (manifest.warnings.length) console.warn('[platform-assets]', manifest.warnings.join(' | '));
	return manifest;
}

export async function getPlatformAssets(force = false): Promise<{
	assets: ManifestAsset[];
	updatedAt: number | null;
	warnings: string[];
}> {
	let manifest: ManifestFile;
	if (force) {
		manifest = await refreshManifest(true);
	} else if (!syncPromise) {
		syncPromise = refreshManifest(false).finally(() => {
			syncPromise = null;
		});
		manifest = await syncPromise;
	} else {
		manifest = await syncPromise;
	}
	return {
		assets: manifest.assets,
		updatedAt: manifest.generatedAt || null,
		warnings: manifest.warnings || []
	};
}
