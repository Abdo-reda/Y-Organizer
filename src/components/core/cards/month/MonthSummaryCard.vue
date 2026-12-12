<script setup lang="ts">
import { Card, CardContent } from "@/components/ui/card";
import { LifeCategoryColorMapper, LifeCategoryEnum, LifeCategoryIconMapper } from "@/core/enums/lifeCategoryEnum";
import { GoalStatusEnum } from "@/core/enums/goalStatusEnum";
import type { ISession } from "@/core/interfaces/entities/ISession";
import type { ITask } from "@/core/interfaces/entities/ITask";
import useActivity from "@/store/useActivity";
import { CheckCheckIcon, CircleDotIcon, FlameIcon, TimerIcon } from "lucide-vue-next";
import { DateTime, type DateTime as DateTimeType } from "luxon";
import { computed } from "vue";
import MonthDayStrip from "./MonthDayStrip.vue";
import useMonthStats, { type IMonthGoal } from "@/composables/useMonthStats";

interface IMonthSummaryCardProps {
	startOfMonth: DateTimeType;
	sessions: ISession[][];
	tasks: ITask[];
	goals: IMonthGoal[];
}

const props = defineProps<IMonthSummaryCardProps>();

const { activities } = useActivity();
const { buildMonthDays, elapsedDays, sessionHours, streakStats } = useMonthStats();

const monthDays = computed(() => buildMonthDays(props.startOfMonth, props.sessions, props.tasks).filter((d) => d.inMonth));
const isCurrentMonth = computed(() => props.startOfMonth.hasSame(DateTime.now(), "month"));
const daysInMonth = computed(() => monthDays.value.length);
const elapsed = computed(() => elapsedDays(props.startOfMonth));

// Points, same rules as the week card: only tasks linked to a goal earn points.
const pointsByGoal = computed(() =>
	props.tasks.reduce<Record<number, number>>((prev, t) => {
		if (t.goal) prev[t.goal] = (prev[t.goal] ?? 0) + t.points;
		return prev;
	}, {}),
);
const totalPoints = computed(() => Object.values(pointsByGoal.value).reduce((prev, p) => prev + p, 0));
const goalsWithPoints = computed(() => Object.keys(pointsByGoal.value).length);
const goalPointsEarned = computed(() => props.goals.reduce((prev, g) => prev + (g.id ? (pointsByGoal.value[g.id] ?? 0) : 0), 0));
const goalPointsTotal = computed(() => visibleGoals.value.reduce((prev, g) => prev + g.totalPoints, 0));
const goalProgress = computed(() => (goalPointsTotal.value ? Math.round((goalPointsEarned.value * 100) / goalPointsTotal.value) : 0));

// Consistency: a day counts when at least one task linked to a goal was done in it.
const goalDays = computed(() => streakStats(monthDays.value.map((d) => d.goalIds.length > 0)));
const visibleGoals = computed(() =>
	props.goals.filter((goal) => {
		const earned = goal.id ? (pointsByGoal.value[goal.id] ?? 0) : 0;
		return earned > 0 || (isCurrentMonth.value && goal.status === GoalStatusEnum.ACTIVE);
	}),
);
const goalRows = computed(() =>
	visibleGoals.value.map((goal) => {
		const cells = monthDays.value.map((d) => ({ on: !!goal.id && d.goalIds.includes(goal.id), future: d.isFuture }));
		const earned = goal.id ? (pointsByGoal.value[goal.id] ?? 0) : 0;
		return {
			goal,
			earned,
			progress: goal.totalPoints ? Math.min(100, Math.round((earned * 100) / goal.totalPoints)) : 0,
			cells,
			...streakStats(cells.map((c) => c.on)),
		};
	}),
);


const sessionsData = computed(() => {
	let tracked = 0;
	const activitiesTime: Record<string, number> = {};
	props.sessions.forEach((daySessions) => {
		daySessions.forEach((s) => {
			const trackedTime = sessionHours(s);
			activitiesTime[s.activity] = (activitiesTime[s.activity] ?? 0) + trackedTime;
			tracked += trackedTime;
		});
	});
	return { tracked, activitiesTime };
});

const topActivities = computed(() =>
	Object.entries(sessionsData.value.activitiesTime)
		.sort((aKP, bKP) => bKP[1] - aKP[1])
		.slice(0, 3),
);

const topCategories = computed(() => {
	const categoriesTime: Record<string, number> = {};
	Object.entries(sessionsData.value.activitiesTime).forEach(([name, time]) => {
		const activity = activities.find((a) => a.name === name);
		activity?.categories.forEach((c) => {
			categoriesTime[c] = (categoriesTime[c] ?? 0) + time;
		});
	});
	return Object.entries(categoriesTime)
		.sort((aKP, bKP) => bKP[1] - aKP[1])
		.slice(0, 3);
});

const totalCategories = computed(() => topCategories.value.reduce((prev, cKP) => prev + cKP[1], 0));

const goalColor = (goal: IMonthGoal) => activities.find((a) => a.name === goal.activity)?.color;
</script>

