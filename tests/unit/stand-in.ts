import type { Cue } from "../../src/acting.ts"
import type { Chapter } from "../../src/chapters.ts"
import type { Faint } from "../../src/ear.ts"
import type { Feelings } from "../../src/feelings.ts"
import type { Reel, Shot } from "../../src/film.ts"
import { FLOOR_Y } from "../../src/layout.ts"
import type { EntryId } from "../../src/notebook.ts"
import {
  after,
  accusing,
  type Wronged,
  SUSPECTS,
  suspecting,
  type Crossroad,
  type Spot,
  type Ending,
  type Flags,
  type Happening,
} from "../../src/paths.ts"
import {
  Talk,
  type Listener,
  type Standing,
  type Way,
} from "../../src/facing.ts"
import { untilRight, type Discovery, type PlaceId } from "../../src/places.ts"
import type { Cast, LadlesScene, Point, Pose } from "../../src/scene.ts"
import { guessing } from "../../src/proofs.ts"
import type { Telling } from "../../src/stage.ts"
import type {
  Answer,
  Asking,
  Observation,
  Refuting,
  Speaker,
} from "../../src/story.ts"

/** Faces that would tell who lies. */
const NERVOUS = new Set<unknown>(["scared", "uneasy"])

export type SaidLine = Point & {
  /** Whether whoever spoke looked to the left. */
  flip: boolean
  /** Where the keeper was, and whether they looked to the left. */
  keeper: (Point & { flip: boolean }) | null
  /** Everyone on the set, whoever spoke included. */
  people: Standing[]
  text: string
  who: Cast
}

/** Who plays the night: every decision that the story leaves to someone. */
export type Player = {
  /** Which of so many to take. */
  choose: (count: number) => number
  /** Whether they get something wrong before they get it right. */
  errs: () => boolean
  /** Whether they catch a faint sound. */
  listens: () => boolean
  /** Whether they look at something there is to see. */
  looks: () => boolean
  /** What they are called. */
  name?: string
  /** Whether they are let off for being wrong. */
  wins: () => boolean
}

/** Decides by chance, but the same way each time for the same seed. */
export const dice = (seed: number): Player => {
  let state = seed
  const roll = () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
  return {
    choose: (count) => Math.floor(roll() * count),
    errs: () => roll() < 0.3,
    listens: () => roll() < 0.5,
    looks: () => roll() < 0.5,
    wins: () => roll() < 0.7,
  }
}

/** The set without a picture: who is on it, and where. */
const emptySet = () => {
  const actors = new Map<Cast, Point & { flip: boolean }>()
  const put = (id: Cast, { x, y }: Partial<Point>, flip?: boolean) => {
    const at = actors.get(id)
    actors.set(id, {
      flip: flip ?? at?.flip ?? false,
      x: x ?? at?.x ?? 0,
      y: y ?? at?.y ?? FLOOR_Y,
    })
  }
  const known = {
    cast: (id: Cast, at: Point, _pose?: Pose, flip = false) =>
      put(id, at, flip),
    has: (id: Cast) => actors.has(id),
    isSeated: (id: Cast) => (actors.get(id)?.y ?? FLOOR_Y) < FLOOR_Y - 1,
    perform: async (id: Cast, cues: Cue[]) => {
      if (!actors.has(id)) return
      for (const { flip, run, to } of cues) {
        run?.()
        if (flip !== undefined || to) put(id, to ?? {}, flip)
      }
    },
    people: () => [...actors].map(([id, { x }]) => ({ id, x })),
    position: (id: Cast) => actors.get(id) ?? null,
    remove: (id: Cast) => void actors.delete(id),
    setPose: (id: Cast, _pose: Pose, flip?: boolean) => {
      if (actors.has(id)) put(id, {}, flip)
    },
    toss: async () => {},
    turn: (way: Way, ...ids: Cast[]) => {
      for (const id of ids) if (actors.has(id)) put(id, {}, way === "left")
    },
    walk: async (id: Cast, to: Point, _pose?: Pose, flip?: boolean) => {
      const from = actors.get(id)?.x ?? to.x
      put(id, to, flip ?? (to.x === from ? undefined : to.x < from))
    },
    whereIs: (id: Cast) => actors.get(id) ?? null,
  } satisfies Partial<Record<keyof LadlesScene, unknown>>
  // The rest is only for show, so it does nothing.
  return new Proxy(known, {
    get: (methods, name) => Reflect.get(methods, name) ?? (() => {}),
  }) as unknown as LadlesScene
}

