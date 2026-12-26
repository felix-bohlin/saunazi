import {
  FACE,
  faceAt,
  FACED,
  type Feeling,
  FEELINGS,
  type Shape,
  SHAPES,
} from "../../src/feelings.ts"
import { Canvas } from "./canvas.ts"
import {
  compose,
  INK,
  type Kit,
  kitFor,
  lipLine,
  MOUTH,
  type Part,
  type Pen,
  shutEyes,
  SWEAT,
  wideEyes,
  WINDOW,
} from "./expressions.ts"
import { mix, P } from "./palette.ts"

/**
 * The faces beside the lines. They are the same heads as those that shout, but
 * they keep to what a face does in a conversation: brows, lids, a mouth, and
 * whether the head is held high or low.
 */
type Mien = Omit<Part, "draw"> & {
  brows: [number, number][]
  /** What is there whether the eyes are open or not. */
  cheeks?: (pen: Pen) => void
  eyes: (pen: Pen) => void
  mouth: (pen: Pen, shape: "half" | "open" | "rest") => void
  /** Whether they barely open their mouth, so that the chin stays up. */
  mumbles?: boolean
}

const FLUSH = "#e8402a"

const flush = (pen: Pen, { look }: Kit, amount = 0.4) =>
  pen.dots(mix(look.skin[0], FLUSH, amount), [2, 4], [3, 4], [7, 4])

/** An eye of two by two, with a pupil in one of its corners. */
const whites = ({ dots, rect }: Pen, { white }: Kit, x: number, y: number) => {
  rect(3, 2, 2, 2, white)
  rect(6, 2, 2, 2, white)
  dots(INK, [3 + x, 2 + y], [6 + x, 2 + y])
}

/** Eyes that are half shut, under lids. */
const lidded = (
  { dots, rect }: Pen,
  { lid, white }: Kit,
  x: number,
  color = lid,
) => {
  rect(2, 2, 3, 1, color)
  rect(6, 2, 2, 1, color)
  rect(3, 3, 2, 1, white)
  rect(6, 3, 2, 1, white)
  dots(INK, [3 + x, 3], [6 + x, 3])
}

/**
 * A mouth on its way open. It always leaves a row of chin, or it looks like a
 * beard, so an open one needs the chin to drop. Whiskers hide most of it.
 */
const talk = (
  { dots, rect }: Pen,
  kit: Kit,
  shape: "half" | "open",
  { teeth = false, w = 3 }: { teeth?: boolean; w?: number } = {},
) => {
  const x = 4
  const y = lipLine(kit)
  if (kit.walrus) {
    rect(5, y, 2, shape === "open" ? 2 : 1, MOUTH)
    return
  }
  if (kit.lips !== INK) {
    // Painted lips go all the way around.
    rect(x, y, w, shape === "open" ? 2 : 1, kit.lips)
    if (shape === "open") rect(x + 1, y, w - 2, 1, teeth ? P.white : MOUTH)
    else dots(MOUTH, [x + 1, y])
    return
  }
  if (shape === "half") {
    rect(x, y, w, 1, INK)
    rect(x + 1, y, w - 2, 1, teeth ? P.white : MOUTH)
    return
  }
  rect(x, y, w, 2, INK)
  if (teeth) rect(x + 1, y, w - 2, 1, P.white)
  rect(x + 1, y + 1, Math.max(1, w - 2), 1, MOUTH)
}

/** A mouth that is hardly opened. */
const mumble = (pen: Pen, kit: Kit, shape: "half" | "open") => {
  if (shape === "open") talk(pen, kit, "half")
  else if (!kit.walrus) pen.rect(5, lipLine(kit), 2, 1, kit.lips)
}

/** How high brows go: up to the edge of a hat, or further without one. */
const lift = ({ look }: Kit) =>
  ["parted", "slick", "tufts"].includes(look.hat) ? -1 : 0

const soft = (kit: Kit) =>
  kit.lips === INK ? mix(kit.look.skin[1], INK, 0.5) : kit.lips

