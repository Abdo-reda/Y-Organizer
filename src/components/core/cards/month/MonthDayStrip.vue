<script setup lang="ts">
interface IMonthDayStripProps {
	cells: { on: boolean; future: boolean }[];
	onClass?: string;
}

withDefaults(defineProps<IMonthDayStripProps>(), {
	onClass: "bg-hover",
});
</script>

<template>
	<div class="flex gap-px">
		<div v-for="(cell, index) in cells" :key="index" class="h-2.5 flex-1 rounded-[3px]" :class="[cell.on ? onClass : 'bg-muted', { 'opacity-40': cell.future }]" />
	</div>
</template>