type Mark = { book: EntryId[]; flags: Flags; name: string }

/**
 * Tells the night to a player who answers at once. It keeps what the story
 * depends on, and leaves the rest out: how anything looks and sounds, how long
 * it takes, and the rules of the puzzles, where the player just gets it right
 * or wrong.
 */
export class StandIn implements Telling {
  book: EntryId[] = []
  flags: Flags = {}
  name = ""
  readonly scene = emptySet()
  /** The chapters in the order that they were told. */
  readonly told: Chapter[] = []
  /** What everyone has said, and which way they looked when they did. */
  readonly lines: SaidLine[] = []
  /** What was learnt of the whereabouts in each chapter that was told. */
  readonly learnt: Discovery[][] = []
  /** What was said with a nervous face while the player was pointing. */
  readonly nervous: string[] = []
  /** What there was to work out. */
  readonly asked = new Set<string>()
  /** How the night ended, and again after each time the player went back. */
  readonly endings: Ending[] = []
  /** Resolves when the night ends and the player does not go back. */
  readonly over: Promise<void>

  private readonly talk = new Talk()
  private finish = () => {}
  private pointing = false
  private readonly marks = new Map<Spot, Mark>()
  private readonly putUp = new Map<Observation, string>()
  private readonly inReach = new Set<Observation>()
  private looks: Partial<Record<Speaker, Observation[]>> = {}
  /** The chapter that put up what there is to look at now. */
  private by: Chapter = "prologue"

  constructor(
    private readonly player: Player,
    /** The crossroads to go back to, one each time the night ends. */
    private readonly goesBackTo: Crossroad[] = [],
  ) {
    this.over = new Promise((resolve) => {
      this.finish = resolve
    })
  }

  /** What there has been to look at, but never a chance to. */
  get outOfReach() {
    this.note()
    return [...this.putUp]
      .filter(([look]) => !this.inReach.has(look))
      .map(([, where]) => where)
  }

  get observe() {
    return this.looks
  }

  set observe(looks) {
    this.note()
    this.looks = looks
    this.by = this.told.at(-1) ?? this.by
  }

  private get seen() {
    const looks = Object.entries(this.looks) as [Speaker, Observation[]][]
    return looks.flatMap(([who, all]) => all.map((look) => ({ look, who })))
  }

  private note() {
    for (const { look, who } of this.seen)
      this.putUp.set(look, `${this.by}: ${look.id} on ${who}`)
  }

  /** The story waits, and the player can look at anyone who is there. */
  private lookAround() {
    for (const { look, who } of this.seen) {
      if (who !== "gunde" && !this.scene.has(who)) continue
      this.inReach.add(look)
      if (this.player.looks()) this.gain(look.id)
    }
  }

  /** Whether they guess until there is nothing left to guess. */
  private guess(prompt: string) {
    this.asked.add(prompt)
    if (this.player.errs() && !this.player.wins())
      this.flags = guessing(this.flags, prompt)
  }

  has(id: EntryId) {
    return this.book.includes(id)
  }

  gain(id: EntryId) {
    if (this.has(id)) return false
    this.book.push(id)
    return true
  }

  happened(what: Happening) {
    this.flags = after(this.flags, what)
  }

  takeSides() {}

  weigh() {}

  mark(at: Spot) {
    const { flags, name } = this
    this.marks.set(at, { book: [...this.book], flags, name })
  }

  save(chapter: Chapter) {
    this.told.push(chapter)
    this.learnt.push([])
    if (chapter !== "prologue") this.mark(chapter)
  }

  async askName() {
    this.name = this.player.name ?? "Saga"
    return this.name
  }

  choose(options: string[]): Promise<number>
  async choose(options: string[]) {
    this.talk.answer()
    return this.player.choose(options.length)
  }

  async task(
    _label: string,
    at: Point,
    { act, flip }: { act?: string; flip?: boolean } = {},
  ) {
    this.lookAround()
    await this.scene.walk("keeper", at, act ? "stand" : "work", flip)
    this.talk.answer()
  }

  async freeLook() {
    this.lookAround()
  }

  async throwWater(_sound?: string, measured = false) {
    this.lookAround()
    return measured ? 1 + this.player.choose(2) : 1
  }

