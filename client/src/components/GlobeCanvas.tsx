import { useEffect, useRef, useState, useCallback } from "react";
import { useWeatherStore } from "../store/weatherStore";
import { useDisasterStore } from "../store/disasterStore";
import { useUIStore } from "../store/uiStore";
import { fetchWeatherForLocation } from "../lib/fetchWeather";
import WeatherTooltip from "./WeatherTooltip";
import type { WeatherPayload, DisasterPayload } from "@shared/types";

// Dynamic import Globe.gl (it accesses window at module level)
let GlobeGL: any = null;

const SEVERITY_COLOR: Record<string, string> = {
  red: "rgba(239,68,68,0.9)",
  orange: "rgba(249,115,22,0.9)",
  green: "rgba(34,197,94,0.9)",
};

const SEVERITY_RING_COLOR: Record<string, string> = {
  red: "rgba(239,68,68,0.4)",
  orange: "rgba(249,115,22,0.4)",
  green: "rgba(34,197,94,0.4)",
};

const HAZARD_LABEL: Record<string, string> = {
  earthquake: "EQ",
  cyclone: "CY",
  flood: "FL",
  wildfire: "WF",
  tsunami: "TS",
  volcano: "VO",
};

function tempToColor(tempC: number): string {
  // Map temp range -30°C to +45°C → hue 240 (blue) to 0 (red)
  const t = Math.min(Math.max(tempC, -30), 45);
  const ratio = (t + 30) / 75;
  const hue = Math.round((1 - ratio) * 240);
  return `hsla(${hue}, 80%, 55%, 0.7)`;
}

