import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: "/Web-Application/letters-social/",
  optimizeDeps: {
    include: [
      "react-router-dom",
      "mapbox-gl",
      "@mapbox/mapbox-gl-geocoder",
      "maplibre-gl",
    ],
  },
});
