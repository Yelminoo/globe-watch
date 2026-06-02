import React, { useEffect, useState } from "react";
import { useWeatherStore } from "../store/weatherStore";

/* ─── Skeleton helpers ──────────────────────────────────────── */
function Skel({ w = "100%", h = 14, rounded = 6 }: { w?: string | number; h?: number; rounded?: number }) {
  return (
    <div
      className="animate-pulse bg-white/10 shrink-0"
      style={{ width: w, height: h, borderRadius: rounded }}
    />
  );
}

function ProgressBar({ active }: { active: boolean }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!active) { setPct(100); return; }
    setPct(0);
    // Fast rise to ~70% then slow creep — resets when active flips false
    const t1 = setTimeout(() => setPct(65), 80);
    const t2 = setTimeout(() => setPct(80), 1200);
    const t3 = setTimeout(() => setPct(90), 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [active]);

  return (
    <div className="h-0.5 w-full bg-white/5 overflow-hidden rounded-full">
      <div
        className="h-full rounded-full transition-all"
        style={{
          width: `${pct}%`,
          background: "linear-gradient(90deg,#3b82f6,#06b6d4)",
          transitionDuration: active ? (pct < 10 ? "80ms" : "1200ms") : "200ms",
          transitionTimingFunction: "ease-out",
        }}
      />
    </div>
  );
}

function SkeletonCard({ name }: { name: string }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Skel w={40} h={40} rounded={20} />
        <div className="flex flex-col gap-2 flex-1">
          <div className="text-sm font-bold text-white">{name}</div>
          <Skel w="55%" h={10} />
        </div>
      </div>
      {/* Temp */}
      <div className="flex items-end gap-3">
        <Skel w={90} h={48} rounded={8} />
        <div className="flex flex-col gap-2 pb-1 flex-1">
          <Skel w="60%" h={12} />
          <Skel w="40%" h={10} />
        </div>
        <div className="flex flex-col gap-1 pb-1 items-end">
          <Skel w={70} h={20} rounded={4} />
          <Skel w={50} h={10} />
        </div>
      </div>
      {/* Temp bar */}
      <Skel w="100%" h={6} rounded={3} />
      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-2 mt-1">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 py-2 rounded-lg bg-white/[0.03]">
            <Skel w={24} h={24} rounded={12} />
            <Skel w="65%" h={11} />
            <Skel w="50%" h={9} />
          </div>
        ))}
      </div>
      {/* Footer */}
      <Skel w="50%" h={10} rounded={4} />
    </div>
  );
}

/* ─── Live data helpers ─────────────────────────────────────── */
const CONDITION_ICON: Record<string, string> = {
  clear: "☀️", partly_cloudy: "⛅", cloudy: "☁️",
  rain: "🌧️", snow: "❄️", storm: "⛈️", fog: "🌫️", haze: "🌁",
};
const WIND_DIR = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
const degToCompass = (d: number) => WIND_DIR[Math.round(d / 22.5) % 16];

function uvLabel(uv: number) {
  if (uv <= 2) return { label: "Low", color: "#22c55e" };
  if (uv <= 5) return { label: "Moderate", color: "#facc15" };
  if (uv <= 7) return { label: "High", color: "#f97316" };
  if (uv <= 10) return { label: "Very High", color: "#ef4444" };
  return { label: "Extreme", color: "#a855f7" };
}

function LiveClock({ timezone }: { timezone: string }) {
  const [t, setT] = useState("");
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString("en-US", {
      timeZone: timezone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timezone]);
  return <span className="font-mono text-white tabular-nums">{t}</span>;
}

