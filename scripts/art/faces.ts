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

/** Darker than skin and lighter than an outline, so that it is not one. */
const LINE = "#50241f"
const THROAT = "#2e0f18"
/** Bluer than the whites of the eyes that it runs from. */
const TEAR = "#4fb0f0"

const FLUSH = "#e8402a"

const painted = ({ look }: Kit) => look.extras.includes("lipstick")

/** What a mouth is drawn with. */
const lip = (kit: Kit) => (painted(kit) ? kit.lips : LINE)

const flush = (pen: Pen, { look }: Kit, amount = 0.4) =>
  pen.dots(mix(look.skin[0], FLUSH, amount), [2, 4], [3, 4])

/** The side of a nose, which keeps two eyes from running together. */
const bridge = ({ rect }: Pen, { look }: Kit, y: number, h: number) =>
  rect(5, y, 1, h, look.skin[1])

/** An eye of two by two, with a pupil in one of its corners. */
const whites = (pen: Pen, kit: Kit, x: number, y: number) => {
  pen.rect(3, 2, 2, 2, kit.white)
  pen.rect(6, 2, 2, 2, kit.white)
  bridge(pen, kit, 2, 2)
  pen.dots(INK, [3 + x, 2 + y], [6 + x, 2 + y])
}

/** Eyes of a single row, with a pupil to the left or right in each. */
const narrow = (pen: Pen, kit: Kit, left: 0 | 1, right: 0 | 1) => {
  pen.rect(3, 3, 2, 1, kit.white)
  pen.rect(6, 3, 2, 1, kit.white)
  bridge(pen, kit, 3, 1)
  pen.dots(INK, [3 + left, 3], [6 + right, 3])
}

const lids = (
  { rect }: Pen,
  { look }: Kit,
  y: number,
  color = mix(look.skin[1], INK, 0.5),
) => {
  rect(2, y, 3, 1, color)
  rect(6, y, 3, 1, color)
}

/**
 * A mouth on its way open. It always leaves a row of chin, or it looks like a
 * beard, so an open one needs the chin to drop. Whiskers hide most of it.
 */
const talk = (
  { rect }: Pen,
  kit: Kit,
  shape: "half" | "open",
  { teeth = false, w = 3 }: { teeth?: boolean; w?: number } = {},
) => {
  const y = lipLine(kit)
  if (kit.walrus) {
    rect(5, y, 2, shape === "open" ? 2 : 1, MOUTH)
    return
  }
  rect(4, y, w, shape === "open" ? 2 : 1, lip(kit))
  rect(5, y, w - 2, 1, teeth ? P.white : THROAT)
  if (shape === "open" && !painted(kit)) rect(5, y + 1, w - 2, 1, THROAT)
}

/** A mouth that is hardly opened. */
const mumble = (pen: Pen, kit: Kit, shape: "half" | "open") => {
  if (shape === "open") talk(pen, kit, "half")
  else if (!kit.walrus) pen.rect(5, lipLine(kit), 2, 1, lip(kit))
}

