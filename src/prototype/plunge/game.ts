import { SEATS } from "../../sim/layout.ts"
import type { Glyph } from "./gestures.ts"

export type GuestKind = "birgitta" | "hipster" | "pertti" | "techbro"
export type Kind = GuestKind | "champion" | "nazi" | "viking"
export type Trick = "crayfish" | "moose" | "swan" | "tomte" | "triple"
export type Phase = "air" | "inside" | "results" | "run" | "seat" | "verdict"

export const JUMPS = 4
export const MAX_TRICKS = 4

export const TRICKS: Record<
  Trick,
  { glyph: Glyph; name: string; seconds: number; value: number }
> = {
  crayfish: { glyph: "caret", name: "Crayfish curl", seconds: 0.55, value: 2 },
  moose: { glyph: "w", name: "Moose kick", seconds: 0.7, value: 4 },
  swan: { glyph: "u", name: "Swan dive", seconds: 0.55, value: 2 },
  tomte: { glyph: "circle", name: "Tomte twist", seconds: 0.75, value: 3 },
  triple: { glyph: "z", name: "The 1924 triple", seconds: 1, value: 5 },
}

export const NAMES: Record<Kind, string> = {
  birgitta: "Birgitta",
  champion: "The 1924 champion",
  hipster: "The hipster",
  nazi: "Unteroffizier Kaltfuß",
  pertti: "Pertti",
  techbro: "The tech bro",
  viking: "The Viking",
}

export const STAGES = [35, 55, 72, 88] as const

export const stageOf = (heat: number) =>
  STAGES.filter((threshold) => heat >= threshold).length

export type Person = {
  goodwill: number
  id: number
  kind: Kind
  leaving: boolean
  next: number
  seat: number
  windup: number
}

export type Dream = {
  id: number
  trick: Trick
  vx: number
  x: number
  y: number
}

export type Card = {
  judge: Kind
  reason: string
  score: number
  shout: string
}

export type Verdict = {
  belly: boolean
  cards: Card[]
  fainted: boolean
  heat: number
  tricks: Trick[]
}

export type Air = {
  current: { elapsed: number; trick: Trick } | null
  duration: number
  height: number
  performed: Trick[]
  queued: Trick | null
  t: number
}

export type GameEvent =
  | { kind: Kind | "player" | "stove"; type: "say"; who: number; text: string }
  | { delta: number; type: "goodwill"; who: number }
  | { by: number; type: "steam" }
  | { trick: Trick; type: "catch"; who: number | null }
  | { type: "fizzle" }
  | { trick: Trick; type: "lost" }
  | { trick: Trick; type: "trick" }
  | { type: "crack"; level: number }
  | { kind: Kind; type: "visitor"; who: number }
  | { type: "tell"; who: number }
  | { landed: boolean; type: "snap"; who: number }
  | { type: "flee"; who: number }
  | { belly: boolean; type: "entry" }
  | { type: "faint" }
  | { type: "verdict"; verdict: Verdict }

const PLAYER = 0
const RATE = [1.7, 2.7]
const STOVE_LINES = [
  "Stay. Just a little longer…",
  "You're doing great.",
  "Hotter is better.",
  "Trust the stove.",
  "One more ladle?",
  "Leaving already?",
  "The Viking would stay.",
]
const STOVE_PANIC = ["Okay. Get out.", "GET OUT. NOW.", "Seriously. Out."]

const random = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T>(items: readonly T[]) =>
  items[Math.floor(Math.random() * items.length)] as T
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const shuffle = <T>(items: T[]) => {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const swap = items[index] as T
    items[index] = items[other] as T
    items[other] = swap
  }
  return items
}

const seatDistance = (a: number, b: number) => {
  const p = SEATS[a]
  const q = SEATS[b]
  if (!p || !q) return Infinity
  return Math.abs(p.x - q.x) + (p.tier === q.tier ? 0 : 26)
}

export class Plunge {
  air: Air | null = null
  crack = 0
  dreams: Dream[] = []
  events: GameEvent[] = []
  heat = 12
  history: Verdict[] = []
  inventory: Trick[] = []
  jump = 1
  people: Person[] = []
  phase: Phase = "seat"
  seat: number | null = null
  steam = 0
  time = 0
  verdict: Verdict | null = null

  private asked: { at: number } | null = null
  private bag: Kind[] = []
  private ids = 1
  private judgeIds: number[] = []
  private nextDream = 0
  private nextStove = 0
  private refused: { ids: number[]; until: number } | null = null
  private runT = 0
  private visitorAt: number | null = null

