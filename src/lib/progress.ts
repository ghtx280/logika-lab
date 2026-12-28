export type TaskStatus = 'done' | 'review' | 'failed' | 'in_progress' | 'not_started';

export function progressStorageKey(userId: number, courseId: number): string {
	return `logika-lab-progress-v1:${userId}:${courseId}`;
}

export function loadLocalProgress(userId: number, courseId: number): Record<string, TaskStatus> {
	if (typeof window === 'undefined') return {};
	try {
		const raw = localStorage.getItem(progressStorageKey(userId, courseId));
		if (!raw) return {};
		const parsed = JSON.parse(raw) as Record<string, TaskStatus>;
		return parsed && typeof parsed === 'object' ? parsed : {};
	} catch {
		return {};
	}
}

export function saveLocalTaskStatus(
	userId: number,
	courseId: number,
	taskId: number,
	status: TaskStatus
): void {
	if (typeof window === 'undefined') return;
	const current = loadLocalProgress(userId, courseId);
	current[String(taskId)] = status;
	localStorage.setItem(progressStorageKey(userId, courseId), JSON.stringify(current));
}

export function mergeProgress(
	local: Record<string, TaskStatus>,
	remote: Record<string, string>
): Record<string, TaskStatus> {
	const out: Record<string, TaskStatus> = {};
	for (const [id, status] of Object.entries(remote)) {
		if (status === 'done' || status === 'review' || status === 'failed' || status === 'in_progress') {
			out[id] = status;
		}
	}
	for (const [id, status] of Object.entries(local)) {
		if (status) out[id] = status;
	}
	return out;
}
