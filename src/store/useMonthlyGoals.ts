import { StorageServiceKey } from "@/core/constants/injectionKeys";
import { inject, reactive } from "vue";
import { LoggingService } from "@/core/services/loggingService";
import { DateTime } from "luxon";
import { IGoal } from "@/core/interfaces/entities/IGoal";
import { GoalStatusEnum } from "@/core/enums/goalStatusEnum";

const monthlyGoals = reactive<IGoal[]>([]);

export default function useMonthlyGoals() {
	const storageService = inject(StorageServiceKey)!;

	async function fetchGoals() {
		LoggingService.log("fetching monthly goals...");
		const fetchedGoals = await storageService.getGoals();
		const fetchedIds = new Set(fetchedGoals.map((goal) => goal.id));

		for (let i = monthlyGoals.length - 1; i >= 0; i--) {
			if (!fetchedIds.has(monthlyGoals[i].id)) monthlyGoals.splice(i, 1);
		}

		fetchedGoals.forEach((goal) => {
			const existingGoal = monthlyGoals.find((currentGoal) => currentGoal.id === goal.id);
			if (existingGoal) Object.assign(existingGoal, goal);
			else monthlyGoals.push(goal);
		});
	}

	async function createGoal(monthlyGoal: IGoal) {
		LoggingService.log("creating monthly goal...", monthlyGoal);
		monthlyGoal.id = await storageService.createGoal(monthlyGoal);
		monthlyGoals.push(monthlyGoal);
	}

	async function updateGoal(id: number | undefined, monthlyGoal: IGoal) {
		if (!id) return;
		LoggingService.log("updating monthly goal...", monthlyGoal);
		const oldMonthGoal = monthlyGoals.find((t) => t.id === id);
		if (!oldMonthGoal) return;
		if (oldMonthGoal.totalPoints !== monthlyGoal.totalPoints) handleTotalPointsChange(monthlyGoal);
		Object.assign(oldMonthGoal, monthlyGoal);
		await storageService.updateGoal(id, monthlyGoal);
	}

	async function updateGoalStatus(goal: IGoal, status: GoalStatusEnum) {
		handleStatusChange(goal, status);
		await updateGoal(goal.id, goal);
	}

	async function updateGoalPoints(goal: IGoal, points: number) {
		handlePointsChange(goal, points);
		await updateGoal(goal.id, goal);
	}

	async function deleteGoal(id: number | undefined) {
		if (!id) return;
		const index = monthlyGoals.findIndex((t) => t.id === id);
		if (index > -1) monthlyGoals.splice(index, 1);
		LoggingService.log("deleting monthly goal...", id);
		await storageService.deleteGoal(id);
	}

	function handleStatusChange(goal: IGoal, status: GoalStatusEnum) {
		goal.status = status;
		if (status === GoalStatusEnum.COMPLETED) goal.completedDay = DateTime.now().toISODate({ precision: "month" });
		else if (status === GoalStatusEnum.ACTIVE) goal.completedDay = "";
	}

	function handleTotalPointsChange(goal: IGoal) {
		if (goal.totalPoints <= goal.points) {
			goal.totalPoints = goal.points;
			handleStatusChange(goal, GoalStatusEnum.COMPLETED);
		} else if (goal.totalPoints > goal.points) {
			handleStatusChange(goal, GoalStatusEnum.ACTIVE);
		}
	}

	function handlePointsChange(goal: IGoal, points: number) {
		goal.points = Math.max(Math.min(goal.points + points, goal.totalPoints), 0);
		if (goal.points === goal.totalPoints) handleStatusChange(goal, GoalStatusEnum.COMPLETED);
		else if (goal.status === GoalStatusEnum.COMPLETED) handleStatusChange(goal, GoalStatusEnum.ACTIVE);
	}

	return {
		monthlyGoals,
		fetchGoals,
		createGoal,
		updateGoal,
		deleteGoal,
		updateGoalStatus,
		updateGoalPoints,
	};
}
