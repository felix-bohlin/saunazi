import { bun } from "./art.ts"
import { forced, kariLocked, voices, type Ending } from "./paths.ts"
import { SPOT } from "./scene.ts"
import { floor, stage, type Ctx } from "./stage.ts"

const HEARD = [
  "Ingen svarar. Kaminen knäpper.",
  "En röst. Den låter mycket ensam.",
  "Två röster. Det hörs hur få de är.",
]

export const unheard = async ({ scene, story }: Ctx) => {
  if (forced(story.flags))
    await story.narrate(
      "Vivi och Pertti gör vad de har lovat. Det hörs att det är ett löfte.",
    )
  else if (story.flags.exposed)
    await story.narrate(
      "Pertti tittar på stenarna. Vivi tittar på dörren. De har sett vad du gör med hemligheter.",
    )
  await story.choose(["”Får jag kasta på?”"])
  await story.say("keeper", "Får jag kasta på?")
  await story.narrate(HEARD[voices(story.flags)] ?? "")
  await story.say(
    "kallfors",
    "Man frågar, och man rättar sig efter svaret. Tre skopor kräver väl åtminstone tre röster?",
  )
  const way = await story.choose(["Kasta på ändå.", "Häng tillbaka skopan."])
  if (way === 0) {
    scene.cast("keeper", SPOT.stove, "work", true)
    story.sound("megaSteam")
    await story.wait(700)
    scene.cast("keeper", SPOT.bucket)
    story.heat(3)
    await story.say("kallfors", "Genug!")
    await story.wait(1200)
    await story.say("kallfors", "Nog, menar jag.")
    await story.narrate(
      "Ett enda ord. Alla hörde det. Ingen säger att de hörde det.",
    )
  } else
    await story.narrate(
      "Den hänger rakt. Allt är i ordning. Det är det värsta.",
    )
  story.heat(null)
  await story.thought(
    "Jag hade rätt i allt. Det spelar ingen roll, när ingen vill ha rätt tillsammans med mig.",
  )
}

/** Agda, once named, leaves the way she always has. */
export const swim = async ({ scene, story }: Ctx) => {
  await story.say(
    "kallfors",
    "Och en människosmugglare. Fru Wallin där borta. Badmästaren kan intyga det.",
  )
  await story.say(
    "agda",
    "Jag brukar ta mitt morgondopp vid den här tiden, konstapeln.",
  )
  await story.say("olsson", "Nu? Det är arton grader kallt.")
  await story.say("agda", "Armbågen först, lilla vän. Kom ihåg det.")
  story.sound("splash")
  scene.cast("agda", SPOT.agdaSwim, "swim")
  await story.wait(1400)
  scene.remove("agda")
  await story.narrate(
    "Olsson väntar vid stegen med en handduk. Han väntar i en kvart. Kallfors räknar sekunderna, tills han slutar räkna.",
  )
  if (kariLocked(story.flags))
    await story.narrate(
      "Medan alla tittar på vaken står Vivi vid nyckeltavlan. Sedan är omklädningsrummet tomt.",
    )
  story.dark("city")
  await story.wait(600)
  scene.flashBlue(SPOT.ladder.x + 54, 156, 2800)
  await story.narrate(
    "På andra sidan fjärden blinkar något blått. Två gånger. Hon är sjuttiotvå år, och hon har simmat varje dag i sitt liv.",
  )
  story.dark("none")
}

/** The Thursday after a night won by threats. */
export const empty = async (
  { scene, story }: Ctx,
  fate: string,
  kept: boolean,
) => {
  await story.narrate(
    "Klockan blir sex. Klockan blir sju. Lavarna är varma, och ingen kommer.",
  )
  story.clock("19:00")
  await story.closeup(
    bun(story.name),
    "En kanelbulle i bryggeripapper, ur skåp 7. Andreas beställde den i förväg. Han bad aldrig om något för den.",
  )
  if (kept)
    await story.narrate(
      "På dörren hänger en halsduk. Agda har inte kommit in. Det står ett ord i den, i rät och avig: TACK. Eller TAKT. Du är inte säker.",
    )
  await story.choose(["”Får jag kasta på?”"])
  await story.say("keeper", "Får jag kasta på?")
  await story.wait(1500)
  for (const throwIt of "..-") {
    story.sound("schhh", throwIt === "-" ? 1 : 0.4)
    await story.wait(throwIt === "-" ? 700 : 320)
  }
  await story.narrate(
    "Din hand gör det av sig själv. Kort, kort, långt. Är vi ensamma?",
  )
  const answer = await story.choose([
    "Långt, kort, långt, långt.",
    "Häng tillbaka skopan.",
  ])
  if (answer === 0) {
    scene.cast("keeper", SPOT.stove, "work", true)
    for (const throwIt of "-.--") {
      story.sound("schhh", throwIt === "-" ? 1 : 0.4)
      await story.wait(throwIt === "-" ? 700 : 320)
    }
    scene.cast("keeper", SPOT.bucket)
    await story.wait(900)
    await story.narrate("Ja.")
  } else
    await story.narrate(
      "Den hänger rakt. Allt är i ordning. Direktören skulle ha varit nöjd.",
    )
  return story.end("empty", [
    fate,
    "Vivi och Pertti vittnade, som de hade lovat. De har inte varit här sedan dess.",
    story.flags.exposed
      ? "Agda kom över fjärden. Hennes blå lampa tänds aldrig mer på den här sidan."
      : kept
        ? "Agda hänger saker på dörren ibland. Hon stannar aldrig."
        : "Agda har slutat bada på torsdagar.",
    "Du hade rätt om Kallfors. Du vann på hans vis.",
  ])
}

