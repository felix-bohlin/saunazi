import type { Band } from "./band.ts"
import { Rooms, type Place } from "./rooms.ts"
import { level, Synth } from "./synth.ts"

export type Measure = {
  /** How loud its loudest tenth of a second is, in decibels below full. */
  loud: number
  /** The highest it reaches, where 1 is as high as a speaker goes. */
  peak: number
  /** How long it is heard. */
  seconds: number
}

const RATE = 44_100
/** A tenth of a second, which is about what an ear takes in at once. */
const WINDOW = RATE / 10
/** Fifty decibels below full, under which a phone gives nothing back. */
const HEARD = 0.003

/**
 * What a sound would be on its way to the speaker, without playing it: written
 * by `write`, in a place or in none and from so `far` off, at the loudness
 * the game starts at.
 */
export const measure = async (
  write: (synth: Synth) => void,
  place: Place | null = null,
  band: Band | null = null,
  far = 0,
  seconds = 5,
): Promise<Measure> => {
  const ctx = new OfflineAudioContext(2, RATE * seconds, RATE)
  const out = level(ctx, 0.8)
  out.connect(ctx.destination)
  write(new Synth(ctx, new Rooms(ctx, out, place).from(far), band))
  const heard = await ctx.startRendering()
  const [left, right] = [heard.getChannelData(0), heard.getChannelData(1)]
  let peak = 0
  let last = 0
  let most = 0
  for (let start = 0; start < left.length; start += WINDOW / 10) {
    let sum = 0
    const end = Math.min(left.length, start + WINDOW)
    for (let index = start; index < end; index++) {
      const [a, b] = [left[index] ?? 0, right[index] ?? 0]
      sum += (a * a + b * b) / 2
      const high = Math.max(Math.abs(a), Math.abs(b))
      if (high > peak) peak = high
      if (high > HEARD) last = index
    }
    most = Math.max(most, sum / (end - start))
  }
  return {
    loud: 10 * Math.log10(Math.max(most, 1e-12)),
    peak,
    seconds: last / RATE,
  }
}
