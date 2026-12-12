import { PomodoroModeEnum } from "@/core/enums/pomodorModeEnum";

export interface IPomodoroOptions {
	focusTime?: number;
	restTime?: number;
}

export interface IPomodoroState {
	mode: PomodoroModeEnum;
	completed: number;
	focusTime: number;
	restTime: number;
	remainingSeconds: number;
	endAt: number | null;
}
