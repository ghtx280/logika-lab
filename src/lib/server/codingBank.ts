import easyTasks from './coding-tasks/easy.json';
import mediumTasks from './coding-tasks/medium.json';
import hardTasks from './coding-tasks/hard.json';
import type { CodingTestCase, DailyCodingTask, TaskDifficulty } from '#lib/game/dailyTypes';

export type CodingTaskRecord = {
	id: string;
	taskId: number;
	difficulty: TaskDifficulty;
	title: string;
	description: string;
	input: string;
	output: string;
	template: string;
	expected: string;
	tests: CodingTestCase[];
};

export const CODING_BANK: CodingTaskRecord[] = [
	...(easyTasks as CodingTaskRecord[]),
	...(mediumTasks as CodingTaskRecord[]),
	...(hardTasks as CodingTaskRecord[])
];

export function codingTaskById(id: string): CodingTaskRecord | null {
	return CODING_BANK.find((item) => item.id === id) ?? null;
}

export function coinsForCodingTask(task: CodingTaskRecord): number {
	if (task.difficulty === 'hard') return 18;
	if (task.difficulty === 'medium') return 12;
	return 8;
}

export function toPublicCodingTask(task: CodingTaskRecord): DailyCodingTask {
	return {
		id: task.id,
		taskId: task.taskId,
		difficulty: task.difficulty,
		title: task.title,
		description: task.description,
		input: task.input,
		output: task.output,
		template: task.template,
		expected: task.expected ?? task.tests[0]?.expected ?? '',
		tests: task.tests,
		coins: coinsForCodingTask(task)
	};
}

function pickRandom<T>(list: T[], count: number): T[] {
	const arr = [...list];
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr.slice(0, Math.min(count, arr.length));
}

/** Щоденний набір: 2 легкі, 2 середні, 1 важке завдання. */
export function pickDailyCodingTaskIds(): string[] {
	const easy = CODING_BANK.filter((t) => t.difficulty === 'easy');
	const medium = CODING_BANK.filter((t) => t.difficulty === 'medium');
	const hard = CODING_BANK.filter((t) => t.difficulty === 'hard');
	return [
		...pickRandom(easy, 2),
		...pickRandom(medium, 2),
		...pickRandom(hard, 1)
	].map((t) => t.id);
}