  constructor(visitors: Kind[] = []) {
    this.bag = visitors.toReversed()
    const upper = shuffle(SEATS.flatMap((s, i) => (s.tier === 1 ? [i] : [])))
    const lower = shuffle(SEATS.flatMap((s, i) => (s.tier === 0 ? [i] : [])))
    const seats: Record<GuestKind, number | undefined> = {
      birgitta: upper.pop(),
      hipster: lower.pop(),
      pertti: upper.pop(),
      techbro: lower.pop(),
    }
    for (const [kind, seat] of Object.entries(seats) as [GuestKind, number][])
      this.add(kind, seat)
  }

  slow = false

  get refusing() {
    return this.refused !== null && this.time < this.refused.until
  }

  get stage() {
    return stageOf(this.heat)
  }

  get judges() {
    if (this.phase === "seat" || this.seat === null) return []
    if (this.judgeIds.length > 0)
      return this.judgeIds.flatMap((id) => this.person(id) ?? [])
    return this.nearest(this.seat)
  }

  person(id: number) {
    return this.people.find((person) => person.id === id)
  }

  free(seat: number) {
    return (
      this.seat !== seat &&
      !this.people.some((person) => person.seat === seat && !person.leaving)
    )
  }

  private add(kind: Kind, seat: number) {
    const person: Person = {
      goodwill: 0,
      id: this.ids++,
      kind,
      leaving: false,
      next: this.time + this.cooldown(kind),
      seat,
      windup: 0,
    }
    this.people.push(person)
    return person
  }

  private cooldown(kind: Kind) {
    if (kind === "viking") return random(8, 12)
    if (kind === "nazi") return random(4, 7)
    if (kind === "pertti" || kind === "birgitta") return random(16, 26)
    return Infinity
  }

  private nearest(seat: number) {
    return this.people
      .filter((person) => !person.leaving && person.kind !== "champion")
      .toSorted(
        (a, b) => seatDistance(a.seat, seat) - seatDistance(b.seat, seat),
      )
      .slice(0, 2)
  }

  private say(who: number, kind: Kind | "player" | "stove", text: string) {
    this.events.push({ kind, text, type: "say", who })
  }

  private nudge(person: Person, delta: number) {
    if (delta === 0) return
    person.goodwill = clamp(person.goodwill + delta, -3, 3)
    this.events.push({ delta, type: "goodwill", who: person.id })
  }

  chooseSeat(seat: number) {
    if (this.phase !== "seat" || !this.free(seat)) return false
    this.seat = seat
    this.phase = "inside"
    this.nextDream = this.time + 1
    this.nextStove = this.time + 6
    return true
  }

  ask() {
    if (this.phase !== "inside" || this.asked) return
    this.say(PLAYER, "player", "Får jag kasta på?")
    this.asked = { at: this.time + 1.3 }
  }

  throwWater() {
    if (this.phase !== "inside" || this.asked) return
    const refused = this.refused && this.time < this.refused.until
    for (const person of this.people) {
      if (person.leaving) continue
      if (refused && this.refused?.ids.includes(person.id)) {
        this.nudge(person, -3)
        this.say(person.id, person.kind, "I SAID NO!")
        continue
      }
      const delta = {
        birgitta: -1,
        champion: 0,
        hipster: -2,
        nazi: -1,
        pertti: 1,
        techbro: -1,
        viking: 1,
      }[person.kind]
      this.nudge(person, delta)
    }
    this.refused = null
    this.splash(PLAYER, true)
  }

  private answer() {
    this.asked = null
    const noes: Person[] = []
    for (const person of this.people) {
      if (person.leaving || person.kind === "champion") continue
      const yes = {
        birgitta: true,
        champion: true,
        hipster: this.steam < 0.3 && this.heat < 60 && Math.random() < 0.6,
        nazi: false,
        pertti: true,
        techbro: this.steam < 1 && Math.random() < 0.8,
        viking: true,
      }[person.kind]
      const line = yes
        ? {
            birgitta: "Ja!",
            champion: "",
            hipster: "Sure…",
            nazi: "",
            pertti: "Just throw.",
            techbro: "Ship it!",
            viking: "MORE!",
          }[person.kind]
        : {
            birgitta: "Nej.",
            champion: "",
            hipster: "Nej tack.",
            nazi: "NEIN!",
            pertti: "",
            techbro: "Nah.",
            viking: "",
          }[person.kind]
      this.say(person.id, person.kind, line)
      if (!yes) noes.push(person)
    }
    if (noes.length > 0) {
      this.refused = {
        ids: noes.map((person) => person.id),
        until: this.time + 8,
      }
      return
    }
    for (const person of this.people)
      if (!person.leaving)
        this.nudge(
          person,
          person.kind === "pertti" || person.kind === "champion" ? 0 : 1,
        )
    this.splash(PLAYER, true)
  }