  async hear(_text: string, _at: unknown, how: { faint?: Faint[] } = {}) {
    const { faint = [] } = how
    const caught = faint[this.player.choose(faint.length)]
    if (caught && this.player.listens()) this.gain(caught.id)
  }

  async nudge() {}

  async answer(prompt: string, gives: EntryId, answers: Answer[]) {
    if (answers.filter(({ why }) => !why).length !== 1)
      throw new Error(`${prompt} does not have one answer`)
    this.guess(prompt)
    this.gain(gives)
  }

  async refute(_prompt: string, lie: Refuting) {
    const { cards, right } = lie
    if (!cards.includes(right)) throw new Error(`${right} is not an option`)
    const shown = this.player.errs()
      ? cards[this.player.choose(cards.length)]!
      : right
    if (shown !== right) lie.wrong = (lie.wrong ?? 0) + 1
    if (shown !== right && lie.wrong! > 1) lie.stands = true
    return shown
  }

  async who(
    prompt: string,
    among: Speaker[],
    answer: Speaker,
    gives: EntryId,
    _hint: string,
    { accuses }: { accuses?: boolean } = {},
  ) {
    if (!among.includes(answer)) throw new Error(`${answer} is not an option`)
    const who = among[this.player.choose(among.length)]!
    if (accuses && who !== answer && this.player.errs()) {
      this.flags = accusing(this.flags, who as Wronged)
      return who
    }
    if (!accuses) this.guess(prompt)
    this.gain(gives)
    return answer
  }

  places() {}

  async wherever() {}

  learn(what: Discovery) {
    this.learnt.at(-1)?.push(what)
  }

  async where<At extends PlaceId>(
    prompt: string,
    { answer, replies }: Asking<At>,
  ) {
    this.pointing = true
    if (typeof replies !== "string") this.asked.add(prompt)
    const all: PlaceId[] = ["deck", "ladder", "lockers", "sauna", "woodshed"]
    await untilRight(
      answer,
      replies,
      async () =>
        this.player.errs() ? all[this.player.choose(all.length)]! : answer,
      async () => {
        this.guess(prompt)
      },
      (text) => this.thought(text),
    )
    this.pointing = false
  }

  async pick<Who>(_prompt: string, among: Who[]) {
    return among[this.player.choose(among.length)]!
  }

  async relive() {}

  async suspect() {
    this.flags = suspecting(this.flags, this.player.choose(SUSPECTS.length))
  }

  async film(shots: Shot[]) {
    const reel: Reel = {
      paper: async () => {},
      say: async () => {},
      wait: async () => {},
      walk: (who, to, pose, flip) => this.walk(who, to, pose, flip),
    }
    for (const shot of shots) {
      shot.set()
      await shot.run(reel)
    }
  }

  end(result: Ending) {
    this.endings.push(result)
    const at = this.goesBackTo.shift()
    // The end card stays up for good, unless the player goes back.
    if (!at) {
      this.finish()
      return new Promise<Crossroad>(() => {})
    }
    const mark = this.marks.get(at)
    if (!mark) throw new Error(`The night never came to ${at}`)
    Object.assign(this, { ...mark, book: [...mark.book] })
    return Promise.resolve(at)
  }

  async walk(who: Cast, to: Point, pose?: Pose, flip?: boolean) {
    await this.scene.walk(who, to, pose, flip)
  }

  bubble() {}
  async caption() {}
  async chapterCard() {
    this.talk.end()
  }
  clock() {}
  closeLine() {}
  async closeup() {}
  async cutIn() {}
  dark() {}
  date() {}
  heat() {}
  listen() {}
  mode() {}
  music() {}
  async narrate() {}
  async outburst() {}
  async radio() {}
  async say(who: Cast, text: string, feelings: Feelings, to?: Listener) {
    if (this.pointing && [feelings].flat().some((each) => NERVOUS.has(each)))
      this.nervous.push(`${who}: ${text}`)
    const people = this.scene.people()
    for (const { id, way } of this.talk.say(who, text, people, to))
      this.scene.turn(way, id)
    const at = this.scene.whereIs(who)
    if (at) {
      const keeper = this.scene.whereIs("keeper")
      this.lines.push({ ...at, keeper, people, text, who })
    }
  }
  siren() {}
  sound() {}
  async stillness() {}
  async thought(_text?: string) {}
  async ticking() {}
  async orTap(over: Promise<void>) {
    await over
    return false
  }
  async title() {}
  async unveil() {}
  veil() {}
  async wait() {}
}
