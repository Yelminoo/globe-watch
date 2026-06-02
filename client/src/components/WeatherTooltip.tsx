import type { WeatherPayload } from "@shared/types";

interface Props {
  weather: WeatherPayload;
  x: number;
  y: number;
}

const CONDITION_ICON: Record<string, string> = {
  clear: "☀️",
  partly_cloudy: "⛅",
  cloudy: "☁️",
  rain: "🌧️",
  snow: "❄️",
  storm: "⛈️",
  fog: "🌫️",
  haze: "🌁",
};

export default function WeatherTooltip({ weather, x, y }: Props) {
  const icon = CONDITION_ICON[weather.condition] ?? "🌤️";

  // Keep tooltip on screen
  const left = x + 16;
  const top = y - 20;

  return (
    <div
      className="fixed z-50 pointer-events-none select-none"
      style={{ left, top }}
    >
      <div className="bg-slate-900/95 backdrop-blur border border-slate-600 rounded-xl p-3 shadow-2xl min-w-[200px]">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{icon}</span>
          <div>
            <div className="text-sm font-semibold text-white">{weather.country_name}</div>
            <div className="text-[10px] text-slate-400">{weather.condition_desc}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <div className="text-slate-400">Temperature</div>
          <div className="text-white font-mono">{weather.temp_c}°C</div>

          <div className="text-slate-400">Feels like</div>
          <div className="text-white font-mono">{weather.feels_like_c}°C</div>

          <div className="text-slate-400">Humidity</div>
          <div className="text-white font-mono">{weather.humidity_pct}%</div>

          <div className="text-slate-400">Wind</div>
          <div className="text-white font-mono">{weather.wind_kph} km/h</div>

          <div className="text-slate-400">Pressure</div>
          <div className="text-white font-mono">{weather.pressure_hpa} hPa</div>

          <div className="text-slate-400">UV Index</div>
          <div className="text-white font-mono">{weather.uv_index}</div>

          <div className="text-slate-400">Visibility</div>
          <div className="text-white font-mono">{weather.visibility_km} km</div>

          <div className="text-slate-400">Precip</div>
          <div className="text-white font-mono">{weather.precip_mm} mm</div>
        </div>

        <div className="mt-2 pt-2 border-t border-slate-700 text-[10px] text-slate-500 font-mono">
          🕐 {weather.local_time?.slice(11, 16) ?? "--:--"} local · {weather.timezone}
        </div>
      </div>
    </div>
  );
}
