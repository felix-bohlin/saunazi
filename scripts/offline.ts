import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { Plugin } from "vite"
import { isVersioned } from "./pictures.ts"

const PUBLIC = "public"

/**
 * Runs in the browser. What is at a `FIXED` address never changes, and the rest
 * may. Only the pictures have a version after a question mark.
 */
const worker = (version: string, fixed: string[], rest: string[]) => `
const CACHE = "ladles-${version}"
const FIXED = new Set(${JSON.stringify(fixed)})
const REST = ${JSON.stringify(rest)}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([...FIXED, ...REST]))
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
  const address = url.pathname + url.search
  const fixed = FIXED.has(address)
  const kept = () =>
    caches.match(
      request.mode === "navigate" ? "/" : fixed ? address : url.pathname,
    )
  event.respondWith(
    fixed
      ? kept().then((hit) => hit ?? fetch(request))
      : fetch(request).catch(async (error) => {
          const hit = await kept()
          if (hit) return hit
          throw error
        }),
  )
})
`

/** For chats that show a link and for crawlers, so the game needs neither. */
const NOT_THE_GAME = new Set(["preview.png", "robots.txt"])

const publicFiles = () =>
  readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !NOT_THE_GAME.has(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))

/** Writes a service worker that keeps the whole game for when there is no net. */
export const offline = (picturesId: string): Plugin => ({
  name: "offline",
  apply: "build",
  applyToEnvironment: ({ name }) => name === "client",
  generateBundle(_, bundle) {
    // Every font is there as woff2 too, which is what browsers here pick.
    const hashed = Object.keys(bundle)
      .filter((name) => !/\.(html|map|woff)$/.test(name))
      // The page for the maker of the game is nothing a player needs.
      .filter((name) => !name.startsWith("assets/dev-"))
      // Only a keeper's name could be in these, and they come when it is.
      .filter((name) => !/-(cyrillic|greek|vietnamese)-/.test(name))
      .map((name) => `/${name}`)
      .toSorted()
    const files = publicFiles()
    const paths = files.map((file) => file.slice(PUBLIC.length))
    const hash = createHash("sha256")
    for (const name of hashed) hash.update(name)
    for (const file of [...files, "index.html"]) hash.update(readFileSync(file))
    this.emitFile({
      fileName: "sw.js",
      source: worker(
        hash.digest("hex").slice(0, 12),
        [
          ...hashed,
          ...paths.filter(isVersioned).map((path) => `${path}?v=${picturesId}`),
        ],
        ["/", ...paths.filter((path) => !isVersioned(path))],
      ),
      type: "asset",
    })
  },
})
