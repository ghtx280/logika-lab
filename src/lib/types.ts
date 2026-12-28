export type SessionUser = {
	id: number;
	login: string;
	fullName: string;
	firstName?: string;
	lastName?: string;
};

export type SessionGroup = {
	groupId: number;
	groupName: string;
	courseId: number | null;
	courseName: string;
	groupStatus?: string;
	studentStatus?: string;
};

export type SessionData = {
	user: SessionUser;
	groups: SessionGroup[];
	selectedGroupId?: number | null;
};

export type CourseLessonRef = {
	id: number;
	name: string;
	type?: string | null;
};

export type CourseModule = {
	id: number;
	name: string;
	lessons: CourseLessonRef[];
};

export type CourseSummary = {
	id: number;
	name: string;
	totalLessonsCount?: number;
	modules: CourseModule[];
};

export type TaskResultInfo = {
	resultType?: string;
	resultCheck?: string;
	resultScore?: string;
	codeTemplate?: string;
};

export type TaskQuestionAnswer = {
	id: string;
	text?: string;
	isCorrect?: boolean;
	media?: unknown;
	mediaDto?: { id?: number } | null;
	isFitImage?: boolean;
};

export type TaskQuestion = {
	title?: string;
	question?: string;
	html?: string;
	answerType?: string;
	choiceType?: string | { label?: string; value?: string } | null;
	answerList?: TaskQuestionAnswer[];
};

export type TaskSubtask = {
	id: string;
	title?: string;
	description?: string;
	descriptionHtml?: string;
	isBonus?: boolean;
	media?: unknown;
};

export type ParsedTask = {
	id: number;
	name: string;
	type?: string | null;
	mechanicType: string;
	title?: string;
	description?: string;
	descriptionHtml?: string;
	common?: unknown;
	result?: TaskResultInfo;
	subTaskList?: TaskSubtask[] | null;
	questionList?: TaskQuestion[] | null;
	contentExtra?: Record<string, unknown> | null;
};

export type LessonUnit = {
	id: number;
	name: string;
	tasks: ParsedTask[];
};

export type LessonDetail = {
	id: number;
	name: string;
	units: LessonUnit[];
};

export type ProgressMap = Record<string, string>;

export type StoredTaskState = {
	studentId?: number;
	courseId?: number;
	taskId?: number;
	mechanicType?: string | null;
	answer: unknown;
	status: string | null;
	updatedAt?: number;
};
