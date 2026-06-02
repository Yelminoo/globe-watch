# GlobeWatch — Real-Time Weather & Natural Disaster Alarm System

A 3D interactive globe that streams live weather and climate data via WebSocket from open-source repositories, with per-country/region timezone display and a natural disaster alarm system.

---

## Project Overview

| Field | Detail |
|-------|--------|
| **Name** | GlobeWatch |
| **Stack** | React + Three.js / Globe.gl · Node.js WebSocket server · Open-Meteo / NOAA APIs |
| **Data Sources** | Open-source, free-tier, no API key required where possible |
| **Primary Output** | Interactive 3D globe with live weather overlays + disaster alerts |

---

## Goals

1. Render a rotating 3D Earth with country/region selection.
2. Stream real-time weather data (temperature, wind, precipitation, pressure) over WebSocket.
3. Show local time for any selected country/region using IANA timezone data.
4. Trigger color-coded alarms on the globe surface when natural disaster thresholds are breached (earthquake, cyclone, flood, wildfire, tsunami).
5. Display a sidebar alert feed sorted by severity and timestamp.

---

## Open-Source Data Sources

| Source | Data | URL | Notes |
|--------|------|-----|-------|
| **Open-Meteo** | Weather forecasts, historical climate | `https://api.open-meteo.com` | Free, no key |
| **OpenWeatherMap (free tier)** | Current conditions, alerts | `https://openweathermap.org/api` | Free key |
| **USGS Earthquake Hazards** | Real-time earthquakes GeoJSON feed | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php` | Free, no key |
| **GDACS (UN)** | Multi-hazard alerts (flood, cyclone, quake, wildfire) | `https://www.gdacs.org/xml/rss.xml` | RSS/XML feed |
| **NOAA GFS via Open-Meteo** | Wind/pressure global model | via Open-Meteo | Free |
| **Natural Earth** | Country/region GeoJSON boundaries | `https://www.naturalearthdata.com` | CC public domain |
| **NASA FIRMS** | Active wildfire hotspots | `https://firms.modaps.eosdis.nasa.gov` | Free key |
| **Pacific Tsunami Warning Center** | Tsunami bulletins | `https://www.tsunami.gov/events/xml/PHEBnews.xml` | Free |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│  ┌──────────────┐   WebSocket   ┌─────────────────────┐ │
│  │  Globe UI    │◄─────────────►│  React App (Vite)   │ │
│  │  (Globe.gl / │               │  - Country selector │ │
│  │   Three.js)  │               │  - Timezone panel   │ │
│  └──────────────┘               │  - Alert sidebar    │ │
│                                 └──────────┬──────────┘ │
└────────────────────────────────────────────┼────────────┘
                                             │ WebSocket
                                             │ ws://localhost:4000
                          ┌──────────────────▼──────────────────┐
                          │        Node.js WS Gateway            │
                          │  - Aggregates all data source polls  │
                          │  - Normalizes to common event schema │
                          │  - Applies disaster threshold rules  │
                          │  - Broadcasts to all connected clients│
                          └──────────┬──────────────┬───────────┘
                                     │              │
                     ┌───────────────▼───┐    ┌─────▼──────────────┐
                     │  Weather Poller   │    │  Disaster Poller   │
                     │  (Open-Meteo /   │    │  (USGS · GDACS ·   │
                     │   OWM · NOAA)    │    │   FIRMS · PTWC)    │
                     └───────────────────┘    └────────────────────┘
```

---

## WebSocket Event Schema

All events share a common envelope:

```ts
interface GlobeEvent {
  type: "weather" | "disaster" | "timezone" | "ping";
  ts: number;          // Unix ms
  payload: WeatherPayload | DisasterPayload | TimezonePayload;
}
```

### WeatherPayload

```ts
interface WeatherPayload {
  country_code: string;       // ISO 3166-1 alpha-2
  region?: string;
  lat: number;
  lon: number;
  temp_c: number;
  feels_like_c: number;
  humidity_pct: number;
  wind_kph: number;
  wind_dir_deg: number;
  precip_mm: number;
  pressure_hpa: number;
  condition: string;          // "clear" | "rain" | "snow" | "storm" …
  timezone: string;           // IANA e.g. "Asia/Tokyo"
  local_time: string;         // ISO 8601
}
```

### DisasterPayload

```ts
interface DisasterPayload {
  id: string;
  source: "USGS" | "GDACS" | "FIRMS" | "PTWC" | "NWS";
  hazard: "earthquake" | "cyclone" | "flood" | "wildfire" | "tsunami" | "volcano";
  severity: "green" | "orange" | "red";   // GDACS color scale
  title: string;
  lat: number;
  lon: number;
  affected_countries: string[];           // ISO codes
  magnitude?: number;                     // earthquakes / wind speed
  url: string;
  issued_at: string;                      // ISO 8601
}
```

---

## Disaster Alarm Thresholds

| Hazard | Severity: Green | Severity: Orange | Severity: Red |
|--------|----------------|-----------------|--------------|
| Earthquake | M 4.0–4.9 | M 5.0–5.9 | M ≥ 6.0 |
| Cyclone | Cat 1 (≥ 119 km/h) | Cat 2–3 | Cat 4–5 |
| Flood | Minor (< 1.5× normal) | Moderate (1.5–2×) | Major (> 2×) |
| Wildfire | < 100 hotspot pixels | 100–500 | > 500 |
| Tsunami | Advisory | Watch | Warning |
| Volcano | Unrest / elevated | Erupting (local) | Major eruption |

Alarms are rendered as pulsing rings on the globe surface. Red alarms also trigger a browser notification (if permission granted).

---

## Timezone & Multi-Region Panel

- Country selection shows all IANA zones for that country (many countries span multiple zones, e.g. US, Russia, Australia).
- Clock panel auto-refreshes every second client-side — no extra WebSocket traffic.
- Timezone data sourced from the `@vvo/tzdb` npm package (MIT licensed).
- When a disaster event arrives, affected-country clocks are highlighted.

---

## Frontend Component Tree

```
<App>
 ├── <GlobeCanvas>          # Globe.gl or react-globe.gl wrapper
 │    ├── WeatherLayer       # Colored hex tiles (H3 grid, res 3)
 │    ├── WindLayer          # Animated particle arcs
 │    ├── DisasterLayer      # Pulsing rings, severity colored
 │    └── CountryBorders     # Natural Earth GeoJSON outlines
 ├── <CountrySearch>         # Combobox → fly-to + select country
 ├── <TimezonePanel>         # Live clocks for selected country zones
 ├── <AlertSidebar>          # Sorted disaster feed
 │    └── <AlertCard>        # Severity badge, hazard icon, time
 ├── <WeatherTooltip>        # Hover over globe → weather popup
 └── <ConnectionStatus>      # WS connected / reconnecting badge
