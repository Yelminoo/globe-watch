import { useState, useEffect } from "react";
import GlobeCanvas from "./components/GlobeCanvas";
import AlertSidebar from "./components/AlertSidebar";
import TimezonePanel from "./components/TimezonePanel";
import AnalyticsTab from "./components/AnalyticsTab";
import WeatherDetailPanel from "./components/WeatherDetailPanel";
import FilterBar from "./components/FilterBar";
import ConnectionStatus from "./components/ConnectionStatus";
import { useGlobeWebSocket } from "./hooks/useGlobeWebSocket";
import { useWeatherStore } from "./store/weatherStore";
import { useDisasterStore } from "./store/disasterStore";
import { useUIStore } from "./store/uiStore";

type Panel = "alerts" | "analytics" | "timezone";

export default function App() {
  const { status } = useGlobeWebSocket();
  const [activePanel, setActivePanel] = useState<Panel>("alerts");
  const alertCount = useDisasterStore((s) => s.alerts.length);
  const unread = useDisasterStore((s) => s.unreadCount);
  const selectedWeather = useWeatherStore((s) => s.selectedWeather);
  const pendingLocation = useWeatherStore((s) => s.pendingLocation);
  const dismiss = useWeatherStore((s) => s.dismiss);
  const locationCount = useWeatherStore((s) => s.locations.size);
  const showCityMarkers = useUIStore((s) => s.showCityMarkers);
  const toggleCityMarkers = useUIStore((s) => s.toggleCityMarkers);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  return (
    <div className="flex w-full h-full overflow-hidden bg-[#020b18]">
      {/* Globe — takes all remaining space */}
      <div className="flex-1 relative min-w-0 overflow-hidden">
        <GlobeCanvas />

        {/* Weather overlay — floats above the globe */}
        <WeatherDetailPanel />

        {/* Top bar */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-sm">
              🌍
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-none">GlobeWatch</div>
              <div className="text-[10px] text-slate-400">Live Weather & Disaster Monitor</div>
            </div>
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            {(selectedWeather || pendingLocation) && (
              <button
                onClick={dismiss}
                className="text-[11px] text-slate-400 hover:text-white bg-slate-800/80 border border-slate-700 px-2 py-1 rounded-full transition-colors flex items-center gap-1.5"
              >
                <span>{selectedWeather?.country_name ?? pendingLocation?.country_name}</span>
                {selectedWeather
                  ? <span className="font-mono text-blue-400">{selectedWeather.temp_c}°C</span>
                  : <span className="text-blue-400 animate-pulse">…</span>
                }
                <span>✕</span>
              </button>
            )}
            <ConnectionStatus status={status} />
          </div>
        </div>

        {/* City marker toggle — bottom-left */}
        <div className="absolute bottom-16 left-4 pointer-events-auto z-20">
          <button
            onClick={toggleCityMarkers}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-all ${
              showCityMarkers
                ? "bg-blue-600/80 border-blue-500 text-white"
                : "bg-slate-900/70 border-slate-600 text-slate-400 hover:text-slate-200"
            }`}
          >
            {/* Toggle knob */}
            <span className="relative inline-flex w-7 h-4 shrink-0">
              <span className={`absolute inset-0 rounded-full transition-colors ${showCityMarkers ? "bg-blue-400/40" : "bg-slate-700"}`} />
              <span className={`absolute top-0.5 w-3 h-3 rounded-full shadow transition-all ${
                showCityMarkers ? "left-3.5 bg-white" : "left-0.5 bg-slate-400"
              }`} />
            </span>
            🌆 City markers
            {locationCount > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${showCityMarkers ? "bg-blue-500/40 text-blue-200" : "bg-slate-700 text-slate-500"}`}>
                {locationCount}
              </span>
            )}
          </button>
        </div>

        {/* Click hint — only shown when markers visible and nothing open */}
        {showCityMarkers && !selectedWeather && !pendingLocation && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="text-[11px] text-slate-500 bg-slate-900/60 backdrop-blur px-3 py-1.5 rounded-full border border-slate-700/40">
              Click any city dot for live weather
            </div>
          </div>
        )}
      </div>

      {/* Right sidebar — 3 tabs */}
      <div className="w-72 shrink-0 flex flex-col border-l border-slate-700/60 bg-slate-900/60 backdrop-blur">
        <div className="flex border-b border-slate-700/60 shrink-0">
          <button
            onClick={() => setActivePanel("alerts")}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors relative ${
              activePanel === "alerts" ? "text-white bg-slate-800/60" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            🚨 Alerts
            {unread > 0 && (
              <span className="absolute top-1.5 right-1 bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
          <button
            onClick={() => setActivePanel("analytics")}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
              activePanel === "analytics" ? "text-white bg-slate-800/60" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            📊 Analytics
          </button>
          <button
            onClick={() => setActivePanel("timezone")}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
              activePanel === "timezone" ? "text-white bg-slate-800/60" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            🌐 Zones
          </button>
        </div>

        {activePanel === "alerts" && <FilterBar />}

        <div className="flex-1 overflow-hidden">
          {activePanel === "alerts" && <AlertSidebar />}
          {activePanel === "analytics" && <AnalyticsTab />}
          {activePanel === "timezone" && <TimezonePanel />}
        </div>

        <div className="shrink-0 px-3 py-2 border-t border-slate-700/60 text-[10px] text-slate-500 flex justify-between">
          <span>{alertCount} live events</span>
          <span>Open-Meteo · USGS · GDACS</span>
        </div>
      </div>
    </div>
  );
}
