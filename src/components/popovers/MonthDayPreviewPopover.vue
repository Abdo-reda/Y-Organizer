<script setup lang="ts">
import useMonthStats, { type IMonthDay, type IMonthGoal } from "@/composables/useMonthStats";
import { PopoverContent } from "@/components/ui/popover";
import type { ITask } from "@/core/interfaces/entities/ITask";
import useActivity from "@/store/useActivity";
import { CheckCheckIcon, CircleDotIcon } from "lucide-vue-next";
import { computed } from "vue";

interface IMonthDayPreviewPopoverProps {
	day: IMonthDay;
	goals: IMonthGoal[];
}

const props = defineProps<IMonthDayPreviewPopoverProps>();

const { activities } = useActivity();
const { sessionHours } = useMonthStats();

const totalHours = computed(() => props.day.sessions.reduce((sum, session) => sum + sessionHours(session), 0));
const activitySegments = computed(() => {
	const total = totalHours.value;
	let offset = 0;

	return Object.entries(props.day.activityHours)
		.sort((a, b) => b[1] - a[1])
		.map(([name, hours]) => {
			const segment = { 
				name, 
				hours, 
				offset, 
				ratio: total ? (hours * 100) / total : 0, 
				color: activityColor(name) ?? 'var(--primary)'
			};
			offset += segment.ratio;
			return segment;
		});
});

function activityColor(name: string) {
	return activities.find((activity) => activity.name === name)?.color;
} 

function goalOf(task: ITask) {
	return props.goals.find((goal) => task.goal && goal.id === task.goal);
}

function taskColor(task: ITask) {
	return activityColor(task.activity || goalOf(task)?.activity || "");
} 
</script>

<template>
	<PopoverContent class="w-80 overflow-hidden p-0">
		<div class="scroll-hidden flex max-h-[28rem] flex-col gap-4 overflow-y-auto p-4">
			<div class="flex items-start justify-between gap-2">
				<div>
					<p class="text-2xl font-semibold leading-tight">{{ day.date.toFormat("cccc") }}</p>
					<p class="text-sm text-muted-foreground">{{ day.date.toFormat("LLLL d, yyyy") }}</p>
				</div>

			</div>

			<div class="flex flex-col items-center gap-3">
				<div class="relative size-40">
					<svg viewBox="0 0 100 100" class="size-full -rotate-90">
						<circle cx="50" cy="50" r="42" fill="none" class="stroke-muted" stroke-width="8" />
						<circle
							v-for="segment in activitySegments"
							:key="segment.name"
							cx="50"
							cy="50"
							r="42"
							fill="none"
							stroke="currentColor"
							stroke-width="8"
							stroke-linecap="butt"
							:stroke-dasharray="`${(segment.ratio / 100) * 263.9} 263.9`"
							:stroke-dashoffset="-(263.9 * segment.offset) / 100"
							:style="{ color: segment.color }"
						/>
					</svg>
					<div class="absolute inset-0 flex flex-col items-center justify-center">
						<p class="text-2xl font-bold">{{ totalHours }}h</p>
						<p class="text-xs text-muted-foreground">tracked</p>
					</div>
				</div>
				<div v-if="activitySegments.length" class="grid w-full grid-cols-2 gap-x-3 gap-y-1">
					<div v-for="segment in activitySegments" :key="segment.name" class="flex min-w-0 items-center gap-1.5 text-xs">
						<span class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: segment.color }"></span>
						<span class="truncate">{{ segment.name }}</span>
						<span class="ml-auto text-muted-foreground">{{ segment.hours }}h</span>
					</div>
				</div>
				<p v-else class="text-sm text-muted-foreground">Nothing tracked.</p>
			</div>

			<div v-if="day.tasks.length" class="flex flex-col gap-2">
				<h3 class="text-sm font-medium text-muted-foreground">Tasks</h3>
				<div
					v-for="task in day.tasks"
					:key="task.id"
					class="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2"
					:style="{ '--color-hover': taskColor(task) }"
				>
					<CheckCheckIcon class="size-4 shrink-0 text-hover" />
					<div class="min-w-0 flex-1">
						<p class="truncate text-xs font-medium">{{ task.title }}</p>
						<p v-if="goalOf(task)" class="flex items-center gap-1 truncate text-xs text-muted-foreground">
							<CircleDotIcon class="size-3 shrink-0 text-hover stroke-3" />{{ goalOf(task)?.title }}
						</p>
					</div>
					<span v-if="task.goal" class="text-xs font-semibold text-muted-foreground">+{{ task.points }}</span>
				</div>
			</div>

		</div>
	</PopoverContent>
</template>
