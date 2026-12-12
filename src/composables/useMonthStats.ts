import { GoalStatusEnum } from "@/core/enums/goalStatusEnum";
import type { ISession } from "@/core/interfaces/entities/ISession";
import type { ITask } from "@/core/interfaces/entities/ITask";
import { DateTime } from "luxon";

/** The few goal fields the month cards read. Your monthly goal objects already have them. */
export interface IMonthGoal {
	id?: number;
	title: string;
	totalPoints: number;
	activity: string;
	status: GoalStatusEnum;
}


export interface IMonthDay {
	date: DateTime;
	iso: string;
	inMonth: boolean;
	isToday: boolean;
	isFuture: boolean;
	sessions: ISession[];
	/** Tasks done in this day's sessions. */
	tasks: ITask[];
	hours: number;
	/** Goals that had at least one task done this day. */
	goalIds: number[];
	activityHours: Record<string, number>;
}

/** Same rule as WeekSummaryCard: whole hours, and an end time of 00:00 counts as 24. */
export function sessionHours(session: ISession): number {
	const endHour = session.endTime.hour ? session.endTime.hour : 24;
	return endHour - session.startTime.hour;
}

/**
 * Builds the calendar grid: whole weeks, Sunday first (same week rule as the week view).
 * `sessions[i]` must be the sessions of day i + 1 of the month, like `sessions[i]` is day i of the week.
 * A task counts for the day of the session it was done in (`task.session`).
 */
export function buildMonthDays(startOfMonth: DateTime, sessions: ISession[][], tasks: ITask[], today: DateTime = DateTime.now()): IMonthDay[] {
	const month = startOfMonth.setLocale("en-US").startOf("month");
	const gridStart = month.startOf("week", { useLocaleWeeks: true });
	const leading = Math.round(month.diff(gridStart, "days").days);
	const weeks = Math.ceil((leading + month.endOf("month").day) / 7);

	const dayOfSession = new Map<number, number>();
	sessions.forEach((daySessions, index) =>
		daySessions.forEach((s) => {
			if (s.id !== undefined) dayOfSession.set(s.id, index);
		}),
	);
	const tasksByDay: ITask[][] = sessions.map(() => []);
	tasks.forEach((t) => {
		if (t.session == null) return;
		const index = dayOfSession.get(t.session);
		if (index !== undefined) tasksByDay[index].push(t);
	});

	const todayStart = today.startOf("day");
	return Array.from({ length: weeks * 7 }, (_, i) => {
		const date = gridStart.plus({ days: i });
		const inMonth = date.hasSame(month, "month");
		const index = date.day - 1;
		const daySessions = inMonth ? (sessions[index] ?? []) : [];
		const dayTasks = inMonth ? (tasksByDay[index] ?? []) : [];
		const activityHours = daySessions.reduce<Record<string, number>>((hours, session) => {
			hours[session.activity] = (hours[session.activity] ?? 0) + sessionHours(session);
			return hours;
		}, {});
		return {
			date,
			iso: date.toISODate() ?? "",
			inMonth,
			isToday: date.hasSame(todayStart, "day"),
			isFuture: date.startOf("day").toMillis() > todayStart.toMillis(),
			sessions: daySessions,
			tasks: dayTasks,
			hours: daySessions.reduce((sum, s) => sum + sessionHours(s), 0),
			goalIds: [...new Set(dayTasks.flatMap((t) => (t.goal ? [t.goal] : [])))],
			activityHours,
		};
	});
}

/** How many days of the month count so far: all of a past month, none of a future one, up to today for the current one. */
export function elapsedDays(startOfMonth: DateTime, today: DateTime = DateTime.now()): number {
	const month = startOfMonth.startOf("month");
	if (today.toMillis() < month.toMillis()) return 0;
	if (today.toMillis() > month.endOf("month").toMillis()) return month.endOf("month").day;
	return today.day;
}

/** Days worked and the longest run of consecutive days, from one boolean per day of the month. */
export function streakStats(worked: boolean[]) {
	let daysWorked = 0;
	let bestStreak = 0;
	let run = 0;
	for (const w of worked) {
		if (w) {
			daysWorked++;
			run++;
			bestStreak = Math.max(bestStreak, run);
		} else {
			run = 0;
		}
	}
	return { daysWorked, bestStreak };
}

export default function useMonthStats() {
	return {
		buildMonthDays,
		elapsedDays,
		sessionHours,
		streakStats,
	};
}