import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pack } from "./art/canvas.ts"
import { closeups } from "./art/closeups.ts"
import { deepFrames } from "./art/deep.ts"
import { drownedFrames } from "./art/drowned.ts"
import { shoutFrames } from "./art/expressions.ts"
import { faceSheet } from "./art/faces.ts"
import { appIcon } from "./art/icon.ts"
import { peopleFrames } from "./art/people.ts"
import { placeFrames } from "./art/places.ts"
import { propFrames } from "./art/props.ts"
import { sceneFrames } from "./art/scene.ts"
import { traditionFrames } from "./art/traditions.ts"
import { unveiled } from "./art/unveiled.ts"

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "assets",
)
mkdirSync(out, { recursive: true })

const frames = [
  ...sceneFrames(),
  ...deepFrames(),
  ...drownedFrames(),
  ...peopleFrames(),
  ...shoutFrames(),
  ...propFrames(),
  ...traditionFrames(),
  ...placeFrames(),
]
const { atlas, json } = pack(frames)
writeFileSync(join(out, "sprites.png"), atlas.png())
writeFileSync(join(out, "sprites.json"), JSON.stringify(json))
writeFileSync(join(out, "faces.png"), faceSheet().png())
for (const [name, canvas] of Object.entries(closeups))
  writeFileSync(join(out, `closeup-${name}.png`), canvas.png())
for (const [name, canvas] of Object.entries(unveiled))
  writeFileSync(join(out, `unveiled-${name}.png`), canvas.png())
for (const scale of [6, 16])
  writeFileSync(join(out, `icon-${32 * scale}.png`), appIcon(scale))
console.log(`sprites: ${frames.length} frames, ${atlas.width}x${atlas.height}`)