export default function GlobeCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [tooltip, setTooltip] = useState<{ weather: WeatherPayload; x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [spinning, setSpinning] = useState(true);
  const [spinHint, setSpinHint] = useState<"paused" | "resumed" | null>(null);
  const spinHintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRightClick = useRef<number>(0);

  const locations = useWeatherStore((s) => s.locations);
  const openLocation = useWeatherStore((s) => s.openLocation);
  const selectWeather = useWeatherStore((s) => s.selectWeather);
  const alerts = useDisasterStore((s) => s.alerts);
  const showCityMarkers = useUIStore((s) => s.showCityMarkers);

  // Init globe
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    import("globe.gl").then((mod) => {
      GlobeGL = mod.default;

      // Use rAF to ensure flex layout has settled before reading dimensions
      requestAnimationFrame(() => {
        if (!container) return;
        const globe = GlobeGL()(container);

        globe
          .globeImageUrl("/earth-night.jpg")
          .bumpImageUrl("/earth-topology.png")
          .backgroundImageUrl("/night-sky.png")
          .showGraticules(false)
          .showAtmosphere(true)
          .atmosphereColor("#1e64dc")
          .atmosphereAltitude(0.15)
          .width(container.clientWidth)
          .height(container.clientHeight);

        globe.controls().autoRotate = true;
        globe.controls().autoRotateSpeed = 0.4;
        globe.controls().enableDamping = true;

        globeRef.current = globe;
        setLoaded(true);

        // ResizeObserver keeps globe sized to its flex container
        const ro = new ResizeObserver(() => {
          if (globeRef.current && container) {
            globeRef.current
              .width(container.clientWidth)
              .height(container.clientHeight);
          }
        });
        ro.observe(container);
        (globe as any).__ro = ro;
      });
    });

    return () => {
      (globeRef.current as any)?.__ro?.disconnect();
      globeRef.current?._destructor?.();
    };
  }, []);

  // Double right-click → toggle spin
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      const now = Date.now();
      if (now - lastRightClick.current < 400) {
        // Double right-click detected
        const globe = globeRef.current;
        if (!globe) return;
        const next = !globe.controls().autoRotate;
        globe.controls().autoRotate = next;
        setSpinning(next);
        if (spinHintTimer.current) clearTimeout(spinHintTimer.current);
        setSpinHint(next ? "resumed" : "paused");
        spinHintTimer.current = setTimeout(() => setSpinHint(null), 1800);
        lastRightClick.current = 0; // reset so triple-click doesn't re-trigger
      } else {
        lastRightClick.current = now;
      }
    };

    el.addEventListener("contextmenu", handleContextMenu);
    return () => {
      el.removeEventListener("contextmenu", handleContextMenu);
      if (spinHintTimer.current) clearTimeout(spinHintTimer.current);
    };
  }, []);

  // Update weather points — respects showCityMarkers toggle
  useEffect(() => {
    if (!globeRef.current || !loaded) return;
    const points = showCityMarkers ? Array.from(locations.values()) : [];

    globeRef.current
      .pointsData(points)
      .pointLat((d: WeatherPayload) => d.lat)
      .pointLng((d: WeatherPayload) => d.lon)
      .pointAltitude(0.015)
      .pointRadius(0.35)
      .pointColor((d: WeatherPayload) => tempToColor(d.temp_c))
      .pointLabel(() => "")
      .onPointHover((point: WeatherPayload | null, ev: MouseEvent | null) => {
        if (point && ev) {
          setTooltip({ weather: point, x: ev.clientX, y: ev.clientY });
        } else {
          setTooltip(null);
        }
      })
      .onPointClick((point: WeatherPayload) => {
        // Immediately open skeleton overlay then fetch fresh data
        openLocation({
          country_code: point.country_code,
          country_name: point.country_name,
          city_name: point.region,
          lat: point.lat,
          lon: point.lon,
          timezone: point.timezone,
        });
        globeRef.current?.pointOfView(
          { lat: point.lat, lng: point.lon, altitude: 1.5 },
          1000
        );
        fetchWeatherForLocation(
          point.country_code, point.country_name,
          point.lat, point.lon, point.timezone
        )
          .then((w) => selectWeather(w))
          .catch(() => selectWeather(point)); // fall back to cached data on error
      });
  }, [locations, loaded, showCityMarkers]);

  // Update disaster rings
  useEffect(() => {
    if (!globeRef.current || !loaded) return;

    globeRef.current
      .ringsData(alerts.slice(0, 50))
      .ringLat((d: DisasterPayload) => d.lat)
      .ringLng((d: DisasterPayload) => d.lon)
      .ringMaxRadius((d: DisasterPayload) => (d.severity === "red" ? 4 : d.severity === "orange" ? 3 : 2))
      .ringPropagationSpeed((d: DisasterPayload) => (d.severity === "red" ? 2 : 1))
      .ringRepeatPeriod((d: DisasterPayload) => (d.severity === "red" ? 800 : 1400))
      .ringColor((d: DisasterPayload) => (t: number) => {
        const c = SEVERITY_RING_COLOR[d.severity];
        return c.replace(/[\d.]+\)$/, `${1 - t})`);
      });

    // Labels on top of rings
    globeRef.current
      .labelsData(alerts.slice(0, 30))
      .labelLat((d: DisasterPayload) => d.lat)
      .labelLng((d: DisasterPayload) => d.lon)
      .labelText((d: DisasterPayload) => HAZARD_LABEL[d.hazard] ?? "?")
      .labelSize(0.6)
      .labelColor((d: DisasterPayload) => SEVERITY_COLOR[d.severity])
      .labelDotRadius(0.3)
      .labelAltitude(0.01)
      .labelResolution(2);
  }, [alerts, loaded]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (tooltip) {
        setTooltip((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      }
    },
    [tooltip]
  );

  return (
    <div className="relative w-full h-full overflow-hidden" onMouseMove={handleMouseMove}>
      <div ref={containerRef} id="globe-container" className="w-full h-full overflow-hidden" />

      {/* Loading overlay */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#020b18]">
          <div className="text-center">
            <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <div className="text-slate-400 text-sm">Loading globe…</div>
          </div>
        </div>
      )}

      {/* Tooltip */}
      {tooltip && <WeatherTooltip weather={tooltip.weather} x={tooltip.x} y={tooltip.y} />}

      {/* Spin pause/resume hint */}
      {spinHint && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40">
          <div
            className="flex flex-col items-center gap-2 px-6 py-4 rounded-2xl border border-white/10"
            style={{
              background: "rgba(8,18,35,0.85)",
              backdropFilter: "blur(16px)",
              animation: "fadeInOut 1.8s ease forwards",
            }}
          >
            <span className="text-4xl">{spinHint === "paused" ? "⏸" : "▶️"}</span>
            <span className="text-sm font-semibold text-white">
              {spinHint === "paused" ? "Rotation paused" : "Rotation resumed"}
            </span>
            <span className="text-[11px] text-slate-400">Double right-click to toggle</span>
          </div>
        </div>
      )}

      {/* Spin state indicator (corner) */}
      {loaded && !spinning && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 pointer-events-none z-30">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-slate-700 text-[11px] text-slate-400">
            <span>⏸</span> Rotation paused
          </div>
        </div>
      )}

      {/* Legend */}
      {loaded && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-slate-900/80 backdrop-blur px-4 py-2 rounded-full border border-slate-700 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-blue-400" /> Cold
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-green-400" /> Mild
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-yellow-400" /> Warm
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-red-400" /> Hot
          </div>
          <div className="w-px h-4 bg-slate-600" />
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-red-500 animate-pulse" /> Red Alert
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-orange-400" /> Orange
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-green-500" /> Watch
          </div>
        </div>
      )}
    </div>
  );
}