/** How high brows go: up to the edge of a hat, or further without one. */
const lift = ({ look }: Kit) =>
  ["parted", "slick", "tufts"].includes(look.hat) ? -1 : 0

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
    cheeks: (pen) => flush(pen, kit, 0.45),
    // Comes closer.
    dx: 1,
    eyes: (pen) => narrow(pen, kit, 1, 0),
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { teeth: true, w: 4 })
      if (kit.walrus) return pen.rect(4, 6, 4, 1, MOUTH)
      pen.dots(lip(kit), [3, 6], [4, 5], [5, 5], [6, 5])
    },
    neck: true,
    skin: (row, color) => mix(color, FLUSH, row > 2 ? 0.14 : 0.06),
    whiskers: 1,
  }),

  calm: (kit) => ({
    brows: kit.look.extras.includes("brows")
      ? [
          [3, 1],
          [4, 1],
          [6, 1],
          [7, 1],
        ]
      : [],
    eyes: (pen) => {
      if (kit.glasses) {
        pen.dots(INK, [4, 3], [7, 3])
        return
      }
      if (kit.look.extras.includes("brows")) {
        narrow(pen, kit, 1, 1)
        return
      }
      pen.rect(4, 2, 1, 2, INK)
      pen.rect(7, 2, 1, 2, INK)
      if (painted(kit)) pen.dots(INK, [3, 2])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") talk(pen, kit, shape)
      else if (!kit.walrus) pen.rect(5, 5, 2, 1, lip(kit))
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
    eyes: (pen) => narrow(pen, kit, 1, 1),
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (kit.walrus) return
      pen.rect(4, 5, 4, 1, lip(kit))
    },
    mumbles: true,
    skin: (row, color) => mix(color, "#2c2848", row < 3 ? 0.3 : 0.12),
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
      narrow(pen, kit, 1, 1)
      pen.rect(6, 2, 2, 1, kit.white)
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (!kit.walrus) pen.dots(lip(kit), [4, 6], [5, 6], [6, 5], [7, 5])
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
      pen.rect(3, 5, 5, 1, lip(kit))
      pen.rect(4, 5, 3, 1, P.white)
      pen.rect(4, 6, 3, 1, shape === "rest" ? lip(kit) : THROAT)
      if (shape === "open") pen.rect(4, 7, 3, 1, lip(kit))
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
    cheeks: (pen) => pen.dots(TEAR, [3, 4], [3, 5]),
    dy: 1,
    eyes: (pen) => whites(pen, kit, 0, 1),
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.dots(lip(kit), [4, 6], [5, 5], [6, 5], [7, 6])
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
      // It trembles.
      const [a, b] = shape === "half" ? [5, 6] : [6, 5]
      pen.dots(lip(kit), [3, a], [4, a], [5, b], [6, b], [7, a])
    },
    over: ({ dots }) => dots(TEAR, [-1, 0], [-1, 1], [1, 4], [1, 5]),
    skin: (row, color) => mix(color, "#aebad2", row < 4 ? 0.3 : 0.1),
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
      const red = mix(kit.look.skin[0], FLUSH, 0.5)
      pen.rect(2, 4, 3, 1, red)
      pen.rect(7, 4, 2, 1, red)
    },
    dx: -1,
    dy: 1,
    // The floor is very interesting.
    eyes: (pen) => {
      lids(pen, kit, 2, kit.lid)
      narrow(pen, kit, 0, 0)
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.dots(lip(kit), [4, 5], [5, 6], [6, 6], [7, 5])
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
      pen.rect(3, 2, 1, 2, kit.white)
      pen.rect(4, 2, 1, 2, INK)
      if (kit.glasses) pen.rect(6, 2, 2, 2, kit.look.skin[0])
      // The wink.
      pen.dots(INK, [6, 3], [7, 2], [8, 3])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return
      pen.dots(lip(kit), [4, 5], [5, 5], [6, 5], [7, 4])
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
    eyes: (pen) => {
      lids(pen, kit, 2, kit.lid)
      narrow(pen, kit, 1, 1)
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return
      pen.dots(lip(kit), [3, 5], [4, 5], [5, 5], [6, 5], [7, 4])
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
    eyes: (pen) => narrow(pen, kit, 1, 0),
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { w: 4 })
      if (!kit.walrus) pen.rect(4, 5, 3, 1, lip(kit))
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
      bridge(pen, kit, 1, 3)
      pen.dots(INK, [4, 2], [7, 2])
    },
    hop: 1,
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape)
      if (kit.walrus) return pen.rect(5, 6, 2, 1, MOUTH)
      pen.rect(5, 5, 2, 2, lip(kit))
      if (painted(kit)) pen.dots(THROAT, [5, 6])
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
      if (!kit.walrus) pen.dots(lip(kit), [5, 6], [6, 5], [7, 5])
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
      pen.rect(3, 4, 2, 1, bag)
      pen.rect(6, 4, 2, 1, bag)
    },
    dy: 1,
    eyes: (pen) => {
      lids(pen, kit, 2, kit.lid)
      narrow(pen, kit, 0, 0)
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return mumble(pen, kit, shape)
      if (!kit.walrus) pen.rect(4, 6, 3, 1, lip(kit))
    },
    mumbles: true,
    skin: (_, color) => mix(color, "#a9aab2", 0.2),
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
      if (!kit.walrus) pen.dots(lip(kit), [4, 5], [5, 5], [6, 6], [7, 6])
    },
    over: ({ dots }) => dots(TEAR, [1, 1], [1, 2]),
    tall: 1,
  }),

  warm: (kit) => ({
    brows: [
      [3, 0],
      [4, 0],
      [6, 0],
      [7, 0],
    ],
    cheeks: (pen) => flush(pen, kit, 0.3),
    eyes: (pen) => {
      pen.rect(4, 2, 1, 2, INK)
      pen.rect(7, 2, 1, 2, INK)
      if (painted(kit)) pen.dots(INK, [3, 2])
    },
    mouth: (pen, shape) => {
      if (shape !== "rest") return talk(pen, kit, shape, { teeth: true, w: 4 })
      if (kit.walrus) return pen.rect(5, 6, 2, 1, MOUTH)
      pen.dots(lip(kit), [3, 4], [4, 5], [5, 5], [6, 5], [7, 4])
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
    wide: 1,
    // Nothing else moves with the mouth. A head that nods to every vowel looks
    // like it has come loose.
    chin: chin + (shape === "open" && !mumbles ? 1 : 0),
    draw: (pen) => {
      if (shape === "blink") lids(pen, kit, 3)
      else eyes(pen)
      cheeks?.(pen)
      // Above the glasses, or there is nothing left to see through.
      const up = kit.glasses && brows.some(([, y]) => y > 1) ? 1 : 0
      const at = brows.map(([x, y]): [number, number] => [x, y - up])
      pen.dots(mix(kit.look.hair ?? INK, INK, 0.55), ...at)
      mouth(pen, shape === "blink" ? "rest" : shape)
    },
  })
  // A peak needs the room that others have in front of them.
  const peak = kit.look.hat === "cap" ? 1 : 0
  return drawn.crop(WINDOW.x + peak, WINDOW.y, FACE, FACE)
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