  private splash(by: number, cracks: boolean) {
    this.steam = Math.min(1.6, this.steam + 0.65)
    this.heat += 5
    this.events.push({ by, type: "steam" })
    if (!cracks) return
    this.crack++
    this.events.push({ level: this.crack, type: "crack" })
    if (this.crack >= 3 && this.visitorAt === null)
      this.visitorAt = this.time + 1.4
  }

  leave() {
    if (this.phase !== "inside" || this.seat === null) return
    this.judgeIds = this.nearest(this.seat).map((person) => person.id)
    this.phase = "run"
    this.runT = 0
    this.dreams = []
  }

  gesture(glyph: Glyph | null) {
    if (this.phase === "inside") return this.catchDream(glyph)
    if (this.phase === "air") return this.perform(glyph)
    return false
  }

  private catchDream(glyph: Glyph | null) {
    const dream = this.dreams.find((item) => TRICKS[item.trick].glyph === glyph)
    if (!dream || this.inventory.length >= MAX_TRICKS) {
      this.events.push({ type: "fizzle" })
      return false
    }
    this.dreams = this.dreams.filter((item) => item !== dream)
    this.inventory.push(dream.trick)
    this.events.push({ trick: dream.trick, type: "catch", who: dream.id })
    return true
  }

  private perform(glyph: Glyph | null) {
    const air = this.air
    if (!air) return false
    const trick = this.inventory.find(
      (item) =>
        TRICKS[item].glyph === glyph &&
        !air.performed.includes(item) &&
        air.current?.trick !== item &&
        air.queued !== item,
    )
    if (!trick) {
      this.events.push({ type: "fizzle" })
      return false
    }
    if (air.current) {
      if (air.queued) return false
      air.queued = trick
    } else this.startTrick(trick)
    return true
  }

  private startTrick(trick: Trick) {
    if (!this.air) return
    this.air.current = { elapsed: 0, trick }
    this.events.push({ trick, type: "trick" })
  }

  tap(id: number) {
    const person = this.person(id)
    if (this.phase !== "inside" || !person || person.kind !== "nazi") return
    if (person.windup <= 0 || person.leaving) return
    person.windup = 0
    person.next = this.time + random(10, 14)
    this.say(PLAYER, "player", "SCHHH!")
    this.say(person.id, "nazi", "Ach…")
    for (const other of this.people)
      if (other !== person && !other.leaving) this.nudge(other, 1)
  }

  update(dt: number) {
    this.time += dt
    if (this.phase === "inside") this.updateInside(dt)
    else if (this.phase === "run") {
      this.runT += dt
      if (this.runT >= 1.1) this.launch()
    } else if (this.phase === "air") this.updateAir(dt)
  }

  private updateInside(dt: number) {
    const seat = this.seat === null ? null : SEATS[this.seat]
    this.heat += ((RATE[seat?.tier ?? 0] ?? 1.7) + this.steam * 2) * dt
    this.steam = Math.max(0, this.steam - dt * 0.12)
    if (this.asked && this.time >= this.asked.at) this.answer()
    if (this.visitorAt !== null && this.time >= this.visitorAt) this.visit()
    this.updatePeople(dt)
    this.updateDreams(dt)
    if (this.time >= this.nextStove && this.stage >= 2) {
      this.nextStove = this.time + random(6, 9)
      this.say(-1, "stove", pick(this.stage >= 4 ? STOVE_PANIC : STOVE_LINES))
    }
    if (this.heat >= 100) this.faint()
  }

  private updatePeople(dt: number) {
    for (const person of this.people) {
      if (person.leaving) continue
      if (person.kind === "nazi") {
        if (this.heat >= 88) {
          person.leaving = true
          person.windup = 0
          this.say(person.id, "nazi", "ZU HEISS! KALT! KALT!")
          this.events.push({ type: "flee", who: person.id })
          continue
        }
        if (person.windup > 0) {
          person.windup -= dt
          if (person.windup <= 0) this.snap(person)
        } else if (this.time >= person.next) {
          person.windup = 2.2
          this.say(person.id, "nazi", "Ordnung muss sein…")
          this.events.push({ type: "tell", who: person.id })
        }
        continue
      }
      if (this.time < person.next) continue
      person.next = this.time + this.cooldown(person.kind)
      const line = {
        birgitta: "Lite till!",
        champion: "",
        hipster: "",
        nazi: "",
        pertti: "MORE STEAM.",
        techbro: "",
        viking: pick(["HAA! MORE HEAT!", "SKÅL!", "WEAKLINGS!"]),
      }[person.kind]
      this.say(person.id, person.kind, line)
      this.splash(person.id, false)
    }
  }

