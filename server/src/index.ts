import { initBroadcaster, broadcast } from "./broadcaster.js";
import { fetchWeatherBatch } from "./pollers/openMeteo.js";
import { fetchEarthquakes } from "./pollers/usgsEarthquake.js";
import { fetchGdacs } from "./pollers/gdacs.js";
import { appendDisasters, appendWeather } from "./history.js";

const PORT = parseInt(process.env.PORT ?? "4000", 10);

async function pollWeather() {
  console.log("[weather] polling Open-Meteo...");
  try {
    const batch = await fetchWeatherBatch();
    if (batch.length > 0) {
      broadcast({ type: "weather_batch", ts: Date.now(), payload: batch });
      appendWeather(batch);
      console.log(`[weather] broadcast ${batch.length} locations`);
    }
  } catch (err) {
    console.error("[weather] poll error:", (err as Error).message);
  }
}

async function pollDisasters() {
  console.log("[disasters] polling USGS + GDACS...");
  try {
    const [quakes, gdacs] = await Promise.allSettled([fetchEarthquakes(), fetchGdacs()]);

    const all = [
      ...(quakes.status === "fulfilled" ? quakes.value : []),
      ...(gdacs.status === "fulfilled" ? gdacs.value : []),
    ];

    if (all.length > 0) {
      broadcast({ type: "disaster_batch", ts: Date.now(), payload: all });
      appendDisasters(all);
      console.log(`[disasters] broadcast ${all.length} events`);
    }
  } catch (err) {
    console.error("[disasters] poll error:", (err as Error).message);
  }
}

async function main() {
  const wss = initBroadcaster(PORT);
  console.log(`[server] WebSocket server listening on ws://localhost:${PORT}`);

  // Initial load
  await Promise.allSettled([pollWeather(), pollDisasters()]);

  // Weather: every 10 minutes
  setInterval(pollWeather, 10 * 60 * 1000);

  // Disasters: every 60 seconds
  setInterval(pollDisasters, 60 * 1000);

  // Keepalive ping every 30s
  setInterval(() => {
    broadcast({ type: "ping", ts: Date.now(), payload: {} });
  }, 30_000);

  process.on("SIGINT", () => {
    console.log("\n[server] shutting down...");
    wss.close(() => process.exit(0));
  });
}

main().catch((err) => {
  console.error("[server] fatal:", err);
  process.exit(1);
});
