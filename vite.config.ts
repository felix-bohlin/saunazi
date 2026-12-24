import { execSync } from "node:child_process"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"
import { offline } from "./scripts/offline.ts"

const build = () => {
  try {
    return execSync("git describe --always --dirty", {
      encoding: "utf8",
    }).trim()
  } catch {
    return "unknown"
  }
}

export default defineConfig({
  plugins: [cloudflare(), offline()],
  define: { BUILD_ID: JSON.stringify(build()) },
  build: {
    chunkSizeWarningLimit: 1600,
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
    target: "es2022",
  },
  environments: {
    client: {
      build: {
        rolldownOptions: { input: { dev: "dev.html", index: "index.html" } },
      },
    },
  },
  server: {
    host: true,
  },
})
