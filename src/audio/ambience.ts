import type { Synth } from "./synth.ts"

const AHEAD = 0.4
/** Seconds a gust takes to come and go. */
const GUST = 5

/**
 * What is heard when nothing happens: the stove, when it is lit, and the wind
 * over the ice. It is quiet enough to be missed, and missed when it is gone.
 */
export class Ambience {
  fire = false
  /** Indoors the wind is on the other side of a wall. */
  sheltered = false
  private synth: Synth
  private readonly awake: () => boolean
  private crackleAt = 0
  private gustAt = 0

  constructor(synth: Synth, awake: () => boolean) {
    this.synth = synth
    this.awake = awake
    setInterval(() => this.ahead(), 150)
  }

  /** Goes on with another synth, when the old one has gone quiet. */
  use(synth: Synth) {
    this.synth = synth
    this.crackleAt = 0
    this.gustAt = 0
  }

  /** Writes what is about to be heard. Public for listening offline. */
  ahead(until = this.synth.ctx.currentTime + AHEAD) {
    const now = this.synth.ctx.currentTime
    if (!this.awake()) {
      this.crackleAt = 0
      this.gustAt = 0
      return
    }
    if (this.gustAt < now) this.gustAt = now + 0.05
    while (this.gustAt < until + GUST / 2) {
      this.gust(this.gustAt)
      this.gustAt += GUST * (0.5 + Math.random() * 0.4)
    }
    if (!this.fire) {
      this.crackleAt = 0
      return
    }
    if (this.crackleAt < now) this.crackleAt = now + 0.05
    while (this.crackleAt < until) {
      this.crackle(this.crackleAt)
      // Mostly a tick now and then, and sometimes a few in a row.
      this.crackleAt +=
        Math.random() < 0.3 ? 0.04 + Math.random() * 0.08 : 0.2 + Math.random()
    }
  }

  private gust(at: number) {
    const indoors = this.sheltered
    const low = (260 + Math.random() * 160) * (indoors ? 0.75 : 1)
    this.synth.noise({
      at,
      attack: GUST * 0.45,
      duration: GUST * 0.5,
      filter: { freq: low, q: 1.2, to: low * 1.6, type: "bandpass" },
      gain: (0.1 + Math.random() * 0.08) * (indoors ? 0.45 : 1),
      pan: Math.random() * 1.2 - 0.6,
      release: GUST * 0.5,
    })
  }

  private crackle(at: number) {
    const big = Math.random() < 0.15
    this.synth.noise({
      at,
      attack: 0.001,
      decay: big ? 0.05 : 0.015,
      duration: big ? 0.06 : 0.02,
      filter: {
        freq: big ? 900 : 2200 + Math.random() * 2500,
        q: 1.5,
        type: "bandpass",
      },
      gain: big ? 0.2 : 0.06 + Math.random() * 0.1,
      pan: -0.3,
      release: 0.02,
      sustain: 0.1,
    })
  }
}
