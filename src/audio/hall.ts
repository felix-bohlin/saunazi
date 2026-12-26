import { BAND, type Voice } from "./band.ts"
import { answer } from "./rooms.ts"
import { level } from "./synth.ts"

/**
 * The room the band plays in: a dance hall with a wooden floor and nobody
 * dancing. It is larger and slower than anywhere in the story, which is what
 * tells the music apart from the night it is played over.
 */
// What comes back is nearly all below `bright`, which is where the notes are,
// so `much` is about twice what it looks like for a note that is held.
export const ROOM = { bright: 3600, far: 0.022, long: 1.7, much: 0.28 }

/**
 * Where the band sits, and what the room gives back of what it plays. Each of
 * them has a seat: a little to one side, and so far back that so much of
 * them is the room.
 */
export class Hall {
  /** Where what is played goes in to be given back by the room. */
  readonly back: GainNode
  private readonly much: GainNode

  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.back = level(ctx, 1)
    const walls = ctx.createConvolver()
    walls.normalize = false
    walls.buffer = answer(ctx, ROOM)
    this.much = level(ctx, ROOM.much)
    this.back.connect(walls).connect(this.much).connect(out)
  }

  /** How far to the right a voice sits, and how far back, each up to 1. */
  seat(voice: Voice): readonly [side: number, back: number] {
    return BAND[voice].seat
  }

  /** Takes the room away, or puts it back. For listening to what it adds. */
  empty(on: boolean) {
    this.much.gain.setTargetAtTime(
      on ? 0 : ROOM.much,
      this.much.context.currentTime,
      0.05,
    )
  }
}
