import type { Speaker } from "./story.ts"

export type LineKind =
  "choice" | "line" | "narration" | "radio" | "sound" | "testimony" | "thought"

export type Line = { kind: LineKind; text: string; who: Speaker | null }

/** Enough to find the way back into a scene, and no more to scroll through. */
const KEPT = 60

/** What has been said lately, for whoever tapped on too soon. */
export class Said {
  private kept: Line[] = []

  get lines(): readonly Line[] {
    return this.kept
  }

  add(line: Line) {
    const last = this.kept.at(-1)
    if (last?.text === line.text && last.who === line.who) return
    this.kept.push(line)
    if (this.kept.length > KEPT) this.kept.shift()
  }

  clear() {
    this.kept = []
  }
}
