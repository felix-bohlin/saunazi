import { execSync } from "node:child_process"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"
import { engine } from "./scripts/engine.ts"
import { offline } from "./scripts/offline.ts"
import { picturesId } from "./scripts/pictures.ts"
import { preload } from "./scripts/preload.ts"

const build = () => {
  try {
    return execSync("git describe --always --dirty", {
      encoding: "utf8",
    }).trim()
  } catch {
    return "unknown"
  }
}

const pictures = picturesId()

export default defineConfig({
  plugins: [cloudflare(), engine(), preload(pictures), offline(pictures)],
  define: {
    BUILD_ID: JSON.stringify(build()),
    PICTURES_ID: JSON.stringify(pictures),
  },
  build: {
    chunkSizeWarningLimit: 1600,
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
    target: "es2022",
  },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          input: { dev: "dev.html", index: "index.html" },
          output: {
            // On its own, since it stays the same when the game changes.
            codeSplitting: {
              groups: [{ name: "phaser", test: /[\\/]phaser[\\/]src[\\/]/ }],
            },
          },
        },
      },
    },
  },
  server: {
    host: true,
  },
})