  private snap(person: Person) {
    person.next = this.time + random(10, 14)
    this.heat += 6
    this.say(PLAYER, "player", "AJ!")
    this.events.push({ landed: true, type: "snap", who: person.id })
    if (this.inventory.length === 0) return
    const index = Math.floor(Math.random() * this.inventory.length)
    const [trick] = this.inventory.splice(index, 1)
    if (trick) this.events.push({ trick, type: "lost" })
  }

  private visit() {
    this.visitorAt = null
    this.crack = 0
    if (this.bag.length === 0)
      this.bag = shuffle(["champion", "viking", "nazi"])
    const kind = this.bag.pop() ?? "viking"
    const seat =
      this.seat === null
        ? 0
        : SEATS.map((_, index) => index)
            .filter((index) => this.free(index))
            .toSorted(
              (a, b) =>
                seatDistance(a, this.seat ?? 0) -
                seatDistance(b, this.seat ?? 0),
            )[0]
    const person = this.add(kind, seat ?? 0)
    this.events.push({ kind, type: "visitor", who: person.id })
    const line = {
      birgitta: "",
      champion: "Splendid steam, old sport! Watch this…",
      hipster: "",
      nazi: "Achtung! Zis sauna is now unter Ordnung!",
      pertti: "",
      techbro: "",
      viking: "WHERE IS THE MEAD? MORE HEAT!",
    }[kind]
    this.say(person.id, kind, line)
    if (kind === "champion") {
      person.leaving = true
      if (
        !this.inventory.includes("triple") &&
        this.inventory.length < MAX_TRICKS
      ) {
        this.inventory.push("triple")
        this.events.push({ trick: "triple", type: "catch", who: null })
      }
    }
  }

  private updateDreams(dt: number) {
    for (const dream of this.dreams) dream.x += dream.vx * dt
    this.dreams = this.dreams.filter((dream) => dream.x > 42 && dream.x < 186)
    if (this.stage < 2 || this.time < this.nextDream) return
    this.nextDream = this.time + (this.stage >= 3 ? 1.7 : 2.6)
    if (this.dreams.length >= 3) return
    const pool: Trick[] =
      this.stage >= 3
        ? ["swan", "crayfish", "tomte", "moose"]
        : ["swan", "crayfish", "tomte"]
    const open = pool.filter(
      (trick) =>
        !this.inventory.includes(trick) &&
        !this.dreams.some((dream) => dream.trick === trick),
    )
    if (open.length === 0) return
    const left = Math.random() < 0.5
    this.dreams.push({
      id: this.ids++,
      trick: pick(open),
      vx: (left ? 1 : -1) * random(9, 13),
      x: left ? 46 : 182,
      y: random(86, 110),
    })
  }

  private launch() {
    this.phase = "air"
    const heat = clamp(this.heat, 0, 100)
    this.air = {
      current: null,
      duration: 0.9 + (heat / 100) * 2.7,
      height: 22 + heat * 1.25,
      performed: [],
      queued: null,
      t: 0,
    }
  }

  private updateAir(realDt: number) {
    const air = this.air
    if (!air) return
    const dt = this.slow ? realDt * 0.4 : realDt
    air.t += dt
    if (air.current) {
      air.current.elapsed += dt
      if (air.current.elapsed >= TRICKS[air.current.trick].seconds) {
        air.performed.push(air.current.trick)
        air.current = null
        if (air.queued) {
          const next = air.queued
          air.queued = null
          this.startTrick(next)
        }
      }
    }
    if (air.t < air.duration) return
    const belly = air.current !== null
    this.events.push({ belly, type: "entry" })
    this.conclude({
      belly,
      fainted: false,
      heat: this.heat,
      tricks: air.performed,
    })
  }

  private faint() {
    if (this.seat !== null)
      this.judgeIds = this.nearest(this.seat).map((person) => person.id)
    this.events.push({ type: "faint" })
    this.dreams = []
    this.conclude({ belly: true, fainted: true, heat: 100, tricks: [] })
  }

  private conclude(dive: Omit<Verdict, "cards">) {
    const verdict = {
      ...dive,
      cards: this.judges.map((judge) => scoreCard(judge, dive)),
    }
    this.verdict = verdict
    this.phase = "verdict"
    this.events.push({ type: "verdict", verdict })
  }

  get total() {
    return this.history.reduce(
      (sum, verdict) =>
        sum + verdict.cards.reduce((cards, card) => cards + card.score, 0),
      0,
    )
  }

