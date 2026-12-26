import {
  FACE,
  type Faced,
  faceAt,
  type Feeling,
  mouthAfter,
  type Shape,
} from "./feelings.ts"

/** Seconds that eyes are shut, and the least and most between two blinks. */
const BLINK = 0.13
const APART = [2.2, 5] as const
/** Some blink twice. */
const AGAIN = 0.14

const untilBlink = () => {
  const [least, most] = APART
  return least + Math.random() * (most - least)
}

/** Milliseconds of silence in which a mouth closes all the way. */
export const SILENCE = 150
/** Seconds a mouth keeps its shape. Any faster, and the face flickers. */
const MOUTH = 0.14

/**
 * How someone comes into a feeling, in pixels of the face to the right and
 * down. They are whole ones, and only the head moves within its frame, since
 * a picture that turns or slides by less has all of its pixels smeared.
 */
const ENTRANCES: Partial<Record<Feeling, readonly [number, number][]>> = {
  // Leans in.
  angry: [[-1, 0]],
  scared: [
    [-1, 0],
    [0, 0],
    [-1, 0],
  ],
  // Jumps.
  surprised: [[0, 1]],
}
/** Seconds that each step of it lasts, and each half of a shiver. */
const STEP = 0.08
const SHIVER = 0.25

const PLACE = [0, 0] as const

/**
 * The face beside a line. Its mouth follows the words as they come up, and it
 * blinks while it waits for an answer.
 */
export class Portrait {
  /** Whether they shake for as long as the line is up. */
  shivers = false
  private at: readonly [number, number] = PLACE
  private feeling: Feeling = "calm"
  /** Seconds since they came to feel like this. */
  private felt = 0
  /** Seconds since the mouth or the eyes last moved. */
  private held = 0
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)")
  private shape: Shape = "rest"
  private sheet: CanvasImageSource | null = null
  private talking = false
  private wait = untilBlink()
  private who: Faced | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.width = FACE
    canvas.height = FACE
  }

  attach(sheet: CanvasImageSource) {
    this.sheet = sheet
    this.draw()
  }

  show(who: Faced | null, feeling: Feeling) {
    this.who = who
    this.feel(feeling)
    this.quiet()
    this.take("rest")
    this.held = MOUTH
    this.draw()
  }

  /** Changes their mind in the middle of what they are saying. */
  turn(feeling: Feeling) {
    if (feeling === this.feeling) return
    this.feel(feeling)
    this.draw()
  }

  /** Says some letters. It is asked more often than a mouth can move. */
  say(letters: string) {
    if (this.still.matches) return
    this.talking = true
    if (this.held >= MOUTH) this.take(mouthAfter(this.shape, letters))
  }

  /** Stops for a moment, or for long enough to close the mouth. */
  breathe(long: boolean) {
    if (this.talking && this.held >= MOUTH) this.take(long ? "rest" : "half")
  }

  /** Has said it all. The mouth closes once it has finished its last vowel. */
  quiet() {
    this.talking = false
    // Never right after the last word, when the mouth has only just closed.
    this.wait = untilBlink()
  }

  /** Called every frame. */
  update(seconds: number) {
    if (!this.who) return
    if (this.still.matches) {
      this.take("rest")
      return
    }
    this.felt += seconds
    this.held += seconds
    const at = this.place()
    if (at[0] !== this.at[0] || at[1] !== this.at[1]) {
      this.at = at
      this.draw()
    }
    if (this.talking) return
    const shut = this.shape === "blink"
    if (!shut && this.held >= MOUTH) this.take("rest")
    this.wait -= seconds
    if (this.wait > 0) return
    this.wait = shut ? (Math.random() < 0.2 ? AGAIN : untilBlink()) : BLINK
    this.take(shut ? "rest" : "blink")
  }

  private feel(feeling: Feeling) {
    this.feeling = feeling
    this.felt = 0
    this.at = this.still.matches ? PLACE : this.place()
  }

  /** Where the head is just now. */
  private place(): readonly [number, number] {
    const step = ENTRANCES[this.feeling]?.[Math.floor(this.felt / STEP)]
    if (step) return step
    return this.shivers && this.felt % (2 * SHIVER) < SHIVER ? [-1, 0] : PLACE
  }

  private take(shape: Shape) {
    if (shape === this.shape) return
    this.shape = shape
    this.held = 0
    this.draw()
  }

  private draw() {
    const context = this.canvas.getContext("2d")
    if (!context || !this.sheet) return
    context.clearRect(0, 0, FACE, FACE)
    if (!this.who) return
    const { x, y } = faceAt(this.who, this.feeling, this.shape)
    context.drawImage(this.sheet, x, y, FACE, FACE, ...this.at, FACE, FACE)
  }
}
