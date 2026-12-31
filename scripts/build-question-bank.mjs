#!/usr/bin/env node
// Збирає єдиний банк простих запитань для щоденних завдань рослинки:
// 1) авторські питання з catchup/src/lib/content (single/multiple/tf/order/match/fill);
// 2) прості завдання з експортів контенту платформи (CHOICE/MATCH/DND/SEQUENCE).
// Відповіді лишаються тільки на сервері (в JSON для валідації).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CATCHUP = process.env.CATCHUP_DIR || resolve(ROOT, '..', 'catchup');
const OFFLINE = process.env.OFFLINE_PLATFORM_DIR || resolve(ROOT, '..', 'offline-platform');
const OUT = process.env.QUESTION_BANK_OUT || resolve(ROOT, 'src', 'lib', 'server', 'simple-question-bank.json');

function cleanText(s) {
	return String(s ?? '')
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&quot;/g, '"')
		.replace(/&#x27;|&#39;|&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();
}

function shortId(prefix, i) {
	return prefix + i;
}

async function loadCatchupLesson(file) {
	const source = readFileSync(file, 'utf8');
	const out = ts.transpileModule(source, {
		compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
	}).outputText;
	const mod = await import('data:text/javascript;base64,' + Buffer.from(out).toString('base64'));
	return Object.values(mod).find((v) => v && typeof v === 'object' && v.id && Array.isArray(v.units));
}

async function extractCatchup() {
	const out = [];
	const files = ['m6u1.ts', 'm6u2.ts', 'm6u3.ts', 'm6u4.ts'];
	for (const file of files) {
		const lesson = await loadCatchupLesson(resolve(CATCHUP, 'src/lib/content', file));
		if (!lesson) continue;
		let seq = 0;
		const pushQuestion = (q, taskId, blockId) => {
			if (!q || typeof q !== 'object') return;
			const id = 'ca-' + lesson.id + '-' + taskId + '-' + (blockId || 'q') + '-' + seq++;
			const prompt = cleanText(q.prompt || q.explain || '');
			if (!prompt) return;
			if (q.kind === 'single' || q.kind === 'multiple') {
				if (!Array.isArray(q.options) || q.options.length < 2) return;
				const options = q.options.map((p) => cleanText(Array.isArray(p) ? p[0] : p));
				if (options.some((o) => !o)) return;
				const correct = q.kind === 'single' ? [Number(q.correct)] : (q.correct || []).map(Number);
				if (!correct.length || correct.some((i) => !Number.isInteger(i) || i < 0 || i >= options.length)) return;
				if (options.some((o) => o.length > 260) || prompt.length > 500) return;
				out.push({
					id,
					kind: correct.length > 1 ? 'choice-multi' : 'choice',
					courseId: 0,
					courseName: 'Python Start',
					lesson: lesson.title || lesson.id,
					prompt,
					options,
					correct
				});
			} else if (q.kind === 'tf') {
				out.push({
					id,
					kind: 'choice',
					courseId: 0,
					courseName: 'Python Start',
					lesson: lesson.title || lesson.id,
					prompt,
					options: ['Так', 'Ні'],
					correct: [q.answer ? 0 : 1]
				});
			} else if (q.kind === 'order') {
				const items = (q.items || []).map(cleanText).filter(Boolean);
				if (items.length < 3 || items.some((t) => t.length > 220)) return;
				out.push({
					id,
					kind: 'sequence',
					courseId: 0,
					courseName: 'Python Start',
					lesson: lesson.title || lesson.id,
					prompt,
					items
				});
			} else if (q.kind === 'match') {
				const pairs = (q.pairs || [])
					.map((p) => [cleanText(p?.left), cleanText(p?.right)])
					.filter(([l, r]) => l && r);
				if (pairs.length < 2 || pairs.some(([l, r]) => l.length > 160 || r.length > 160)) return;
				out.push({
					id,
					kind: 'match',
					courseId: 0,
					courseName: 'Python Start',
					lesson: lesson.title || lesson.id,
					prompt,
					pairs
				});
			} else if (q.kind === 'fill') {
				const accept = (q.accept || []).map((a) => String(a).trim()).filter(Boolean);
				if (!accept.length) return;
				const before = String(q.before || '');
				const after = String(q.after || '');
				if (before.length > 300 || after.length > 300) return;
				out.push({
					id,
					kind: 'fill',
					courseId: 0,
					courseName: 'Python Start',
					lesson: lesson.title || lesson.id,
					prompt,
					before,
					after,
					accept
				});
			}
		};
		for (const unit of lesson.units || []) {
			for (const task of unit.tasks || []) {
				for (const block of task.blocks || []) {
					for (const q of block.questions || []) pushQuestion(q, task.id, block.id);
				}
				for (const q of task.copyGate || []) pushQuestion(q, task.id, 'gate');
				for (const q of task.quiz || []) pushQuestion(q, task.id, 'quiz');
			}
		}
	}
	return out;
}

