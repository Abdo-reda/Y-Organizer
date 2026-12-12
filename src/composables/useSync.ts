import { onUnmounted } from "vue";

type SyncKey = "y-tasks-changed" | "y-activities-changed" | "y-sessions-changed";
type SyncCallback = () => void | Promise<void>;

function notify(key: SyncKey) {
	localStorage.setItem(key, `${Date.now()}-${Math.random()}`);
}

function handleStorageChange(key: SyncKey, callback: SyncCallback, event: StorageEvent) {
	if (event.key !== key || !event.newValue) return;
	void callback();
}

function listen(key: SyncKey, callback: SyncCallback) {
	const storageListener = handleStorageChange.bind(null, key, callback);
	window.addEventListener("storage", storageListener);
	onUnmounted(() => window.removeEventListener("storage", storageListener));
}

export function notifyTasksChanged() {
	notify("y-tasks-changed");
}

export function useTaskSync(callback: SyncCallback) {
	listen("y-tasks-changed", callback);
}

export function notifyActivitiesChanged() {
	notify("y-activities-changed");
}

export function useActivitySync(callback: SyncCallback) {
	listen("y-activities-changed", callback);
}

export function notifySessionsChanged() {
	notify("y-sessions-changed");
}

export function useSessionSync(callback: SyncCallback) {
	listen("y-sessions-changed", callback);
}
