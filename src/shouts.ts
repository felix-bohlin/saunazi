import type { Cast } from "./scene.ts"

/**
 * Everyone keeps up a manner of speaking all night. Once each, it falls off
 * them, and they shout in plain words with a face to match. Then they go on as
 * if nothing had happened. It is only funny as long as it is rare, so nobody
 * gets a second one.
 */
export const SHOUTS = {
  attila: "shock",
  elseMarie: "tears",
  kallfors: "rage",
  pertti: "eureka",
  vivi: "overheated",
} as const satisfies Partial<Record<Cast, string>>

export type Shouter = keyof typeof SHOUTS

/** A face comes on once, and then goes around. */
export const INTRO = 8
export const LOOP = 24
export const FRAMES = INTRO + LOOP
/** Rows in each picture. The last few are for the edge of the strip to cut. */
export const SHOUT_H = 28
/** Where a mouth has dropped as far as it goes, and the strip may end. */
export const SHOUT_CHIN = 24
/** Milliseconds for each picture. */
export const FRAME_MS = 1000 / 12

export const shoutFrame = (who: Shouter, t: number) =>
  `${who}_shout_${t < INTRO ? t : INTRO + ((t - INTRO) % LOOP)}`
