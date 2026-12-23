import type { Cast, Point, Pose } from "./scene.ts"
import type { Speaker } from "./story.ts"

/** What a scene is told with. All of it stops where the scene is cut off. */
export type Reel = {
  /** Goes dark for a moment, while `change` puts up what is next. */
  cut: (change: () => void, slug: string) => Promise<void>
  /** Shows a paper with these lines, which are written as one looks on. */
  paper: (lines: string[]) => Promise<void>
  /** Has someone say something in a bubble, and waits while it is read. */
  say: (who: Speaker, text: string) => Promise<void>
  wait: (ms: number) => Promise<void>
  walk: (who: Cast, to: Point, pose?: Pose, flip?: boolean) => Promise<void>
}

/** A scene that runs by itself, without anything for the player to do. */
export type Shot = {
  /** Whether it is something remembered, from before the end. */
  past?: boolean
  run: (reel: Reel) => Promise<void>
  /** Puts people and things in place, before there is anything to see. */
  set: () => void
  /** When and where it is. */
  slug: string
}
