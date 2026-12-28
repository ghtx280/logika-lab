export const STATUS_RANK: Record<string, number> = {
	not_started: 0,
	in_progress: 1,
	failed: 2,
	review: 3,
	done: 4
};

export function mergeStatuses(
	platform: Record<string, string>,
	local: Record<string, string | null>
): Record<string, string> {
	const out: Record<string, string> = { ...platform };
	for (const [taskId, status] of Object.entries(local)) {
		if (!status) continue;
		const existing = out[taskId];
		if (!existing || (STATUS_RANK[status] ?? 0) >= (STATUS_RANK[existing] ?? 0)) {
			out[taskId] = status;
		}
	}
	return out;
}
