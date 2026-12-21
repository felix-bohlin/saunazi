export type AnticKind =
  | "achtung"
  | "beerRaid"
  | "bratwurst"
  | "cannonball"
  | "doorFlap"
  | "gramophone"
  | "ordnung"
  | "pushups"
  | "towelSnap"

export type AllyKind = "birgitta" | "moose" | "pertti" | "playlist" | "swan"

export type ArrivalKind = "dinghy" | "parachute" | "uboat" | "zeppelin"

export type GuestKind =
  "birgitta" | "hipster" | "lucia" | "pertti" | "techbro" | "tomte"

export type NaziKind = "boss" | "paratrooper" | "sailor" | "soldier"

export type Season = "autumn" | "lucia" | "midsummer" | "spring" | "winter"

export type TraditionKind =
  "christmas" | "crayfish" | "lucia" | "midsummer" | "valborg"

export type Tradition = { at: number; kind: TraditionKind }

export type Wave = {
  at: number
  kinds: NaziKind[]
  via: ArrivalKind
}

export type NightDef = {
  allies: AllyKind[]
  anticInterval: [number, number]
  antics: AnticKind[]
  basket: number
  beer: number
  bucket: number | null
  comfortWidth: number
  duration: number
  guestInterval: [number, number]
  guestKinds: GuestKind[]
  hostHeat: boolean
  hours: [number, number]
  iceRate: number
  id: number
  maxGuests: number
  naziTolerance: number
  outsideTemp: number
  season: Season
  stars: [number, number, number]
  stoveLoss: number
  tellSeconds: number
  tips: string[]
  tradition: Tradition | null
  waves: Wave[]
  woodpile: number
}

export const MIN_TELL_SECONDS = 1.2

const autumnGuests: GuestKind[] = ["hipster", "techbro", "birgitta"]
const allGuests: GuestKind[] = ["hipster", "techbro", "birgitta", "pertti"]

const actOneAntics: AnticKind[] = ["towelSnap"]
const actTwoAntics: AnticKind[] = [
  ...actOneAntics,
  "gramophone",
  "cannonball",
  "doorFlap",
  "achtung",
]
const allAntics: AnticKind[] = [
  ...actTwoAntics,
  "bratwurst",
  "ordnung",
  "beerRaid",
  "pushups",
]

const base = {
  allies: [],
  anticInterval: [12, 18],
  antics: [],
  basket: 6,
  beer: 12,
  bucket: null,
  hostHeat: true,
  iceRate: 0,
  naziTolerance: 1,
  outsideTemp: 6,
  season: "autumn",
  stoveLoss: 1,
  tellSeconds: 3,
  tips: [],
  tradition: null,
  waves: [],
  woodpile: 40,
} satisfies Partial<NightDef>

