<script setup lang="ts">
import PomodoroTimer from "@/components/core/PomodoroTimer.vue";
import { Button } from "@/components/ui/button";
import { NowTaskStatusOrder, TaskStatusEnum } from "@/core/enums/taskStatusEnum";
import { getDefaultSessionTask, ITask } from "@/core/interfaces/entities/ITask";
import { useCurrentTime } from "@/store/useCurrentTime";
import { useSessionSync } from "@/composables/useSync";
import useDaySessions from "@/store/useDaySessions";
import useDayState from "@/store/useDayState";
import useSettings from "@/store/useSettings";
import useTasks from "@/store/useTasks";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { CheckIcon, PlusIcon, XIcon, ZapIcon } from "lucide-vue-next";
import { computed, onMounted, ref, watch, watchEffect } from "vue";

const { currentTime } = useCurrentTime();
const { selectedDay } = useDayState();
const { currentSession, fetchSessions } = useDaySessions();
const { tasks, createTask, updateTask, deleteTask, completeTask } = useTasks();
const { settings } = useSettings();

const newTitle = ref("");
const popupWindow = isTauri() ? getCurrentWebviewWindow() : undefined;

const remainingTime = computed(() => (currentSession.value ? Math.ceil(currentSession.value.endTime.diff(currentTime.value, "minutes", { conversionAccuracy: "casual" }).minutes) : 0));

const sessionTasks = computed(() => {
	if (!currentSession.value) return [];
	return tasks.filter((t) => t.session === currentSession.value?.id).sort((a, b) => NowTaskStatusOrder[a.status] - NowTaskStatusOrder[b.status]);
});

const activeTask = computed(() => sessionTasks.value.find((t) => t.status === TaskStatusEnum.ACTIVE));

useSessionSync(() => fetchSessions(selectedDay.value));

// Keep one task in focus when the session has pending tasks.
watchEffect(() => {
	if (!activeTask.value) {
		const firstPendingTask = sessionTasks.value.find((task) => task.status === TaskStatusEnum.PENDING);
		if (firstPendingTask) setAutoActiveTask(firstPendingTask);
	}
});

onMounted(async () => {
	await fetchSessions(selectedDay.value);
});

watch(selectedDay, (day) => fetchSessions(day));

function setAutoActiveTask(task: ITask) {
	task.status = TaskStatusEnum.ACTIVE;
	updateTask(task.id, task);
}

function markTaskCompleted(task: ITask) {
	completeTask(task);
}

function handleTaskSecondary(event: MouseEvent, task: ITask) {
	if (event.altKey) {
		deleteTask(task.id);
	} else {
		updateTask(task.id, { ...task, session: null, status: TaskStatusEnum.PENDING });
	}
}

function addTask() {
	const title = newTitle.value.trim();
	if (!title || !currentSession.value) return;
	createTask({ ...getDefaultSessionTask(currentSession.value), title });
	newTitle.value = "";
}

async function closePopup() {
	await popupWindow?.close();
}
</script>

<template>
	<div data-tauri-drag-region class="group relative flex h-full min-h-0 items-center gap-2.5 overflow-hidden rounded-lg px-2.5 py-2 shadow-lg backdrop-blur-sm">
		<!-- Window controls: top-right corner, shown on hover -->
		<div v-if="popupWindow" class="app-no-drag absolute right-1.5 top-1.5 z-30 flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
			<span class="text-xs tabular-nums text-muted-foreground/80">{{ currentTime.toFormat(settings.DATE_FORMAT) }}</span>
			<Button @click="closePopup" variant="ghost" size="icon" class="size-5">
				<XIcon class="size-3" />
			</Button>
		</div>

		<!-- Timer -->
		<div class="app-no-drag flex size-20 shrink-0 items-center justify-center">
			<PomodoroTimer />
		</div>

		<!-- Session and active task -->
		<div class="flex min-w-0 flex-1 select-none flex-col gap-1">
			<div key="info" class="min-w-0">
				<div class="flex items-center gap-2">
					<p class="min-w-0 truncate text-sm font-extrabold text-primary" :class="{ capitalize: currentSession }">
						{{ currentSession?.activity ?? "Free slot" }}
					</p>
					<p class="truncate text-xs font-semibold text-primary/75" :class="{ capitalize: currentSession }">
						{{ currentSession?.title ?? "No session in progress" }}
					</p>
				</div>
				<div v-if="currentSession" class="flex items-baseline gap-1 text-xs leading-tight text-muted-foreground">
					<span class="truncate"> {{ currentSession.startTime.toFormat(settings.DATE_FORMAT) }} – {{ currentSession.endTime.toFormat(settings.DATE_FORMAT) }} </span>
					<span v-if="remainingTime">
						<span class="text-primary font-semibold">
							<span v-if="remainingTime >= 60"> {{ Math.floor(remainingTime / 60) }}h </span>
							{{ remainingTime % 60 }}m
						</span>
						left
					</span>
				</div>
			</div>

			<template v-if="currentSession">
				<div v-auto-animate class="relative h-8">
					<div v-if="activeTask" :key="activeTask.id" @contextmenu.prevent="handleTaskSecondary($event, activeTask)" class="app-no-drag absolute inset-0 flex items-center gap-2 rounded-md bg-accent px-1 ring ring-primary">
						<Button
							@click.stop="markTaskCompleted(activeTask)"
							variant="ghost"
							size="icon"
							class="size-6 app-no-drag shrink-0 border border-muted-foreground/85 text-muted-foreground/85"
						>
							<CheckIcon class="size-3.5" />
						</Button>
						<p class="min-w-0 flex-1 truncate pr-4 text-sm font-semibold text-foreground/75">{{ activeTask.title }}</p>
						<div class="absolute right-2 top-1/2 -translate-y-1/2">
							<ZapIcon class="size-3 fill-primary stroke-transparent" />
							<div class="absolute top-0 size-3 animate-ping rounded-full bg-primary/50"></div>
						</div>
					</div>

					<div
						v-if="!activeTask"
						key="add"
						class="app-no-drag absolute inset-0 flex items-center gap-2 rounded-md border-2 border-dashed border-muted-foreground/50 px-2 text-muted-foreground/75 transition-colors focus-within:border-primary focus-within:text-primary hover:border-primary hover:text-primary"
					>
						<PlusIcon class="size-4 shrink-0" />
						<input
							v-model="newTitle"
							@keydown.enter="addTask"
							type="text"
							:spellcheck="false"
							placeholder="Add Task"
							class="min-w-0 flex-1 select-text bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/75"
						/>
					</div>
				</div>
			</template>
		</div>
	</div>
</template>
