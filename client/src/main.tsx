import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { useWeatherStore } from "./store/weatherStore";
// Exposed for browser console use: __gw.locations(), __gw.selectWeather(w)
(window as any).__gw = {
  selectWeather: (w: any) => useWeatherStore.getState().selectWeather(w),
  openLocation: (loc: any) => useWeatherStore.getState().openLocation(loc),
  dismiss: () => useWeatherStore.getState().dismiss(),
  locations: () => [...useWeatherStore.getState().locations.values()],
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
