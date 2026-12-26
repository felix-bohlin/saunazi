import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const FOLDER = "public/assets"

/** Those with a version in their address, see `src/asset.ts`. */
export const isVersioned = (file: string) =>
  /(^|\/)(closeup-\w+\.png|faces\.png|sprites\.(png|json)|unveiled-\w+-\w+\.png)$/.test(
    file,
  )

/** What `pnpm build:sprites` has drawn, as one version. */
export const picturesId = () => {
  const hash = createHash("sha256")
  for (const file of readdirSync(FOLDER).filter(isVersioned).toSorted())
    hash.update(file).update(readFileSync(join(FOLDER, file)))
  return hash.digest("hex").slice(0, 8)
}
