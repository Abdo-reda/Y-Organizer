<script setup lang="ts">
import { Card, CardContent } from "@/components/ui/card";
import WeekDayScheduleCard from "./WeekDayScheduleCard.vue";
import { type DateTime } from "luxon";
import useSettings from "@/store/useSettings";
import { generateDefaultSession, ISession } from "@/core/interfaces/entities/ISession";
import SessionFormPopover from "@/components/popovers/SessionFormPopover.vue";
import SessionPreviewPopover from "@/components/popovers/SessionPreviewPopover.vue";
import { Popover, PopoverAnchor } from "@/components/ui/popover";
import { ref, shallowRef } from "vue";
import { type ReferenceElement } from "reka-ui";
import { ITask } from "@/core/interfaces/entities/ITask";

interface IWeekScheduleCardProps {
	startOfWeek: DateTime;
	sessions: ISession[][];
	tasks: ITask[];
}

const props = defineProps<IWeekScheduleCardProps>();
const emits = defineEmits<{
	create: [session: ISession, dayIndex: number];
	update: [id: number, session: ISession, dayIndex: number];
	delete: [id: number | undefined, dayIndex: number];
	resize: [session: ISession, dayIndex: number];
}>();

const { settings } = useSettings();
const previewSessionOpen = ref(false);
const editSessionOpen = ref(false);
const previewSession = ref<ISession>(generateDefaultSession(props.startOfWeek, 0));
const editSession = ref<ISession>(generateDefaultSession(props.startOfWeek, 0));
const editSessionDayIndex = ref(0);
const sessionPopoverAnchor = shallowRef<ReferenceElement | undefined>();

function showPreview(target: ReferenceElement, session: ISession) {
	previewSession.value = session;
	sessionPopoverAnchor.value = target;
	previewSessionOpen.value = true;
}

function openSessionPopover(target: ReferenceElement, date: DateTime<true>, dayIndex: number, hour: number) {
	editSession.value = generateDefaultSession(date, hour);
	editSessionDayIndex.value = dayIndex;
	sessionPopoverAnchor.value = target;
	editSessionOpen.value = true;
}

function openEditPopover(target: ReferenceElement, session: ISession, dayIndex: number) {
	editSession.value = session;
	editSessionDayIndex.value = dayIndex;
	sessionPopoverAnchor.value = target;
	editSessionOpen.value = true;
}

function closeEditPopover() {
	editSessionOpen.value = false;
	editSession.value = generateDefaultSession(props.startOfWeek, 0);
}

function handleSessionCreate(session: ISession) {
	emits("create", session, editSessionDayIndex.value);
	closeEditPopover();
}

function handleSessionUpdate(id: number, session: ISession) {
	emits("update", id, session, editSessionDayIndex.value);
	closeEditPopover();
}

function handleSessionDelete(id: number | undefined, dayIndex: number) {
	emits("delete", id, dayIndex);
}

function handleSessionResize(session: ISession, dayIndex: number) {
	emits("resize", session, dayIndex);
}
</script>

<template>
	<Card class="gap-0 !overflow-hidden py-4 w-full relative">
		<CardContent class="flex-1 px-4 pt-2 overflow-hidden flex gap-1.5">
			<Popover v-model:open="editSessionOpen">
				<PopoverAnchor :reference="sessionPopoverAnchor"> </PopoverAnchor>
				<SessionFormPopover :existing-session="editSession" @create="handleSessionCreate" @update="handleSessionUpdate" />
			</Popover>
			<Popover v-model:open="previewSessionOpen">
				<PopoverAnchor :reference="sessionPopoverAnchor"> </PopoverAnchor>
				<SessionPreviewPopover :session="previewSession" :tasks="tasks" />
			</Popover>
			<div class="h-full flex flex-col">
				<p class="opacity-0">-</p>
				<div class="flex-1 flex flex-col">
					<template v-for="(_i, index) in 24" :key="index">
						<div class="flex-1 relative flex flex-col items-center justify-between">
							<p class="text-xs text-muted-foreground font-semibold -translate-y-1/2">{{ settings.DATE_FORMAT === "HH:mm" ? index : index % 12 === 0 ? 12 : index % 12 }}:00</p>
							<div class="hidden border-t border-black/10 absolute w-[100cqi] left-8 z-10"></div>
						</div>
					</template>
					<p class="text-xs text-muted-foreground font-semibold absolute bottom-0 -translate-y-1/2">{{ settings.DATE_FORMAT === "HH:mm" ? 24 : 12 }}:00</p>
				</div>
			</div>
			<div class="flex-1 flex gap-2">
				<template v-for="i in 7" :key="i">
					<WeekDayScheduleCard
						:sessions="sessions[i - 1]"
						:date="startOfWeek.plus({ day: i - 1 })"
						:day-index="i - 1"
						@preview="showPreview"
						@add="openSessionPopover"
						@edit="openEditPopover"
						@delete="handleSessionDelete"
						@resize="handleSessionResize"
					/>
				</template>
			</div>
		</CardContent>
	</Card>
</template>
