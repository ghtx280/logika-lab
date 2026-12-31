export type TaskDifficulty = 'easy' | 'medium' | 'hard';

export type CodingTestCase = {
	data: string;
	expected: string;
};

export type DailyCodingTask = {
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
	coins: number;
};
