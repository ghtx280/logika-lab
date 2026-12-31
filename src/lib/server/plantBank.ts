import bankData from './simple-question-bank.json';
import type { PlantAnswer, PublicPlantQuestion } from '#lib/game/plantTypes';

type BankBase = {
	id: string;
	kind: string;
	courseId: number;
	courseName: string;
	lesson?: string;
	prompt: string;
};

export type BankQuestion =
	| (BankBase & { kind: 'choice'; options: string[]; correct: number[] })
	| (BankBase & { kind: 'choice-multi'; options: string[]; correct: number[] })
	| (BankBase & { kind: 'match'; pairs: Array<[string, string]> })
	| (BankBase & { kind: 'sequence'; items: string[] })
	| (BankBase & { kind: 'fill'; before: string; after: string; accept: string[] });

const bank = bankData as unknown as { version: number; items: BankQuestion[] };
export const PLANT_BANK: BankQuestion[] = bank.items;

export function bankItemById(id: string): BankQuestion | null {
	return PLANT_BANK.find((item) => item.id === id) ?? null;
}

function shuffle<T>(list: T[]): T[] {
	const arr = [...list];
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

export function pickRandomPlantQuestionIds(count: number, exclude?: Set<string>): string[] {
	const pool = PLANT_BANK.filter((item) => !exclude?.has(item.id));
	const shuffled = shuffle(pool);
	return shuffled.slice(0, Math.min(count, shuffled.length)).map((item) => item.id);
}

export function toPublicQuestion(item: BankQuestion): PublicPlantQuestion {
	if (item.kind === 'choice' || item.kind === 'choice-multi') {
		return {
			id: item.id,
			kind: item.kind,
			prompt: item.prompt,
			options: item.options.map((text, i) => ({ id: String(i), text }))
		} as PublicPlantQuestion;
	}
	if (item.kind === 'match') {
		return {
			id: item.id,
			kind: 'match',
			prompt: item.prompt,
			left: item.pairs.map(([text], i) => ({ id: 'l' + i, text })),
			right: shuffle(item.pairs.map(([, text], i) => ({ id: 'r' + i, text })))
		};
	}
	if (item.kind === 'sequence') {
		return {
			id: item.id,
			kind: 'sequence',
			prompt: item.prompt,
			items: shuffle(item.items.map((text, i) => ({ id: 'i' + i, text })))
		};
	}
	return {
		id: item.id,
		kind: 'fill',
		prompt: item.prompt,
		before: item.before,
		after: item.after
	};
}

function normalizeText(value: string): string {
	return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isPlantAnswerCorrect(item: BankQuestion, answer: unknown): boolean {
	if (!answer || typeof answer !== 'object') return false;
	const ans = answer as Record<string, unknown>;
	if (item.kind === 'choice' || item.kind === 'choice-multi') {
		const selected = Array.isArray(ans.selected) ? ans.selected.map(String) : [];
		const correct = item.correct.map(String).sort();
		const chosen = [...new Set(selected)].sort();
		return correct.length > 0 && JSON.stringify(correct) === JSON.stringify(chosen);
	}
	return checkNonChoice(item, ans);
}

function checkNonChoice(item: Exclude<BankQuestion, { kind: 'choice' } | { kind: 'choice-multi' }>, ans: Record<string, unknown>): boolean {
	if (item.kind === 'match') {
		const matches = (ans.matches && typeof ans.matches === 'object' ? ans.matches : {}) as Record<string, unknown>;
		return item.pairs.every((_, i) => String(matches['l' + i]) === 'r' + i);
	}
	if (item.kind === 'sequence') {
		const order = Array.isArray(ans.order) ? ans.order.map(String) : [];
		const correct = item.items.map((_, i) => 'i' + i);
		return JSON.stringify(order) === JSON.stringify(correct);
	}
	const text = typeof ans.text === 'string' ? ans.text : '';
	if (!text) return false;
	const normalized = normalizeText(text);
	return item.kind === 'fill' ? item.accept.some((a) => normalizeText(a) === normalized) : false;
}

export function validatePlantAnswerPayload(value: unknown): PlantAnswer | null {
	if (!value || typeof value !== 'object') return null;
	return value as PlantAnswer;
}
