import { create } from "zustand";

interface UIStore {
  showCityMarkers: boolean;
  toggleCityMarkers: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  showCityMarkers: true,
  toggleCityMarkers: () => set((s) => ({ showCityMarkers: !s.showCityMarkers })),
}));
