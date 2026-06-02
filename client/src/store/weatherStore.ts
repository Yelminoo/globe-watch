import { create } from "zustand";
import type { WeatherPayload } from "@shared/types";

export interface PendingLocation {
  country_code: string;
  country_name: string;
  city_name?: string;
  lat: number;
  lon: number;
  timezone: string;
}

interface WeatherStore {
  locations: Map<string, WeatherPayload>;
  selectedCountry: string | null;
  selectedWeather: WeatherPayload | null;
  pendingLocation: PendingLocation | null;
  weatherLoading: boolean;
  setWeatherBatch: (batch: WeatherPayload[]) => void;
  selectCountry: (code: string | null) => void;
  selectWeather: (w: WeatherPayload | null) => void;
  openLocation: (loc: PendingLocation) => void;
  setWeatherLoading: (v: boolean) => void;
  dismiss: () => void;
  getByCountry: (code: string) => WeatherPayload | undefined;
  getAllByCountry: (code: string) => WeatherPayload[];
}

export const useWeatherStore = create<WeatherStore>((set, get) => ({
  locations: new Map(),
  selectedCountry: null,
  selectedWeather: null,
  pendingLocation: null,
  weatherLoading: false,

  setWeatherBatch: (batch) => {
    set((state) => {
      const next = new Map(state.locations);
      for (const w of batch) {
        const key = `${w.country_code}:${w.lat.toFixed(2)},${w.lon.toFixed(2)}`;
        next.set(key, w);
      }
      const sel = state.selectedWeather;
      if (sel) {
        const refreshed = batch.find(
          (w) => w.country_code === sel.country_code && Math.abs(w.lat - sel.lat) < 0.1
        );
        if (refreshed) return { locations: next, selectedWeather: refreshed };
      }
      return { locations: next };
    });
  },

  selectCountry: (code) =>
    set((state) => ({
      selectedCountry: code,
      selectedWeather: code === null ? null : state.selectedWeather,
    })),

  // Called on dot click — immediately shows skeleton, triggers fetch in GlobeCanvas
  openLocation: (loc) =>
    set({
      pendingLocation: loc,
      selectedWeather: null,
      weatherLoading: true,
      selectedCountry: loc.country_code,
    }),

  selectWeather: (w) =>
    set({
      selectedWeather: w,
      pendingLocation: w ? null : null,
      weatherLoading: false,
      selectedCountry: w?.country_code ?? null,
    }),

  setWeatherLoading: (v) => set({ weatherLoading: v }),

  dismiss: () =>
    set({
      selectedWeather: null,
      pendingLocation: null,
      weatherLoading: false,
      selectedCountry: null,
    }),

  getByCountry: (code) => {
    for (const w of get().locations.values()) {
      if (w.country_code === code) return w;
    }
    return undefined;
  },

  getAllByCountry: (code) => {
    const results: WeatherPayload[] = [];
    for (const w of get().locations.values()) {
      if (w.country_code === code) results.push(w);
    }
    return results;
  },
}));
