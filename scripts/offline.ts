import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { Plugin } from "vite"

const PUBLIC = "public"

/** Runs in the browser. `HASHED` files never change, and the rest may. */
const worker = (version: string, hashed: string[], rest: string[]) => `
const CACHE = "ladles-${version}"
const HASHED = new Set(${JSON.stringify(hashed)})
const REST = ${JSON.stringify(rest)}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([...HASHED, ...REST]))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith("ladles-") && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== location.origin) return
  if (url.pathname.startsWith("/api/")) return
  const kept = () =>
    caches.match(request.mode === "navigate" ? "/" : url.pathname)
  event.respondWith(
    HASHED.has(url.pathname)
      ? kept().then((hit) => hit ?? fetch(request))
      : fetch(request).catch(async (error) => {
          const hit = await kept()
          if (hit) return hit
          throw error
        }),
  )
})
`

/** Only for those who are sent a link, so the game does not need it. */
const PREVIEW = "preview.png"

const publicFiles = () =>
  readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== PREVIEW)
    .map((entry) => join(entry.parentPath, entry.name))

/** Writes a service worker that keeps the whole game for when there is no net. */
export const offline = (): Plugin => ({
  name: "offline",
  apply: "build",
  applyToEnvironment: ({ name }) => name === "client",
  generateBundle(_, bundle) {
    // Every font is there as woff2 too, which is what browsers here pick.
    const hashed = Object.keys(bundle)
      .filter((name) => !/\.(html|map|woff)$/.test(name))
      // The page for the maker of the game is nothing a player needs.
      .filter((name) => !name.startsWith("assets/dev-"))
      .map((name) => `/${name}`)
      .toSorted()
    const files = publicFiles()
    const hash = createHash("sha256")
    for (const name of hashed) hash.update(name)
    for (const file of [...files, "index.html"]) hash.update(readFileSync(file))
    this.emitFile({
      fileName: "sw.js",
      source: worker(hash.digest("hex").slice(0, 12), hashed, [
        "/",
        ...files.map((file) => file.slice(PUBLIC.length)),
      ]),
      type: "asset",
    })
  },
})
