<script setup lang="ts">
import { Card, CardContent } from "@/components/ui/card";
import { LifeCategoryColorMapper, LifeCategoryEnum, LifeCategoryIconMapper } from "@/core/enums/lifeCategoryEnum";
import type { ISession } from "@/core/interfaces/entities/ISession";
import type { ITask } from "@/core/interfaces/entities/ITask";
import useActivity from "@/store/useActivity";
import useMonthlyGoals from "@/store/useMonthlyGoals";
import { CheckCheckIcon, CircleDotIcon, FlameIcon, TimerIcon } from "lucide-vue-next";
import { type DateTime } from "luxon";
import { computed } from "vue";

interface IWeekSummaryCardProps {
	startOfWeek: DateTime;
	sessions: ISession[][];
	tasks: ITask[];
}

const props = defineProps<IWeekSummaryCardProps>();
const { activities } = useActivity();
const { monthlyGoals } = useMonthlyGoals();

const endOfWeek = computed(() => props.startOfWeek.plus({ day: 6 }));
const tasksPoints = computed(() =>
	props.tasks
		.filter((task) => task.goal)
		.reduce<Record<number, number>>((points, task) => {
			if (task.goal) points[task.goal] = (points[task.goal] ?? 0) + task.points;
			return points;
		}, {}),
);
const totalTasksPoints = computed(() => Object.values(tasksPoints.value).reduce((total, points) => total + points, 0));
const tasksGoals = computed(() => {
	const taskGoalIds = props.tasks.map((task) => task.goal);
	return monthlyGoals.filter((goal) => goal.id && taskGoalIds.includes(goal.id));
});
const goalsPoints = computed(() => tasksGoals.value.reduce((total, goal) => total + goal.totalPoints, 0));
const goalProgress = computed(() => (goalsPoints.value ? Math.round((totalTasksPoints.value * 100) / goalsPoints.value) : 0));

const sessionsData = computed(() => {
	let tracked = 0;
	const activitiesTime: Record<string, number> = {};
	props.sessions.forEach((daySessions) => {
		daySessions.forEach((session) => {
			const endHour = session.endTime.hour || 24;
			const duration = endHour - session.startTime.hour;
			activitiesTime[session.activity] = (activitiesTime[session.activity] ?? 0) + duration;
			tracked += duration;
		});
	});
	return { tracked, activitiesTime };
});

const topActivities = computed(() =>
	Object.entries(sessionsData.value.activitiesTime)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 3),
);

const topCategories = computed(() => {
	const categoriesTime: Record<string, number> = {};
	Object.entries(sessionsData.value.activitiesTime).forEach(([name, time]) => {
		const activity = activities.find((item) => item.name === name);
		activity?.categories.forEach((category) => {
			categoriesTime[category] = (categoriesTime[category] ?? 0) + time;
		});
	});
	return Object.entries(categoriesTime)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 3);
});

const totalCategories = computed(() => topCategories.value.reduce((total, category) => total + category[1], 0));
</script>

