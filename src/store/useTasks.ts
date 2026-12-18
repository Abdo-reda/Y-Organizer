import { StorageServiceKey } from "@/core/constants/injectionKeys";
import { inject, reactive } from "vue";
import { LoggingService } from "@/core/services/loggingService";
import { ITask } from "@/core/interfaces/entities/ITask";
import { DateTime } from "luxon";
import { TaskStatusEnum } from "@/core/enums/taskStatusEnum";
import useMonthlyGoals from "./useMonthlyGoals";
import { notifyGoalsChanged, notifyTasksChanged } from "@/composables/useSync";

const tasks = reactive<ITask[]>([]);

export default function useTasks() {
	const storageService = inject(StorageServiceKey)!;
    const { monthlyGoals, fetchGoals, updateGoalPoints } = useMonthlyGoals();

	async function fetchTasks(day: DateTime) {
		LoggingService.log("fetching tasks...");
		const fetchedTasks = await storageService.getTasks(day);
		const fetchedIds = new Set(fetchedTasks.map((task) => task.id));

		for (let i = tasks.length - 1; i >= 0; i--) {
			if (!fetchedIds.has(tasks[i].id)) tasks.splice(i, 1);
		}

		fetchedTasks.forEach((task) => {
			const existingTask = tasks.find((currentTask) => currentTask.id === task.id);
			if (existingTask) Object.assign(existingTask, task);
			else tasks.push(task);
		});
	}

	async function createTask(task: ITask) {
		LoggingService.log("creating task...", task);
		task.id = await storageService.createTask(task);
		tasks.push(task);
		notifyTasksChanged();
	}

	async function updateTask(id: number | undefined, task: ITask, notify = true) {
		if (!id) return;
		LoggingService.log("updating task...", task);
		const oldTask = tasks.find((t) => t.id === id);
		if (!oldTask) return;
		Object.assign(oldTask, task);
		await storageService.updateTask(id, task);
		if (notify) notifyTasksChanged();
	}

	async function completeTask(task: ITask) {
		task.status = TaskStatusEnum.COMPLETED;
		task.completedDay = DateTime.now().toISODate();
		await updateTask(task.id, task, false);
		let taskGoal = monthlyGoals.find((goal) => goal.id === task.goal);
		if (!taskGoal && task.goal) {
			await fetchGoals();
			taskGoal = monthlyGoals.find((goal) => goal.id === task.goal);
		}
		if (taskGoal) {
			await updateGoalPoints(taskGoal, task.points);
			notifyGoalsChanged();
		}
		notifyTasksChanged();
	}

	async function toggleArchiveTask(task: ITask) {
		task.session = null;
		task.isToday = !task.isToday;
		await updateTask(task.id, task);
	}

	async function unCompleteTask(task: ITask) {
		LoggingService.log("Uncompleting a task...");
		task.status = TaskStatusEnum.PENDING;
		task.completedDay = "",
		await updateTask(task.id, task, false);
        const taskGoal = monthlyGoals.find(g => g.id === task.goal);
        if (taskGoal) {
			await updateGoalPoints(taskGoal, -task.points);
			notifyGoalsChanged();
		}
		notifyTasksChanged();
	}

	async function deleteTask(id: number | undefined) {
		if (!id) return;
		const index = tasks.findIndex((t) => t.id === id);
		if (index == -1) return;
		const task = tasks[index];
		tasks.splice(index, 1);
		LoggingService.log("deleting task...", id);
		await storageService.deleteTask(id);
		notifyTasksChanged();
		const taskGoal = monthlyGoals.find(g => g.id === task.goal);
        if (taskGoal) await updateGoalPoints(taskGoal, -task.points);
	}

	return {
		tasks,
		fetchTasks,
		createTask,
		updateTask,
		deleteTask,
        completeTask,
		unCompleteTask,
		toggleArchiveTask,
	};
}