<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { computed, onBeforeUnmount, ref } from "vue";
import { PlayIcon, PauseIcon, RotateCcwIcon } from "lucide-vue-next";

// Timer state
const isRunning = ref(false);
const isBreak = ref(false);
const timeRemaining = ref(25 * 60); // 25 minutes in seconds
const sessionsCompleted = ref(0);

const FOCUS_TIME = 25 * 60; // 25 minutes
const BREAK_TIME = 5 * 60; // 5 minutes

let intervalId: number | null = null;

const minutes = computed(() => Math.floor(timeRemaining.value / 60));
const seconds = computed(() => timeRemaining.value % 60);
const displayTime = computed(() => 
  `${String(minutes.value).padStart(2, "0")}:${String(seconds.value).padStart(2, "0")}`
);

const progressPercentage = computed(() => {
  const totalTime = isBreak.value ? BREAK_TIME : FOCUS_TIME;
  return ((totalTime - timeRemaining.value) / totalTime) * 100;
});

const timerLabel = computed(() => isBreak.value ? "Break Time" : "Focus Time");
const circleColor = computed(() => isBreak.value ? "text-emerald-500" : "text-primary");
const bgColor = computed(() => isBreak.value ? "from-emerald-500/10" : "from-primary/10");

function toggleTimer() {
  if (isRunning.value) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  if (isRunning.value) return;
  
  isRunning.value = true;
  intervalId = window.setInterval(() => {
    timeRemaining.value--;
    
    if (timeRemaining.value <= 0) {
      completeSession();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning.value = false;
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function resetTimer() {
  pauseTimer();
  isBreak.value = false;
  timeRemaining.value = FOCUS_TIME;
}

function completeSession() {
  pauseTimer();
  
  if (!isBreak.value) {
    // Just completed a focus session
    sessionsCompleted.value++;
    isBreak.value = true;
    timeRemaining.value = BREAK_TIME;
  } else {
    // Break is over, go back to focus
    isBreak.value = false;
    timeRemaining.value = FOCUS_TIME;
  }
}

function skipSession() {
  if (!isBreak.value) {
    sessionsCompleted.value++;
  }
  completeSession();
}

onBeforeUnmount(() => {
  if (intervalId) {
    clearInterval(intervalId);
  }
});
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-6 p-6">
    <!-- Timer Display -->
    <div class="relative flex items-center justify-center">
      <!-- Background circle gradient -->
      <div :class="`absolute inset-0 rounded-full bg-gradient-to-b ${bgColor} to-transparent blur-xl`"></div>
      
      <!-- SVG Circle for progress -->
      <svg class="absolute w-40 h-40 -rotate-90" viewBox="0 0 160 160">
        <!-- Background circle -->
        <circle
          cx="80"
          cy="80"
          r="76"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="text-muted/30"
        />
        <!-- Progress circle -->
        <circle
          cx="80"
          cy="80"
          r="76"
          fill="none"
          :stroke-dasharray="`${(progressPercentage * 4.78) / 100} 478`"
          stroke-width="2"
          stroke-linecap="round"
          :class="[`transition-all duration-500`, circleColor]"
          class="absolute"
          style="transform: rotate(-90deg); transform-origin: 80px 80px;"
        />
      </svg>

      <!-- Center content -->
      <div class="relative flex flex-col items-center gap-2">
        <div :class="`text-5xl font-bold font-mono tabular-nums ${circleColor}`">
          {{ displayTime }}
        </div>
        <div class="text-sm font-semibold text-muted-foreground capitalize">
          {{ timerLabel }}
        </div>
      </div>
    </div>

    <!-- Sessions completed badge -->
    <div class="flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border border-muted-foreground/30">
      <span class="text-xs font-semibold text-muted-foreground">
        {{ sessionsCompleted }} {{ sessionsCompleted === 1 ? "session" : "sessions" }} completed
      </span>
    </div>

    <!-- Control buttons -->
    <div class="flex items-center gap-2">
      <Button
        @click="toggleTimer"
        size="lg"
        class="gap-2 px-6"
        :variant="isRunning ? 'secondary' : 'default'"
      >
        <component :is="isRunning ? PauseIcon : PlayIcon" class="w-5 h-5" />
        {{ isRunning ? "Pause" : "Start" }}
      </Button>
      
      <Button
        @click="resetTimer"
        size="lg"
        variant="outline"
        class="gap-2"
      >
        <RotateCcwIcon class="w-5 h-5" />
        Reset
      </Button>
    </div>

    <!-- Skip button -->
    <Button
      v-if="isRunning || timeRemaining < (isBreak ? BREAK_TIME : FOCUS_TIME)"
      @click="skipSession"
      variant="ghost"
      size="sm"
      class="text-xs text-muted-foreground hover:text-foreground"
    >
      Skip to {{ isBreak ? "Focus" : "Break" }}
    </Button>
  </div>
</template>

<style scoped>
@keyframes pulse-ring {
  0% {
    box-shadow: 0 0 0 0 rgba(var(--primary-rgb), 0.7);
  }
  70% {
    box-shadow: 0 0 0 20px rgba(var(--primary-rgb), 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(var(--primary-rgb), 0);
  }
}

:deep(.animate-pulse-ring) {
  animation: pulse-ring 2s infinite;
}
</style>