  next() {
    if (this.verdict) this.history.push(this.verdict)
    this.verdict = null
    this.air = null
    this.inventory = []
    this.judgeIds = []
    this.people = this.people.filter((person) => !person.leaving)
    if (this.jump >= JUMPS) {
      this.phase = "results"
      return
    }
    this.jump++
    this.heat = 12
    this.steam = 0
    this.seat = null
    this.phase = "seat"
    const regulars = this.people.filter((person) =>
      ["birgitta", "hipster", "pertti", "techbro"].includes(person.kind),
    )
    const mover = pick(regulars)
    const spots = SEATS.map((_, index) => index).filter((index) =>
      this.free(index),
    )
    if (mover && spots.length > 0) mover.seat = pick(spots)
  }
}

const SHOUTS: Record<Kind, [string, string, string]> = {
  birgitta: ["SKANDAL!", "NÅJA…", "BRAVO!"],
  champion: ["HOW DREADFUL!", "RATHER!", "SPLENDID!"],
  hipster: ["PROBLEMATIC!", "MID!", "ICONIC!"],
  nazi: ["VERBOTEN!", "NEIN!!", "UNACCEPTABLE!"],
  pertti: ["PERKELE!", "JAA…", "SISU!"],
  techbro: ["NOT SCALABLE!", "PIVOT!", "DISRUPTIVE!"],
  viking: ["WEAKLING!", "MORE SPLASH!", "VALHALLA!"],
}

const REASONS: Record<
  Kind,
  { belly: string; boring: string; fine: string; great: string; rude: string }
> = {
  birgitta: {
    belly: "Belly flop!",
    boring: "Boring",
    fine: "Solid",
    great: "Elegant",
    rude: "No manners",
  },
  champion: {
    belly: "Ghastly",
    boring: "Timid",
    fine: "Quite",
    great: "Sporting",
    rude: "Cad",
  },
  hipster: {
    belly: "Bold choice",
    boring: "Basic",
    fine: "Cute",
    great: "So raw",
    rude: "Toxic",
  },
  nazi: {
    belly: "Unordnung",
    boring: "Nein",
    fine: "Nein",
    great: "Suspicious",
    rude: "Nein",
  },
  pertti: {
    belly: "Splash. No.",
    boring: "Hm.",
    fine: "Okay.",
    great: "Respect.",
    rude: "…",
  },
  techbro: {
    belly: "Bad UX",
    boring: "Low effort",
    fine: "MVP",
    great: "10x",
    rude: "Red flag",
  },
  viking: {
    belly: "GLORIOUS",
    boring: "Coward",
    fine: "Hmph",
    great: "Too pretty",
    rude: "Ha!",
  },
}

export const scoreCard = (
  judge: Person,
  dive: Omit<Verdict, "cards">,
): Card => {
  const kind = judge.kind
  const reasons = REASONS[kind]
  const shouts = SHOUTS[kind]
  if (dive.fainted) {
    const score = kind === "nazi" ? 0 : kind === "viking" ? 3 : 1
    return {
      judge: kind,
      reason: "Fainted",
      score,
      shout:
        kind === "nazi"
          ? "SCHWACH!"
          : kind === "viking"
            ? "HA HA HA!"
            : "STACKARS!",
    }
  }
  const difficulty = dive.tricks.reduce(
    (sum, trick) => sum + TRICKS[trick].value,
    0,
  )
  let score =
    1 +
    difficulty * 0.55 +
    (dive.heat / 100) * 2 +
    (dive.belly ? -1.5 : 2.5) +
    judge.goodwill * 0.8
  if (kind === "birgitta") score += dive.belly ? -3 : -0.5
  if (kind === "hipster") score += 1.5 + judge.goodwill * 0.3
  if (kind === "techbro") score += dive.tricks.length * 0.5 - 1
  if (kind === "pertti") score += dive.belly ? -1 : 0.5
  if (kind === "viking")
    score = dive.belly ? 9 + Math.random() : 2 + difficulty * 0.25
  if (kind === "nazi") score = dive.belly ? 0 : Math.random() < 0.5 ? 0.5 : 1
  score = Math.round(clamp(score, 0, 10) * 2) / 2
  const reason = dive.belly
    ? reasons.belly
    : judge.goodwill <= -2
      ? reasons.rude
      : dive.tricks.length === 0
        ? reasons.boring
        : score >= 7.5
          ? reasons.great
          : reasons.fine
  const shout = score <= 3.5 ? shouts[0] : score >= 7.5 ? shouts[2] : shouts[1]
  return { judge: kind, reason, score, shout }
}
