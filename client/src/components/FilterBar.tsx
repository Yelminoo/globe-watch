import { useFilterStore } from "../store/filterStore";
import type { HazardType, SeverityLevel } from "@shared/types";

const SEVERITIES: SeverityLevel[] = ["red", "orange", "green"];
const HAZARDS: HazardType[] = ["earthquake", "cyclone", "flood", "wildfire", "tsunami", "volcano"];

const SEV_COLOR: Record<SeverityLevel, string> = {
  red: "bg-red-500/20 text-red-400 border-red-500/40 data-[on=true]:bg-red-500 data-[on=true]:text-white",
  orange: "bg-orange-400/20 text-orange-400 border-orange-400/40 data-[on=true]:bg-orange-400 data-[on=true]:text-white",
  green: "bg-green-500/20 text-green-400 border-green-500/40 data-[on=true]:bg-green-500 data-[on=true]:text-white",
};

const HAZARD_EMOJI: Record<HazardType, string> = {
  earthquake: "🌍", cyclone: "🌀", flood: "🌊",
  wildfire: "🔥", tsunami: "🌊", volcano: "🌋",
};

export default function FilterBar() {
  const { filters, toggleSeverity, toggleHazard, setFilter, resetFilters } = useFilterStore();
  const hasFilters =
    filters.severities.length > 0 || filters.hazards.length > 0 ||
    filters.search !== "" || filters.dateFrom !== "" || filters.dateTo !== "";

  return (
    <div className="px-3 py-2 border-b border-slate-700/60 space-y-2 shrink-0">
      {/* Search */}
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">🔍</span>
        <input
          type="text"
          placeholder="Search alerts…"
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
          className="w-full bg-slate-800/60 border border-slate-700 rounded-lg pl-7 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-blue-500/60"
        />
      </div>

      {/* Severity toggles */}
      <div className="flex gap-1.5 flex-wrap">
        {SEVERITIES.map((s) => (
          <button
            key={s}
            data-on={filters.severities.includes(s).toString()}
            onClick={() => toggleSeverity(s)}
            className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold capitalize transition-colors ${SEV_COLOR[s]}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Hazard toggles */}
      <div className="flex gap-1 flex-wrap">
        {HAZARDS.map((h) => (
          <button
            key={h}
            data-on={filters.hazards.includes(h).toString()}
            onClick={() => toggleHazard(h)}
            className={`px-2 py-0.5 rounded-full border text-[11px] capitalize transition-colors ${
              filters.hazards.includes(h)
                ? "bg-blue-500 text-white border-blue-500"
                : "bg-slate-800/60 text-slate-400 border-slate-600"
            }`}
          >
            {HAZARD_EMOJI[h]} {h}
          </button>
        ))}
      </div>

      {/* Date range */}
      <div className="flex gap-1.5 items-center">
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => setFilter("dateFrom", e.target.value)}
          className="flex-1 bg-slate-800/60 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-300 outline-none focus:border-blue-500/60 [color-scheme:dark]"
        />
        <span className="text-slate-500 text-[10px]">→</span>
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) => setFilter("dateTo", e.target.value)}
          className="flex-1 bg-slate-800/60 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-300 outline-none focus:border-blue-500/60 [color-scheme:dark]"
        />
        {hasFilters && (
          <button
            onClick={resetFilters}
            className="text-[10px] text-slate-400 hover:text-red-400 transition-colors px-1.5 py-1 rounded border border-slate-700 hover:border-red-500/40"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