export const accident = async (
  ctx: Ctx,
  result: Extract<Ending, "accident" | "swallow">,
) => {
  const { scene, story } = ctx
  const exposed = result === "swallow"
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("6:30")
  stage(
    ctx,
    {
      ...(exposed && { agda: floor(SPOT.ladder.x - 8) }),
      kallfors: floor(SPOT.ladder.x + 48),
      kullberg: floor(SPOT.ladder.x + 10),
      pertti: floor(SPOT.ladder.x + 22),
      vivi: floor(SPOT.ladder.x + 34),
    },
    floor(SPOT.ladder.x - 24),
    false,
  )
  scene.focus({ x: SPOT.ladder.x + 26, y: 122 })
  scene.cast("olsson", SPOT.gangway, "stand", true)
  await story.narrate(
    "Över landgången kommer en ensam polis med en cykellykta och en mycket röd näsa.",
  )
  await story.walk("olsson", floor(SPOT.ladder.x + 68), "stand", true)
  await story.say(
    "olsson",
    "Konstapel Olsson, Söders polis. Det var en olycka, sa de i telefon.",
  )
  await story.say(
    "kallfors",
    "En fruktansvärd olycka, konstapeln. Jag har skrivit ner allt. Med tider.",
  )
  await story.narrate(
    "Han räcker över liggaren. Rak rad, ingen bläckplump. Olsson ser ut som en man som har fått en varm filt.",
  )
  if (exposed) {
    await swim(ctx)
  } else {
    await story.narrate(
      "Agda är inte här. Omklädningsrummet står öppet, och två rader spår leder ut på isen, sida vid sida. Kallfors håller sin del av avtalet. Hon höll sin.",
    )
  }
  await story.say("olsson", "Och badmästarn? Var det en olycka?")
  const self = await story.choose(["Berätta allt", "”Det var en olycka.”"])
  if (self === 0) {
    await story.say(
      "keeper",
      "Han gick med Andreas till stegen. Jag höll lampan släckt åt honom. För en krona.",
    )
    await story.say(
      "olsson",
      "Det är badmästarns ord mot en direktörs. Jag skriver ner det ändå. Med bläck.",
    )
    await story.narrate(
      "Kallfors ler. Men han tittar på pennan hela tiden, tills den slutar röra sig.",
    )
  } else {
    await story.say("keeper", "Det var en olycka.")
    await story.narrate("Det låter som ordning. Det låter precis som han.")
  }
  story.dark("black")
  await story.title(
    ["Torsdag 2 december 1943", "16:00"],
    "Tryck för att fortsätta",
    "chapter",
  )
  stage(ctx, {}, SPOT.woodshed, false)
  scene.lightFire(false)
  story.date("Tors 2 dec 1943")
  story.clock("16:00")
  await story.task("Tänd kaminen", SPOT.stove)
  story.sound("ignite")
  scene.lightFire()
  await story.narrate(
    "Kaminen tar sig. Ingen kommer med en bulle. Men skåp 7 måste tömmas.",
  )
  await story.closeup(
    bun(story.name),
    "En kanelbulle i bryggeripapper, beställd i förväg. Ditt namn, i prydlig handstil. Det är det enda som säger det nu.",
  )
  story.sound("click", 0.4)
  scene.cast("kallfors", SPOT.saunaDoor, "stand", true)
  await story.walk("kallfors", floor(SPOT.bucket.x + 22), "stand", true)
  await story.say("kallfors", "Badmästare. Får jag kasta på?")
  const answer = await story.choose(["”Nej.”", "”Tre skopor, inte fler.”"])
  if (answer === 0) {
    await story.say("keeper", "Nej.")
    await story.wait(1200)
    await story.narrate(
      "Ingen har sagt det till honom förut. Han hinner räkna till tre innan han förstår att det var ett svar.",
    )
  } else {
    await story.say("keeper", "Tre skopor, inte fler.")
    story.sound("steam")
    await story.narrate(
      "Han klarar två. Den tredje kastar du själv, långsamt, och du tittar på honom hela tiden.",
    )
  }
  await story.walk("kallfors", SPOT.saunaDoor)
  scene.remove("kallfors")
  story.sound("honk")
  await story.narrate(
    "Träskorna klapprar bort över däcket. Någonstans under pontonen väser Gustav. Han har inte glömt. Inte du heller.",
  )
  return story.end(result, [
    "Kallfors är fortfarande ordförande i Hornstulls Badsällskap. Liggaren är i ordning.",
    exposed
      ? "Agda kom över. Hennes blå lampa tänds aldrig mer på den här sidan."
      : "Agda ljög för att få ut Kari. De kom över, båda två.",
    exposed
      ? "Du sa sanningen till fel man. Efter det ville ingen annan dela sin med dig."
      : "Du hade rätt om allt. Det fattades en röst.",
    self === 0
      ? "Ordet mord står en enda gång i polisens bok, med bläck. Det är du som har sagt det."
      : "I polisens bok står det: olycka. Du har skrivit under.",
    answer === 0
      ? "Någon har sagt nej till direktören. Det pratas om det på hela Söder."
      : "Andreas regel gäller fortfarande. Direktören har aldrig klarat den tredje skopan.",
  ])
}
