import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from "recharts";
import { useHistoryStore } from "../store/historyStore";
import { useFilterStore } from "../store/filterStore";
import type { HazardType, SeverityLevel } from "@shared/types";

const SEV_COLORS: Record<SeverityLevel, string> = {
  red: "#ef4444",
  orange: "#f97316",
  green: "#22c55e",
};

const HAZARD_COLORS: Record<HazardType, string> = {
  earthquake: "#f59e0b",
  cyclone: "#8b5cf6",
  flood: "#3b82f6",
  wildfire: "#f97316",
  tsunami: "#06b6d4",
  volcano: "#dc2626",
};

const HAZARD_EMOJI: Record<string, string> = {
  earthquake: "🌍", cyclone: "🌀", flood: "🌊",
  wildfire: "🔥", tsunami: "🌊", volcano: "🌋",
};

type TimeRange = "24h" | "7d" | "30d" | "all";

const RANGE_MS: Record<TimeRange, number> = {
  "24h": 86_400_000,
  "7d": 7 * 86_400_000,
  "30d": 30 * 86_400_000,
  all: Infinity,
};

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
      <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-xl font-bold ${color ?? "text-white"}`}>{value}</div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

const CustomTooltipStyle = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: "8px",
  fontSize: "11px",
  color: "#e2e8f0",
};

export default function AnalyticsTab() {
  const { disasterHistory, weatherSnapshots, clearHistory } = useHistoryStore();
  const { filters } = useFilterStore();
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const cutoff = Date.now() - RANGE_MS[timeRange];

  // Apply time + active filters to history
  const filtered = useMemo(() => {
    return disasterHistory.filter((d) => {
      if (d.recorded_at < cutoff) return false;
      if (filters.severities.length > 0 && !filters.severities.includes(d.severity)) return false;
      if (filters.hazards.length > 0 && !filters.hazards.includes(d.hazard)) return false;
      if (filters.search && !d.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
      return true;
    });
  }, [disasterHistory, cutoff, filters]);

  // Severity breakdown
  const severityData = useMemo(() => {
    const counts = { red: 0, orange: 0, green: 0 };
    filtered.forEach((d) => counts[d.severity]++);
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  // Hazard breakdown
  const hazardData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((d) => { counts[d.hazard] = (counts[d.hazard] ?? 0) + 1; });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count, emoji: HAZARD_EMOJI[name] ?? "❓" }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  // Events over time (bucket by day)
  const timelineData = useMemo(() => {
    const buckets: Record<string, { date: string; red: number; orange: number; green: number }> = {};
    filtered.forEach((d) => {
      const day = new Date(d.recorded_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (!buckets[day]) buckets[day] = { date: day, red: 0, orange: 0, green: 0 };
      buckets[day][d.severity]++;
    });
    return Object.values(buckets).slice(-14);
  }, [filtered]);

  // Top affected countries
  const countryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((d) => {
      d.affected_countries.forEach((c) => { counts[c] = (counts[c] ?? 0) + 1; });
    });
    return Object.entries(counts)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filtered]);

  // Weather stats
  const weatherStats = useMemo(() => {
    const cutoffW = Date.now() - RANGE_MS[timeRange];
    const recent = weatherSnapshots.filter((w) => w.recorded_at >= cutoffW);
    const byCountry: Record<string, { temps: number[]; humidities: number[]; name: string }> = {};
    recent.forEach((w) => {
      if (!byCountry[w.country_code]) byCountry[w.country_code] = { temps: [], humidities: [], name: w.country_name };
      byCountry[w.country_code].temps.push(w.temp_c);
      byCountry[w.country_code].humidities.push(w.humidity_pct);
    });
    return Object.entries(byCountry)
      .map(([code, d]) => ({
        code,
        name: d.name,
        avg_temp: Math.round((d.temps.reduce((a, b) => a + b, 0) / d.temps.length) * 10) / 10,
        avg_humidity: Math.round(d.humidities.reduce((a, b) => a + b, 0) / d.humidities.length),
        samples: d.temps.length,
      }))
      .sort((a, b) => b.avg_temp - a.avg_temp)
      .slice(0, 10);
  }, [weatherSnapshots, timeRange]);

  const redCount = filtered.filter((d) => d.severity === "red").length;
  const orangeCount = filtered.filter((d) => d.severity === "orange").length;

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3 py-3 space-y-4">
      {/* Time range selector */}
      <div className="flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold text-slate-300">Analytics</span>
        <div className="flex gap-1">
          {(["24h", "7d", "30d", "all"] as TimeRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                timeRange === r ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-2 shrink-0">
        <StatCard label="Total Events" value={filtered.length} sub={`in ${timeRange}`} />
        <StatCard label="Red Alerts" value={redCount} color="text-red-400" sub="critical" />
        <StatCard label="Orange" value={orangeCount} color="text-orange-400" sub="moderate" />
        <StatCard label="Locations" value={countryData.length} sub="countries" />
      </div>

      {/* Severity pie */}
      {filtered.length > 0 && (
        <div className="shrink-0">
          <div className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">Severity Split</div>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie
                data={severityData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={60}
                paddingAngle={3}
                dataKey="value"
              >
                {severityData.map((entry) => (
                  <Cell key={entry.name} fill={SEV_COLORS[entry.name as SeverityLevel]} />
                ))}
              </Pie>
              <Tooltip contentStyle={CustomTooltipStyle} />
              <Legend
                iconSize={8}
                wrapperStyle={{ fontSize: "11px", color: "#94a3b8" }}
                formatter={(value) => <span style={{ color: "#94a3b8", textTransform: "capitalize" }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Hazard bar chart */}
      {hazardData.length > 0 && (
        <div className="shrink-0">
          <div className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">By Hazard Type</div>
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={hazardData} layout="vertical" margin={{ left: -10 }}>
              <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={70}
                tickFormatter={(v) => `${HAZARD_EMOJI[v] ?? ""} ${v}`}
              />
              <Tooltip contentStyle={CustomTooltipStyle} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {hazardData.map((entry) => (
                  <Cell key={entry.name} fill={HAZARD_COLORS[entry.name as HazardType] ?? "#6366f1"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Timeline chart */}
      {timelineData.length > 1 && (
        <div className="shrink-0">
          <div className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">Events Over Time</div>
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={timelineData} margin={{ left: -20, right: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={CustomTooltipStyle} />
              <Line type="monotone" dataKey="red" stroke="#ef4444" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="orange" stroke="#f97316" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="green" stroke="#22c55e" dot={false} strokeWidth={1.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top countries */}
      {countryData.length > 0 && (
        <div className="shrink-0">
          <div className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">Top Affected Countries</div>
          <div className="space-y-1.5">
            {countryData.map(({ country, count }, i) => {
              const pct = Math.round((count / filtered.length) * 100);
              return (
                <div key={country}>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-300">{country}</span>
                    <span className="text-slate-500">{count} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weather stats table */}
      {weatherStats.length > 0 && (
        <div className="shrink-0">
          <div className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">Avg Weather by Country</div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-slate-500 border-b border-slate-700/50">
                  <th className="text-left pb-1 font-medium">Country</th>
                  <th className="text-right pb-1 font-medium">Temp</th>
                  <th className="text-right pb-1 font-medium">Hum</th>
                </tr>
              </thead>
              <tbody>
                {weatherStats.map((w) => (
                  <tr key={w.code} className="border-b border-slate-800/50">
                    <td className="py-1 text-slate-300 truncate max-w-[100px]">{w.name}</td>
                    <td className="py-1 text-right font-mono" style={{
                      color: w.avg_temp > 30 ? "#f87171" : w.avg_temp > 20 ? "#fbbf24" : w.avg_temp > 10 ? "#86efac" : "#93c5fd"
                    }}>
                      {w.avg_temp}°C
                    </td>
                    <td className="py-1 text-right font-mono text-blue-300">{w.avg_humidity}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty state */}
      {filtered.length === 0 && disasterHistory.length === 0 && (
        <div className="text-center text-slate-500 text-xs py-8">
          <div className="text-3xl mb-2">📊</div>
          <div>No historical data yet.</div>
          <div className="text-[10px] mt-1">Data accumulates as events stream in.</div>
        </div>
      )}

      {/* Storage info + clear */}
      <div className="shrink-0 pt-2 border-t border-slate-700/50">
        <div className="flex items-center justify-between text-[10px] text-slate-500">
          <span>{disasterHistory.length} records stored · {weatherSnapshots.length} weather snapshots</span>
          {showClearConfirm ? (
            <div className="flex gap-1.5">
              <button onClick={() => { clearHistory(); setShowClearConfirm(false); }}
                className="text-red-400 hover:text-red-300">Confirm</button>
              <button onClick={() => setShowClearConfirm(false)} className="text-slate-400">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setShowClearConfirm(true)} className="text-slate-500 hover:text-red-400 transition-colors">
              Clear history
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
