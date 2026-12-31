import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dirs = [
	{ title: 'assets/models (предмети каталогу)', dir: join(root, 'assets', 'models') },
	{ title: 'assets/room-models (меблі кімнат з паку Anker\'s Assets)', dir: join(root, 'assets', 'room-models') }
];

let grandTotal = 0;
let grandCount = 0;

for (const group of dirs) {
	let files = [];
	try {
		files = (await readdir(group.dir)).filter((f) => f.endsWith('.glb')).sort();
	} catch {
		continue;
	}
	const rows = [];
	let total = 0;
	for (const file of files) {
		const buf = await readFile(join(group.dir, file));
		const jsonLen = buf.readUInt32LE(12);
		const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
		let tris = 0;
		let verts = 0;
		for (const mesh of json.meshes ?? []) {
			for (const primitive of mesh.primitives ?? []) {
				const posIndex = primitive.attributes?.POSITION;
				const vertexCount = posIndex !== undefined ? json.accessors[posIndex].count : 0;
				if (primitive.indices !== undefined) {
					tris += json.accessors[primitive.indices].count / 3;
				} else {
					tris += vertexCount / 3;
				}
				verts += vertexCount;
			}
		}
		rows.push({ name: file.replace(/\.glb$/i, ''), tris: Math.round(tris), verts, kb: buf.length / 1024 });
		total += tris;
	}
	rows.sort((a, b) => b.tris - a.tris);
	console.log('\n' + group.title + ':');
	for (const row of rows) {
		console.log(
			String(row.tris).padStart(6) +
				' tris  ' +
				String(row.verts).padStart(6) +
				' verts  ' +
				row.kb.toFixed(1).padStart(7) +
				' KB  ' +
				row.name
		);
	}
	console.log('Разом: ' + Math.round(total) + ' трикутників у ' + rows.length + ' моделях');
	grandTotal += total;
	grandCount += rows.length;
}
console.log('\nЗагалом: ' + Math.round(grandTotal) + ' трикутників у ' + grandCount + ' моделях');
