import { StorageServiceKey } from "@/core/constants/injectionKeys";
import type { ISession } from "@/core/interfaces/entities/ISession";
import type { ITask } from "@/core/interfaces/entities/ITask";
import { DateTime } from "luxon";
import { inject, reactive, watch, type Ref } from "vue";

export default function useMonthData(startOfMonth: Ref<DateTime>) {
	const storageService = inject(StorageServiceKey)!;
	const sessions = reactive<ISession[][]>([]);
	const tasks = reactive<ITask[]>([]);
	async function fetchMonthData(month: DateTime) {
		const start = month.startOf("month");
		const end = month.endOf("month");
		const dayCount = end.day;

		tasks.length = 0;
		sessions.length = 0;

		const [monthTasks, monthSessions] = await Promise.all([
			storageService.getTasks(start, end),
			Promise.all(Array.from({ length: dayCount }, (_, index) => storageService.getSessions(start.plus({ day: index })))),
		]);

		Object.assign(tasks, monthTasks);
		sessions.push(...monthSessions);
	}

	watch(startOfMonth, fetchMonthData, { immediate: true });

	return {
		sessions,
		tasks,
	};
}
