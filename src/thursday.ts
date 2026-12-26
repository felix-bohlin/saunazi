import { remark } from "./namesake.ts"
import { SPOT } from "./scenery.ts"
import type { Outcome } from "./shots.ts"
import { comeIn, floor, goOut, type Ctx } from "./stage.ts"

/** What the keeper decided at dawn, and has to live with a week later. */
export type Dawn = {
  /** Agda was named to the police, or left, or still comes on Thursdays. */
  agda: "gone" | "kept" | "named"
  /** Whether the keeper told the police about the krona. */
  confessed: boolean
  /** Who took Kallfors. */
  taker: "agda" | "police" | "vivi"
}

/** Word of Kallfors, from whoever took him. */
export const wordOfKallfors = async ({ story }: Ctx, taker: Dawn["taker"]) => {
  if (taker === "police") {
    story.clock("17:00")
    await story.narrate(
      "Klockan fem kommer ett bud från tyska legationen. Han ska hämta direktör Kallfors badrock.",
    )
    const answer = await story.choose([
      "Ge honom badrocken.",
      "”Här finns ingen med det namnet.”",
    ])
    if (answer === 0)
      await story.narrate(
        "Du viker ihop den ordentligt. Ur ärmen faller en lapp där Kallfors har räknat sina steg. Den behåller du.",
      )
    else {
      await story.say("keeper", "Här finns ingen med det namnet.", "stern")
      await story.narrate(
        "Budet tittar på kroken bakom dig. Det står KALLFORS på den, med stora bokstäver. ”Nej, då är det väl så”, säger han och går.",
      )
    }
  }
  if (taker === "agda") {
    await story.narrate(
      "Någon har stuckit in ett vykort under dörren. Det har inget frimärke.",
    )
    await story.narrate(
      "”Fremme. Han telte åretakene hele veien.” Det är inte undertecknat, men det luktar tjära och vått ylle.",
    )
  }
  if (taker === "vivi") {
    story.clock("17:00")
    await story.narrate(
      "Klockan fem kommer en herre i grå rock. Han betalar inträde, men han vill inte bada.",
    )
    await story.narrate(
      "Han undrar om det stämmer att man bara får ta tre skopor. Direktören har sagt det flera gånger nu, och de tror att det är en kod.",
    )
    await story.say("keeper", "Det är en regel.", "stern")
    await story.narrate("Han skriver upp det också.")
  }
}

/** The krona, for a keeper who kept quiet about it. */
export const secretKrona = ({ story }: Ctx) =>
  story.narrate(
    story.flags.krona
      ? "När du hugger upp vaken letar du efter kronan. Den syns inte, men du vet precis var den ligger."
      : "Kronan ligger kvar i förklädet. Du har tänkt göra dig av med den hela veckan, men då måste du berätta för någon var den kommer ifrån.",
  )

/** Kling comes back for a signature. He reads the name, but does not say it. */
const signature = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await comeIn(ctx, "kling", floor(SPOT.bucket.x + 24))
  await story.say(
    "kling",
    "Jag ska inte störa. Men badmästarn glömde visst att skriva under.",
    ["shy", "uneasy"],
  )
  scene.hold("kling", "paper")
  await story.narrate(
    "Han håller fram ett papper. ”En krona”, står det, och under det är det en tom rad.",
  )
  if (story.flags.krona) {
    await story.say("keeper", "Kronan ligger på botten av vaken.", "sad")
    await story.say("kling", "Då skriver jag det.", "warm")
  } else {
    await story.narrate("Du håller fram kronan, men han skakar på huvudet.")
    await story.say("kling", "Behåll den. Den är redan uppskriven.", [
      "warm",
      "sly",
    ])
  }
  await story.narrate(
    "Du skriver ditt namn. Han läser det tyst för sig själv och nickar.",
  )
  const shared = remark("signed", story.name)
  if (shared) await story.say("kling", shared, "surprised")
  await story.say("kling", "Så där. Då finns ni.", ["warm", "happy"])
  await goOut(ctx, "kling")
}

/** Agda's crate on the deck, when she is not the one who comes in. */
const crate = async ({ scene, story }: Ctx, agda: "gone" | "named") => {
  if (agda === "named") {
    scene.cast("agda", SPOT.agdaCrate, "sit", true)
    scene.hold("agda", "knitting")
  }
  scene.focus({ x: SPOT.agdaCrate.x, y: 122 })
  await story.wait(900)
  await story.narrate(
    agda === "named"
      ? "Agda sitter på sin låda med stickningen i knät. Hon hälsar, men hon säger inte ”lilla vän”."
      : "Lådan där Agda brukade sitta är tom. Du skrapar däcket runt den ändå.",
    "everyone",
  )
  story.closeLine()
}

/** What dawn led to, before anyone comes with the bun. */
export const aWeekLater = async (
  ctx: Ctx,
  { agda, confessed, taker }: Dawn,
) => {
  if (agda !== "kept") await crate(ctx, agda)
  await wordOfKallfors(ctx, taker)
  await (confessed ? signature(ctx) : secretKrona(ctx))
  ctx.story.closeLine()
}

/** How the police will remember the night, for the end card. */
export const onRecord = (confessed: boolean): Outcome =>
  confessed
    ? {
        line: "Ditt namn står i polisens papper. Det är första gången någon har skrivit upp det.",
        shot: "named",
      }
    : {
        line: "Polisen fick aldrig veta vad du gjorde under övningen.",
        shot: "alone",
      }
