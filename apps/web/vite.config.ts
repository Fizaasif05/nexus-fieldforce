import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [react(), VitePWA({
    includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
    manifest: {
      name: "Nexus FieldForce",
      short_name: "FieldForce",
      description: "Field Force Management Dashboard",
      theme_color: "#14b8a6",
      background_color: "#0f172a",
      display: "standalone",
      orientation: "portrait",
      icons: [
        {
          src: "favicon.ico",
          sizes: "64x64",
          type: "image/x-icon"
        },
        {
          src: "apple-touch-icon.png",
          sizes: "180x180",
          type: "image/png"
        }
      ]
    }
  })],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
});