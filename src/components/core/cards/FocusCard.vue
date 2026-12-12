<script setup lang="ts">
import FunctionCard from "@/components/common/FunctionCard.vue";
import PomodoroTimer from "@/components/core/PomodoroTimer.vue";

import { CheckIcon } from "lucide-vue-next";
import { usePomodoro } from "@/composables/usePomodoro";

interface IFocusCardProps {
	focusTime?: number;
	restTime?: number;
}

const props = withDefaults(defineProps<IFocusCardProps>(), {
	focusTime: 25,
	restTime: 5,
});

const { completed } = usePomodoro({ focusTime: props.focusTime, restTime: props.restTime });
</script>

<template>
	<FunctionCard title="Focus">
		<template #header-left-actions>
			<div class="absolute flex flex-wrap">
				<CheckIcon v-for="i in completed" :key="i" class="size-3 text-muted-foreground" />
			</div>
		</template>
		<template #default>
			<div class="flex size-48 items-center justify-center p-4">
				<PomodoroTimer :focus-time="focusTime" :rest-time="restTime" />
			</div>
		</template>
	</FunctionCard>
</template>