const MIENS: Record<Feeling, (kit: Kit) => Mien> = {
  angry: (kit) => ({
    brows: [
      [2, 1],
      [3, 1],
      [3, 2],
      [4, 2],
      [6, 2],
      [7, 2],
      [7, 1],
      [8, 1],
    ],
    cheeks: (pen) => flush(pen, kit, 0.5),
    // Comes closer.
    dx: 1,
    eyes: (pen) => {
      pen.rect(2, 3, 3, 1, kit.white)
      pen.rect(6, 3, 3, 1, kit.white)
      pen.dots(INK, [4, 3], [6, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { teeth: true, w: 5 })
      if (kit.walrus) return pen.rect(4, 6, 4, 1, MOUTH)
      pen.rect(4, 5, 3, 1, kit.lips)
      pen.dots(kit.lips, [3, 6])
    },
    neck: true,
    skin: (row, color) => mix(color, FLUSH, row > 2 ? 0.14 : 0.06),
    whiskers: 1,
  }),

  calm: (kit) => ({
    brows: kit.look.extras.includes("brows")
      ? [
          [2, 2],
          [3, 2],
          [6, 2],
          [7, 2],
        ]
      : [],
    eyes: (pen) => {
      if (kit.glasses) {
        pen.dots(INK, [4, 3], [7, 3])
        return
      }
      const tall = kit.look.extras.includes("brows") ? 1 : 2
      pen.rect(3, 4 - tall, 1, tall, INK)
      pen.rect(6, 4 - tall, 1, tall, INK)
      if (kit.lips !== INK) pen.dots(INK, [2, 2])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") talk(pen, kit, shape)
      else if (!kit.walrus) pen.rect(5, 5, 2, 1, soft(kit))
    },
  }),

  cold: (kit) => ({
    brows: [
      [2, 2],
      [3, 2],
      [4, 2],
      [6, 2],
      [7, 2],
      [8, 2],
    ],
    dx: 1,
    dy: 1,
    // Looks out from under them, and does not blink more than it has to.
    eyes: (pen) => {
      pen.rect(2, 3, 3, 1, kit.white)
      pen.rect(6, 3, 3, 1, kit.white)
      pen.dots(INK, [4, 3], [7, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (kit.walrus) return
      pen.rect(4, 5, 3, 1, kit.lips)
      pen.dots(kit.lips, [7, 4])
    },
    mumbles: true,
    skin: (row, color) => mix(color, "#2c2848", row < 5 ? 0.42 : 0.14),
  }),

  doubtful: (kit) => ({
    // One is up, and the other is down.
    brows: [
      [2, 2],
      [3, 2],
      [4, 2],
      [6, lift(kit)],
      [7, lift(kit)],
      [8, lift(kit) + 1],
    ],
    dx: -1,
    eyes: (pen) => {
      pen.rect(3, 3, 2, 1, kit.white)
      pen.rect(6, 2, 2, 2, kit.white)
      pen.dots(INK, [4, 3], [7, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (!kit.walrus) pen.dots(soft(kit), [4, 6], [5, 5], [6, 5], [7, 5])
    },
    tall: 1,
    whiskers: 1,
  }),

  happy: (kit) => ({
    brows: [
      [2, 0],
      [3, 0],
      [7, 0],
      [8, 0],
    ],
    cheeks: (pen) => {
      flush(pen, kit)
      // Shut with laughter as it is.
      pen.rect(2, 2, 7, 2, kit.look.skin[0])
      if (kit.glasses) {
        pen.rect(3, 2, 2, 2, kit.white)
        pen.rect(6, 2, 2, 2, kit.white)
      }
      pen.dots(INK, [2, 3], [3, 2], [4, 3], [6, 3], [7, 2], [8, 3])
    },
    // Room for the grin.
    chin: 1,
    dy: -1,
    eyes: () => {},
    mouth: (pen, shape) => {
      if (kit.walrus) return pen.rect(4, 6, 4, shape === "open" ? 2 : 1, MOUTH)
      pen.rect(3, 5, 5, 1, kit.lips)
      pen.rect(4, 5, 3, 1, P.white)
      pen.rect(4, 6, 3, 1, shape === "rest" ? kit.lips : MOUTH)
      if (shape === "open") pen.rect(4, 7, 3, 1, kit.lips)
    },
    neck: true,
    whiskers: -1,
  }),

  sad: (kit) => ({
    // Up in the middle and down at the ends.
    brows: [
      [2, 2],
      [3, 1],
      [4, 0],
      [6, 0],
      [7, 1],
      [8, 2],
    ],
    cheeks: (pen) => pen.dots(SWEAT, [3, 4], [3, 5]),
    dy: 1,
    eyes: (pen) => {
      whites(pen, kit, 0, 1)
      pen.dots(kit.look.skin[0], [3, 2])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.dots(soft(kit), [3, 6], [4, 5], [5, 5], [6, 6])
    },
    mumbles: true,
    whiskers: 1,
  }),

  scared: (kit) => ({
    brows: [
      [2, 0],
      [3, -1],
      [4, -1],
      [6, -1],
      [7, -1],
      [8, 0],
    ],
    chin: 1,
    dx: -1,
    dy: 1,
    eyes: (pen) => wideEyes(pen, kit, 3, 1, 1),
    mouth: (pen, shape) => {
      if (shape === "open") return talk(pen, kit, shape, { w: 4 })
      if (kit.walrus) return pen.rect(5, 6, 2, 1, MOUTH)
      // Teeth that chatter.
      if (shape === "half")
        return pen.dots(kit.lips, [4, 5], [5, 6], [6, 5], [7, 6])
      pen.dots(kit.lips, [4, 6], [5, 5], [6, 6], [7, 5])
    },
    over: ({ dots }) => dots(SWEAT, [-1, 0], [-1, 1], [1, 4], [1, 5]),
    skin: (row, color) => mix(color, "#aebad2", row < 4 ? 0.35 : 0.1),
    tall: 1,
  }),

  shy: (kit) => ({
    brows: [
      [2, 1],
      [3, 0],
      [4, 0],
      [6, 0],
      [7, 1],
    ],
    cheeks: (pen) => {
      const red = mix(kit.look.skin[0], FLUSH, 0.55)
      pen.rect(2, 4, 3, 1, red)
      pen.dots(red, [7, 4])
    },
    dx: -1,
    dy: 1,
    // The floor is very interesting.
    eyes: (pen) => {
      pen.rect(2, 2, 3, 1, kit.lid)
      pen.rect(6, 2, 2, 1, kit.lid)
      pen.rect(2, 3, 3, 1, kit.white)
      pen.rect(6, 3, 2, 1, kit.white)
      pen.dots(INK, [2, 3], [6, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.dots(soft(kit), [4, 5], [5, 6], [6, 6], [7, 5])
    },
    mumbles: true,
  }),

  sly: (kit) => ({
    brows: [
      [2, lift(kit) + 1],
      [3, lift(kit)],
      [4, lift(kit)],
    ],
    cheeks: (pen) => flush(pen, kit, 0.3),
    eyes: (pen) => {
      pen.rect(3, 2, 2, 2, kit.white)
      pen.dots(INK, [4, 2], [4, 3])
      if (kit.glasses) pen.rect(6, 2, 2, 2, kit.look.skin[0])
      // The wink.
      pen.dots(INK, [6, 3], [7, 2], [8, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return
      pen.rect(4, 5, 3, 1, kit.lips)
      pen.dots(kit.lips, [3, 4], [7, 4])
    },
    tall: 1,
    whiskers: -1,
  }),

  smug: (kit) => ({
    brows: [
      [2, 1],
      [3, 1],
      [4, 1],
      [6, 1],
      [7, lift(kit)],
      [8, lift(kit)],
    ],
    dx: -1,
    // Looks down along the nose.
    dy: -1,
    eyes: (pen) => lidded(pen, kit, 1),
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return
      pen.rect(3, 5, 4, 1, kit.lips)
      pen.dots(kit.lips, [7, 4])
    },
    neck: true,
    whiskers: -1,
  }),

  stern: (kit) => ({
    brows: [
      [2, 1],
      [3, 1],
      [4, 1],
      [4, 2],
      [6, 2],
      [6, 1],
      [7, 1],
      [8, 1],
    ],
    eyes: (pen) => {
      pen.rect(3, 2, 1, 1, kit.lid)
      pen.rect(7, 2, 1, 1, kit.lid)
      pen.rect(3, 3, 2, 1, kit.white)
      pen.rect(6, 3, 2, 1, kit.white)
      pen.dots(INK, [4, 3], [6, 3])
      pen.dots(kit.look.skin[1], [5, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { w: 4 })
      if (!kit.walrus) pen.rect(4, 5, 3, 1, kit.lips)
    },
  }),

  surprised: (kit) => ({
    brows: [
      [3, lift(kit) - 1],
      [4, lift(kit) - 1],
      [6, lift(kit) - 1],
      [7, lift(kit) - 1],
    ],
    chin: 1,
    eyes: (pen) => {
      pen.rect(3, 1, 2, 3, kit.white)
      pen.rect(6, 1, 2, 3, kit.white)
      pen.dots(INK, [4, 2], [7, 2])
    },
    hop: 1,
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return pen.rect(5, 6, 2, 1, MOUTH)
      pen.rect(5, 5, 2, 2, kit.lips)
      if (kit.lips !== INK) pen.dots(MOUTH, [5, 6])
    },
    tall: 1,
  }),

  thoughtful: (kit) => ({
    brows: [
      [2, 1],
      [3, 1],
      [4, 1],
      [6, -1],
      [7, -1],
    ],
    eyes: (pen) => {
      // The answer is somewhere up there.
      whites(pen, kit, 1, 0)
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.dots(soft(kit), [5, 6], [6, 5], [7, 5])
    },
    mumbles: true,
    tall: 1,
  }),

  tired: (kit) => ({
    brows: [
      [2, 1],
      [3, 0],
      [4, 0],
      [6, 0],
      [7, 0],
      [8, 1],
    ],
    cheeks: (pen) => {
      const bag = mix(kit.look.skin[1], "#5a4a78", 0.3)
      pen.rect(2, 4, 3, 1, bag)
      pen.rect(6, 4, 2, 1, bag)
    },
    dy: 1,
    eyes: (pen) => lidded(pen, kit, 0),
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.rect(4, 6, 3, 1, soft(kit))
    },
    mumbles: true,
    skin: (_, color) => mix(color, "#a9aab2", 0.25),
    whiskers: 1,
  }),

  uneasy: (kit) => ({
    brows: [
      [2, 1],
      [3, 0],
      [4, 0],
      [6, 0],
      [7, 0],
      [8, 1],
    ],
    dx: -1,
    // Looks at anything but you.
    eyes: (pen) => whites(pen, kit, 0, 1),
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (!kit.walrus) pen.dots(soft(kit), [3, 6], [4, 5], [5, 6], [6, 5])
    },
    over: ({ dots }) => dots(SWEAT, [1, 1], [1, 2]),
    tall: 1,
  }),

  warm: (kit) => ({
    brows: [
      [2, 0],
      [3, 0],
      [6, 0],
      [7, 0],
    ],
    cheeks: (pen) => flush(pen, kit, 0.3),
    eyes: (pen) => {
      const x = kit.glasses ? 1 : 0
      pen.rect(3 + x, 2, 1, 2, INK)
      pen.rect(6 + x, 2, 1, 2, INK)
      if (kit.lips !== INK) pen.dots(INK, [2, 2])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { teeth: true, w: 4 })
      if (kit.walrus) return pen.rect(5, 6, 2, 1, MOUTH)
      pen.rect(4, 5, 3, 1, kit.lips)
      pen.dots(kit.lips, [3, 4], [7, 4])
    },
    whiskers: -1,
  }),
}

/** Someone's head and hat in a square, as it is beside a line. */
export const drawFace = (name: string, feeling: Feeling, shape: Shape) => {
  const kit = kitFor(name)
  const { brows, cheeks, eyes, mouth, mumbles, ...part } = MIENS[feeling](kit)
  const chin = part.chin ?? 0
  const drawn = compose(kit, {
    // Whiskers would flap with the chin.
    whiskers: part.hop ? -1 : chin ? 1 : 0,
    ...part,
    // Nothing else moves with the mouth. A head that nods to every vowel looks
    // like it has come loose.
    chin: chin + (shape === "open" && !mumbles ? 1 : 0),
    draw: (pen) => {
      if (shape === "blink") shutEyes(pen, kit)
      else eyes(pen)
      cheeks?.(pen)
      // Above the glasses, or there is nothing left to see through.
      const up = kit.glasses && brows.some(([, y]) => y > 1) ? 1 : 0
      const at = brows.map(([x, y]): [number, number] => [x, y - up])
      pen.dots(mix(kit.look.hair ?? INK, INK, 0.55), ...at)
      mouth(pen, shape === "blink" ? "rest" : shape)
    },
  })
  return drawn.crop(WINDOW.x, WINDOW.y, FACE, FACE)
}

/** Everyone, one to a row, with every feeling and what the mouth does then. */
export const faceSheet = () => {
  const sheet = new Canvas(
    FEELINGS.length * SHAPES.length * FACE,
    FACED.length * FACE,
  )
  for (const who of FACED)
    for (const feeling of FEELINGS)
      for (const shape of SHAPES) {
        const { x, y } = faceAt(who, feeling, shape)
        sheet.blit(drawFace(who, feeling, shape), x, y)
      }
  return sheet
}