/* ─── Main component ────────────────────────────────────────── */
export default function WeatherDetailPanel() {
  const weather = useWeatherStore((s) => s.selectedWeather);
  const pending = useWeatherStore((s) => s.pendingLocation);
  const loading = useWeatherStore((s) => s.weatherLoading);
  const dismiss = useWeatherStore((s) => s.dismiss);

  // Neither loading nor data → nothing to show
  if (!pending && !weather) return null;

  const displayName = weather?.region ?? weather?.country_name ?? pending?.city_name ?? pending?.country_name ?? "";
  const isLoading = loading && !weather;

  const uv = weather ? uvLabel(weather.uv_index) : null;
  const tempPct = weather
    ? Math.max(0, Math.min(100, ((weather.temp_c + 30) / 75) * 100))
    : 0;
  const tempHue = Math.round((1 - tempPct / 100) * 240);
  const utcSign = weather && weather.utc_offset_hours >= 0 ? "+" : "";

  return (
    <div
      className="absolute bottom-16 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
      style={{ width: 340 }}
    >
      <div
        className="rounded-2xl overflow-hidden shadow-2xl border border-white/10"
        style={{ background: "rgba(8,18,35,0.93)", backdropFilter: "blur(20px)" }}
      >
        {/* Progress bar — runs while fetching */}
        <ProgressBar active={isLoading} />

        {isLoading ? (
          /* ── Skeleton state ── */
          <>
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-[11px] text-slate-400">Fetching live data…</span>
              </div>
              <button onClick={dismiss} className="text-slate-500 hover:text-white text-lg leading-none transition-colors">✕</button>
            </div>
            <SkeletonCard name={displayName} />
          </>
        ) : weather ? (
          /* ── Live data state ── */
          <>
            {/* Header */}
            <div className="flex items-start justify-between px-4 pt-4 pb-2">
              <div className="flex items-center gap-2.5">
                <span className="text-3xl">{CONDITION_ICON[weather.condition] ?? "🌤️"}</span>
                <div>
                  {weather.region ? (
                    <>
                      <div className="text-base font-bold text-white leading-tight">{weather.region}</div>
                      <div className="text-[11px] text-blue-400">{weather.country_name}</div>
                    </>
                  ) : (
                    <div className="text-base font-bold text-white leading-tight">{weather.country_name}</div>
                  )}
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {weather.lat.toFixed(1)}°, {weather.lon.toFixed(1)}° · UTC{utcSign}{weather.utc_offset_hours}
                  </div>
                </div>
              </div>
              <button onClick={dismiss} className="text-slate-500 hover:text-white text-lg leading-none mt-0.5 transition-colors">✕</button>
            </div>

            {/* Temp + condition + clock */}
            <div className="px-4 pb-2 flex items-end gap-3">
              <div className="text-5xl font-bold text-white tabular-nums leading-none">{weather.temp_c}°</div>
              <div className="pb-1">
                <div className="text-sm text-slate-300">{weather.condition_desc}</div>
                <div className="text-xs text-slate-400">Feels like {weather.feels_like_c}°C</div>
              </div>
              <div className="ml-auto text-right pb-1">
                <div className="text-lg font-medium"><LiveClock timezone={weather.timezone} /></div>
                <div className="text-[10px] text-slate-500">{weather.timezone.split("/").pop()?.replace(/_/g," ")}</div>
              </div>
            </div>

            {/* Temp bar */}
            <div className="px-4 pb-3">
              <div className="h-1.5 rounded-full bg-slate-700/60 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${tempPct}%`, background: `hsl(${tempHue},80%,55%)` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-600 mt-0.5">
                <span>−30°</span><span>+50°</span>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-px bg-white/5 border-t border-white/5">
              {[
                { icon: "💧", label: "Humidity",    value: `${weather.humidity_pct}%` },
                { icon: "💨", label: "Wind",        value: `${weather.wind_kph} km/h ${degToCompass(weather.wind_dir_deg)}` },
                { icon: "🌡️", label: "Pressure",   value: `${weather.pressure_hpa} hPa` },
                { icon: "🌧️", label: "Precip",     value: `${weather.precip_mm} mm` },
                { icon: "👁️", label: "Visibility", value: `${weather.visibility_km} km` },
                { icon: "☀️", label: "UV Index",   value: weather.uv_index, color: uv?.color, sub: uv?.label },
              ].map((s) => (
                <div key={s.label} className="flex flex-col items-center py-2.5 px-1 bg-white/[0.03]">
                  <span className="text-base mb-0.5">{s.icon}</span>
                  <div className="text-[11px] font-semibold text-white" style={s.color ? { color: s.color } : {}}>
                    {s.value}
                  </div>
                  {s.sub && <div className="text-[9px] font-medium" style={{ color: uv?.color }}>{s.sub}</div>}
                  <div className="text-[9px] text-slate-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 text-[10px] text-slate-500 text-center border-t border-white/5">
              Updated {weather.local_time?.slice(11, 16) ?? "--:--"} local · Open-Meteo
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