<template>
	<Card class="w-full gap-0 !overflow-hidden py-4">
		<CardContent class="flex flex-1 flex-col gap-4 overflow-hidden px-4 pt-2">
			<div class="flex items-center justify-between">
				<h2 class="text-2xl font-semibold">Summary</h2>
				<span class="text-sm text-muted-foreground">{{ `${startOfWeek.monthShort} ${startOfWeek.day} - ${endOfWeek.monthShort} ${endOfWeek.day}` }}</span>
			</div>

			<div class="flex items-center justify-center gap-2 rounded-md bg-primary/10 p-3">
				<p class="text-center text-sm text-muted-foreground">You tracked <span class="font-semibold text-primary">{{ sessionsData.tracked }} hours</span> this week</p>
				<FlameIcon class="size-3 text-primary" />
			</div>

			<div class="grid grid-cols-2 grid-rows-2 gap-2">
				<div class="rounded-lg border bg-gradient-to-br from-foreground/5 to-foreground/10 p-4 transition-shadow duration-300 hover:ring ring-blue-600 dark:ring-blue-400">
					<div class="flex text-3xl font-bold text-blue-600 dark:text-blue-400">{{ sessionsData.tracked }}<TimerIcon class="stroke-3" /></div>
					<div class="text-sm text-blue-900/70 dark:text-blue-100/70">hours tracked</div>
					<div class="mt-1 text-xs text-muted-foreground">of 168 total</div>
				</div>

				<div class="rounded-lg border bg-gradient-to-br from-foreground/5 to-foreground/10 p-4 transition-shadow duration-300 hover:ring ring-green-600 dark:ring-green-400">
					<div class="flex gap-0.5 text-3xl font-bold text-green-600 dark:text-green-400">{{ tasks.length }}<CheckCheckIcon class="stroke-3" /></div>
					<div class="text-sm text-green-900/70 dark:text-green-100/70">tasks done</div>
					<div class="mt-1 text-xs text-muted-foreground">this week</div>
				</div>

				<div class="rounded-lg border bg-gradient-to-br from-foreground/5 to-foreground/10 p-4 transition-shadow duration-300 hover:ring ring-purple-600 dark:ring-purple-400">
					<div class="text-3xl font-bold text-purple-600 dark:text-purple-400">{{ totalTasksPoints }}+</div>
					<div class="text-sm text-purple-900/70 dark:text-purple-100/70">points earned</div>
					<div class="mt-1 text-xs text-muted-foreground">across {{ tasksGoals.length }} goals</div>
				</div>

				<div class="rounded-lg border bg-gradient-to-br from-foreground/5 to-foreground/10 p-4 transition-shadow duration-300 hover:ring ring-orange-600 dark:ring-orange-400">
					<div class="text-3xl font-bold text-orange-600 dark:text-orange-400">{{ goalProgress }}%</div>
					<div class="text-sm text-orange-900/70 dark:text-orange-100/70">goal progress</div>
					<div class="mt-1 text-xs text-muted-foreground">this week</div>
				</div>
			</div>

			<div v-if="tasksGoals.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Goals</h3>
				<div
					v-for="goal in tasksGoals"
					:key="goal.id"
					class="flex flex-col gap-2 rounded-lg border p-2 transition-shadow duration-300 hover:ring ring-hover"
					:style="{ '--color-hover': activities.find((activity) => activity.name === goal.activity)?.color }"
				>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-1.5">
							<CircleDotIcon class="size-4 text-hover stroke-3" />
							<span class="text-sm font-medium">{{ goal.title }}</span>
						</div>
						<p class="text-xs text-muted-foreground"><span class="font-bold text-hover">{{ goal.id ? tasksPoints[goal.id] : 0 }}</span> of {{ goal.totalPoints }} pts</p>
					</div>
					<div class="h-2 overflow-hidden rounded-full bg-muted">
						<div class="h-full rounded-full bg-hover" :style="{ width: `${Math.round(((goal.id ? tasksPoints[goal.id] : 0) * 100) / goal.totalPoints)}%` }" />
					</div>
				</div>
			</div>

			<div v-if="topActivities.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Activities</h3>
				<div
					v-for="activity in topActivities"
					:key="activity[0]"
					class="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 transition-shadow duration-300 hover:ring ring-hover"
					:style="{ '--color-hover': activities.find((item) => item.name === activity[0])?.color }"
				>
					<div class="flex items-center gap-2"><div class="size-2 rounded-full bg-hover" /><span class="text-sm font-medium">{{ activity[0] }}</span></div>
					<span class="text-sm font-semibold text-muted-foreground">{{ activity[1] }}h</span>
				</div>
			</div>

			<div v-if="topCategories.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Categories</h3>
				<div
					v-for="category in topCategories"
					:key="category[0]"
					class="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-hover/5"
					:style="{ '--color-hover': LifeCategoryColorMapper[category[0] as LifeCategoryEnum] }"
				>
					<div class="flex size-8 items-center justify-center rounded-full bg-hover/10"><component :is="LifeCategoryIconMapper[category[0] as LifeCategoryEnum]" class="size-4 text-hover" /></div>
					<div class="flex-1"><div class="flex items-baseline justify-between"><span class="text-sm font-medium">{{ category[0] }}</span><span class="text-sm font-semibold">{{ category[1] }}h</span></div><div class="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-hover" :style="{ width: `${Math.round((category[1] * 100) / totalCategories)}%` }" /></div></div>
				</div>
			</div>
		</CardContent>
	</Card>
</template>
