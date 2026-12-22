import { SEATS } from "../../sim/layout.ts"
import type { Swipe } from "./gestures.ts"

export type GuestKind = "birgitta" | "hipster" | "pertti" | "techbro"
export type VisitorKind = "champion" | "nazi" | "viking"
export type Kind = GuestKind | VisitorKind
export type Trick = "crayfish" | "moose" | "swan" | "tomte" | "triple"
export type Phase =
  "air" | "deck" | "inside" | "results" | "run" | "seat" | "verdict"
export type Speaker = Kind | "narrator" | "player" | "stove"

export const ROUNDS = 3
export const SLOW = 0.2

export const TRICKS: Record<
  Trick,
  {
    creature: string
    name: string
    seconds: number
    swipe: Swipe
    value: number
  }
> = {
  crayfish: {
    creature: "crayfish",
    name: "Crayfish curl",
    seconds: 0.6,
    swipe: "circle",
    value: 3,
  },
  moose: {
    creature: "moose_0",
    name: "Moose kick",
    seconds: 0.7,
    swipe: "zigzag",
    value: 4,
  },
  swan: {
    creature: "swan_0",
    name: "Swan dive",
    seconds: 0.55,
    swipe: "up",
    value: 2,
  },
  tomte: {
    creature: "tomte_stand",
    name: "Tomte twist",
    seconds: 0.7,
    swipe: "side",
    value: 3,
  },
  triple: {
    creature: "techbro_stand",
    name: "The 1924 triple",
    seconds: 1,
    swipe: "down",
    value: 5,
  },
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
  away: boolean
  bond: number
  gone: boolean
  id: number
  kind: Kind
  next: number
  out: boolean
  seat: number
}

export type Option = { id: string; label: string }

export type Moment = {
  id: string
  line: string
  options: Option[]
  speaker: number | null
  title: string
  trick?: Trick
  until?: number
}

