import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import type { Plugin } from "vite"

const path = (from: string) => fileURLToPath(new URL(from, import.meta.url))

const PARTS = path("../src/phaser.js")

/** What Phaser's own build fills in, in code that asks `typeof` of it. */
const FEATURES = {
  CANVAS_RENDERER: true,
  FEATURE_SOUND: false,
  PLUGIN_CAMERA3D: false,
  PLUGIN_FBINSTANT: false,
  WEBGL_DEBUG: false,
  WEBGL_RENDERER: true,
}

/** Few files ask, so the rest are never handed over, which is slow. */
const ASKS = new RegExp(`typeof (${Object.keys(FEATURES).join("|")})\\b`)

const settle = {
  // Vite keeps what it has prepared for as long as the names of its plugins
  // are the same, so the name has to change when other parts are listed.
  name: `phaser-${createHash("sha256").update(readFileSync(PARTS)).digest("hex").slice(0, 8)}`,
  transform: {
    filter: { code: ASKS, id: /[\\/]phaser[\\/]src[\\/]/ },
    handler: (code: string) =>
      Object.entries(FEATURES).reduce(
        (settled, [name, on]) =>
          settled.replaceAll(new RegExp(`typeof ${name}\\b`, "g"), `${on}`),
        code,
      ),
  },
}

/**
 * Makes `phaser` mean the parts of it that are listed in `src/phaser.js`, taken
 * from its source, when developing as well as in a build.
 */
export const engine = (): Plugin => ({
  ...settle,
  name: "engine",
  config: () => ({
    optimizeDeps: {
      include: ["phaser"],
      rolldownOptions: { plugins: [settle] },
    },
    resolve: {
      alias: [
        { find: /^phaser$/, replacement: PARTS },
        {
          find: /^phaser\/src\//,
          replacement: path("../node_modules/phaser/src/"),
        },
      ],
    },
  }),
})
