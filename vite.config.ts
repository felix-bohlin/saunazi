import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [cloudflare()],
  build: {
    chunkSizeWarningLimit: 1600,
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
    target: "es2022",
  },
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: {
            main: "index.html",
            ladles: "ladles.html",
            plunge: "plunge.html",
          },
        },
      },
    },
  },
  server: {
    host: true,
  },
})
