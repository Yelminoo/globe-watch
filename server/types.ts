export type HazardType = "earthquake" | "cyclone" | "flood" | "wildfire" | "tsunami" | "volcano";
export type SeverityLevel = "green" | "orange" | "red";
export type DataSource = "USGS" | "GDACS" | "FIRMS" | "PTWC" | "NWS";
export type WeatherCondition = "clear" | "partly_cloudy" | "cloudy" | "rain" | "snow" | "storm" | "fog" | "haze";

export interface WeatherPayload {
  country_code: string;
  country_name: string;
  region?: string;
  lat: number;
  lon: number;
  temp_c: number;
  feels_like_c: number;
  humidity_pct: number;
  wind_kph: number;
  wind_dir_deg: number;
  precip_mm: number;
  pressure_hpa: number;
  uv_index: number;
  visibility_km: number;
  condition: WeatherCondition;
  condition_desc: string;
  timezone: string;
  local_time: string;
  utc_offset_hours: number;
}

export interface DisasterPayload {
  id: string;
  source: DataSource;
  hazard: HazardType;
  severity: SeverityLevel;
  title: string;
  description: string;
  lat: number;
  lon: number;
  affected_countries: string[];
  magnitude?: number;
  depth_km?: number;
  wind_speed_kph?: number;
  url: string;
  issued_at: string;
}

export interface TimezoneInfo {
  country_code: string;
  country_name: string;
  timezone: string;
  utc_offset: string;
  current_time: string;
  is_dst: boolean;
}

export type GlobeEventType = "weather" | "disaster" | "weather_batch" | "disaster_batch" | "ping";

export interface GlobeEvent {
  type: GlobeEventType;
  ts: number;
  payload: WeatherPayload | DisasterPayload | WeatherPayload[] | DisasterPayload[] | Record<string, never>;
}
