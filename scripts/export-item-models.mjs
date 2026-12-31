import { mkdir, writeFile, access, copyFile } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { createJiti } from 'jiti';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'models');
const backupDir = join(root, 'assets', 'backups', 'models');

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith('--')));
const requestedIds = args.filter((arg) => !arg.startsWith('--'));
const exportAll = flags.has('--all');
const force = flags.has('--force');

// ----- Мінімальні поліфіли для GLTFExporter (DataTexture-постери) у Node -----
function crc32(buffer) {
	let crc = ~0;
	for (let i = 0; i < buffer.length; i++) {
		crc ^= buffer[i];
		for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
	}
	return ~crc >>> 0;
}

function pngChunk(type, data) {
	const typeBuf = Buffer.from(type, 'ascii');
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length, 0);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
	return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
	const stride = width * 4;
	const raw = Buffer.alloc((stride + 1) * height);
	for (let y = 0; y < height; y++) {
		raw[y * (stride + 1)] = 0;
		Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(width, 0);
	ihdr.writeUInt32BE(height, 4);
	ihdr[8] = 8;
	ihdr[9] = 6;
	ihdr[10] = 0;
	ihdr[11] = 0;
	ihdr[12] = 0;
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		pngChunk('IHDR', ihdr),
		pngChunk('IDAT', deflateSync(raw)),
		pngChunk('IEND', Buffer.alloc(0))
	]);
}

class FakeImageData {
	constructor(data, width, height) {
		this.data = data;
		this.width = width;
		this.height = height;
	}
}

class FakeCanvas {
	constructor() {
		this.width = 1;
		this.height = 1;
		this._pixels = null;
	}
	getContext() {
		return {
			translate() {},
			scale() {},
			drawImage() {},
			putImageData: (image) => {
				this.width = image.width;
				this.height = image.height;
				this._pixels = new Uint8Array(image.data);
			}
		};
	}
	toBlob(callback, mimeType = 'image/png') {
		const width = this.width;
		const height = this.height;
		const pixels = this._pixels ?? new Uint8Array(width * height * 4);
		const png = encodePng(width, height, pixels);
		callback(new Blob([png], { type: mimeType }));
	}
}

class FakeFileReader {
	readAsArrayBuffer(blob) {
		blob.arrayBuffer().then((buffer) => {
			this.result = buffer;
			this.onloadend?.();
		});
	}
	readAsDataURL(blob) {
		blob.arrayBuffer().then((buffer) => {
			this.result = 'data:' + blob.type + ';base64,' + Buffer.from(buffer).toString('base64');
			this.onloadend?.();
		});
	}
}

globalThis.ImageData = FakeImageData;
globalThis.FileReader = FakeFileReader;
globalThis.document = {
	createElement(tag) {
		if (tag === 'canvas') return new FakeCanvas();
		return {};
	}
};

const jiti = createJiti(import.meta.url);
const { ITEM_CATALOG } = await jiti.import('../src/lib/game/items.ts');
const exportable = ITEM_CATALOG.filter((item) => item.placement && item.placement !== 'none');
const exportableIds = exportable.map((item) => item.id);

function printUsage() {
	console.log('Експорт 3D-моделей предметів у GLB (ТІЛЬКИ вибрані моделі, інші файли не чіпаються).');
	console.log('');
	console.log('Використання:');
	console.log('  npm run assets:export -- <itemId> [--force]');
	console.log('      Експортує лише одну/кілька вказаних моделей. Якщо файл уже існує і');
	console.log('      немає --force — пропускає його. З --force робить бекап старого файлу');
	console.log('      в assets/backups/models/ і перезаписує тільки вказаний файл.');
	console.log('  npm run assets:export -- --all --force');
	console.log('      Перегенеровує ВСІ моделі (обережно: з бекапами старих файлів).');
	console.log('      Інші файли в assets/models/ не видаляються.');
	console.log('');
	console.log('Доступні itemId:');
	console.log('  ' + exportableIds.join(', '));
}

if (flags.has('--help') || args.length === 0) {
	printUsage();
	process.exit(args.length === 0 ? 1 : 0);
}

if (exportAll && requestedIds.length > 0) {
	console.error('Не можна поєднувати --all з конкретними itemId.');
	process.exit(1);
}

if (flags.has('--all') && !force) {
	console.error('Масовий експорт перезапише всі існуючі моделі.');
	console.error('Якщо це точно потрібно — додай --force. Для однієї моделі: npm run assets:export -- <itemId>.');
	process.exit(1);
}

const unknown = requestedIds.filter((id) => !exportableIds.includes(id));
if (unknown.length) {
	console.error('Невідомі itemId:', unknown.join(', '));
	console.error('Доступні:', exportableIds.join(', '));
	process.exit(1);
}

const targets = exportAll ? exportable : exportable.filter((item) => requestedIds.includes(item.id));
const { createItemModel } = await jiti.import('../src/lib/game/itemBuilders.ts');

async function fileExists(path) {
	try {
		await access(path);
		return true;
	} catch {
		return false;
	}
}

await mkdir(outDir, { recursive: true });
const exporter = new GLTFExporter();
const stamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
let exported = 0;
let skipped = 0;

for (const item of targets) {
	const outPath = join(outDir, item.id + '.glb');
	const exists = await fileExists(outPath);
	if (exists && !force) {
		console.log('пропущено (вже існує): ' + item.id + ' — додай --force, щоб перезаписати саме цю модель');
		skipped++;
		continue;
	}
	const model = createItemModel(item.id);
	if (!model) {
		console.warn('Пропущено (немає моделі):', item.id);
		continue;
	}
	if (exists) {
		await mkdir(backupDir, { recursive: true });
		const backupPath = join(backupDir, item.id + '-' + stamp + '.glb');
		await copyFile(outPath, backupPath);
		console.log('бекап: ' + relative(root, backupPath));
	}
	model.name = item.id;
	model.updateMatrixWorld(true);
	const result = await exporter.parseAsync(model, {
		binary: true,
		onlyVisible: true,
		trs: true
	});
	const buffer = Buffer.from(result);
	await writeFile(outPath, buffer);
	exported++;
	console.log(item.id.padEnd(20), (buffer.length / 1024).toFixed(1) + ' KB');
}

console.log('Готово: експортовано ' + exported + ', пропущено ' + skipped + '. Інші файли не змінювались.');