```

---

## Directory Layout

```
globewatch/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── GlobeCanvas.tsx
│   │   │   ├── AlertSidebar.tsx
│   │   │   ├── TimezonePanel.tsx
│   │   │   └── WeatherTooltip.tsx
│   │   ├── hooks/
│   │   │   ├── useGlobeWebSocket.ts
│   │   │   └── useTimezone.ts
│   │   ├── store/                  # Zustand state
│   │   │   ├── weatherStore.ts
│   │   │   └── disasterStore.ts
│   │   └── main.tsx
│   ├── public/
│   │   └── earth-texture.jpg
│   └── vite.config.ts
│
├── server/                         # Node.js WS gateway
│   ├── src/
│   │   ├── index.ts                # WS server entrypoint
│   │   ├── pollers/
│   │   │   ├── openMeteo.ts
│   │   │   ├── usgsEarthquake.ts
│   │   │   ├── gdacs.ts
│   │   │   ├── nasaFirms.ts
│   │   │   └── ptwcTsunami.ts
│   │   ├── thresholds.ts           # Alarm severity rules
│   │   ├── normalizer.ts           # Raw API → GlobeEvent
│   │   └── broadcaster.ts          # WS fan-out
│   └── package.json
│
├── shared/
│   └── types.ts                    # Shared GlobeEvent types (symlinked)
│
└── docker-compose.yml              # Optional: containerize server
```

---

## Tech Stack

| Layer | Library | Reason |
|-------|---------|--------|
| Globe rendering | `globe.gl` (Three.js wrapper) | Easiest real-data globe with hex/arc layers |
| Frontend framework | React 19 + Vite | Fast DX, HMR |
| State | Zustand | Minimal boilerplate for WS-driven stores |
| WebSocket client | native `WebSocket` + reconnect wrapper | No extra deps |
| Timezone data | `@vvo/tzdb`, `date-fns-tz` | MIT, offline-capable |
| Country boundaries | `world-atlas` (TopoJSON) | Lightweight, CC0 |
| WS server | `ws` npm package | Lightweight Node WS |
| HTTP client (server) | `undici` | Fast Node fetch |
| XML/RSS parsing | `fast-xml-parser` | For GDACS + PTWC feeds |
| Styling | Tailwind CSS v4 | Utility-first, dark-mode ready |

---

## Polling Intervals

| Source | Interval | Rationale |
|--------|----------|-----------|
| Open-Meteo weather | 10 min | Data updates hourly |
| USGS earthquakes | 60 s | Feed updates ~60 s lag |
| GDACS alerts | 5 min | RSS updates ~15 min lag |
| NASA FIRMS | 10 min | NRT data 3 min granule but rate-limited |
| PTWC tsunami | 60 s | Critical, low bandwidth |

---

## Alarm Notification Flow

```
Poller detects threshold breach
        │
        ▼
normalizer.ts → DisasterPayload with severity
        │
        ▼
broadcaster.ts → WS broadcast to all clients
        │
        ▼
client disasterStore.ts → adds to alertFeed
        │
        ├── Globe: render pulsing ring at (lat, lon)
        ├── AlertSidebar: prepend AlertCard (sorted by severity → time)
        └── if severity === "red" && Notification.permission === "granted"
                └── new Notification(title, { body, icon })
```

---

## Setup & Run

```bash
# 1. Clone
git clone <repo-url> globewatch && cd globewatch

# 2. Server
cd server && npm install
cp .env.example .env          # add NASA_FIRMS_KEY if using FIRMS
npm run dev                    # ws://localhost:4000

# 3. Client (separate terminal)
cd ../client && npm install
npm run dev                    # http://localhost:5173
```

**Environment variables (server/.env)**

```
PORT=4000
NASA_FIRMS_MAP_KEY=            # free key from https://firms.modaps.eosdis.nasa.gov/api/
OWM_API_KEY=                   # optional — Open-Meteo needs no key
```

---

## Future Enhancements

- [ ] Historical replay mode — scrub a timeline slider to replay past disaster events
- [ ] Severity heatmap overlay — accumulated intensity per H3 hex cell over a rolling 7-day window
- [ ] User-defined watchlist — bookmark countries and receive push notifications via Web Push
- [ ] Mobile PWA — offline-capable shell with cached country boundary data
- [ ] Climate trend layer — 30-year anomaly overlaid as a separate toggle (NOAA GHCN data)
- [ ] Multi-language UI — i18n for alert text matching affected country locale

---

## License

MIT — all data sources are open and free for non-commercial use. NASA FIRMS and OpenWeatherMap require a free registered API key; all other sources are keyless.
