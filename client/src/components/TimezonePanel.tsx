import { useEffect, useState } from "react";
import { useWeatherStore } from "../store/weatherStore";

// IANA timezone → country mapping for multi-zone countries
const COUNTRY_ZONES: Record<string, string[]> = {
  US: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu"],
  RU: ["Europe/Moscow", "Asia/Yekaterinburg", "Asia/Novosibirsk", "Asia/Vladivostok"],
  AU: ["Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Adelaide", "Australia/Perth"],
  CA: ["America/Toronto", "America/Winnipeg", "America/Edmonton", "America/Vancouver"],
  BR: ["America/Sao_Paulo", "America/Manaus", "America/Fortaleza"],
  CN: ["Asia/Shanghai"],
  IN: ["Asia/Kolkata"],
  JP: ["Asia/Tokyo"],
  GB: ["Europe/London"],
  DE: ["Europe/Berlin"],
  FR: ["Europe/Paris"],
  ID: ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"],
  MX: ["America/Mexico_City", "America/Tijuana"],
};

function getZonesForCountry(code: string): string[] {
  return COUNTRY_ZONES[code] ?? [];
}

function formatTime(tz: string): { time: string; date: string; offset: string } {
  const now = new Date();
  try {
    const time = now.toLocaleTimeString("en-US", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const date = now.toLocaleDateString("en-US", {
      timeZone: tz,
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    // Compute UTC offset
    const utcDate = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
    const tzDate = new Date(now.toLocaleString("en-US", { timeZone: tz }));
    const diffMin = Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
    const sign = diffMin >= 0 ? "+" : "-";
    const h = Math.floor(Math.abs(diffMin) / 60).toString().padStart(2, "0");
    const m = (Math.abs(diffMin) % 60).toString().padStart(2, "0");
    return { time, date, offset: `UTC${sign}${h}:${m}` };
  } catch {
    return { time: "--:--:--", date: "--", offset: "UTC" };
  }
}

function ClockCard({ tz, highlight }: { tz: string; highlight: boolean }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const { time, date, offset } = formatTime(tz);
  const label = tz.split("/").pop()?.replace(/_/g, " ") ?? tz;

  return (
    <div className={`rounded-lg p-2.5 border transition-colors ${
      highlight
        ? "border-red-500/60 bg-red-500/10"
        : "border-slate-700/50 bg-slate-800/40"
    }`}>
      <div className="text-[10px] text-slate-400 truncate mb-0.5">{label}</div>
      <div className="text-lg font-mono font-bold text-slate-100 leading-none">{time}</div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-slate-500">{date}</span>
        <span className="text-[10px] text-blue-400 font-mono">{offset}</span>
      </div>
    </div>
  );
}

export default function TimezonePanel() {
  const selectedCountry = useWeatherStore((s) => s.selectedCountry);
  const weather = useWeatherStore((s) =>
    selectedCountry ? s.getByCountry(selectedCountry) : undefined
  );

  const zones = selectedCountry ? getZonesForCountry(selectedCountry) : [];

  if (!selectedCountry) {
    return (
      <div className="p-3 text-center">
        <div className="text-slate-500 text-xs mt-4">
          <div className="text-2xl mb-2">🌐</div>
          Click a country on the globe to see timezones
        </div>
      </div>
    );
  }

  return (
    <div className="p-3">
      {/* Country header */}
      <div className="mb-3">
        <div className="text-sm font-semibold text-slate-200">
          {weather?.country_name ?? selectedCountry}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5">
          {zones.length} timezone{zones.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Weather snapshot */}
      {weather && (
        <div className="mb-3 rounded-lg p-2.5 bg-blue-900/30 border border-blue-700/40">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-2xl font-bold text-white">{weather.temp_c}°C</span>
              <span className="text-xs text-slate-400 ml-2">feels {weather.feels_like_c}°C</span>
            </div>
            <div className="text-right text-xs text-slate-400">
              <div>{weather.condition_desc}</div>
              <div>💧 {weather.humidity_pct}%</div>
              <div>💨 {weather.wind_kph} km/h</div>
            </div>
          </div>
        </div>
      )}

      {/* Clocks */}
      <div className="space-y-2">
        {zones.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-4">No timezone data</div>
        ) : (
          zones.map((tz) => <ClockCard key={tz} tz={tz} highlight={false} />)
        )}
      </div>
    </div>
  );
}
