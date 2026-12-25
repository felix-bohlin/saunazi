import type { Cue } from "../../src/acting.ts"
import type { Chapter } from "../../src/chapters.ts"
import type { Faint } from "../../src/ear.ts"
import type { Reel, Shot } from "../../src/film.ts"
import { FLOOR_Y } from "../../src/layout.ts"
import type { EntryId } from "../../src/notebook.ts"
import {
  after,
  isCrossroad,
  SUSPECTS,
  suspecting,
  type Crossroad,
  type Ending,
  type Flags,
  type Happening,
} from "../../src/paths.ts"
import type { Cast, LadlesScene, Point } from "../../src/scene.ts"
import type { Telling } from "../../src/stage.ts"
import type { Hit, Observation, Speaker, Statement } from "../../src/story.ts"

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
  /** Whether they win a testimony. */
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
  const actors = new Map<Cast, Point>()
  const put = (id: Cast, { x, y }: Partial<Point>) => {
    const at = actors.get(id)
    actors.set(id, { x: x ?? at?.x ?? 0, y: y ?? at?.y ?? FLOOR_Y })
  }
  const known = {
    cast: put,
    has: (id: Cast) => actors.has(id),
    isSeated: (id: Cast) => (actors.get(id)?.y ?? FLOOR_Y) < FLOOR_Y - 1,
    perform: async (id: Cast, cues: Cue[]) => {
      if (!actors.has(id)) return
      for (const { run, to } of cues) {
        run?.()
        if (to) put(id, to)
      }
    },
    position: (id: Cast) => actors.get(id) ?? null,
    remove: (id: Cast) => void actors.delete(id),
    toss: async () => {},
    walk: async (id: Cast, to: Point) => put(id, to),
    whereIs: (id: Cast) => {
      const at = actors.get(id)
      return at ? { ...at, flip: false } : null
    },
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
  /** How the night ended, and again after each time the player went back. */
  readonly endings: Ending[] = []
  /** What had to be handed over, since the player had not found it. */
  readonly reminded: EntryId[] = []
  /** Resolves when the night ends and the player does not go back. */
  readonly over: Promise<void>

  private finish = () => {}
  private readonly marks = new Map<Crossroad, Mark>()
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

  private remember(ids: EntryId[]) {
    const [id] = ids
    if (!id || ids.some((each) => this.has(each))) return
    this.gain(id)
    this.reminded.push(id)
  }

  private guess() {
    if (this.player.errs()) this.happened("guessed")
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

  mark(at: Crossroad) {
    const { flags, name } = this
    this.marks.set(at, { book: [...this.book], flags, name })
  }

  save(chapter: Chapter) {
    this.told.push(chapter)
    if (isCrossroad(chapter)) this.mark(chapter)
  }

  async askName() {
    this.name = this.player.name ?? "Saga"
    return this.name
  }

  choose(options: string[]): Promise<number>
  async choose(options: string[]) {
    return this.player.choose(options.length)
  }

  async task() {
    this.lookAround()
  }

  async freeLook() {
    this.lookAround()
  }

  async lookAt(id: Speaker) {
    const [look] = this.looks[id] ?? []
    if (!look) throw new Error(`There is nothing to see on ${id}`)
    this.gain(look.id)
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

  async deduce(
    _prompt: string,
    first: EntryId | EntryId[],
    second: EntryId | EntryId[],
    gives: EntryId,
  ) {
    this.remember([first].flat())
    this.remember([second].flat())
    this.guess()
    this.gain(gives)
  }

  async who(
    _prompt: string,
    among: Speaker[],
    answer: Speaker,
    gives: EntryId,
  ) {
    if (!among.includes(answer)) throw new Error(`${answer} is not an option`)
    this.guess()
    this.gain(gives)
  }

  async setHands(
    _prompt: string,
    _answer: string,
    _clue: EntryId,
    gives: EntryId,
  ) {
    this.guess()
    this.gain(gives)
  }

  async morse(_code: string, _hint: string, wrong: () => Promise<void>) {
    if (this.player.errs()) await wrong()
  }

  async darkness() {
    this.guess()
    this.happened("placedPeople")
  }

  async suspect() {
    this.flags = suspecting(this.flags, this.player.choose(SUSPECTS.length))
  }

  async testimony(
    title: string,
    statements: Statement[],
    hits: Hit[],
    options: {
      hint: () => Promise<void>
      lost: () => Promise<void>
      need?: number
    },
  ) {
    const lies = hits.filter((hit) => hit.final)
    for (const { evidence } of lies) this.remember(evidence)
    if (hits.some(({ at }) => !statements[at]))
      throw new Error(`${title} contradicts something nobody says`)
    const shown = (hit: Hit) => hit.evidence.find((id) => this.has(id))
    for (const hit of hits)
      if (!hit.final && shown(hit) && this.player.errs())
        await hit.run(shown(hit))
    if (this.player.errs()) await options.hint()
    if (!this.player.wins()) {
      this.happened("lostTestimony")
      await options.lost()
      return false
    }
    // Any of them can be proved first, where it does not take them all.
    const start = this.player.choose(lies.length)
    const order = [...lies.slice(start), ...lies.slice(0, start)]
    for (const hit of order.slice(0, options.need)) await hit.run(shown(hit))
    return true
  }

  async film(shots: Shot[]) {
    const reel: Reel = {
      cut: async (change) => change(),
      paper: async () => {},
      say: async () => {},
      wait: async () => {},
      walk: (who, to) => this.walk(who, to),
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

  async walk(who: Cast, to: Point) {
    await this.scene.walk(who, to)
  }

  bubble() {}
  async caption() {}
  async chapterCard() {}
  clock() {}
  closeLine() {}
  async closeup() {}
  async cutIn() {}
  dark() {}
  date() {}
  heat() {}
  hint() {}
  listen() {}
  mode() {}
  music() {}
  async narrate() {}
  async radio() {}
  async say() {}
  siren() {}
  sound() {}
  async stillness() {}
  async thought() {}
  async ticking() {}
  async title() {}
  async wait() {}
}
