import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { DisasterPayload, WeatherPayload } from "../types.js";

const DATA_DIR = join(process.cwd(), "data");
const DISASTER_FILE = join(DATA_DIR, "disaster_history.json");
const WEATHER_FILE = join(DATA_DIR, "weather_history.json");
const MAX_RECORDS = 2000;

interface DisasterRecord extends DisasterPayload {
  recorded_at: number;
}
interface WeatherRecord extends WeatherPayload {
  recorded_at: number;
}

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function loadFile<T>(path: string): T[] {
  try {
    if (!existsSync(path)) return [];
    return JSON.parse(readFileSync(path, "utf8")) as T[];
  } catch {
    return [];
  }
}

function saveFile<T>(path: string, data: T[]): void {
  try {
    writeFileSync(path, JSON.stringify(data), "utf8");
  } catch (err) {
    console.error("[history] write error:", (err as Error).message);
  }
}

export function appendDisasters(batch: DisasterPayload[]): void {
  ensureDir();
  const existing = loadFile<DisasterRecord>(DISASTER_FILE);
  const existingIds = new Set(existing.map((r) => r.id));
  const now = Date.now();
  const newRecords: DisasterRecord[] = batch
    .filter((d) => !existingIds.has(d.id))
    .map((d) => ({ ...d, recorded_at: now }));

  if (newRecords.length === 0) return;
  const next = [...newRecords, ...existing].slice(0, MAX_RECORDS);
  saveFile(DISASTER_FILE, next);
  console.log(`[history] stored ${newRecords.length} new disasters (total: ${next.length})`);
}

export function appendWeather(batch: WeatherPayload[]): void {
  ensureDir();
  const existing = loadFile<WeatherRecord>(WEATHER_FILE);
  const now = Date.now();
  const records: WeatherRecord[] = batch.map((w) => ({ ...w, recorded_at: now }));
  const next = [...records, ...existing].slice(0, MAX_RECORDS);
  saveFile(WEATHER_FILE, next);
}

export function getDisasterHistory(): DisasterRecord[] {
  return loadFile<DisasterRecord>(DISASTER_FILE);
}

export function getWeatherHistory(): WeatherRecord[] {
  return loadFile<WeatherRecord>(WEATHER_FILE);
}
