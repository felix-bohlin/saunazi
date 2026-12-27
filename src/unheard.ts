import { bun } from "./art.ts"
import { FRIDAY } from "./chapters.ts"
import {
  elseMarieLocked,
  forced,
  mistrusted,
  standing,
  voices,
  type Ending,
} from "./paths.ts"
import {
  lookDown,
  give,
  layCoin,
  plunge,
  sinkHat,
  throwCode,
  throwLadle,
} from "./moments.ts"
import { SPOT } from "./scenery.ts"
import { aWeekPasses, finish, type Outcome } from "./shots.ts"
import { after, comeIn, floor, goOut, stage, type Ctx } from "./stage.ts"
import { onRecord, secretKrona, wordOfKallfors, type Dawn } from "./thursday.ts"

const HEARD = [
  "Ingen svarar. Det knäpper i kaminen.",
  "Det är bara en som svarar.",
  "Det är bara två som svarar.",
]

export const unheard = async ({ scene, story }: Ctx) => {
  const { lost } = story.flags
  if (lost) {
    for (const who of ["pertti", "vivi"] as const) scene.setPose(who, "down")
    await story.narrate(
      "Pertti ser på Vivi, och Vivi ser ner i golvet. De har hört dig säga mycket i natt, men du har inte kunnat visa någonting av det.",
    )
  } else if (story.flags.exposed && !forced(story.flags)) {
    scene.turn("left", "pertti")
    await story.narrate(
      "Pertti tittar på stenarna och Vivi tittar på dörren. De har sett vad du gör med andras hemligheter.",
      "everyone",
    )
  } else if (mistrusted(story.flags)) {
    const { pertti } = standing(story.flags)
    scene.setPose("vivi", "down")
    if (!pertti) scene.setPose("pertti", "down")
    await story.narrate(
      pertti
        ? "Vivi öppnar munnen men stänger den igen. Hon har hört dig gissa hela natten, och nu vet hon inte vad hon ska tro."
        : "Vivi öppnar munnen men stänger den igen, och Pertti tittar ner i golvet. De har hört dig gissa hela natten, och nu vet de inte vad de ska tro.",
    )
  } else if (forced(story.flags))
    await story.narrate(
      "Vivi och Pertti gör som de har lovat, men det hörs att de inte gör det frivilligt.",
    )
  await story.choose(["”Får jag kasta på?”"])
  await story.say("keeper", "Får jag kasta på?", "stern")
  await story.narrate(HEARD[voices(story.flags)] ?? "", "everyone")
  await story.say(
    "kallfors",
    "Man frågar först, och sedan rättar man sig efter svaret. För tre skopor borde det väl behövas minst tre som säger ja?",
    ["stern", "smug"],
  )
  const way = await story.choose(["Kasta på ändå.", "Häng tillbaka skopan."])
  if (way === 0) {
    await story.throwWater("megaSteam")
    story.heat(3)
    await story.say("kallfors", "Genug!", "angry")
    await story.wait(1200)
    await story.say("kallfors", "Det räcker, menar jag.", "uneasy")
    await story.narrate(
      "Alla hörde att det var tyska, men ingen säger något.",
      "everyone",
    )
  } else
    await story.narrate(
      "Skopan hänger på sin krok, och allt är i sin ordning. Det är nästan det värsta.",
      "everyone",
    )
  story.heat(null)
  await story.thought(
    lost
      ? "Jag hade rätt i alltihop. Men det räcker inte att ha rätt när man inte kan visa det."
      : "Jag hade rätt i alltihop. Men det räcker inte att ha rätt när för få vill stå på min sida.",
  )
}

/** Agda, once named, leaves the way she always has. */
export const swim = async (
  { scene, story }: Ctx,
  /** Where she stood, by the ladder. */
  left: number,
) => {
  await story.say(
    "kallfors",
    "Sedan har vi en människosmugglare också. Det är fru Wallin där borta. Badmästarn kan intyga det.",
    ["smug", "cold"],
  )
  await story.say(
    "agda",
    "Jag brukar ta ett morgondopp vid den här tiden, konstapeln.",
    "sly",
  )
  await story.say("kling", "Nu? Det är ju arton minusgrader!", [
    "surprised",
    "scared",
  ])
  await story.say("agda", "Man tar armbågen först, lilla vän. Kom ihåg det.", [
    "warm",
    "sly",
  ])
  story.closeLine()
  // Whoever is stuck by the ladder is in her way, so she goes over him.
  await plunge(scene, 38)
  await story.wait(600)
  await sinkHat(scene)
  scene.remove("agda")
  // Nobody looks her way right now.
  if (elseMarieLocked(story.flags))
    void story.walk("vivi", SPOT.keyBoard, "work")
  void story.walk("kling", floor(left), "stand", false)
  scene.hold("kling", "towel")
  await story.narrate(
    "Kling står vid stegen med en handduk och väntar i en kvart. Kallfors räknar sekunderna, men till slut ger han upp.",
  )
  if (elseMarieLocked(story.flags)) {
    await story.narrate(
      "Medan alla tittar på vaken står Vivi vid nyckelskåpet. En stund senare är omklädningsrummet tomt.",
    )
    scene.setPose("vivi", "stand", true)
  }
  story.dark("city")
  await story.wait(600)
  scene.signalBlue(2)
  await story.narrate(
    "På andra sidan fjärden blinkar ett blått ljus två gånger. Ingen vet hur gammal hon är, men simma kan hon.",
  )
  scene.setBlueLamp(false)
  story.dark("none")
}

