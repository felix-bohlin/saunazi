import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pack } from "./art/canvas.ts"
import { peopleFrames } from "./art/people.ts"
import { propFrames } from "./art/props.ts"
import { sceneFrames } from "./art/scene.ts"
import { traditionFrames } from "./art/traditions.ts"

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "assets",
)
mkdirSync(out, { recursive: true })

const frames = [
  ...sceneFrames(),
  ...peopleFrames(),
  ...propFrames(),
  ...traditionFrames(),
]
const { atlas, json } = pack(frames)
writeFileSync(join(out, "sprites.png"), atlas.png())
writeFileSync(join(out, "sprites.json"), JSON.stringify(json))
console.log(`sprites: ${frames.length} frames, ${atlas.width}x${atlas.height}`)