<template>
	<Card class="gap-0 !overflow-hidden py-4 w-full">
		<CardContent class="scroll-hidden flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2">
			<div class="flex items-center justify-between">
				<h2 class="text-2xl font-semibold">
					Summary 
				</h2>
				<span class="text-sm text-muted-foreground">{{ startOfMonth.toFormat("LLLL yyyy") }}</span>
			</div>

			<div class="rounded-md bg-primary/10 p-3 flex items-center justify-center gap-2">
				<p v-if="!elapsed" class="text-center text-sm text-muted-foreground">This month has not started yet</p>
				<p v-else class="text-center text-sm text-muted-foreground">
					You worked toward your goals on <span class="font-semibold text-primary">{{ goalDays.daysWorked }} of {{ daysInMonth }}</span> days
				</p>
				<FlameIcon class="size-3 inline text-primary" />
			</div>

			<div class="grid grid-cols-2 grid-rows-2 gap-2">
				<div class="rounded-lg border hover:ring ring-blue-600 dark:ring-blue-400 duration-300 transition-shadow bg-gradient-to-br from-foreground/5 to-foreground/10 p-4">
					<div class="text-3xl flex gap-0.5 font-bold text-blue-600 dark:text-blue-400">{{ sessionsData.tracked }}<TimerIcon class="stroke-3" /></div>
					<div class="text-sm text-blue-900/70 dark:text-blue-100/70">hours tracked</div>
					<div class="mt-1 text-xs text-muted-foreground">of {{ daysInMonth * 24 }} total</div>
				</div>

				<div class="rounded-lg border hover:ring ring-green-600 dark:ring-green-400 duration-300 transition-shadow bg-gradient-to-br from-foreground/5 to-foreground/10 p-4">
					<div class="text-3xl flex gap-0.5 font-bold text-green-600 dark:text-green-400">{{ tasks.length }} <CheckCheckIcon class="stroke-3" /></div>
					<div class="text-sm text-green-900/70 dark:text-green-100/70">tasks done</div>
					<div class="mt-1 text-xs text-muted-foreground"> nice! </div>
				</div>

				<div class="rounded-lg border hover:ring ring-purple-600 dark:ring-purple-400 duration-300 transition-shadow bg-gradient-to-br from-foreground/5 to-foreground/10 p-4">
					<div class="text-3xl font-bold text-purple-600 dark:text-purple-400">{{ totalPoints }}+</div>
					<div class="text-sm text-purple-900/70 dark:text-purple-100/70">points earned</div>
					<div class="mt-1 text-xs text-muted-foreground">across {{ goalsWithPoints }} goals</div>
				</div>

				<div class="rounded-lg border hover:ring ring-orange-600 dark:ring-orange-400 duration-300 transition-shadow bg-gradient-to-br from-foreground/5 to-foreground/10 p-4">
					<div class="text-3xl font-bold text-orange-600 dark:text-orange-400">{{ goalProgress }}%</div>
					<div class="text-sm text-orange-900/70 dark:text-orange-100/70">goal progress</div>
					<div class="mt-1 text-xs text-muted-foreground">keep at it!</div>
				</div>
			</div>

			<div v-if="goalRows.length" class="flex flex-col gap-3">
				<div class="flex items-baseline justify-between">
					<h3 class="text-sm font-medium text-muted-foreground">Goals</h3>
				</div>
				<div
					v-for="row in goalRows"
					:key="row.goal.id ?? row.goal.title"
					class="rounded-lg border p-2 flex flex-col gap-2 transition-shadow hover:ring ring-hover duration-300"
					:style="{ '--color-hover': goalColor(row.goal) }"
				>
					<div class="flex items-center justify-between">
						<div class="flex-1">
							<div class="flex items-center gap-1.5">
								<CircleDotIcon class="size-4 text-hover stroke-3" />
								<span class="text-sm font-medium">{{ row.goal.title }}</span>
							</div>
						</div>
						<p class="text-xs text-muted-foreground">
							<span class="font-bold text-hover"> {{ row.earned }} </span> of {{ row.goal.totalPoints }} pts
						</p>
					</div>
					<div class="h-2 overflow-hidden rounded-full bg-muted">
						<div class="h-full rounded-full bg-hover" :style="{ width: `${row.progress}%` }"></div>
					</div>
					<MonthDayStrip :cells="row.cells" />
					<!-- <p class="text-xs text-muted-foreground">
						<span class="font-bold text-hover">{{ row.daysWorked }}</span> days worked
					</p> -->
					<!-- best streak {{ row.bestStreak }} -->
				</div>
			</div>

			<div v-if="topActivities.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Activities</h3>
				<div
					v-for="activity in topActivities"
					:key="activity[0]"
					class="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 transition-shadow hover:ring ring-hover duration-300"
					:style="{
						'--color-hover': activities.find((a) => a.name === activity[0])?.color,
					}"
				>
					<div class="flex items-center gap-2">
						<div class="h-2 w-2 rounded-full bg-hover"></div>
						<span class="text-sm font-medium">{{ activity[0] }}</span>
					</div>
					<span class="text-sm font-semibold text-muted-foreground">{{ activity[1] }}h</span>
				</div>
			</div>

			<div v-if="topCategories.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Categories</h3>
				<div
					v-for="category in topCategories"
					:key="category[0]"
					class="flex items-center gap-3 hover:bg-hover/5 transition-colors rounded-lg p-2"
					:style="{
						'--color-hover': LifeCategoryColorMapper[category[0] as LifeCategoryEnum],
					}"
				>
					<div class="flex size-8 items-center justify-center rounded-full bg-hover/10">
						<component :is="LifeCategoryIconMapper[category[0] as LifeCategoryEnum]" class="size-4 text-hover" />
					</div>
					<div class="flex-1">
						<div class="flex items-baseline justify-between">
							<span class="text-sm font-medium">{{ category[0] }}</span>
							<span class="text-sm font-semibold"> {{ category[1] }}h</span>
						</div>
						<div class="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
							<div class="h-full rounded-full bg-hover" :style="{ width: `${Math.round((category[1] * 100) / totalCategories)}%` }"></div>
						</div>
					</div>
				</div>
			</div>

		</CardContent>
	</Card>
</template>

