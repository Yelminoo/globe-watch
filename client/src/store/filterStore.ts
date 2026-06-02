import { create } from "zustand";
import type { HazardType, SeverityLevel } from "@shared/types";

export interface FilterState {
  severities: SeverityLevel[];
  hazards: HazardType[];
  countries: string[];
  search: string;
  dateFrom: string; // ISO date string or ""
  dateTo: string;
}

interface FilterStore {
  filters: FilterState;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  toggleSeverity: (s: SeverityLevel) => void;
  toggleHazard: (h: HazardType) => void;
  resetFilters: () => void;
}

const DEFAULT: FilterState = {
  severities: [],
  hazards: [],
  countries: [],
  search: "",
  dateFrom: "",
  dateTo: "",
};

export const useFilterStore = create<FilterStore>((set, get) => ({
  filters: { ...DEFAULT },

  setFilter: (key, value) =>
    set((s) => ({ filters: { ...s.filters, [key]: value } })),

  toggleSeverity: (s) => {
    const cur = get().filters.severities;
    set((state) => ({
      filters: {
        ...state.filters,
        severities: cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s],
      },
    }));
  },

  toggleHazard: (h) => {
    const cur = get().filters.hazards;
    set((state) => ({
      filters: {
        ...state.filters,
        hazards: cur.includes(h) ? cur.filter((x) => x !== h) : [...cur, h],
      },
    }));
  },

  resetFilters: () => set({ filters: { ...DEFAULT } }),
}));
