import { create } from "zustand";
import type { DisasterPayload, WeatherPayload } from "@shared/types";

const STORAGE_KEY_DISASTERS = "gw_disaster_history";
const STORAGE_KEY_WEATHER = "gw_weather_snapshots";
const MAX_DISASTER_HISTORY = 500;
const MAX_WEATHER_SNAPSHOTS = 200;

export interface DisasterRecord extends DisasterPayload {
  recorded_at: number; // unix ms when we first saw it
}

export interface WeatherSnapshot {
  recorded_at: number;
  country_code: string;
  country_name: string;
  temp_c: number;
  humidity_pct: number;
  wind_kph: number;
  precip_mm: number;
  condition: string;
  pressure_hpa: number;
}

function loadFromStorage<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T[];
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // quota exceeded — clear oldest half
    try {
      localStorage.setItem(key, JSON.stringify((data as any[]).slice(data.length / 2)));
    } catch {}
  }
}

interface HistoryStore {
  disasterHistory: DisasterRecord[];
  weatherSnapshots: WeatherSnapshot[];
  addDisasters: (batch: DisasterPayload[]) => void;
  addWeatherSnapshot: (batch: WeatherPayload[]) => void;
  clearHistory: () => void;
}

export const useHistoryStore = create<HistoryStore>((set, get) => ({
  disasterHistory: loadFromStorage<DisasterRecord>(STORAGE_KEY_DISASTERS, []),
  weatherSnapshots: loadFromStorage<WeatherSnapshot>(STORAGE_KEY_WEATHER, []),

  addDisasters: (batch) => {
    const now = Date.now();
    const existing = get().disasterHistory;
    const existingIds = new Set(existing.map((r) => r.id));
    const newRecords: DisasterRecord[] = batch
      .filter((d) => !existingIds.has(d.id))
      .map((d) => ({ ...d, recorded_at: now }));

    if (newRecords.length === 0) return;

    const next = [...newRecords, ...existing].slice(0, MAX_DISASTER_HISTORY);
    saveToStorage(STORAGE_KEY_DISASTERS, next);
    set({ disasterHistory: next });
  },

  addWeatherSnapshot: (batch) => {
    const now = Date.now();
    const snapshots: WeatherSnapshot[] = batch.map((w) => ({
      recorded_at: now,
      country_code: w.country_code,
      country_name: w.country_name,
      temp_c: w.temp_c,
      humidity_pct: w.humidity_pct,
      wind_kph: w.wind_kph,
      precip_mm: w.precip_mm,
      condition: w.condition,
      pressure_hpa: w.pressure_hpa,
    }));

    const next = [...snapshots, ...get().weatherSnapshots].slice(0, MAX_WEATHER_SNAPSHOTS);
    saveToStorage(STORAGE_KEY_WEATHER, next);
    set({ weatherSnapshots: next });
  },

  clearHistory: () => {
    localStorage.removeItem(STORAGE_KEY_DISASTERS);
    localStorage.removeItem(STORAGE_KEY_WEATHER);
    set({ disasterHistory: [], weatherSnapshots: [] });
  },
}));
