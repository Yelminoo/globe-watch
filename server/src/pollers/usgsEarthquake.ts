import { fetch } from "undici";
import type { DisasterPayload, SeverityLevel } from "../../types.js";

// Country lookup from lat/lon — simplified bounding boxes for major seismic regions
function guessCountryFromCoords(lat: number, lon: number): string[] {
  if (lat >= 24 && lat <= 50 && lon >= -125 && lon <= -65) return ["US"];
  if (lat >= 14 && lat <= 33 && lon >= 122 && lon <= 154) return ["JP"];
  if (lat >= -55 && lat <= 15 && lon >= -82 && lon <= -34) return ["CL", "PE", "BR"];
  if (lat >= 0 && lat <= 40 && lon >= 60 && lon <= 100) return ["IN", "PK"];
  if (lat >= -10 && lat <= 8 && lon >= 95 && lon <= 141) return ["ID"];
  if (lat >= 35 && lat <= 45 && lon >= 25 && lon <= 45) return ["TR"];
  if (lat >= 15 && lat <= 35 && lon >= 35 && lon <= 65) return ["IR"];
  if (lat >= -25 && lat <= -10 && lon >= 140 && lon <= 155) return ["AU", "PG"];
  if (lat >= 35 && lat <= 72 && lon >= -15 && lon <= 40) return ["IT", "GR", "RO"];
  if (lat >= -55 && lat <= -17 && lon >= -76 && lon <= -66) return ["CL", "AR"];
  if (lat >= 0 && lat <= 20 && lon >= 120 && lon <= 130) return ["PH"];
  if (lat >= 35 && lat <= 48 && lon >= -125 && lon <= -115) return ["US"];
  return ["--"];
}

function magnitudeToSeverity(mag: number): SeverityLevel {
  if (mag >= 6.0) return "red";
  if (mag >= 5.0) return "orange";
  return "green";
}

export async function fetchEarthquakes(): Promise<DisasterPayload[]> {
  // Past 24 hours, M >= 4.0
  const url = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson";

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return [];
    const data = (await res.json()) as any;

    return (data.features ?? [])
      .slice(0, 40)
      .map((f: any): DisasterPayload => {
        const p = f.properties;
        const [lon, lat, depth] = f.geometry.coordinates;
        const mag = p.mag ?? 0;
        return {
          id: f.id,
          source: "USGS",
          hazard: "earthquake",
          severity: magnitudeToSeverity(mag),
          title: p.title ?? `M${mag} earthquake`,
          description: `Magnitude ${mag} at depth ${depth} km`,
          lat,
          lon,
          affected_countries: guessCountryFromCoords(lat, lon),
          magnitude: mag,
          depth_km: depth,
          url: p.url ?? "https://earthquake.usgs.gov",
          issued_at: new Date(p.time).toISOString(),
        };
      });
  } catch (err) {
    console.error("[usgs] fetch error:", (err as Error).message);
    return [];
  }
}
