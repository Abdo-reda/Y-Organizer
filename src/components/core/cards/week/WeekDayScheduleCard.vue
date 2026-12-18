<script setup lang="ts">
import { LifeCategoryIconMapper } from "@/core/enums/lifeCategoryEnum";
import { ISession } from "@/core/interfaces/entities/ISession";
import useActivity from "@/store/useActivity";
import { GridStack, type GridStackNode } from "gridstack";
import { useResizeObserver } from "@vueuse/core";
import { DateTime } from "luxon";
import { type ReferenceElement } from "reka-ui";
import { PlusIcon } from "lucide-vue-next";
import { nextTick, onMounted, useTemplateRef, watch } from "vue";

interface IDayScheduleProps {
	date: DateTime<true>;
	dayIndex: number;
	sessions: ISession[];
}

const props = defineProps<IDayScheduleProps>();
const emits = defineEmits<{
	preview: [target: ReferenceElement, session: ISession];
	add: [target: ReferenceElement, date: DateTime<true>, dayIndex: number, hour: number];
	edit: [target: ReferenceElement, session: ISession, dayIndex: number];
	delete: [id: number | undefined, dayIndex: number];
	resize: [session: ISession, dayIndex: number];
}>();

const gridContainer = useTemplateRef("schedule-container");
const { activities } = useActivity();
let gridStack: GridStack | undefined;

function handleSession(event: MouseEvent, session: ISession) {
	if (event.button !== 0) return;

	if (event.ctrlKey) {
		emits("edit", event.currentTarget as ReferenceElement, session, props.dayIndex);
		return;
	}

	emits("preview", event.currentTarget as ReferenceElement, session);
}

function handleSessionDelete(event: MouseEvent, session: ISession) {
	event.preventDefault();
	emits("delete", session.id, props.dayIndex);
}

function openSessionPopover(event: PointerEvent, hour: number) {
	emits("add", event.currentTarget as ReferenceElement, props.date, props.dayIndex, hour);
}

function handleGridChange(_event: Event, nodes: GridStackNode[]) {
	nodes.forEach((node) => {
		const session = props.sessions.find((item) => `s${item.id}` === node.id);
		if (!session?.id) return;

		const startTime = DateTime.fromISO(session.day).set({ hour: node.y });
		session.startTime = startTime;
		session.endTime = startTime.plus({ hour: node.h });
		emits("resize", session, props.dayIndex);
	});
}

function syncGrid() {
	if (!gridStack) return;
	gridStack.removeAll(true, false);
	props.sessions.forEach((session) => gridStack?.makeWidget(`s${session.id}`));
}

watch(
	() => props.sessions.map((session) => session.id),
	async () => {
		await nextTick();
		syncGrid();
	}
);

function initGrid() {
	if (!gridContainer.value) return;
	gridStack = GridStack.init(
		{
			alwaysShowResizeHandle: false,
			float: true,
			margin: "0.1rem",
			column: 1,
			row: 24,
			cellHeight: 0,
		},
		gridContainer.value
	);
	gridStack.enable();
	gridStack.on("change", handleGridChange);
	syncGrid();
}

useResizeObserver(gridContainer, (entries) => {
	const entry = entries[0];
	const { height } = entry.contentRect;
	gridStack?.cellHeight(height / 24);
});

onMounted(() => {
	initGrid();
});
</script>

<template>
	<div class="flex-1 h-full flex flex-col gap-1 select-none">
		<div class="flex gap-1 items-end">
			<p>
				<span class="font-semibold">{{ date.weekdayLong }}</span>
				<span class="text-xs mx-2">{{ `${date.monthShort} ${date.day}` }}</span>
			</p>
		</div>
		<div @contextmenu.prevent ref="schedule-container" class="!h-full grid-stack flex-1 relative mx-0.5" v-auto-animate>
			<div class="absolute h-full w-full flex flex-col p-0.5 gap-1.5">
				<div v-for="i in 24" :key="i" @click="openSessionPopover($event, i - 1)" class="flex-1 group">
					<div
						class="rounded-sm bg-muted/25 p-1 border border-muted border-dashed h-full flex items-center justify-center group-hover:border-muted-foreground transition-colors group-hover:transition-none"
					>
						<PlusIcon class="size-3 text-muted group-hover:text-muted-foreground transition-colors group-hover:transition-none" />
					</div>
				</div>
			</div>

			<template v-for="session in sessions" :key="session.id">
				<div
					class="grid-stack-item"
					:gs-x="0"
					:gs-y="session.startTime.hour"
					:gs-h="session.endTime.diff(session.startTime, 'hours').hours"
					:gs-id="`s${session.id}`"
					:id="`s${session.id}`"
					:style="{ '--color-hover': activities.find((a) => a.name === session.activity)?.color ?? 'var(--primary)' }"
				>
					<div
						@contextmenu="handleSessionDelete($event, session)"
						@click="handleSession($event, session)"
						class="rounded-sm flex-1 grid-stack-item-content !overflow-hidden hover:ring-1 ring-muted-foreground/85 transition-shadow bg-hover"
					>
						<div class="flex items-start justify-between gap-1">
							<p class="capitalize text-black font-extrabold text-xl px-1 opacity-30">{{ session.activity }}</p>
						</div>
						<div class="absolute opacity-15 left-0 -mx-2 flex">
							<component
								v-for="category in activities.find((a) => a.name === session.activity)?.categories ?? []"
								:is="LifeCategoryIconMapper[category]"
								class="size-8 text-black"
							/>
						</div>
					</div>
				</div>
			</template>
		</div>
	</div>
</template>