/** The Thursday after a night won by threats. */
export const empty = async (
  { scene, story }: Ctx,
  fate: Outcome,
  { agda, confessed, taker }: Dawn,
) => {
  const ctx = { scene, story }
  const kept = agda === "kept"
  await wordOfKallfors(ctx, taker)
  if (confessed) {
    await story.narrate(
      "Det har kommit ett kuvert från polisen i Liljeholmen också. I det ligger ett kvitto på en krona, utställt på dig. De har stavat namnet fel.",
    )
  } else await secretKrona(ctx)
  await story.narrate(
    "Klockan blir sex och sedan sju. Bastun är varm, men det kommer ingen.",
  )
  story.clock("19:00")
  await story.closeup(
    bun(story.name),
    "En kanelbulle i papper från bageriet. Papperet låg i skåp 7, med ditt namn på. Bullen hade Tommy beställt i förväg, och bageriet skickade den ändå. Han ville aldrig ha något i gengäld.",
  )
  if (kept) {
    scene.put("held_scarf", { x: SPOT.saunaDoor.x + 12, y: SPOT.deck.y - 14 })
    await story.narrate(
      "Agda har hängt en halsduk på dörren, men hon kom aldrig in. Hon har stickat in ett ord i den. Det står TACK, eller om det är TAKT. Du är inte säker.",
    )
  }
  await story.choose(["”Får jag kasta på?”"])
  await story.say("keeper", "Får jag kasta på?", "sad")
  await story.wait(1500)
  await throwCode({ scene, story }, "..-")
  await story.narrate(
    "Handen gör det av sig själv. Det är Perttis fråga: är vi ensamma?",
  )
  const answer = await story.choose([
    "Svara med vatten.",
    "Häng tillbaka skopan.",
  ])
  if (answer === 0) {
    await throwCode({ scene, story }, "-.--")
    await story.wait(900)
    await story.narrate("Ja.")
  } else
    await story.narrate(
      "Skopan hänger rakt och allt är i ordning. Direktören skulle ha varit nöjd.",
    )
  return finish(ctx, "empty", [
    fate,
    {
      line: "Vivi och Pertti vittnade som de hade lovat, men de har inte varit här sedan dess.",
    },
    story.flags.exposed
      ? {
          line: "Agda kom över fjärden, men på den här sidan tänds hennes blå lampa aldrig mer.",
        }
      : kept
        ? {
            line: "Ibland hänger Agda något på dörren, men hon stannar aldrig.",
          }
        : {
            line: "Agda har slutat komma till bastun.",
            shot: "emptyCrate",
          },
    onRecord(confessed),
    {
      line: "Du genomskådade Kallfors, men du gjorde precis som han.",
      shot: "sameAsHim",
    },
  ])
}

