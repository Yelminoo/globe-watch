import { useEffect, useMemo } from "react";
import { useDisasterStore } from "../store/disasterStore";
import { useFilterStore } from "../store/filterStore";
import type { DisasterPayload, HazardType, SeverityLevel } from "@shared/types";

const HAZARD_EMOJI: Record<HazardType, string> = {
  earthquake: "🌍",
  cyclone: "🌀",
  flood: "🌊",
  wildfire: "🔥",
  tsunami: "🌊",
  volcano: "🌋",
};

const SEVERITY_CLASSES: Record<SeverityLevel, string> = {
  red: "border-red-500 bg-red-500/10",
  orange: "border-orange-400 bg-orange-400/10",
  green: "border-green-500 bg-green-500/10",
};

const SEVERITY_BADGE: Record<SeverityLevel, string> = {
  red: "bg-red-500 text-white",
  orange: "bg-orange-400 text-white",
  green: "bg-green-500 text-white",
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function AlertCard({ alert }: { alert: DisasterPayload }) {
  return (
    <div className={`alert-card-enter border-l-2 rounded-r p-2.5 mb-2 ${SEVERITY_CLASSES[alert.severity]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-base">{HAZARD_EMOJI[alert.hazard]}</span>
          <span className="text-xs font-semibold text-slate-200 truncate">{alert.title}</span>
        </div>
        <span className={`shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${SEVERITY_BADGE[alert.severity]}`}>
          {alert.severity}
        </span>
      </div>
      {alert.description && (
        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{alert.description}</p>
      )}
      <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-500">
        <span className="uppercase tracking-wider">{alert.source}</span>
        <span>{timeAgo(alert.issued_at)}</span>
      </div>
    </div>
  );
}

export default function AlertSidebar() {
  const { alerts, unreadCount, clearUnread } = useDisasterStore();
  const { filters } = useFilterStore();

  useEffect(() => {
    clearUnread();
  }, [alerts.length]);

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (filters.severities.length > 0 && !filters.severities.includes(a.severity)) return false;
      if (filters.hazards.length > 0 && !filters.hazards.includes(a.hazard)) return false;
      if (filters.search && !a.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.dateFrom && new Date(a.issued_at) < new Date(filters.dateFrom)) return false;
      if (filters.dateTo && new Date(a.issued_at) > new Date(filters.dateTo + "T23:59:59")) return false;
      return true;
    });
  }, [alerts, filters]);

  const red = alerts.filter((a) => a.severity === "red");
  const orange = alerts.filter((a) => a.severity === "orange");
  const green = alerts.filter((a) => a.severity === "green");

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700/60 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-200">Alerts</span>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              +{unreadCount}
            </span>
          )}
        </div>
        <span className="text-[10px] text-slate-500">
          {filtered.length !== alerts.length ? `${filtered.length}/${alerts.length}` : alerts.length} events
        </span>
      </div>

      {/* Summary pills */}
      <div className="flex gap-1.5 px-3 py-2 shrink-0">
        <span className="flex items-center gap-1 text-[11px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
          🔴 {red.length}
        </span>
        <span className="flex items-center gap-1 text-[11px] bg-orange-400/20 text-orange-400 px-2 py-0.5 rounded-full">
          🟠 {orange.length}
        </span>
        <span className="flex items-center gap-1 text-[11px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
          🟢 {green.length}
        </span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-3 pb-3">
        {alerts.length === 0 ? (
          <div className="text-center text-slate-500 text-xs mt-8">
            <div className="text-2xl mb-2">🛰️</div>
            No active alerts
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-slate-500 text-xs mt-8">
            <div className="text-2xl mb-2">🔍</div>
            No alerts match filters
          </div>
        ) : (
          filtered.map((a) => <AlertCard key={a.id} alert={a} />)
        )}
      </div>
    </div>
  );
}
