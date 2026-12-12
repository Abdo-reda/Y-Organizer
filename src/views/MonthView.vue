<script setup lang="ts">
import MonthScheduleCard from "@/components/core/cards/month/MonthScheduleCard.vue";
import MonthSummaryCard from "@/components/core/cards/month/MonthSummaryCard.vue";
import useDayState from "@/store/useDayState";
import useMonthData from "@/store/useMonthData";
import useMonthlyGoals from "@/store/useMonthlyGoals";
import { computed } from "vue";

const { selectedDay } = useDayState();
const { monthlyGoals } = useMonthlyGoals();
const startOfMonth = computed(() => selectedDay.value.setLocale("en-US").startOf("month"));
const { sessions, tasks } = useMonthData(startOfMonth);

</script>

<template>
	<div class="h-full flex gap-4 p-2">
		<MonthScheduleCard
			:start-of-month="startOfMonth"
			:sessions="sessions"
			:tasks="tasks"
			:goals="monthlyGoals"
			class="flex-1"
		/>
		<MonthSummaryCard :start-of-month="startOfMonth" :sessions="sessions" :tasks="tasks" :goals="monthlyGoals" class="w-1/4" />
	</div>
</template>
