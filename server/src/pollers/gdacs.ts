import { fetch } from "undici";
import { XMLParser } from "fast-xml-parser";
import type { DisasterPayload, HazardType, SeverityLevel } from "../../types.js";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

function gdacsAlertTypeToHazard(type: string): HazardType {
  const t = (type ?? "").toLowerCase();
  if (t.includes("eq")) return "earthquake";
  if (t.includes("tc") || t.includes("cyclone") || t.includes("hurricane") || t.includes("typhoon")) return "cyclone";
  if (t.includes("fl") || t.includes("flood")) return "flood";
  if (t.includes("vo") || t.includes("volcan")) return "volcano";
  if (t.includes("ts") || t.includes("tsunami")) return "tsunami";
  if (t.includes("dr") || t.includes("drought")) return "flood";
  return "flood";
}

function gdacsSeverityToLevel(alertlevel: string): SeverityLevel {
  const l = (alertlevel ?? "").toLowerCase();
  if (l === "red") return "red";
  if (l === "orange") return "orange";
  return "green";
}

export async function fetchGdacs(): Promise<DisasterPayload[]> {
  const url = "https://www.gdacs.org/xml/rss.xml";
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = parser.parse(xml);
    const items: any[] = parsed?.rss?.channel?.item ?? [];

    return items.slice(0, 30).map((item: any, idx: number): DisasterPayload => {
      const geo = item["geo:Point"] ?? {};
      const lat = parseFloat(item["geo:lat"] ?? geo["geo:lat"] ?? 0);
      const lon = parseFloat(item["geo:long"] ?? geo["geo:long"] ?? 0);
      const alertLevel = item["gdacs:alertlevel"] ?? "green";
      const alertType = item["gdacs:eventtype"] ?? "FL";
      const country = item["gdacs:country"] ?? "--";

      return {
        id: `gdacs-${idx}-${Date.now()}`,
        source: "GDACS",
        hazard: gdacsAlertTypeToHazard(alertType),
        severity: gdacsSeverityToLevel(alertLevel),
        title: item.title ?? "GDACS Alert",
        description: item.description?.replace(/<[^>]+>/g, "").trim() ?? "",
        lat,
        lon,
        affected_countries: country.split(",").map((c: string) => c.trim()).filter(Boolean),
        magnitude: parseFloat(item["gdacs:severity"]?.["#text"] ?? item["gdacs:severity"] ?? "0") || undefined,
        url: item.link ?? "https://www.gdacs.org",
        issued_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
      };
    });
  } catch (err) {
    console.error("[gdacs] fetch error:", (err as Error).message);
    return [];
  }
}
