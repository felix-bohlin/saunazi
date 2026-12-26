import { filter, level } from "./synth.ts"

/** How a place answers a sound. */
type Space = {
  /** Above this many hertz, what comes back is duller. */
  bright: number
  /** Seconds before anything comes back, which says how far off the walls are. */
  far: number
  /** Seconds until what comes back has died away. */
  long: number
  /** How much of a sound comes back, where 1 is as much as went out. */
  much: number
}

export const SPACES = {
  // Nothing near but the ice, and a shore a long way off.
  ice: { bright: 5200, far: 0.09, long: 1.3, much: 0.07 },
  // Wood all round, and people on the benches: close, short and soft.
  sauna: { bright: 2600, far: 0.004, long: 0.35, much: 0.2 },
} satisfies Record<string, Space>

export type Place = keyof typeof SPACES

const PLACES = Object.keys(SPACES) as Place[]

/**
 * What a clap sounds like there, once the clap itself is over: noise that dies
 * away. It is the same every time, so that what is measured is what is heard.
 */
export const answer = (ctx: BaseAudioContext, space: Space) => {
  const rate = ctx.sampleRate
  const wait = Math.round(rate * space.far)
  const length = Math.round(rate * space.long)
  const buffer = ctx.createBuffer(2, wait + length, rate)
  const keep = Math.exp((-2 * Math.PI * space.bright) / rate)
  let seed = 1
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let last = 0
    let energy = 0
    for (let index = 0; index < length; index++) {
      seed = (seed * 16807) % 2147483647
      last = last * keep + (seed / 2147483647 - 0.5) * (1 - keep)
      // Down by sixty decibels at the end, which is where it counts as gone.
      const value = last * 10 ** ((-3 * index) / length)
      data[wait + index] = value
      energy += value * value
    }
    // As much comes back as went out, before `much` has its say.
    const scale = 1 / Math.sqrt(energy)
    for (let index = wait; index < wait + length; index++)
      data[index] = (data[index] ?? 0) * scale
  }
  return buffer
}

/**
 * How a sound changes on its way from further off: how much of it is left,
 * above how many hertz it is lost, and how much more of it is the place.
 */
const AWAY = [
  { left: 1, lost: 0, more: 0 },
  { left: 0.8, lost: 7000, more: 0.2 },
  { left: 0.62, lost: 4200, more: 0.4 },
  { left: 0.48, lost: 2600, more: 0.6 },
]

/**
 * The places a sound can be heard in. What is played into `in` is heard as it
 * is, and once more as the place it is in gives it back.
 */
export class Rooms {
  readonly in: GainNode
  /** Where sounds go in from further and further off, nearest first. */
  readonly away: AudioNode[]
  private readonly sends: Record<Place, GainNode>
  private at: Place | null

  constructor(ctx: BaseAudioContext, out: AudioNode, at: Place | null) {
    this.at = at
    this.in = level(ctx, 1)
    this.in.connect(out)
    this.sends = Object.fromEntries(
      PLACES.map((place) => {
        const send = level(ctx, place === at ? SPACES[place].much : 0)
        const walls = ctx.createConvolver()
        walls.normalize = false
        walls.buffer = answer(ctx, SPACES[place])
        this.in.connect(send).connect(walls).connect(out)
        return [place, send]
      }),
    ) as Record<Place, GainNode>
    this.away = AWAY.map(({ left, lost, more }) => {
      if (!lost) return this.in
      // Duller and fainter, and with more of the place around it.
      const far = filter(ctx, "lowpass", lost)
      far.connect(level(ctx, left)).connect(this.in)
      const around = level(ctx, more)
      far.connect(around)
      for (const place of PLACES) around.connect(this.sends[place])
      return far
    })
  }

  /** Where a sound goes in from so far off, from 0 for here to 1 for far away. */
  from(far: number) {
    const step = Math.round(Math.max(0, Math.min(1, far)) * (AWAY.length - 1))
    return this.away[step] ?? this.in
  }

  /** Goes somewhere else, or nowhere. What still rings in the old place does. */
  move(to: Place | null) {
    if (to === this.at) return
    this.at = to
    for (const place of PLACES) {
      const send = this.sends[place]
      send.gain.setTargetAtTime(
        place === to ? SPACES[place].much : 0,
        send.context.currentTime,
        0.08,
      )
    }
  }
}
