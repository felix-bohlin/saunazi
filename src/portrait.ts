import {
  FACE,
  type Faced,
  faceAt,
  type Feeling,
  mouthOf,
  type Shape,
} from "./feelings.ts"

/** Seconds that eyes are shut, and the least and most between two blinks. */
const BLINK = 0.13
const APART = [2.2, 5] as const
/** Some blink twice. */
const AGAIN = 0.14

const untilNext = () => {
  const [least, most] = APART
  return Math.random() < 0.2 ? AGAIN : least + Math.random() * (most - least)
}

/**
 * The face beside a line. Its mouth follows the letters as they come up, and
 * it blinks while it waits for an answer.
 */
export class Portrait {
  private feeling: Feeling = "calm"
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)")
  private shape: Shape = "rest"
  private sheet: CanvasImageSource | null = null
  private talking = false
  private wait = untilNext()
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
    this.feeling = feeling
    this.quiet()
  }

  /** Changes their mind in the middle of what they are saying. */
  turn(feeling: Feeling) {
    if (feeling === this.feeling) return
    this.feeling = feeling
    this.draw()
  }

  /** Says a letter, or takes a breath. */
  say(letter?: string) {
    if (this.still.matches) return
    this.talking = true
    this.take(mouthOf(letter))
  }

  quiet() {
    this.talking = false
    this.wait = untilNext()
    this.shape = "rest"
    this.draw()
  }

  /** Called every frame. */
  update(seconds: number) {
    if (!this.who || this.talking || this.still.matches) return
    this.wait -= seconds
    if (this.wait > 0) return
    const shut = this.shape === "blink"
    this.wait = shut ? untilNext() : BLINK
    this.take(shut ? "rest" : "blink")
  }

  private take(shape: Shape) {
    if (shape === this.shape) return
    this.shape = shape
    this.draw()
  }

  private draw() {
    const context = this.canvas.getContext("2d")
    if (!context || !this.sheet) return
    context.clearRect(0, 0, FACE, FACE)
    if (!this.who) return
    const { x, y } = faceAt(this.who, this.feeling, this.shape)
    context.drawImage(this.sheet, x, y, FACE, FACE, 0, 0, FACE, FACE)
  }
}
