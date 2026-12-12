<script setup lang="ts">
import MonthDayPreviewPopover from "@/components/popovers/MonthDayPreviewPopover.vue";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverAnchor } from "@/components/ui/popover";
import type { ISession } from "@/core/interfaces/entities/ISession";
import type { ITask } from "@/core/interfaces/entities/ITask";
import useActivity from "@/store/useActivity";
import { CircleDotIcon } from "lucide-vue-next";
import { type DateTime } from "luxon";
import { type ReferenceElement } from "reka-ui";
import { computed, ref, shallowRef } from "vue";
import useMonthStats, { type IMonthDay, type IMonthGoal } from "@/composables/useMonthStats";

interface IMonthScheduleCardProps {
	startOfMonth: DateTime;
	sessions: ISession[][];
	tasks: ITask[];
	goals: IMonthGoal[];
}

const props = defineProps<IMonthScheduleCardProps>();

const { activities } = useActivity();
const { buildMonthDays } = useMonthStats();
const days = computed(() => buildMonthDays(props.startOfMonth, props.sessions, props.tasks));
const weekCount = computed(() => days.value.length / 7);
const weekdays = computed(() => days.value.slice(0, 7).map((day) => day.date.toFormat("ccc")));

const previewOpen = ref(false);
const previewIso = ref("");
const previewDay = computed(() => days.value.find((day) => day.iso === previewIso.value));
const popoverAnchor = shallowRef<ReferenceElement | undefined>();

function openPreview(event: MouseEvent, day: IMonthDay) {
	popoverAnchor.value = event.currentTarget as ReferenceElement;
	previewIso.value = day.iso;
	previewOpen.value = true;
}


function activityColor(name: string) {
	return activities.find((activity) => activity.name === name)?.color;
}

function activitySegments(day: IMonthDay) {
	return Object.entries(day.activityHours);
}
</script>

<template>
	<Card class="relative w-full gap-0 !overflow-hidden py-4">
		<CardContent class="flex flex-1 flex-col gap-2 overflow-hidden px-4 pt-2">
			<Popover v-model:open="previewOpen">
				<PopoverAnchor :reference="popoverAnchor" />
				<MonthDayPreviewPopover v-if="previewDay" :day="previewDay" :goals="goals" />
			</Popover>

			<div class="grid grid-cols-7 gap-2">
				<p v-for="weekday in weekdays" :key="weekday" class="py-1 text-center text-xs font-semibold text-muted-foreground">{{ weekday }}</p>
			</div>

			<div class="grid min-h-0 flex-1 grid-cols-7 gap-2" :style="{ gridTemplateRows: `repeat(${weekCount}, minmax(0, 1fr))` }">
				<template v-for="day in days" :key="day.iso">
					<button
						v-if="day.inMonth"
						type="button"
						@click="openPreview($event, day)"
						class="flex min-h-0 cursor-pointer flex-col justify-between overflow-hidden rounded-lg border p-2 text-left transition-shadow hover:ring-1 hover:ring-primary"
						:class="{ 'ring-2 ring-primary': day.isToday }"
					>
						<div class="flex items-center justify-between gap-1">
							<span :class="day.isToday ? 'flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground' : 'text-sm font-semibold'">
								{{ day.date.day }}
							</span>
							<CircleDotIcon v-if="day.goalIds.length" class="size-4 text-primary" />
						</div>

						<div class="flex flex-1 flex-col items-center justify-center gap-2">
							<div class="flex h-2 w-full overflow-hidden rounded-full border border-dashed border-muted-foreground/40 bg-muted/20">
								<span
									v-for="([activity, hours], index) in activitySegments(day)"
									:key="activity"
									:style="{ width: `${(hours * 100) / 24}%`, backgroundColor: activityColor(activity) ?? 'var(--primary)' }"
									:class="{ 'rounded-l-full': index === 0, 'rounded-r-full': index === activitySegments(day).length - 1 }"
								/>
							</div>
							<div class="flex h-4 items-center justify-center gap-1 text-center">
								<span v-if="day.tasks.length" class="text-xs font-semibold text-foreground">{{ day.tasks.length }} tasks</span>
								<span v-if="day.tasks.length && day.hours" class="text-xs text-muted-foreground">·</span>
								<span v-if="day.hours" class="text-xs font-medium text-muted-foreground">{{ day.hours }}h</span>
							</div>
						</div>
					</button>
					<div v-else class="rounded-lg border border-transparent p-2 text-sm font-semibold text-muted-foreground/30">{{ day.date.day }}</div>
				</template>
			</div>
		</CardContent>
	</Card>
</template>