function sideText(raw) {
	if (!raw || typeof raw !== 'object') return '';
	const value = raw.value && typeof raw.value === 'object' ? raw.value : {};
	const media = value.mediaDto && typeof value.mediaDto === 'object' ? value.mediaDto : null;
	if (raw.type === 'image' || (media && media.id)) return '';
	if (typeof value.text !== 'string') return '';
	return cleanText(value.text);
}

function extractPlatformCourse(file, key) {
	const j = JSON.parse(readFileSync(file, 'utf8'));
	const out = [];
	for (const lesson of j.lessons || []) {
		for (const unit of lesson.units || []) {
			for (const task of unit.tasks || []) {
				if (!task || !task.mechanicType) continue;
				const mt = task.mechanicType;
				const baseId = key + '-' + task.id;
				const taskPrompt = cleanText(task.title || task.name || task.description || '');
				if (mt === 'CHOICE') {
					(task.questionList || []).forEach((q, qi) => {
						const answers = Array.isArray(q.answerList) ? q.answerList : [];
						if (!answers.length) return;
						if (answers.some((a) => (a.mediaDto && a.mediaDto.id) || a.media)) return;
						const options = answers.map((a) => cleanText(a.text));
						if (options.some((o) => !o) || options.length < 2 || options.length > 6) return;
						const correct = answers.map((a, i) => (a.isCorrect ? i : -1)).filter((i) => i >= 0);
						if (!correct.length) return;
						const parts = [...new Set([taskPrompt, cleanText(q.question), cleanText(q.title)].filter(Boolean))];
						const prompt = parts.join(' — ').slice(0, 600);
						if (!prompt || options.some((o) => o.length > 300)) return;
						out.push({
							id: baseId + '-q' + qi,
							kind: correct.length > 1 ? 'choice-multi' : 'choice',
							courseId: Number(j.courseId) || 0,
							courseName: j.courseName || '',
							lesson: lesson.name || '',
							prompt,
							options,
							correct
						});
					});
				} else if (mt === 'MATCH' || mt === 'DND') {
					const extra = task.contentExtra || {};
					const list = mt === 'MATCH' ? extra.matchGroupList : extra.dndGroupList;
					if (!Array.isArray(list) || list.length < 2) continue;
					const pairs = [];
					let ok = true;
					for (const entry of list) {
						if (!entry || typeof entry !== 'object') {
							ok = false;
							break;
						}
						const left = sideText(mt === 'MATCH' ? entry.firstPart : entry.draggableItem);
						const right = sideText(mt === 'MATCH' ? entry.secondPart : entry.droppableItem);
						if (!left || !right) {
							ok = false;
							break;
						}
						pairs.push([left, right]);
					}
					if (!ok || pairs.length < 2 || pairs.length > 6) continue;
					if (pairs.some(([l, r]) => l.length > 180 || r.length > 180)) continue;
					out.push({
						id: baseId,
						kind: 'match',
						courseId: Number(j.courseId) || 0,
						courseName: j.courseName || '',
						lesson: lesson.name || '',
						prompt: (taskPrompt || 'З’єднай пари').slice(0, 240),
						pairs
					});
				} else if (mt === 'SEQUENCE') {
					const extra = task.contentExtra || {};
					const cols = Array.isArray(extra.columns) ? extra.columns : [];
					if (cols.length !== 1 || extra.enableDndBetweenColumns) continue;
					const items = Array.isArray(cols[0].items) ? cols[0].items : [];
					const texts = items.map(sideText);
					if (texts.some((t) => !t) || texts.length < 3 || texts.length > 7) continue;
					if (texts.some((t) => t.length > 200)) continue;
					out.push({
						id: baseId,
						kind: 'sequence',
						courseId: Number(j.courseId) || 0,
						courseName: j.courseName || '',
						lesson: lesson.name || '',
						prompt: (taskPrompt || 'Розташуй у правильному порядку').slice(0, 240),
						items: texts
					});
				}
			}
		}
	}
	return out;
}

const catchup = existsSync(CATCHUP) ? await extractCatchup() : [];
const platform = [];
for (const [key, rel] of [
	['c1508', 'out/content-1508-v3/course.json'],
	['c1516', 'out/content-1516-v1/course.json'],
	['c1542', 'out/content-1542-v1/course.json']
]) {
	const file = resolve(OFFLINE, rel);
	if (existsSync(file)) platform.push(...extractPlatformCourse(file, key));
}
const seen = new Set();
const bank = [];
for (const item of [...catchup, ...platform]) {
	if (!item || !item.id || seen.has(item.id)) continue;
	// груба дедуплікація за змістом
	const sig = item.kind + '|' + item.prompt + '|' + JSON.stringify(item.options || item.items || item.pairs || '');
	if (seen.has('sig:' + sig)) continue;
	seen.add(item.id);
	seen.add('sig:' + sig);
	bank.push(item);
}
writeFileSync(OUT, JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), count: bank.length, items: bank }));
const kinds = bank.reduce((acc, it) => {
	acc[it.kind] = (acc[it.kind] || 0) + 1;
	return acc;
}, {});
console.log(JSON.stringify({ out: OUT, total: bank.length, catchup: catchup.length, platform: platform.length, kinds }));
