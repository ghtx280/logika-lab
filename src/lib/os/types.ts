export type LogiksData = {
	groups: Array<{
		groupId: number;
		groupName: string;
		courseId: number | null;
		courseName: string;
		logiks: number | null;
		error?: string;
	}>;
	total: number;
};
