import { create } from "zustand";
import type { DisasterPayload } from "@shared/types";

const MAX_ALERTS = 100;

interface DisasterStore {
  alerts: DisasterPayload[];
  unreadCount: number;
  setDisasterBatch: (batch: DisasterPayload[]) => void;
  clearUnread: () => void;
}

export const useDisasterStore = create<DisasterStore>((set, get) => ({
  alerts: [],
  unreadCount: 0,

  setDisasterBatch: (incoming) => {
    set((state) => {
      const existingIds = new Set(state.alerts.map((a) => a.id));
      const newAlerts = incoming.filter((a) => !existingIds.has(a.id));

      if (newAlerts.length === 0) return state;

      // Notify for red alerts
      const redNew = newAlerts.filter((a) => a.severity === "red");
      if (redNew.length > 0 && "Notification" in window && Notification.permission === "granted") {
        redNew.slice(0, 3).forEach((a) => {
          new Notification(`🚨 ${a.hazard.toUpperCase()} ALERT`, {
            body: a.title,
            icon: "/globe-icon.svg",
          });
        });
      }

      const merged = [...newAlerts, ...state.alerts]
        .sort((a, b) => {
          const severityOrder = { red: 0, orange: 1, green: 2 };
          const sd = severityOrder[a.severity] - severityOrder[b.severity];
          if (sd !== 0) return sd;
          return new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime();
        })
        .slice(0, MAX_ALERTS);

      return {
        alerts: merged,
        unreadCount: state.unreadCount + newAlerts.length,
      };
    });
  },

  clearUnread: () => set({ unreadCount: 0 }),
}));
