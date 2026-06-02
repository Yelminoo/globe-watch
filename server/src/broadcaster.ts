import { WebSocketServer, WebSocket } from "ws";
import type { GlobeEvent } from "../types.js";

let wss: WebSocketServer | null = null;

// Cache last known batches so new clients get data immediately on connect
let lastWeatherBatch: GlobeEvent | null = null;
let lastDisasterBatch: GlobeEvent | null = null;

export function initBroadcaster(port: number): WebSocketServer {
  wss = new WebSocketServer({ port });
  wss.on("connection", (ws) => {
    console.log(`[ws] client connected (total: ${wss!.clients.size})`);
    ws.on("close", () => console.log(`[ws] client disconnected (total: ${wss!.clients.size})`));
    ws.on("error", (err) => console.error("[ws] client error:", err.message));

    // Send cached data immediately so new clients don't wait for next poll
    if (lastWeatherBatch) safeSend(ws, lastWeatherBatch);
    if (lastDisasterBatch) safeSend(ws, lastDisasterBatch);
  });
  return wss;
}

export function broadcast(event: GlobeEvent): void {
  // Cache for future connections
  if (event.type === "weather_batch") lastWeatherBatch = event;
  if (event.type === "disaster_batch") lastDisasterBatch = event;

  if (!wss) return;
  const msg = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg, (err) => {
        if (err) console.error("[ws] send error:", err.message);
      });
    }
  }
}

function safeSend(ws: WebSocket, event: GlobeEvent): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}
