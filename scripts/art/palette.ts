export const P = {
  amber: "#ffcf7a",
  amberDeep: "#e89a3c",
  amberGlow: "#ffe3a3",
  beerBrown: "#7a4318",
  beerGlass: "#a8601f",
  birch: "#e8e1d0",
  birchDark: "#2a2622",
  black: "#14161c",
  bridge: "#2b3452",
  bridgeDark: "#202842",
  bridgeLight: "#3d4870",
  brass: "#d9a43c",
  brassDark: "#9c6f22",
  buoy: "#d8433a",
  buoyDark: "#9a2a26",
  crane: "#45507a",
  craneDark: "#343d60",
  deck: "#9a6a44",
  deckDark: "#6e4a2e",
  deckDeep: "#4c3220",
  deckLight: "#bd8a5a",
  feld: "#6c7462",
  feldDark: "#4f5647",
  feldLight: "#8a927d",
  fire: "#ff7b2e",
  fireHot: "#ffd36b",
  fireRed: "#d8402a",
  grass: "#4f7a3a",
  ice: "#d8ecf2",
  iceShade: "#9fc4d4",
  interior: "#c38250",
  interiorDark: "#9c6438",
  interiorDeep: "#6e4226",
  interiorLight: "#dca56a",
  lilac: "#9f97b8",
  mint: "#a8d8c4",
  mintDark: "#6f9f8f",
  mintShade: "#87bca8",
  moose: "#6b4a2e",
  mooseDark: "#4a321e",
  mooseLight: "#8e6a45",
  navy: "#2b3d66",
  navyDark: "#1d2948",
  olive: "#5e6a3e",
  oliveDark: "#434d2b",
  outline: "#15131c",
  red: "#c8463a",
  redDark: "#8f2a24",
  sage: "#7f9c84",
  sageDark: "#5d7a65",
  sageDeep: "#43594b",
  sageLight: "#9cb8a0",
  sky0: "#18213d",
  sky1: "#243259",
  sky2: "#34466f",
  sky3: "#4f6190",
  sky4: "#7c82ac",
  sky5: "#b7a2b6",
  skyline: "#262f4e",
  skylineDark: "#1d2540",
  skylineLight: "#323d62",
  steel: "#3a3c48",
  steelDark: "#26272f",
  steelLight: "#5a5c6a",
  stone: "#77727c",
  stoneDark: "#55515c",
  stoneLight: "#9a95a0",
  swan: "#f2f0ea",
  swanShade: "#c9c6bd",
  water0: "#131b33",
  water1: "#1a2645",
  water2: "#243560",
  water3: "#33487a",
  white: "#f4f1e8",
  whiteShade: "#c9c3b5",
  wreath: "#3f7a3c",
} as const

export type Palette = { [K in keyof typeof P]: string }

export const DAY: Palette = {
  ...P,
  bridge: "#8a93ab",
  bridgeDark: "#6b7591",
  bridgeLight: "#aeb6cb",
  crane: "#d9c27a",
  craneDark: "#b39a52",
  deck: "#ad7a52",
  deckDark: "#83583a",
  deckDeep: "#5e3e27",
  deckLight: "#d4a26f",
  mint: "#c2ead9",
  mintDark: "#86bda8",
  mintShade: "#a4d6c2",
  sage: "#98ba9c",
  sageDark: "#789e80",
  sageDeep: "#5a7a63",
  sageLight: "#b8d4b9",
  skyline: "#b89c80",
  skylineDark: "#7d8596",
  skylineLight: "#97a3ba",
  water0: "#244a72",
  water1: "#2f5a86",
  water2: "#3f6f9c",
  water3: "#5f8fbb",
}

export const SKIES = {
  // Just after sunset, with the red of it left over the city.
  evening: ["#18213d", "#2a3462", "#5b4f86", "#a8668a", "#e08a76", "#f4b482"],
  // Before the sun is up, when there is only a strip of it along the city.
  first: ["#0c1226", "#141c36", "#232c4e", "#4a4468", "#a8627a", "#f2a878"],
  night: ["#080c1c", "#0d1428", "#131c36", "#1a2544", "#223052", "#2b3a62"],
} as const

export const SKIN = {
  deep: ["#8d5a3b", "#6d4129"],
  fair: ["#f3cfab", "#d9a582"],
  medium: ["#d29a6e", "#ad744d"],
  pale: ["#f6dcc4", "#e0b896"],
  rosy: ["#efb795", "#cc8a6b"],
} as const

/** Blends two "#rrggbb" colors; `amount` 0 is all `a`, 1 is all `b`. */
export const mix = (a: string, b: string, amount: number) =>
  `#${[1, 3, 5]
    .map((at) => {
      const from = Number.parseInt(a.slice(at, at + 2), 16)
      const to = Number.parseInt(b.slice(at, at + 2), 16)
      return Math.round(from + (to - from) * amount)
        .toString(16)
        .padStart(2, "0")
    })
    .join("")}`
