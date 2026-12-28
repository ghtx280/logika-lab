import type { RequestHandler } from './$types';

export const config = { maxDuration: 60 };
import { errorJson, json } from '#lib/server/http';
import { requireSession } from '#lib/server/auth';
import { fetchStudentProgress } from '#lib/server/logika';
import { listTaskStates } from '#lib/server/db';
import { mergeStatuses } from '#lib/server/progress';

export const GET: RequestHandler = async ({ url, request, cookies }) => {
	const session = await requireSession(request, cookies);
	if (!session) return errorJson('Потрібен вхід', 401);
	const courseId = Number(url.searchParams.get('courseId'));
	if (!Number.isFinite(courseId) || courseId <= 0) return errorJson('Некоректний courseId', 400);
	const localStates = await listTaskStates(session.studentId, courseId);
	const localStatuses: Record<string, string | null> = {};
	for (const state of localStates) localStatuses[String(state.taskId)] = state.status;
	let platform: Record<string, string> = {};
	let warning: string | undefined;
	try {
		platform = await fetchStudentProgress(session.studentId, courseId);
	} catch (error) {
		warning = error instanceof Error ? error.message : 'platform progress unavailable';
	}
	return json({ tasks: mergeStatuses(platform, localStatuses), warning });
};