export const accident = async (
  ctx: Ctx,
  result: Extract<Ending, "accident" | "swallow">,
) => {
  const { scene, story } = ctx
  const exposed = result === "swallow"
  story.mode("play")
  stage(ctx, {
    clock: "06:30",
    clogs: story.flags.voice ? "swan" : "rack",
    date: FRIDAY,
    drowned: true,
    keeper: floor(SPOT.ladder.x - 40),
    people: {
      ...(exposed && { agda: floor(SPOT.ladder.x - 23) }),
      kallfors: floor(SPOT.ladder.x + 46),
      kullberg: floor(SPOT.ladder.x - 4),
      pertti: floor(SPOT.ladder.x + 13),
      vivi: floor(SPOT.ladder.x + 29),
    },
  })
  story.music(after(story.flags))
  scene.setBase({ x: SPOT.ladder.x + 13, y: 122 })
  scene.cast("kling", SPOT.gangway, "stand", true)
  scene.hold("kling", "lamp")
  await lookDown(ctx, true)
  await story.narrate(
    "En ensam polis kommer över landgången med en cykellykta i handen. Han är illröd om näsan.",
  )
  await story.walk("kling", floor(SPOT.ladder.x + 66), "stand", true)
  await story.say(
    "kling",
    "Konstapel Kling från polisen i Liljeholmen. I telefon sa de att det var en olycka.",
    ["stern", "doubtful"],
  )
  scene.hold("kallfors", "book")
  await story.say(
    "kallfors",
    "En fruktansvärd olycka, konstapeln. Jag har skrivit ner alltihop, med klockslag.",
    ["sad", "smug"],
  )
  await give(scene, "kallfors", "book", "kling")
  await story.narrate(
    "Han räcker över loggboken, där raden är rak och utan en enda bläckplump. Kling ser så lättad ut att man kunde tro att han hade fått en varm filt.",
  )
  if (exposed) {
    await swim(ctx, SPOT.ladder.x - 23)
  } else {
    await story.narrate(
      elseMarieLocked(story.flags)
        ? "Agda är borta. Omklädningsrummet står öppet, och två personer har gått ut på isen, sida vid sida. Hon ljög för Kallfors, och i gengäld släppte han Else-Marie."
        : "Agda är borta. Hon gick ut på isen innan Kling hade kommit över landgången. Den som har en blå lampa väntar inte på polisen.",
      "everyone",
    )
  }
  scene.hold("kling", "pad")
  await story.say("kling", "Och badmästarn, då? Var det en olycka?", "doubtful")
  const self = await story.choose(["Berätta allt", "”Det var en olycka.”"])
  if (self === 0) {
    await story.say(
      "keeper",
      "Han gick med Tommy till stegen. Jag fick en krona för att hålla det mörkt.",
      "sad",
    )
    await story.say(
      "kling",
      "Då står badmästarns ord mot direktörens. Men jag skriver ner det i alla fall, och med bläck.",
      ["thoughtful", "warm"],
    )
    await story.narrate(
      "Kallfors ler. Men han släpper inte pennan med blicken förrän Kling har skrivit klart.",
      "kallfors",
    )
  } else {
    await story.say("keeper", "Det var en olycka.", "sad")
    await story.thought("Allt i sin ordning. Nu låter jag precis som han.")
  }
  const agda: Outcome = exposed
    ? {
        line: "Agda kom över. På den här sidan tänds aldrig hennes blå lampa mer.",
      }
    : elseMarieLocked(story.flags)
      ? {
          line: "Agda ljög för att få ut Else-Marie, och båda två kom över.",
          shot: "overTheIce",
        }
      : {
          line: "Agda har slutat komma till bastun.",
          shot: "emptyCrate",
        }
  const record: Outcome =
    self === 0
      ? {
          line: "I polisens papper står ordet mord en enda gång, skrivet med bläck. Det var du som sa det.",
          shot: "murderInInk",
        }
      : {
          line: "I polisens papper står det att det var en olycka. Du har skrivit under.",
          shot: "signed",
        }
  await aWeekPasses(ctx, [agda, record])
  await story.task("Tänd kaminen", SPOT.stove, { act: "light" })
  story.sound("ignite")
  scene.lightFire()
  await story.narrate(
    "Kaminen tar sig. Ingen kommer med någon bulle i dag. Men bageriet har skickat den som var beställd, och du måste tömma skåp 7.",
  )
  await story.closeup(
    bun(story.name),
    "Du lägger bullen i papperet från skåp 7, det med ditt namn i den där fina handstilen. Nu är det ingen annan som kallar dig vid namn.",
  )
  story.clock("19:00")
  story.sound("click", 0.4)
  await comeIn(ctx, "kallfors", floor(SPOT.bucket.x + 22))
  if (self === 0) {
    await story.say(
      "kallfors",
      "Jag har fått läsa polisens papper. Ni har gott minne, badmästarn.",
      "warm",
    )
    await story.narrate("Han säger det vänligt, och det är det värsta med det.")
  } else {
    await layCoin(scene, "kallfors")
    await story.narrate(
      "Han lägger en krona på bänken. ”För besväret”, säger han.",
    )
  }
  await story.say("kallfors", "Badmästarn, får jag kasta på?", "smug")
  const answer = await story.choose(["”Nej.”", "”Tre skopor, inte fler.”"])
  if (answer === 0) {
    await story.say("keeper", "Nej.", "stern")
    await story.wait(1200)
    await story.narrate(
      "Det har ingen sagt till honom förut. Det tar en stund innan han förstår att det var ett svar.",
      "kallfors",
    )
  } else {
    await story.say("keeper", "Tre skopor, inte fler.", "stern")
    await throwLadle(scene, 1)
    story.sound("steam")
    scene.puff(2)
    scene.hold("keeper", null)
    await story.narrate(
      "Han klarar två. Den tredje kastar du själv, långsamt, och hela tiden ser du honom i ögonen.",
      "kallfors",
    )
  }
  await goOut(ctx, "kallfors")
  story.sound("hiss")
  await story.narrate(
    "Träskorna klapprar i väg över däcket. Någonstans under pontonen väser Gunde. Han har inte glömt, och det har inte du heller.",
    "everyone",
  )
  return finish(ctx, result, [
    {
      line: "Kallfors är fortfarande ordförande i Hornstulls Badsällskap, och loggboken är i sin ordning.",
      shot: "inOrder",
    },
    agda,
    exposed
      ? {
          line: "Du sa sanningen till fel person. Efter det var det för få som litade på dig.",
        }
      : {
          line: story.flags.lost
            ? "Du hade rätt i allt, men du kunde inte visa det."
            : mistrusted(story.flags)
              ? "Du hade rätt till slut. Men du hade gissat så mycket att ingen trodde på dig."
              : "Du hade rätt i allt, men det saknades en röst.",
        },
    record,
    answer === 0
      ? {
          line: "Någon har sagt nej till direktören. Hela Söder pratar om det.",
        }
      : {
          line: "Tommys regel gäller fortfarande. Direktören har aldrig klarat den tredje skopan.",
        },
  ])
}
