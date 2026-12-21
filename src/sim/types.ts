import type {
  AllyKind,
  AnticKind,
  ArrivalKind,
  GuestKind,
  NaziKind,
  NightDef,
} from "../../shared/nights.ts"
import type { Rng } from "./rng.ts"
import type { Forecast, Weather } from "./weather.ts"

export type Area = "away" | "deck" | "inside" | "water"

export type SpeechKey =
  | "guest.aj"
  | "guest.ahh"
  | "guest.bye"
  | "guest.cold"
  | "guest.hot"
  | "guest.loyly"
  | "guest.noSeat"
  | "guest.thanks"
  | "guest.ugh"
  | "guest.wet"
  | "host.basketEmpty"
  | "host.blocked"
  | "host.bucketEmpty"
  | "host.noBeer"
  | "host.noWood"
  | "host.schhh"
  | "host.woozy"
  | "nazi.achtung"
  | "nazi.arrive"
  | "nazi.beer"
  | "nazi.cannonball"
  | "nazi.door"
  | "nazi.embarrassed"
  | "nazi.flee"
  | "nazi.gramophone"
  | "nazi.ordnung"
  | "nazi.pushups"
  | "nazi.snap"
  | "nazi.wurst"

export type GuestState =
  | "beer"
  | "enter"
  | "leave"
  | "plunge"
  | "rest"
  | "sauna"
  | "stormOff"
  | "toBench"
  | "toPlunge"
  | "toSeat"
  | "wait"

export type Guest = {
  chill: number
  coolSpot: number | null
  cycles: number
  heat: number
  heatLimit: number
  hi: number
  id: number
  kind: GuestKind
  lo: number
  request: { expires: number } | null
  seat: number | null
  state: GuestState
  stateTime: number
  targetX: number
  wantCycles: number
  x: number
}

export type NaziState =
  | "arrive"
  | "flee"
  | "goTo"
  | "idle"
  | "splash"
  | "swimAway"
  | "toSpot"
  | "windup"

export type Nazi = {
  antic: AnticKind | null
  anticTarget: number | null
  arrival: ArrivalKind
  cooldown: number
  heat: number
  id: number
  kind: NaziKind
  seat: number | null
  spot: number | null
  state: NaziState
  stateTime: number
  targetX: number
  tolerance: number
  windupTotal: number
  x: number
}

export type HostTask =
  | { type: "addLog" }
  | { type: "beer" }
  | { type: "chopIce" }
  | { type: "fetchWood" }
  | { type: "intervene"; naziId: number }
  | { type: "plunge" }
  | { type: "removeObject"; objectId: number }
  | { type: "storeWood" }
  | { type: "throwWater" }

export type HostState =
  | "bench"
  | "climb"
  | "fainted"
  | "idle"
  | "plunge"
  | "schhh"
  | "swim"
  | "walk"
  | "work"

export type Host = {
  beer: boolean
  carrying: number
  heat: number
  queued: { task: HostTask; x: number } | null
  seat: number | null
  state: HostState
  stateTime: number
  targetX: number
  task: HostTask | null
  workLeft: number
  x: number
}

export type WorldObject = {
  id: number
  kind: "gramophone" | "sausage"
  x: number
}

export type Sauna = {
  air: number
  blockedBy: number | null
  logs: number[]
  steam: number
  stones: number
}

export type Supplies = {
  basket: number
  beer: number
  bucket: number | null
  ice: number
  woodpile: number
}

export type AllyState = {
  cooldown: number
  kind: AllyKind
}

export type Effects = {
  mooseLeft: number
  nagLeft: number
  playlistLeft: number
}

export type Command =
  | { type: "ally"; ally: AllyKind }
  | { type: "bench" }
  | { type: "bucket" }
  | { type: "intervene"; naziId: number }
  | { type: "plunge" }
  | { type: "removeObject"; objectId: number }
  | { type: "stove" }
  | { type: "woodpile" }

export type GuestMood = "happy" | "neutral" | "unhappy"

export type SimEvent =
  | { type: "ally"; ally: AllyKind; targetId: number | null }
  | { type: "arrival"; naziId: number; via: ArrivalKind }
  | { type: "basketFilled"; logs: number }
  | { type: "chop" }
  | { type: "faint" }
  | { type: "guestArrived"; guestId: number }
  | { type: "guestLeft"; guestId: number; mood: GuestMood }
  | { type: "landed"; antic: AnticKind; naziId: number; x: number }
  | { type: "log" }
  | { type: "objectRemoved"; objectId: number }
  | { type: "rainFill" }
  | { type: "requestMet"; guestId: number }
  | { type: "score"; amount: number; x: number }
  | {
      type: "speech"
      actor: "guest" | "host" | "nazi"
      id: number
      key: SpeechKey
    }
  | { type: "splash"; x: number }
  | { type: "steam"; amount: number }
  | { type: "steamedOut"; naziId: number; x: number }
  | { type: "stopped"; naziId: number; x: number }
  | { type: "windup"; antic: AnticKind; naziId: number }

export type EndReason = "time" | "vibe"

export type NightState = {
  allies: AllyState[]
  choirSpawned: boolean
  effects: Effects
  ended: EndReason | null
  endlessNextWaveAt: number
  events: SimEvent[]
  forecast: Forecast
  guests: Guest[]
  host: Host
  nazis: Nazi[]
  nextGuestAt: number
  nextId: number
  night: NightDef
  objects: WorldObject[]
  rainFill: number
  rng: Rng
  sauna: Sauna
  score: number
  seed: number
  stats: Stats
  sun: number
  supplies: Supplies
  tick: number
  vibe: number
  wavesSpawned: number
  weather: Weather
}

export type Stats = {
  anticsLanded: number
  anticsStopped: number
  guestsHappy: number
  guestsServed: number
  guestsUnhappy: number
  logs: number
  requestsMet: number
  steamedOut: number
  throws: number
}