export type Card = {
  bond: number
  dive: number
  judge: Kind
  reason: string
  shout: string
  total: number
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
  | { kind: Speaker; type: "say"; who: number; text: string }
  | { delta: number; type: "bond"; who: number }
  | { by: number; type: "steam" }
  | { trick: Trick; type: "learn" }
  | { type: "fizzle" }
  | { trick: Trick; type: "trick" }
  | { type: "crack"; level: number }
  | { kind: Kind; type: "visitor"; who: number }
  | { type: "storm"; who: number }
  | { type: "swim" }
  | { belly: boolean; type: "entry" }
  | { type: "faint" }
  | { type: "moment"; moment: Moment }
  | { type: "verdict"; verdict: Verdict }

type Effect = {
  bonds?: Partial<Record<Kind, number>>
  heat?: number
  replies?: [Kind, string][]
  steam?: "mine" | "theirs"
  swim?: boolean
  upper?: boolean
}

type Talk = {
  id: string
  line: string
  options: [Option & { effect: Effect }, Option & { effect: Effect }]
  when?: (game: Evening) => boolean
  where: "deck" | "inside"
  who: GuestKind
}

const PLAYER = 0
const STOVE = -1
const RATE = [1.25, 2.1]

const TALKS: Talk[] = [
  {
    id: "pertti-throw",
    line: "Mind if I throw some water?",
    options: [
      {
        effect: { bonds: { hipster: -1, pertti: 1 }, steam: "theirs" },
        id: "a",
        label: "Go ahead",
      },
      {
        effect: {
          bonds: { hipster: 1, pertti: -1 },
          replies: [["pertti", "…fine."]],
        },
        id: "b",
        label: "Not right now",
      },
    ],
    where: "inside",
    who: "pertti",
  },
  {
    id: "techbro-app",
    line: "So I'm building an app that rates saunas.",
    options: [
      {
        effect: {
          bonds: { pertti: -1, techbro: 1 },
          replies: [["pertti", "Silence is the app."]],
        },
        id: "a",
        label: "Tell me more!",
      },
      {
        effect: { bonds: { birgitta: 1, pertti: 1, techbro: -1 } },
        id: "b",
        label: "Shh, it's a sauna",
      },
    ],
    where: "inside",
    who: "techbro",
  },
  {
    id: "hipster-photo",
    line: "Can you take my photo? For the vibe.",
    options: [
      {
        effect: {
          bonds: { birgitta: -1, hipster: 1 },
          replies: [["birgitta", "Phones? In MY sauna?"]],
        },
        id: "a",
        label: "Sure, smile!",
      },
      {
        effect: { bonds: { birgitta: 1, hipster: -1 } },
        id: "b",
        label: "No phones in here",
      },
    ],
    where: "inside",
    who: "hipster",
  },
  {
    id: "birgitta-1962",
    line: "In 1962 we had REAL heat in here.",
    options: [
      {
        effect: { bonds: { birgitta: 2, hipster: -1 }, steam: "mine" },
        id: "a",
        label: "Throw her some water",
      },
      {
        effect: {
          bonds: { birgitta: -1, hipster: 1 },
          replies: [["birgitta", "Hmph. Youth."]],
        },
        id: "b",
        label: "It's plenty hot",
      },
    ],
    where: "inside",
    who: "birgitta",
  },
  {
    id: "hipster-hot",
    line: "Is it just me, or is it REALLY hot?",
    options: [
      {
        effect: {
          bonds: { birgitta: -1, hipster: 1, pertti: -1 },
          heat: -14,
        },
        id: "a",
        label: "Crack the door open",
      },
      {
        effect: { bonds: { hipster: -1, pertti: 1 } },
        id: "b",
        label: "It's a sauna, man",
      },
    ],
    when: (game) => game.heat >= 45,
    where: "inside",
    who: "hipster",
  },
  {
    id: "pertti-top",
    line: "There's room up here.",
    options: [
      {
        effect: { bonds: { pertti: 1 }, upper: true },
        id: "a",
        label: "Move up",
      },
      { effect: {}, id: "b", label: "I'm good down here" },
    ],
    when: (game) => game.seat !== null && SEATS[game.seat]?.tier === 0,
    where: "inside",
    who: "pertti",
  },
  {
    id: "techbro-dopamine",
    line: "Cold plunges boost dopamine 250%. Fact.",
    options: [
      { effect: { bonds: { techbro: 1 } }, id: "a", label: "Fascinating" },
      {
        effect: {
          bonds: { hipster: 1, techbro: -1 },
          replies: [["hipster", "He read it on LinkedIn."]],
        },
        id: "b",
        label: "Source?",
      },
    ],
    where: "inside",
    who: "techbro",
  },
  {
    id: "birgitta-towel",
    line: "Sit on your towel, please. Hygiene!",
    options: [
      { effect: { bonds: { birgitta: 1 } }, id: "a", label: "Sorry!" },
      {
        effect: {
          bonds: { birgitta: -1, hipster: 1 },
          replies: [["birgitta", "Unbelievable."]],
        },
        id: "b",
        label: "I forgot it",
      },
    ],
    where: "inside",
    who: "birgitta",
  },
  {
    id: "pertti-silence",
    line: "…",
    options: [
      {
        effect: { bonds: { pertti: 1, techbro: -1 } },
        id: "a",
        label: "Enjoy the silence",
      },
      {
        effect: {
          bonds: { pertti: -1, techbro: 1 },
          replies: [["pertti", "*sigh*"]],
        },
        id: "b",
        label: "Make small talk",
      },
    ],
    where: "inside",
    who: "pertti",
  },
  {
    id: "birgitta-swim",
    line: "Swim with me? It's only 9 degrees.",
    options: [
      {
        effect: { bonds: { birgitta: 2 }, heat: -30, swim: true },
        id: "a",
        label: "Swim with her",
      },
      {
        effect: {
          bonds: { birgitta: -1, techbro: 1 },
          replies: [["birgitta", "Coward."]],
        },
        id: "b",
        label: "Beer on the bench",
      },
    ],
    where: "deck",
    who: "birgitta",
  },
  {
    id: "pertti-beer",
    line: "*hands you a beer without a word*",
    options: [
      { effect: { bonds: { pertti: 1 } }, id: "a", label: "Skål" },
      {
        effect: { bonds: { pertti: -1 }, replies: [["pertti", "…"]] },
        id: "b",
        label: "No thanks",
      },
    ],
    where: "deck",
    who: "pertti",
  },
  {
    id: "techbro-selfie",
    line: "Selfie with the bridge? For the brand.",
    options: [
      {
        effect: { bonds: { birgitta: -1, techbro: 1 } },
        id: "a",
        label: "Sure",
      },
      { effect: { bonds: { techbro: -1 } }, id: "b", label: "Nah" },
    ],
    where: "deck",
    who: "techbro",
  },
  {
    id: "hipster-latte",
    line: "Want some of my oat latte? It's cold. On purpose.",
    options: [
      { effect: { bonds: { hipster: 1 } }, id: "a", label: "Sip" },
      {
        effect: {
          bonds: { hipster: -1 },
          replies: [["hipster", "Your loss."]],
        },
        id: "b",
        label: "I'll pass",
      },
    ],
    where: "deck",
    who: "hipster",
  },
]

const STOVE_LINES = [
  "Stay. Just a little longer…",
  "You're doing great.",
  "Hotter is better.",
  "One more ladle?",
  "Leaving already?",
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

export class Evening {
  air: Air | null = null
  crack = 0
  deckDone = false
  events: GameEvent[] = []
  heat = 15
  moment: Moment | null = null
  people: Person[] = []
  phase: Phase = "seat"
  round = 1
  saved: { by: number; seat: number } | null = null
  seat: number | null = null
  slow = false
  steam = 0
  swam = false
  time = 0
  tricks: Trick[] = []
  verdict: Verdict | null = null

  private bag: VisitorKind[] = []
  private dreams = 0
  private ids = 1
  private nextMoment = 0
  private nextStove = 0
  private refusers: number[] = []
  private runT = 0
  private sequence: { at: number; run: () => void }[] = []
  private used = new Set<string>()

  constructor(visitors: VisitorKind[] = []) {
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

  get stage() {
    return stageOf(this.heat)
  }

  get present() {
    return this.people.filter((person) => !person.gone)
  }

  get inRoom() {
    return this.present.filter((person) => !person.away && !person.out)
  }

  get busy() {
    return this.moment !== null || this.sequence.length > 0
  }

  person(id: number) {
    return this.people.find((person) => person.id === id)
  }

  byKind(kind: Kind) {
    return this.present.find((person) => person.kind === kind)
  }

  free(seat: number) {
    return (
      this.seat !== seat && !this.present.some((person) => person.seat === seat)
    )
  }

  private add(kind: Kind, seat: number) {
    const person: Person = {
      away: false,
      bond: 0,
      gone: false,
      id: this.ids++,
      kind,
      next: this.time + random(10, 16),
      out: false,
      seat,
    }
    this.people.push(person)
    return person
  }

  private say(who: number, kind: Speaker, text: string) {
    this.events.push({ kind, text, type: "say", who })
  }

  private later(delay: number, run: () => void) {
    this.sequence.push({ at: this.time + delay, run })
  }

  private bond(person: Person | undefined, delta: number) {
    if (!person || delta === 0 || person.gone) return
    person.bond = clamp(person.bond + delta, -3, 3)
    this.events.push({ delta, type: "bond", who: person.id })
  }

  private open(moment: Moment) {
    this.moment = moment
    this.events.push({ moment, type: "moment" })
  }

  private close(gap = random(6, 9)) {
    this.moment = null
    this.nextMoment = this.time + gap
  }

  chooseSeat(seat: number) {
    if (this.phase !== "seat" || !this.free(seat)) return false
    this.seat = seat
    this.phase = "inside"
    const saved = this.saved
    this.saved = null
    const friend = saved ? this.person(saved.by) : undefined
    if (saved && friend) {
      const kept = saved.seat === seat
      this.bond(friend, kept ? 1 : -1)
      this.later(0.9, () =>
        this.say(
          friend.id,
          friend.kind,
          kept ? "Ahh. Good." : "Oh. Okay then.",
        ),
      )
    }
    const mine = SEATS[seat]
    for (const person of this.inRoom) {
      const theirs = SEATS[person.seat]
      if (
        person.bond > -2 ||
        !mine ||
        theirs?.tier !== mine.tier ||
        Math.abs(theirs.x - mine.x) > 20
      )
        continue
      const far = SEATS.map((_, index) => index)
        .filter((index) => this.free(index))
        .toSorted(
          (a, b) =>
            Math.abs((SEATS[b]?.x ?? 0) - mine.x) -
            Math.abs((SEATS[a]?.x ?? 0) - mine.x),
        )[0]
      if (far === undefined) continue
      person.seat = far
      this.later(0.6, () => this.say(person.id, person.kind, "Hmph."))
    }
    this.dreams = 0
    this.nextMoment = this.time + 4
    this.nextStove = this.time + 8
    return true
  }

  throwWater() {
    if (this.phase !== "inside" || this.busy) return
    this.open({
      id: "throw",
      line: "Throw water on the stones?",
      options: [
        { id: "ask", label: "Ask the room first" },
        { id: "just", label: "Just throw" },
      ],
      speaker: PLAYER,
      title: "Steam",
    })
  }

  leave() {
    if (this.phase !== "inside" || this.busy || this.seat === null) return
    if (this.round < ROUNDS) {
      this.toDeck()
      return
    }
    for (const person of this.present) {
      person.away = false
      person.out = true
    }
    this.open({
      id: "closing",
      line: "Closing time! Everyone heads out to watch your plunge.",
      options: [{ id: "go", label: "Here goes!" }],
      speaker: null,
      title: "The last plunge",
    })
  }

  private toDeck() {
    this.phase = "deck"
    this.deckDone = false
    this.swam = false
    const talks = TALKS.filter((talk) => {
      const person = this.byKind(talk.who)
      return (
        talk.where === "deck" &&
        !this.used.has(talk.id) &&
        person !== undefined &&
        !person.away
      )
    })
    const talk = talks.length > 0 ? pick(talks) : null
    if (!talk) {
      this.deckDone = true
      return
    }
    const speaker = this.byKind(talk.who)
    if (speaker) speaker.out = true
    this.later(3.2, () => this.openTalk(talk))
  }

  backInside() {
    if (this.phase !== "deck" || this.busy) return
    this.round++
    this.phase = "seat"
    this.seat = null
    this.heat = 15
    this.steam = 0
    for (const person of this.present) {
      person.away = false
      person.out = false
    }
    const regulars = this.present.filter((person) =>
      ["birgitta", "hipster", "pertti", "techbro"].includes(person.kind),
    )
    const mover = pick(regulars)
    const spots = SEATS.map((_, index) => index).filter((index) =>
      this.free(index),
    )
    if (mover && spots.length > 0) mover.seat = pick(spots)
    const friend = regulars
      .filter((person) => person.bond >= 2)
      .toSorted((a, b) => b.bond - a.bond)[0]
    const near = friend ? SEATS[friend.seat] : undefined
    if (!friend || !near) return
    const seat = SEATS.map((_, index) => index)
      .filter((index) => this.free(index) && SEATS[index]?.tier === near.tier)
      .toSorted(
        (a, b) =>
          Math.abs((SEATS[a]?.x ?? 0) - near.x) -
          Math.abs((SEATS[b]?.x ?? 0) - near.x),
      )[0]
    if (seat === undefined) return
    this.saved = { by: friend.id, seat }
    this.later(0.8, () =>
      this.say(friend.id, friend.kind, "I saved you a seat!"),
    )
  }

  private openTalk(talk: Talk) {
    const speaker = this.byKind(talk.who)
    if (!speaker) return
    this.used.add(talk.id)
    this.open({
      id: `talk:${talk.id}`,
      line: talk.line,
      options: talk.options.map(({ id, label }) => ({ id, label })),
      speaker: speaker.id,
      title: NAMES[talk.who],
    })
  }

  choose(optionId: string) {
    const moment = this.moment
    if (!moment?.options.some((option) => option.id === optionId)) return
    if (moment.id.startsWith("talk:")) {
      const talk = TALKS.find((item) => `talk:${item.id}` === moment.id)
      const option = talk?.options.find((item) => item.id === optionId)
      if (option) this.apply(option.effect, moment.speaker)
      if (this.phase === "deck") {
        this.moment = null
        this.deckDone = true
      } else this.close()
      return
    }
    switch (moment.id) {
      case "throw":
        if (optionId === "just") this.justThrow()
        else this.ask()
        return
      case "refused":
        this.refused(optionId === "anyway")
        return
      case "snap":
        this.snapChoice(optionId === "shush")
        return
      case "viking":
        this.vikingChoice(optionId === "cheer")
        return
      case "visitor-champion":
        this.lesson()
        return
      case "closing":
        this.moment = null
        this.phase = "run"
        this.runT = 0
        return
      default:
        this.close(4)
    }
  }

  private apply(effect: Effect, speaker: number | null) {
    for (const [kind, delta] of Object.entries(effect.bonds ?? {}) as [
      Kind,
      number,
    ][])
      this.bond(this.byKind(kind), delta)
    if (effect.heat) this.heat = Math.max(10, this.heat + effect.heat)
    if (effect.steam === "mine") this.splash(PLAYER, true)
    if (effect.steam === "theirs") this.splash(speaker ?? PLAYER, false)
    if (effect.upper && this.seat !== null) {
      const target = SEATS.map((_, index) => index).find(
        (index) => SEATS[index]?.tier === 1 && this.free(index),
      )
      if (target !== undefined) this.seat = target
    }
    if (effect.swim) {
      this.swam = true
      this.events.push({ type: "swim" })
    }
    let delay = 0.5
    for (const [kind, text] of effect.replies ?? []) {
      const person = this.byKind(kind)
      if (!person) continue
      this.later(delay, () => this.say(person.id, kind, text))
      delay += 0.9
    }
  }

  private justThrow() {
    const reactions: Partial<Record<Kind, [number, string]>> = {
      birgitta: [-1, "Ask first!"],
      hipster: [-1, "Hey!"],
      nazi: [-1, "UNORDNUNG!"],
      pertti: [1, "Good."],
      viking: [1, "HA! YES!"],
    }
    let delay = 0.4
    for (const person of this.inRoom) {
      const reaction = reactions[person.kind]
      if (!reaction) continue
      const [delta, text] = reaction
      this.bond(person, delta)
      this.later(delay, () => this.say(person.id, person.kind, text))
      delay += 0.7
    }
    this.splash(PLAYER, true)
    this.close()
  }

  private ask() {
    this.say(PLAYER, "player", "Får jag kasta på?")
    this.moment = {
      id: "asking",
      line: "Everyone looks at you…",
      options: [],
      speaker: PLAYER,
      title: "Steam",
    }
    this.events.push({ moment: this.moment, type: "moment" })
    const room = this.inRoom
    const noes: number[] = []
    room.forEach((person, index) => {
      const yes = {
        birgitta: true,
        champion: true,
        hipster: this.heat < 50 && this.steam < 0.4,
        nazi: false,
        pertti: true,
        techbro: Math.random() < 0.7,
        viking: true,
      }[person.kind]
      if (!yes) noes.push(person.id)
      const text = yes
        ? {
            birgitta: "Ja!",
            champion: "Rather!",
            hipster: "Sure…",
            nazi: "",
            pertti: "Just throw, man.",
            techbro: "Ship it!",
            viking: "MORE!",
          }[person.kind]
        : {
            birgitta: "Nej.",
            champion: "",
            hipster: "Nej tack.",
            nazi: "NEIN!",
            pertti: "",
            techbro: "Bad timing.",
            viking: "",
          }[person.kind]
      this.later(1.1 + index * 0.75, () =>
        this.say(person.id, person.kind, text),
      )
    })
    this.later(1.4 + room.length * 0.75, () => {
      if (noes.length === 0) {
        for (const person of room)
          if (person.kind !== "pertti") this.bond(person, 1)
        this.splash(PLAYER, true)
        this.close()
        return
      }
      this.refusers = noes
      const names = noes
        .map((id) => NAMES[this.person(id)?.kind ?? "pertti"])
        .join(" and ")
      this.open({
        id: "refused",
        line: `${names} said no.`,
        options: [
          { id: "respect", label: "Fair enough" },
          { id: "anyway", label: "Throw anyway" },
        ],
        speaker: PLAYER,
        title: "Steam",
      })
    })
  }

  private refused(anyway: boolean) {
    const refusers = this.refusers.flatMap((id) => this.person(id) ?? [])
    if (!anyway) {
      for (const person of refusers) this.bond(person, 1)
      this.close()
      return
    }
    for (const person of refusers) {
      this.bond(person, -2)
      person.away = true
      this.say(person.id, person.kind, "I'm out.")
      this.events.push({ type: "storm", who: person.id })
    }
    if (!refusers.some((person) => person.kind === "birgitta"))
      this.bond(this.byKind("birgitta"), -1)
    this.splash(PLAYER, true)
    this.close()
  }

  private snapChoice(shush: boolean) {
    const nazi = this.byKind("nazi")
    const victim = this.byKind(
      (this.moment?.title.split(":")[1] as Kind | undefined) ?? "hipster",
    )
    if (nazi) nazi.next = this.time + random(16, 22)
    if (shush) {
      this.say(PLAYER, "player", "SCHHH!")
      if (nazi) this.later(0.7, () => this.say(nazi.id, "nazi", "Ach…"))
      for (const person of this.inRoom)
        if (person.kind !== "nazi") this.bond(person, 1)
    } else if (victim) {
      this.say(victim.id, victim.kind, "AJ!")
      this.bond(victim, -1)
    }
    this.close()
  }

  private vikingChoice(cheer: boolean) {
    const viking = this.byKind("viking")
    if (viking) viking.next = this.time + random(16, 22)
    this.bond(viking, cheer ? 1 : -1)
    this.bond(this.byKind("hipster"), cheer ? -1 : 1)
    if (viking) this.splash(viking.id, false)
    this.close()
  }

  private splash(by: number, cracks: boolean) {
    this.steam = Math.min(1.6, this.steam + 0.65)
    this.heat += 6
    this.events.push({ by, type: "steam" })
    if (!cracks) return
    this.crack++
    this.events.push({ level: this.crack, type: "crack" })
  }

  swipe(swipe: Swipe | null) {
    if (this.phase === "air") return this.perform(swipe)
    const moment = this.moment
    if (!moment?.trick) return false
    if (swipe !== TRICKS[moment.trick].swipe) {
      this.events.push({ type: "fizzle" })
      return false
    }
    this.tricks.push(moment.trick)
    this.events.push({ trick: moment.trick, type: "learn" })
    if (moment.id === "lesson") {
      const champion = this.byKind("champion")
      if (champion)
        this.later(1.2, () => {
          this.say(champion.id, "champion", "Toodle-oo!")
          champion.gone = true
        })
    }
    this.close(5)
    return true
  }

  private perform(swipe: Swipe | null) {
    const air = this.air
    if (!air) return false
    const trick = this.tricks.find(
      (item) =>
        TRICKS[item].swipe === swipe &&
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

  update(dt: number) {
    this.time += dt
    const due = this.sequence.filter((item) => item.at <= this.time)
    this.sequence = this.sequence.filter((item) => item.at > this.time)
    for (const item of due) item.run()
    if (this.phase === "inside") this.updateInside(dt)
    else if (this.phase === "deck") {
      const cool = this.swam ? 14 : 7
      this.heat = Math.max(12, this.heat - cool * dt)
    } else if (this.phase === "run") {
      this.runT += dt
      if (this.runT >= 1.2) this.launch()
    } else if (this.phase === "air") this.updateAir(dt)
    if (this.moment?.until !== undefined && this.time >= this.moment.until)
      this.expire()
  }

  private expire() {
    const moment = this.moment
    if (!moment) return
    if (moment.trick) {
      this.say(STOVE, "narrator", "It drifts away…")
      if (moment.id === "lesson") {
        const champion = this.byKind("champion")
        if (champion) champion.gone = true
      }
    }
    this.close(4)
  }

  private updateInside(dt: number) {
    const seat = this.seat === null ? null : SEATS[this.seat]
    const pace = this.moment ? SLOW : 1
    this.heat +=
      ((RATE[seat?.tier ?? 0] ?? 1.25) + this.steam * 1.6) * dt * pace
    this.steam = Math.max(0, this.steam - dt * 0.1 * pace)
    if (this.heat >= 100) {
      this.faint()
      return
    }
    if (!this.moment && this.stage >= 2 && this.time >= this.nextStove) {
      this.nextStove = this.time + random(8, 12)
      this.say(
        STOVE,
        "stove",
        pick(this.stage >= 4 ? STOVE_PANIC : STOVE_LINES),
      )
    }
    if (this.busy) return
    this.nextBeat()
  }

  private nextBeat() {
    if (this.crack >= 3) {
      this.visit()
      return
    }
    const nazi = this.byKind("nazi")
    if (nazi && !nazi.away && this.heat >= 85) {
      this.flee(nazi)
      return
    }
    const threshold = [58, 80][this.dreams]
    if (threshold !== undefined && this.heat >= threshold) {
      this.dream()
      return
    }
    if (this.time < this.nextMoment) return
    if (nazi && !nazi.away && this.time >= nazi.next) {
      this.snap(nazi)
      return
    }
    const viking = this.byKind("viking")
    if (viking && this.time >= viking.next) {
      this.vikingThrows(viking)
      return
    }
    const talks = TALKS.filter((talk) => {
      const person = this.byKind(talk.who)
      return (
        talk.where === "inside" &&
        !this.used.has(talk.id) &&
        person !== undefined &&
        !person.away &&
        (talk.when?.(this) ?? true)
      )
    })
    if (talks.length > 0) this.openTalk(pick(talks))
    else this.nextMoment = this.time + 5
  }

  private dream() {
    this.dreams++
    const pool: Trick[] =
      this.dreams >= 2
        ? ["moose", "tomte", "crayfish", "swan"]
        : ["swan", "crayfish", "tomte"]
    const open = pool.filter((trick) => !this.tricks.includes(trick))
    if (open.length === 0) return
    const trick = pick(open)
    const lines: Record<Trick, string> = {
      crayfish: "A crayfish curls through the steam…",
      moose: "A moose walks straight through the wall…",
      swan: "A swan glides through the steam…",
      tomte: "A tiny tomte spins on the stones…",
      triple: "",
    }
    this.open({
      id: "dream",
      line: lines[trick],
      options: [],
      speaker: null,
      title: "A heat dream",
      trick,
      until: this.time + 7,
    })
  }

  private visit() {
    this.crack = 0
    if (this.bag.length === 0)
      this.bag = shuffle(["champion", "viking", "nazi"])
    const kind = this.bag.pop() ?? "viking"
    const mine = SEATS[this.seat ?? 0]?.x ?? 0
    const seat =
      SEATS.map((_, index) => index)
        .filter((index) => this.free(index))
        .toSorted(
          (a, b) =>
            Math.abs((SEATS[a]?.x ?? 0) - mine) -
            Math.abs((SEATS[b]?.x ?? 0) - mine),
        )[0] ?? 0
    const person = this.add(kind, seat)
    person.next = this.time + random(12, 16)
    this.events.push({ kind, type: "visitor", who: person.id })
    const lines: Record<VisitorKind, string> = {
      champion: "Splendid steam, old sport! What year is it?",
      nazi: "Achtung! Zis sauna is now unter Ordnung!",
      viking: "WHERE IS THE MEAD? AND WHY IS IT SO COLD?",
    }
    this.open({
      id: kind === "champion" ? "visitor-champion" : "visitor",
      line: lines[kind],
      options: [{ id: "ok", label: "…okay?" }],
      speaker: person.id,
      title: "A crack in time!",
    })
  }

  private lesson() {
    const champion = this.byKind("champion")
    if (!champion || this.tricks.includes("triple")) {
      this.close(4)
      return
    }
    this.open({
      id: "lesson",
      line: "Watch closely: the 1924 triple!",
      options: [],
      speaker: champion.id,
      title: NAMES.champion,
      trick: "triple",
      until: this.time + 8,
    })
  }

  private snap(nazi: Person) {
    const victims = this.inRoom.filter(
      (person) => person.kind !== "nazi" && person.kind !== "viking",
    )
    const victim = victims.length > 0 ? pick(victims) : null
    if (!victim) {
      nazi.next = this.time + 10
      return
    }
    this.open({
      id: "snap",
      line: `He's twirling his towel at ${NAMES[victim.kind].replace("The ", "the ")}…`,
      options: [
        { id: "shush", label: "SCHHH him" },
        { id: "look", label: "Look away" },
      ],
      speaker: nazi.id,
      title: `Towel snap:${victim.kind}`,
    })
  }

  private flee(nazi: Person) {
    nazi.away = true
    nazi.gone = true
    this.events.push({ type: "storm", who: nazi.id })
    this.open({
      id: "flee",
      line: "ZU HEISS! KALT! KALT!",
      options: [{ id: "ok", label: "Bye!" }],
      speaker: nazi.id,
      title: "Too hot for him",
      until: this.time + 3,
    })
    for (const person of this.inRoom) this.bond(person, 1)
  }

  private vikingThrows(viking: Person) {
    this.open({
      id: "viking",
      line: "MORE HEAT! *grabs the bucket*",
      options: [
        { id: "cheer", label: "Cheer him on" },
        { id: "calm", label: "Easy, big guy" },
      ],
      speaker: viking.id,
      title: NAMES.viking,
    })
  }

  private faint() {
    this.events.push({ type: "faint" })
    this.moment = null
    this.sequence = []
    if (this.round >= ROUNDS) {
      for (const person of this.present) person.out = true
      this.conclude({ belly: true, fainted: true, heat: 100, tricks: [] })
      return
    }
    this.heat = 40
    this.toDeck()
  }

  private launch() {
    this.phase = "air"
    const heat = clamp(this.heat, 0, 100)
    this.air = {
      current: null,
      duration: 1 + (heat / 100) * 2.8,
      height: 24 + heat * 1.25,
      performed: [],
      queued: null,
      t: 0,
    }
  }

  private updateAir(realDt: number) {
    const air = this.air
    if (!air) return
    const dt = this.slow ? realDt * 0.35 : realDt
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

  private conclude(dive: Omit<Verdict, "cards">) {
    const verdict = {
      ...dive,
      cards: this.present.map((judge) => scoreCard(judge, dive)),
    }
    this.verdict = verdict
    this.phase = "verdict"
    this.events.push({ type: "verdict", verdict })
  }

  get total() {
    return this.verdict?.cards.reduce((sum, card) => sum + card.total, 0) ?? 0
  }

  finish() {
    this.phase = "results"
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
  { belly: string; boring: string; fine: string; great: string }
> = {
  birgitta: {
    belly: "Belly flop!",
    boring: "Boring",
    fine: "Solid",
    great: "Elegant",
  },
  champion: {
    belly: "Ghastly",
    boring: "Timid",
    fine: "Quite",
    great: "Sporting",
  },
  hipster: {
    belly: "Bold choice",
    boring: "Basic",
    fine: "Cute",
    great: "So raw",
  },
  nazi: {
    belly: "Unordnung",
    boring: "Nein",
    fine: "Nein",
    great: "Suspicious",
  },
  pertti: {
    belly: "Splash. No.",
    boring: "Hm.",
    fine: "Okay.",
    great: "Respect.",
  },
  techbro: {
    belly: "Bad UX",
    boring: "Low effort",
    fine: "MVP",
    great: "10x",
  },
  viking: {
    belly: "GLORIOUS",
    boring: "Coward",
    fine: "Hmph",
    great: "Too pretty",
  },
}

export const scoreCard = (
  judge: Person,
  dive: Omit<Verdict, "cards">,
): Card => {
  const kind = judge.kind
  const shouts = SHOUTS[kind]
  const bond = kind === "nazi" ? 0 : judge.bond
  if (dive.fainted) {
    const base = kind === "viking" ? 3 : kind === "nazi" ? 0 : 1
    const shout =
      kind === "nazi"
        ? "SCHWACH!"
        : kind === "viking"
          ? "HA HA HA!"
          : "STACKARS!"
    return {
      bond,
      dive: base,
      judge: kind,
      reason: "Fainted",
      shout,
      total: Math.max(0, base + bond),
    }
  }
  const difficulty = dive.tricks.reduce(
    (sum, trick) => sum + TRICKS[trick].value,
    0,
  )
  let score =
    1 + difficulty * 0.5 + (dive.heat / 100) * 2 + (dive.belly ? -1.5 : 2.5)
  if (kind === "birgitta") score += dive.belly ? -3 : 0.5
  if (kind === "hipster") score += 1
  if (kind === "techbro") score += dive.tricks.length * 0.4 - 0.5
  if (kind === "pertti") score += dive.belly ? -1 : 0.5
  if (kind === "viking") score = dive.belly ? 9.5 : 2 + difficulty * 0.25
  if (kind === "nazi") score = dive.belly ? 0 : 0.5
  const diveScore = Math.round(clamp(score, 0, 10) * 2) / 2
  const total = Math.max(0, diveScore + bond)
  const reasons = REASONS[kind]
  const reason = dive.belly
    ? reasons.belly
    : dive.tricks.length === 0
      ? reasons.boring
      : diveScore >= 7.5
        ? reasons.great
        : reasons.fine
  const shout = total <= 3.5 ? shouts[0] : total >= 8 ? shouts[2] : shouts[1]
  return { bond, dive: diveScore, judge: kind, reason, shout, total }
}
