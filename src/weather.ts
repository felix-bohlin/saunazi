/** How the night looks at a certain time. All of it goes from 0 to 1. */
export type Weather = {
  /** What is left of the day that was. */
  dusk: number
  /** The first strip of the day that comes. */
  light: number
  /** How much snow lies on roofs and ice. */
  lying: number
  /** How thickly it falls. */
  snow: number
}

type Hour = readonly [time: string, Weather]

/**
 * It is dusk when the keeper lights the stove, and the stars are out by the
 * exercise. The snow comes with the night and is over by dawn, so that there
 * is a sky for the light to come up in.
 */
const HOURS: readonly Hour[] = [
  ["16:00", { dusk: 1, light: 0, lying: 0, snow: 0 }],
  ["16:30", { dusk: 0.8, light: 0, lying: 0, snow: 0 }],
  ["18:00", { dusk: 0.3, light: 0, lying: 0, snow: 0 }],
  ["19:00", { dusk: 0, light: 0, lying: 0, snow: 0 }],
  ["22:10", { dusk: 0, light: 0, lying: 0.1, snow: 0 }],
  ["23:00", { dusk: 0, light: 0, lying: 0.2, snow: 0.45 }],
  ["00:00", { dusk: 0, light: 0, lying: 0.5, snow: 1 }],
  ["01:00", { dusk: 0, light: 0, lying: 0.75, snow: 1 }],
  ["02:00", { dusk: 0, light: 0, lying: 0.95, snow: 0.6 }],
  ["03:00", { dusk: 0, light: 0, lying: 1, snow: 0 }],
  ["06:00", { dusk: 0, light: 0, lying: 1, snow: 0 }],
  ["06:30", { dusk: 0, light: 1, lying: 1, snow: 0 }],
]

/** Minutes since four in the afternoon, when it all begins. */
export const since = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number)
  return (hours * 60 + minutes - 16 * 60 + 24 * 60) % (24 * 60)
}

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part

export const weatherAt = (time: string): Weather => {
  const now = since(time)
  const next = HOURS.findIndex(([hour]) => since(hour) > now)
  const [toTime, to] = HOURS.at(next)!
  if (next < 1) return to
  const [fromTime, from] = HOURS[next - 1]!
  const part = (now - since(fromTime)) / (since(toTime) - since(fromTime))
  return {
    dusk: mix(from.dusk, to.dusk, part),
    light: mix(from.light, to.light, part),
    lying: mix(from.lying, to.lying, part),
    snow: mix(from.snow, to.snow, part),
  }
}

/** A row of snow or ice in one colour. */
export type Patch = {
  color: number
  h: number
  w: number
  x: number
  y: number
}

const SNOW = 0xeaf2f6
const SHADE = 0xb4c8da
const ICICLE = 0xbfe0ee

/** What snow can lie on: each roof as its height by x, and how far down it hangs. */
type Roof = {
  /** A sign or a switch that nothing hangs in front of, from one side to the other. */
  sign?: readonly [number, number]

  eaves: number
  from: number
  to: number
  top: (x: number) => number
}

/**
 * The roof of the woodshed leans against the sauna and slopes down away from
 * it, from one side to the other.
 */
export const SHED_ROOF = {
  eaves: 5,
  from: 196,
  to: 229,
  top: (x: number) => 109 + Math.round(((x - 196) / (229 - 196)) * 5),
}

const ROOFS: readonly Roof[] = [
  // The sauna's, with its ridge in the middle, as in scripts/art/scene.ts.
  {
    eaves: 6,
    from: 28,
    sign: [97, 132],
    to: 200,
    top: (x) =>
      Math.round(
        76 - (x < 114 ? (x - 28) / (114 - 28) : (200 - x) / (200 - 114)) * 20,
      ),
  },
  // Next to the wall, the eaves of the sauna keep the snow off it. The main
  // switch hangs right below.
  { ...SHED_ROOF, from: 202, sign: [218, 226] },
  { eaves: 7, from: 272, to: 367, top: () => 92 },
]

/** Uneven, but the same every time. */
const uneven = (x: number) =>
  Math.sin(x * 0.31) * 0.5 + Math.sin(x * 0.13 + 2) * 0.5

/** The snow on the roofs, and the icicles along them, when so much lies. */
export const snowCaps = (lying: number): Patch[] => {
  if (lying < 0.05) return []
  const patches: Patch[] = []
  for (const { eaves, from, sign, to, top } of ROOFS)
    for (let x = from; x <= to; x++) {
      const inset = Math.min(1, (x - from + 1) / 4, (to - x + 1) / 4)
      const high = Math.round((lying * 4 + uneven(x) * 1.2) * inset)
      if (high > 0) {
        const y = top(x)
        patches.push({ color: SNOW, h: high, w: 1, x, y: y - high + 1 })
        patches.push({ color: SHADE, h: 1, w: 1, x, y: y + 1 })
      }
      // An icicle here and there, and longer the longer it has been cold.
      if (sign && x >= sign[0] && x <= sign[1]) continue
      const long = Math.round((lying - 0.3) * (3 + ((x * 7) % 5)))
      if (x % 5 === 2 && (x * 3) % 7 < 4 && long > 0)
        patches.push({ color: ICICLE, h: long, w: 1, x, y: top(x) + eaves })
    }
  return patches
}

/** The rooms that are seen into, where it neither snows nor blows. */
const ROOMS = [
  { bottom: 151, left: 38, right: 187, top: 76 },
  { bottom: 151, left: 274, right: 366, top: 92 },
  { bottom: 151, left: 197, right: 230, top: 113 },
]

export const underRoof = (x: number, y: number) =>
  ROOMS.some(
    (room) =>
      x >= room.left && x <= room.right && y >= room.top && y <= room.bottom,
  )
