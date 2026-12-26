import { asset } from "./asset.ts"
import { t } from "./language.ts"

/**
 * The two who turn out to be someone else, each in a picture that fills the
 * screen while they say so. `scripts/art/unveiled.ts` draws them.
 */
export const UNVEILED = ["agda", "kallfors"] as const

export type Unveiled = (typeof UNVEILED)[number]

/** Where they are, what they are and who they seem to be, from the back. */
export const LAYERS = ["back", "behind", "front"] as const

/** How large a picture is, in its own pixels. */
export const UNVEILED_W = 300
export const UNVEILED_H = 200

/** How long there is only the picture, in ms, before anything is said. */
export const UNVEILING = 2400
/** How long it takes to go, as in `.ladles-unveiled`. */
export const VEILING = 400

const LABELS: Record<Unveiled, string> = {
  agda: t(
    "Agda på isen med sin blå lampa. Bakom henne lyfter en kungsfiskare, och en roddbåt full med folk är på väg över.",
  ),
  kallfors: t(
    "Kallfors, illröd och skrikande i bara handduken. Hans skugga på väggen har officersmössa.",
  ),
}

export const unveiledAddress = (
  who: Unveiled,
  layer: (typeof LAYERS)[number],
) => asset(`unveiled-${who}-${layer}.png`)

export const unveiledPicture = (who: Unveiled) =>
  `<div role="img" aria-label="${LABELS[who]}">${LAYERS.map(
    (layer) =>
      `<img alt="" data-layer="${layer}" src="${unveiledAddress(who, layer)}">`,
  ).join("")}</div>`
