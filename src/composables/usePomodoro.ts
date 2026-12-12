import { PomodoroModeEnum } from "@/core/enums/pomodorModeEnum";
import type { IPomodoroOptions, IPomodoroState } from "@/core/interfaces/composables/IPomodoro";
import { useStorage } from "@vueuse/core";
import { Duration } from "luxon";
import { computed, ref } from "vue";

const defaultState: IPomodoroState = {
	mode: PomodoroModeEnum.FOCUS,
	completed: 0,
	focusTime: 25,
	restTime: 5,
	remainingSeconds: 25 * 60,
	endAt: null,
};

const pomodoroState = useStorage<IPomodoroState>("y-pomodoro-state", defaultState);
const now = ref(Date.now());
let ticker: number | undefined;

function durationInSeconds(mode: PomodoroModeEnum) {
	return (mode === PomodoroModeEnum.FOCUS ? pomodoroState.value.focusTime : pomodoroState.value.restTime) * 60;
}

function updateState(updates: Partial<IPomodoroState>) {
	pomodoroState.value = { ...pomodoroState.value, ...updates };
}

const remainingSeconds = computed(() => {
	if (pomodoroState.value.endAt === null) return pomodoroState.value.remainingSeconds;
	return Math.max(0, Math.ceil((pomodoroState.value.endAt - now.value) / 1000));
});

function nextTimer(success = false) {
	const nextMode = pomodoroState.value.mode === PomodoroModeEnum.FOCUS ? PomodoroModeEnum.REST : PomodoroModeEnum.FOCUS;
	const completed = success && pomodoroState.value.mode === PomodoroModeEnum.FOCUS ? pomodoroState.value.completed + 1 : pomodoroState.value.completed;

	updateState({
		mode: nextMode,
		completed,
		remainingSeconds: durationInSeconds(nextMode),
		endAt: null,
	});
}

function syncTimer() {
	now.value = Date.now();
	if (pomodoroState.value.endAt !== null && remainingSeconds.value === 0) {
		nextTimer(true);
	}
}

function startTicker() {
	if (ticker !== undefined || typeof window === "undefined") return;
	ticker = window.setInterval(syncTimer, 250);
}

function toggleTimer() {
	syncTimer();

	if (pomodoroState.value.endAt !== null) {
		updateState({
			remainingSeconds: remainingSeconds.value,
			endAt: null,
		});
		return;
	}

	updateState({ endAt: Date.now() + remainingSeconds.value * 1000 });
}

function resetTimer() {
	updateState({
		remainingSeconds: durationInSeconds(pomodoroState.value.mode),
		endAt: null,
	});
}

function skipTimer() {
	nextTimer();
}

export function usePomodoro(options: IPomodoroOptions = {}) {
	if (options.focusTime !== undefined && options.focusTime !== pomodoroState.value.focusTime) {
		updateState({ focusTime: options.focusTime });
	}
	if (options.restTime !== undefined && options.restTime !== pomodoroState.value.restTime) {
		updateState({ restTime: options.restTime });
	}

	startTicker();

	const totalSeconds = computed(() => durationInSeconds(pomodoroState.value.mode));
	const progress = computed(() => Math.min(1, Math.max(0, (totalSeconds.value - remainingSeconds.value) / totalSeconds.value)));
	const formattedRemaining = computed(() => Duration.fromObject({ seconds: remainingSeconds.value }).toFormat("m:ss"));
	const isActive = computed(() => pomodoroState.value.endAt !== null);
	const currentMode = computed(() => pomodoroState.value.mode);
	const completed = computed(() => pomodoroState.value.completed);

	return {
		currentMode,
		completed,
		formattedRemaining,
		isActive,
		progress,
		toggleTimer,
		resetTimer,
		nextTimer,
		skipTimer,
	};
}