export const NIGHTS: NightDef[] = [
  {
    ...base,
    comfortWidth: 1.35,
    duration: 150,
    guestInterval: [12, 18],
    guestKinds: autumnGuests,
    hostHeat: false,
    hours: [11, 19],
    id: 1,
    maxGuests: 4,
    stars: [450, 750, 1100],
    stoveLoss: 0.8,
    tips: ["tip.logs", "tip.loyly"],
  },
  {
    ...base,
    comfortWidth: 1.25,
    duration: 165,
    guestInterval: [11, 16],
    guestKinds: allGuests,
    hours: [9, 17],
    id: 2,
    maxGuests: 5,
    stars: [600, 1050, 1450],
    stoveLoss: 0.85,
    tips: ["tip.hostHeat", "tip.plunge"],
  },
  {
    ...base,
    comfortWidth: 1.15,
    duration: 180,
    guestInterval: [10, 15],
    guestKinds: allGuests,
    hours: [14, 22],
    id: 3,
    maxGuests: 5,
    stars: [700, 1200, 1750],
    stoveLoss: 0.9,
    tips: ["tip.beer", "tip.woodpile", "tip.crayfish"],
    tradition: { at: 20, kind: "crayfish" },
  },
  {
    ...base,
    antics: actOneAntics,
    comfortWidth: 1.1,
    duration: 180,
    guestInterval: [10, 14],
    guestKinds: allGuests,
    hours: [7, 15],
    id: 4,
    maxGuests: 6,
    naziTolerance: 0.8,
    stars: [850, 1400, 2000],
    stoveLoss: 0.95,
    tips: ["tip.nazi", "tip.intervene"],
    waves: [{ at: 35, kinds: ["soldier"], via: "dinghy" }],
  },
  {
    ...base,
    allies: ["pertti"],
    antics: [...actOneAntics, "gramophone"],
    basket: 5,
    comfortWidth: 1.05,
    duration: 190,
    guestInterval: [9, 14],
    guestKinds: allGuests,
    hours: [10, 18],
    iceRate: 0.012,
    id: 5,
    maxGuests: 6,
    naziTolerance: 0.9,
    outsideTemp: -6,
    season: "winter",
    stars: [900, 1550, 2200],
    stoveLoss: 1.05,
    tellSeconds: 2.7,
    tips: ["tip.ice", "tip.pertti", "tip.gramophone"],
    waves: [
      { at: 30, kinds: ["soldier"], via: "dinghy" },
      { at: 110, kinds: ["sailor", "sailor"], via: "uboat" },
    ],
    woodpile: 30,
  },
  {
    ...base,
    allies: ["pertti"],
    antics: [...actOneAntics, "gramophone", "cannonball"],
    basket: 5,
    comfortWidth: 1,
    duration: 200,
    guestInterval: [9, 13],
    guestKinds: allGuests,
    hours: [11, 19],
    iceRate: 0.014,
    id: 6,
    maxGuests: 6,
    naziTolerance: 0.95,
    outsideTemp: -10,
    season: "winter",
    stars: [900, 1550, 2200],
    stoveLoss: 1.1,
    tellSeconds: 2.5,
    tips: ["tip.cannonball"],
    waves: [
      { at: 25, kinds: ["sailor", "sailor"], via: "uboat" },
      { at: 115, kinds: ["soldier"], via: "dinghy" },
    ],
    woodpile: 28,
  },
  {
    ...base,
    allies: ["pertti", "birgitta"],
    antics: [...actOneAntics, "gramophone", "cannonball", "doorFlap"],
    basket: 5,
    comfortWidth: 0.95,
    duration: 200,
    guestInterval: [9, 13],
    guestKinds: allGuests,
    hours: [5, 13],
    iceRate: 0.016,
    id: 7,
    maxGuests: 7,
    naziTolerance: 1,
    outsideTemp: -12,
    season: "lucia",
    stars: [1200, 2000, 2850],
    stoveLoss: 1.15,
    tellSeconds: 2.3,
    tips: ["tip.lucia", "tip.birgitta"],
    tradition: { at: 45, kind: "lucia" },
    waves: [
      { at: 50, kinds: ["sailor", "sailor", "sailor"], via: "uboat" },
      { at: 140, kinds: ["soldier"], via: "dinghy" },
    ],
    woodpile: 28,
  },
  {
    ...base,
    allies: ["pertti", "birgitta"],
    antics: actTwoAntics,
    basket: 4,
    bucket: 8,
    comfortWidth: 0.9,
    duration: 210,
    guestInterval: [8, 12],
    guestKinds: allGuests,
    hours: [15, 23],
    iceRate: 0.02,
    id: 8,
    maxGuests: 7,
    naziTolerance: 1.05,
    outsideTemp: -18,
    season: "winter",
    stars: [1400, 2400, 3450],
    stoveLoss: 1.25,
    tellSeconds: 2.1,
    tips: ["tip.bucket", "tip.achtung", "tip.tomte"],
    tradition: { at: 60, kind: "christmas" },
    waves: [
      { at: 20, kinds: ["sailor", "sailor"], via: "uboat" },
      { at: 90, kinds: ["soldier"], via: "dinghy" },
      { at: 150, kinds: ["sailor", "sailor"], via: "uboat" },
    ],
    woodpile: 26,
  },
  {
    ...base,
    allies: ["pertti", "birgitta", "swan"],
    antics: [...actTwoAntics, "bratwurst"],
    basket: 4,
    bucket: 8,
    comfortWidth: 0.85,
    duration: 210,
    guestInterval: [8, 12],
    guestKinds: allGuests,
    hours: [9, 17],
    id: 9,
    maxGuests: 7,
    naziTolerance: 1.1,
    outsideTemp: 4,
    season: "spring",
    stars: [1300, 2250, 3150],
    stoveLoss: 1.25,
    tellSeconds: 1.9,
    tips: ["tip.bratwurst", "tip.swan"],
    waves: [
      { at: 30, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
      { at: 100, kinds: ["sailor", "sailor"], via: "uboat" },
      { at: 160, kinds: ["paratrooper"], via: "parachute" },
    ],
    woodpile: 26,
  },
  {
    ...base,
    allies: ["pertti", "birgitta", "swan", "moose"],
    antics: [...actTwoAntics, "bratwurst", "ordnung", "beerRaid"],
    basket: 4,
    beer: 10,
    bucket: 7,
    comfortWidth: 0.8,
    duration: 220,
    guestInterval: [7, 11],
    guestKinds: allGuests,
    hours: [12, 20],
    id: 10,
    maxGuests: 8,
    naziTolerance: 1.15,
    outsideTemp: 8,
    season: "spring",
    stars: [1500, 2600, 3650],
    stoveLoss: 1.3,
    tellSeconds: 1.7,
    tips: ["tip.ordnung", "tip.moose", "tip.valborg"],
    tradition: { at: 130, kind: "valborg" },
    waves: [
      {
        at: 25,
        kinds: ["paratrooper", "paratrooper", "paratrooper"],
        via: "parachute",
      },
      { at: 90, kinds: ["sailor", "sailor"], via: "uboat" },
      { at: 150, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
    ],
    woodpile: 24,
  },
  {
    ...base,
    allies: ["pertti", "birgitta", "swan", "moose", "playlist"],
    antics: allAntics,
    basket: 4,
    beer: 10,
    bucket: 7,
    comfortWidth: 0.75,
    duration: 220,
    guestInterval: [7, 10],
    guestKinds: allGuests,
    hours: [13, 21],
    id: 11,
    maxGuests: 8,
    naziTolerance: 1.2,
    outsideTemp: 12,
    season: "midsummer",
    stars: [1200, 2050, 2900],
    stoveLoss: 1.35,
    tellSeconds: 1.5,
    tips: ["tip.playlist", "tip.pushups"],
    waves: [
      { at: 20, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
      { at: 70, kinds: ["sailor", "sailor", "sailor"], via: "uboat" },
      { at: 130, kinds: ["soldier", "soldier"], via: "dinghy" },
      { at: 170, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
    ],
    woodpile: 24,
  },
  {
    ...base,
    allies: ["pertti", "birgitta", "swan", "moose", "playlist"],
    antics: allAntics,
    basket: 4,
    beer: 10,
    bucket: 7,
    comfortWidth: 0.7,
    duration: 240,
    guestInterval: [7, 10],
    guestKinds: allGuests,
    hours: [18, 28],
    id: 12,
    maxGuests: 8,
    naziTolerance: 1.25,
    outsideTemp: 16,
    season: "midsummer",
    stars: [1500, 2550, 3650],
    stoveLoss: 1.4,
    tellSeconds: MIN_TELL_SECONDS + 0.1,
    tips: ["tip.midsummer", "tip.boss"],
    tradition: { at: 15, kind: "midsummer" },
    waves: [
      { at: 20, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
      { at: 60, kinds: ["sailor", "sailor"], via: "uboat" },
      { at: 100, kinds: ["boss"], via: "zeppelin" },
      { at: 160, kinds: ["paratrooper", "paratrooper"], via: "parachute" },
      { at: 200, kinds: ["soldier", "soldier"], via: "dinghy" },
    ],
    woodpile: 24,
  },
]

export const ENDLESS: NightDef = {
  ...base,
  allies: ["pertti", "birgitta", "swan", "moose", "playlist"],
  antics: allAntics,
  basket: 5,
  beer: 14,
  bucket: 8,
  comfortWidth: 1,
  duration: Number.POSITIVE_INFINITY,
  guestInterval: [8, 12],
  guestKinds: allGuests,
  hours: [10, 34],
  id: 0,
  maxGuests: 8,
  naziTolerance: 1,
  outsideTemp: 2,
  season: "spring",
  stars: [2500, 6000, 12000],
  tellSeconds: 2.6,
  tips: ["tip.endless"],
  woodpile: 60,
}

export const nightById = (id: number) =>
  id === 0 ? ENDLESS : NIGHTS.find((night) => night.id === id)

export const naziCount = (night: NightDef) =>
  night.waves.reduce((sum, wave) => sum + wave.kinds.length, 0)
