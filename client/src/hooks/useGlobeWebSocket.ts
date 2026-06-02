import { useEffect, useRef, useState } from "react";
import type { GlobeEvent, WeatherPayload, DisasterPayload } from "@shared/types";
import { useWeatherStore } from "../store/weatherStore";
import { useDisasterStore } from "../store/disasterStore";
import { useHistoryStore } from "../store/historyStore";

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

const WS_URL = "ws://localhost:4000";
const RECONNECT_DELAY_MS = 3000;

export function useGlobeWebSocket() {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmounted = useRef(false);

  const setWeatherBatch = useWeatherStore((s) => s.setWeatherBatch);
  const setDisasterBatch = useDisasterStore((s) => s.setDisasterBatch);
  const addDisasters = useHistoryStore((s) => s.addDisasters);
  const addWeatherSnapshot = useHistoryStore((s) => s.addWeatherSnapshot);

  function connect() {
    if (unmounted.current) return;
    setStatus("connecting");

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (unmounted.current) return;
      setStatus("connected");
      console.log("[ws] connected");
    };

    ws.onmessage = (evt) => {
      try {
        const event: GlobeEvent = JSON.parse(evt.data as string);
        switch (event.type) {
          case "weather_batch": {
            const batch = event.payload as WeatherPayload[];
            setWeatherBatch(batch);
            addWeatherSnapshot(batch);
            break;
          }
          case "disaster_batch": {
            const batch = event.payload as DisasterPayload[];
            setDisasterBatch(batch);
            addDisasters(batch);
            break;
          }
          case "weather": {
            const w = [event.payload as WeatherPayload];
            setWeatherBatch(w);
            addWeatherSnapshot(w);
            break;
          }
          case "disaster": {
            const d = [event.payload as DisasterPayload];
            setDisasterBatch(d);
            addDisasters(d);
            break;
          }
          case "ping":
            break;
        }
      } catch (err) {
        console.error("[ws] parse error:", err);
      }
    };

    ws.onerror = () => {
      if (unmounted.current) return;
      setStatus("error");
    };

    ws.onclose = () => {
      if (unmounted.current) return;
      setStatus("disconnected");
      console.log(`[ws] disconnected — reconnecting in ${RECONNECT_DELAY_MS}ms`);
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY_MS);
    };
  }

  useEffect(() => {
    unmounted.current = false;
    connect();
    return () => {
      unmounted.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, []);

  return { status };
}
