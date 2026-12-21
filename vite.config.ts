import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [cloudflare()],
  build: {
    chunkSizeWarningLimit: 1600,
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
    target: "es2022",
  },
  server: {
    host: true,
  },
})
