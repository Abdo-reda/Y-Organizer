<script setup lang="ts">
import { usePomodoro } from "@/composables/usePomodoro";
import { PomodoroModeEnum } from "@/core/enums/pomodorModeEnum";
import { CheckIcon } from "lucide-vue-next";
import { computed } from "vue";

interface IPomodoroTimerProps {
	focusTime?: number;
	restTime?: number;
}

const props = defineProps<IPomodoroTimerProps>();
const CIRCUMFERENCE = 2 * Math.PI * 45;

const { currentMode, completed, formattedRemaining, isActive, progress, toggleTimer, resetTimer, skipTimer } = usePomodoro({
	focusTime: props.focusTime,
	restTime: props.restTime,
});

const progressOffset = computed(() => CIRCUMFERENCE * (1 - progress.value));
const progressColor = computed(() => (currentMode.value === PomodoroModeEnum.FOCUS ? "text-primary/75" : "text-primary/50"));

function handlePointerDown(event: PointerEvent) {
	event.stopPropagation();
	switch (event.button) {
		case 0:
			toggleTimer();
			break;
		case 1:
			event.preventDefault();
			resetTimer();
			break;
		case 2:
			event.preventDefault();
			skipTimer();
			break;
	}
}
</script>

<template>
	<div class="flex size-full items-center justify-center">
		<div
			@pointerdown.stop="handlePointerDown"
			@contextmenu.prevent.stop
			class="app-no-drag relative flex aspect-square size-full cursor-pointer select-none items-center justify-center rounded-full border border-foreground/10 bg-white shadow-lg transition-shadow dark:bg-black"
			:class="{
				'ring-2 ring-primary': isActive,
				'hover:ring-1 hover:ring-primary/50 active:ring-2 active:ring-primary': !isActive,
			}"
		>
			<svg viewBox="0 0 100 100" class="pointer-events-none absolute inset-0 size-full -rotate-90 p-1">
				<circle
					cx="50"
					cy="50"
					r="45"
					fill="none"
					stroke-width="3"
					class="stroke-foreground/10"
				/>
				<circle
					cx="50"
					cy="50"
					r="45"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					:stroke-dasharray="CIRCUMFERENCE"
					:stroke-dashoffset="progressOffset"
					:class="[progressColor, 'transition-all duration-500']"
				/>
			</svg>
			<div class="relative flex flex-col items-center gap-0.5">
				<p class="text-lg font-semibold text-foreground">{{ formattedRemaining }}</p>
				<!-- <p class="text-xs uppercase leading-none tracking-wider text-muted-foreground">{{ currentMode }}</p> -->
			</div>
			<div
				v-if="completed > 0"
				class="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 items-center gap-px rounded-full bg-primary px-1 text-xs font-semibold leading-none text-primary-foreground"
			>
				<CheckIcon class="size-2 shrink-0" />
				<span>{{ completed }}</span>
			</div>
		</div>
	</div>
</template>
