import type { WeatherPayload, WeatherCondition } from "@shared/types";

function wmoToCondition(code: number): [WeatherCondition, string] {
  if (code === 0) return ["clear", "Clear sky"];
  if (code <= 2) return ["partly_cloudy", "Partly cloudy"];
  if (code === 3) return ["cloudy", "Overcast"];
  if (code <= 49) return ["fog", "Foggy"];
  if (code <= 59) return ["rain", "Drizzle"];
  if (code <= 69) return ["rain", "Rain"];
  if (code <= 79) return ["snow", "Snow"];
  if (code <= 82) return ["rain", "Rain showers"];
  if (code <= 84) return ["snow", "Snow showers"];
  if (code <= 99) return ["storm", "Thunderstorm"];
  return ["cloudy", "Unknown"];
}

export async function fetchWeatherForLocation(
  country_code: string,
  country_name: string,
  lat: number,
  lon: number,
  timezone: string
): Promise<WeatherPayload> {
  const url =
    `https://api.open-meteo.com/v1/forecast?` +
    `latitude=${lat}&longitude=${lon}&timezone=${encodeURIComponent(timezone)}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,` +
    `weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,uv_index,visibility` +
    `&wind_speed_unit=kmh&forecast_days=1`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const data = await res.json() as any;
  const c = data.current;
  const utcOffsetHours = (data.utc_offset_seconds ?? 0) / 3600;
  const [condition, condition_desc] = wmoToCondition(c.weather_code ?? 0);

  return {
    country_code,
    country_name,
    lat,
    lon,
    temp_c: Math.round((c.temperature_2m ?? 0) * 10) / 10,
    feels_like_c: Math.round((c.apparent_temperature ?? 0) * 10) / 10,
    humidity_pct: c.relative_humidity_2m ?? 0,
    wind_kph: Math.round((c.wind_speed_10m ?? 0) * 10) / 10,
    wind_dir_deg: c.wind_direction_10m ?? 0,
    precip_mm: c.precipitation ?? 0,
    pressure_hpa: Math.round(c.surface_pressure ?? 1013),
    uv_index: c.uv_index ?? 0,
    visibility_km: Math.round((c.visibility ?? 10000) / 1000),
    condition,
    condition_desc,
    timezone,
    local_time: c.time ?? new Date().toISOString(),
    utc_offset_hours: utcOffsetHours,
  };
}
