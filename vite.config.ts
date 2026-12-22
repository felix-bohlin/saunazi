import { execSync } from "node:child_process"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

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
  plugins: [cloudflare()],
  define: { BUILD_ID: JSON.stringify(build()) },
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
