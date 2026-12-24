import { CHAPTERS, type Chapter } from "./chapters.ts"
import { dawn, epilogue } from "./dawn.ts"
import { ch1, ch2, ch3 } from "./hours.ts"
import { ch4, ch5, ch6 } from "./late.ts"
import type { Crossroad } from "./paths.ts"
import { DARK, prologue } from "./prologue.ts"
import { stage, type Ctx } from "./stage.ts"

const TELL: Record<
  Exclude<Chapter, "prologue">,
  (ctx: Ctx) => Promise<Crossroad | void>
> = {
  ch1,
  ch2,
  ch3,
  ch4,
  ch5,
  ch6,
  dawn,
  epilogue,
}

type Start = {
  /** The beat of the prologue to begin at. */
  from?: string | null
  /** The keeper's name, for a beat after the one that asks for it. */
  name?: string
}

const tellPrologue = async (ctx: Ctx, { from, name }: Start) => {
  const { story } = ctx
  const beats = prologue(ctx)
  const start = Math.max(
    0,
    beats.findIndex((beat) => beat.at === from),
  )
  if (start > 0) {
    if (name) story.name = name
    story.mode("play")
  }
  story.save("prologue", (start > 0 && from) || undefined)
  for (const beat of beats.slice(start)) await beat.run()
}

/**
 * Tells the night from the start of a chapter to its end, and again from a
 * crossroads each time the player goes back to one.
 */
export const tellNight = async (
  ctx: Ctx,
  first: Chapter,
  start: Start = {},
): Promise<void> => {
  let back: Crossroad | null = null
  for (const chapter of CHAPTERS.slice(CHAPTERS.indexOf(first))) {
    if (chapter === "prologue") await tellPrologue(ctx, start)
    else {
      ctx.story.save(chapter)
      back = (await TELL[chapter](ctx)) ?? null
    }
  }
  if (!back) return
  stage(ctx, { inside: true })
  if (back === "dark") await tellNight(ctx, "prologue", { from: DARK })
  else await tellNight(ctx, back)
}
