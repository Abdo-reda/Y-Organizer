import { StorageServiceKey } from "@/core/constants/injectionKeys";
import { inject, reactive } from "vue";
import { LoggingService } from "@/core/services/loggingService";
import { ISession } from "@/core/interfaces/entities/ISession";
import { DateTime } from "luxon";

export default function useWeekSessions() {
	const sessions = reactive<ISession[][]>([[], [], [], [], [], [], []]);
	const storageService = inject(StorageServiceKey)!;

	async function fetchSessions(day: DateTime) {
		LoggingService.log("fetching sessions...");
		initSessions();
		for (let i = 0; i < 7; i++) {
			Object.assign(sessions[i], await storageService.getSessions(day.plus({ day: i })));
		}
	}

	async function createSession(session: ISession, dayIndex: number): Promise<number | undefined> {
		LoggingService.log("creating session...", session);
		session.id = await storageService.createSession(session);
		sessions[dayIndex].push(session);
		return session.id;
	}

	async function updateSession(id: number | undefined, session: ISession, dayIndex: number) {
		if (id === undefined) return;
		LoggingService.log("updating session...", session);
		const oldSession = sessions[dayIndex].find((item) => item.id === id);
		if (!oldSession) return;
		Object.assign(oldSession, session);
		await storageService.updateSession(id, session);
	}

	async function deleteSession(id: number | undefined, dayIndex: number) {
		if (id === undefined) return;
		const index = sessions[dayIndex].findIndex((session) => session.id === id);
		if (index === -1) return;
		sessions[dayIndex].splice(index, 1);
		LoggingService.log("deleting session...", id);
		await storageService.deleteSession(id);
	}

	function initSessions() {
		for (let i = 0; i < 7; i++) {
			sessions[i].length = 0;
		}
	}

	return {
		sessions,
		fetchSessions,
		createSession,
		updateSession,
		deleteSession,
	};
}
