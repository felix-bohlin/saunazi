import { introduced, remark } from "./namesake.ts"
import { bun } from "./art.ts"
import { FRIDAY } from "./chapters.ts"
import {
  accused,
  BENCH,
  ending,
  forced,
  elseMarieLocked,
  standing,
  VOICES,
  voices,
  type Wronged,
} from "./paths.ts"
import { CARDS, isGuess, LIES, NEEDED, provable, type Proof } from "./proofs.ts"
import { cuff, give, lookDown, menace, slip, thaw } from "./moments.ts"
import { SPOT } from "./scenery.ts"
import { aWeekPasses, finish, type Outcome } from "./shots.ts"
import {
  comeIn,
  after,
  floor,
  lower,
  openChapter,
  stage,
  upper,
  type Ctx,
} from "./stage.ts"
import { aWeekLater, onRecord, type Dawn } from "./thursday.ts"
import { accident, empty, swim, unheard } from "./unheard.ts"
import type { Feelings } from "./feelings.ts"
import type { Cast } from "./scene.ts"
import type { Refuting, Remark } from "./story.ts"

type Lie = {
  /** What the keeper holds against it. */
  card: Proof
  /** How it goes once he has been caught out. */
  caught: () => Promise<void>
  feeling: Feelings
  /** What helps the keeper see what is wrong with it. */
  hint: string
  mutters?: { text: string; who: Cast }
  text: string
}

/** What he says to what has nothing to do with it. The last one is kept to. */
const SCOFFS: [text: string, feeling: Feelings][] = [
  ["Och vad har det med saken att göra?", "smug"],
  ["Badmästarn blandar ihop allting.", "smug"],
  ["Är ni klar snart?", "angry"],
]

/** What is said of something that the keeper has only guessed at. */
const GUESSES: [asked: Remark, admits: Remark][] = [
  [
    {
      feeling: "smug",
      text: "Kan ni svära på det, badmästarn?",
      who: "kallfors",
    },
    { feeling: ["uneasy", "shy"], text: "Nej. Jag… gissade.", who: "keeper" },
  ],
  [
    { feeling: "smug", text: "Har ni gissat det också?", who: "kallfors" },
    { feeling: "shy", text: "Ja.", who: "keeper" },
  ],
]

/**
 * The director lies five times, and the keeper has five things from the night
 * that each break one of them, if they are more than guesses. Gives whether
 * enough of them were proved.
 */
const accuse = async ({ story }: Ctx) => {
  const { voice } = story.flags
  const lies: Lie[] = [
    {
      card: "lockers",
      caught: async () => {
        await story.say(
          "keeper",
          "Ni satt inte där, direktörn. Ni sa till Tommy att det gällde sällskapet och tog med honom ut. Efter det var herr Bullberg ensam vid skåpen.",
          "stern",
        )
        await story.say("kullberg", "Det är sant! Tyvärr!", ["scared", "shy"])
      },
      feeling: "stern",
      hint: "Vem mer var i omklädningsrummet när det var mörkt?",
      mutters: { text: "Va?", who: "kullberg" },
      text: "Under övningen satt jag i omklädningsrummet, från början till slut.",
    },
    {
      card: "ledger",
      caught: async () => {
        await story.say(
          "keeper",
          "Ni skrev det redan klockan 21:28, jag såg er. Klockan 21:45 var det kolmörkt här. Det hade ni ju betalat mig för.",
          ["stern", "angry"],
        )
        await story.say(
          "kallfors",
          "En ordentlig människa planerar i förväg.",
          "smug",
        )
        await story.say(
          "keeper",
          "Men ingen kan veta i förväg att allt har gått bra.",
          "stern",
        )
      },
      feeling: "smug",
      hint: "Hur kunde han se vad han skrev klockan 21:45?",
      text: "Klockan 21:45 skrev jag att övningen var genomförd och att allt var i ordning.",
    },
    {
      card: "clogs",
      caught: async () => {
        await story.say(
          "keeper",
          voice
            ? "Ni slängde era träskor i vaken i natt, direktörn. Men trä flyter, och Gunde har legat på den ena. Den är i storlek 46, och spåren till stegen kom från stora träskor."
            : "Era träskor står längst in i träskostället, med is under sulorna. De är i storlek 46, och det finns inget annat par här som är så stort. Spåren till stegen kom från stora träskor.",
          "angry",
        )
        await story.say(
          "kallfors",
          "Det finns många i Stockholm som har stora fötter.",
          "uneasy",
        )
        await story.say("pertti", "Inte här.", "cold")
      },
      feeling: "stern",
      hint: "Vad hade den som gick med Tommy på fötterna?",
      mutters: { text: "Hm.", who: "pertti" },
      text: "Jag satte inte min fot på däcket under övningen. Mina fötter tål inte kylan.",
    },
    {
      card: "poems",
      caught: async () => {
        await story.say(
          "keeper",
          "Tommy var ingen spion. Han skrev dikter, varje torsdag i hundrafyrtiotre veckor.",
          ["angry", "sad"],
        )
        await story.wait(800)
        await story.say("vivi", "Till mig.", "sad")
      },
      feeling: "cold",
      hint: "Vad var det egentligen Tommy skrev varje torsdag?",
      mutters: { text: "Spion?", who: "vivi" },
      text: "Herr Empsson var spion. Varje torsdag smög han omkring med hemliga papper, och alla förstår väl varför.",
    },
    {
      card: "fencing",
      caught: async () => {
        await story.say(
          "keeper",
          "Ni köpte ett tips av herr Bullberg, och pengarna räknade ni upp på tyska.",
          "stern",
        )
        await story.say(
          "kallfors",
          "En affärsman räknar på det språk som affären kräver.",
          "smug",
        )
        await story.say(
          "keeper",
          "Ni har ett långt, snett ärr på vänster kind. Det får man inte av att åka kälke. Det får man av att fäktas på ett tyskt universitet.",
          ["thoughtful", "doubtful", "stern"],
        )
        await story.say(
          "kullberg",
          "Precis som herrarna på legationen!",
          "surprised",
        )
        await story.say("kallfors", "Det var en väldigt… brant backe.", [
          "scared",
          "uneasy",
        ])
      },
      feeling: "stern",
      hint: "Vem får ett så rakt ärr av att åka kälke?",
      text: "Jag är en svensk affärsman. Ärret fick jag i en kälkolycka i Falun 1911.",
    },
  ]
  // Not in the order he lies in, or there would be nothing to work out.
  const cards = [3, 0, 4, 2, 1].map((at) => lies[at]!.card)
  const guesses = cards
    .filter((card) => isGuess(story.flags, card))
    .map((card) => CARDS[card])
  const score: boolean[] = []
  let wrong = 0
  let admitted = 0
  for (const [
    stakes,
    { card, caught, feeling, hint, mutters, text },
  ] of lies.entries()) {
    story.music("trial", Math.min(3, stakes))
    if (mutters) story.bubble(mutters.who, mutters.text)
    await story.say("kallfors", text, feeling)
    const right = CARDS[card]
    const lie: Refuting = {
      cards: cards.map((each) => CARDS[each]),
      guesses,
      hint,
      right,
      score,
    }
    for (;;) {
      const shown = await story.refute("Vad säger emot honom?", lie)
      if (shown === right) break
      lie.cards = lie.cards.filter((each) => each !== shown)
      const [scoff, how] = SCOFFS[Math.min(wrong, SCOFFS.length - 1)]!
      wrong++
      await story.say("kallfors", scoff, how)
      if (lie.stands) break
      await story.nudge(lie)
      await story.say("kallfors", text, "angry")
    }
    if (!lie.stands && guesses.includes(right)) {
      const [asked, admits] = GUESSES[Math.min(admitted++, GUESSES.length - 1)]!
      for (const { feeling: how, text: words, who } of [asked, admits])
        await story.say(who, words, how)
      lie.stands = true
    }
    cards.splice(cards.indexOf(card), 1)
    score.push(!lie.stands)
    if (lie.stands) {
      const left = lies.length - score.length
      if (score.filter(Boolean).length + left < NEEDED) return giveUp(story)
      await story.say("kallfors", "Då fortsätter vi.", "smug")
      continue
    }
    await story.cutIn("NU LJUGER DU!", "objection", "kallfors")
    await caught()
  }
  story.music("night")
  return true
}

/** Too many of the lies stand, and nobody listens any more. */
const giveUp = async (story: Ctx["story"]) => {
  story.music("night")
  story.happened("lostTheDawn")
  await story.say(
    "kallfors",
    "Är badmästarn färdig nu? Det var mycket prat och lite bevis.",
    ["tired", "smug"],
  )
  await story.narrate(
    "Bullberg tittar i golvet. Han vill gärna tro på dig, men ännu hellre vill han komma hem.",
    "kullberg",
  )
  return false
}

/** What the wrong one says to it, or someone for them. */
const DENIALS: Record<Wronged, Remark[]> = {
  agda: [
    {
      feeling: ["surprised", "sad"],
      text: "Jag går barfota, lilla vän. Det vet du ju.",
      who: "agda",
    },
  ],
  kullberg: [
    {
      feeling: ["surprised", "scared"],
      text: "Jag? Jag stod ju och rotade i skåpen! Det har du själv kommit på!",
      who: "kullberg",
    },
  ],
  pertti: [
    { feeling: "cold", text: "Nej.", who: "pertti" },
    {
      feeling: ["surprised", "cold"],
      text: "Pertti? Han lämnade aldrig bastun. Det vet du mycket väl.",
      who: "vivi",
    },
  ],
  vivi: [
    {
      feeling: ["surprised", "cold"],
      text: "Jag har trettiosex i skor. Vad skulle jag göra i de där båtarna?",
      who: "vivi",
    },
  ],
}

/** The keeper has settled on someone who did not do it, and says so. */
const accuseWrongly = async (ctx: Ctx, who: Wronged) => {
  const { story } = ctx
  await story.say(
    "keeper",
    {
      agda: "Nej, direktörn.‖ Det var Agda som gick med Tommy till stegen.",
      kullberg:
        "Nej, direktörn.‖ Det var Bullberg som gick med Tommy till stegen.",
      pertti: "Nej, direktörn.‖ Det var Pertti som gick med Tommy till stegen.",
      vivi: "Nej, direktörn.‖ Det var Vivi som gick med Tommy till stegen.",
    }[who],
    ["stern", "angry"],
  )
  story.sound("log", 0.6)
  await story.stillness(1400)
  for (const { feeling, text, who: speaker } of DENIALS[who])
    await story.say(speaker, text, feeling, "keeper")
  await story.narrate(
    "Det blir tyst. Du hör själv att det inte går ihop.",
    "everyone",
  )
  story.music("night")
  story.happened("lostTheDawn")
  await story.say(
    "kallfors",
    "Badmästarn har haft en lång natt och är trött. Då säger vi att det var en olycka.",
    ["warm", "smug"],
  )
  await unheard(ctx)
}

export const dawn = async (ctx: Ctx) => {
  const { scene, story } = ctx
  // Nobody gets here without knowing, but an older night may not say so.
  const wrongly = accused(story.flags)
  if (!wrongly) story.happened("namedKallfors", false)
  const stands = standing(story.flags)
  const clogs = story.flags.voice ? "swan" : "rack"
  await openChapter(ctx, "dawn", {
    clogs,
    people: {
      agda: upper(0),
      kallfors: lower(4),
      kullberg: lower(0),
      pertti: upper(2),
      vivi: upper(4),
    },
  })
  story.heat(1)
  await story.radio(
    "Det här är Radiotjänst. Klockan är sex. Liljeholmsbron är stängd. God morgon, Stockholm.",
    true,
  )
  await story.say(
    "kallfors",
    "Nå, badmästarn? Polisen är på väg över bron. Jag utgår från att ni vet vad ni ska säga.",
    ["smug", "smug", "cold"],
  )
  // He saw the thermos in the woodshed, and has kept it for now.
  if (!story.flags.elseMarieIn && !story.flags.exposed) {
    await story.say(
      "kallfors",
      "Och jag utgår från att ingen behöver fråga vems termos det är som står i vedboden.",
      "cold",
    )
    await story.say(
      "agda",
      "Den är min, direktörn. En gammal tant klarar sig inte utan sitt kaffe.",
      ["uneasy", "sly"],
    )
  }
  if (story.flags.elseMarieFree) {
    await story.say(
      "kallfors",
      "Jag ser att omklädningsrummet är tomt. Någon har låst upp, och det är bara en här som har fickor att gömma en nyckel i.",
      ["angry", "cold"],
    )
    if (!story.flags.exposed)
      await story.say(
        "agda",
        "Dörrar kan gå upp av sig själva när det är så här kallt, direktörn.",
        "sly",
      )
  }
  if (story.flags.exposed)
    await story.say(
      "kallfors",
      "Vi börjar med fru Wallin, tack vare badmästarn. Sedan tar vi olyckan.",
      "smug",
    )
  else if (!stands.agda) {
    await story.say("kallfors", "Fru Wallin har något att berätta.", "smug")
    await story.say("agda", "Det var en olycka. Jag såg det själv.", [
      "uneasy",
      "shy",
    ])
    scene.setPose("agda", "down")
    await story.narrate(
      "Hon tittar i golvet när hon säger det. Under handen har hon nyckeln till omklädningsrummet. Agdas ledtrådar har alltid stämt, men inte den här gången.",
    )
    scene.setPose("agda", "sit")
  }
  await story.narrate(
    "En badmästare ser allt men säger inget. Så har det varit i sex vintrar.",
    "everyone",
  )
  if (wrongly) return accuseWrongly(ctx, wrongly)
  await story.say(
    "keeper",
    "Nej, direktörn.‖ Det var ni som gick med Tommy till stegen.",
    ["stern", "angry"],
  )
  story.sound("log", 0.6)
  await story.stillness(1400)
  await story.say(
    "kallfors",
    "Jaså. Då får vi ta det från början, och ordentligt den här gången.",
    ["surprised", "smug"],
  )
  await story.thought(
    provable(story.flags) < LIES
      ? "Han kommer att ljuga hela vägen, och tre av lögnerna måste jag kunna motbevisa. Det jag bara har gissat hjälper mig inte."
      : "Han kommer att ljuga hela vägen, och tre av lögnerna måste jag kunna motbevisa.",
  )
  const won = await accuse(ctx)
  if (won) story.happened("wonTheDawn")
  await story.wait(700)
  await story.say(
    "kallfors",
    "Ni tog emot pengar, badmästarn, en hel krona. Vi är neutrala allihop, både ni och jag och hela Sverige. Här är det ingen som har rena händer.",
    ["smug", "warm", "cold"],
  )
  const answer = await story.choose([
    "”Att vara neutral är också ett val.”",
    "”Ni har rätt. Jag tog emot er krona.”",
  ])
  if (answer === 0) {
    await story.say(
      "keeper",
      "Att vara neutral är också ett val, direktörn. Jag har varit det tillräckligt länge.",
      "stern",
    )
  } else {
    await story.say(
      "keeper",
      "Ni har rätt. Jag tog emot er krona och lät det vara mörkt, och när han ropade på mig kom jag inte.",
      "sad",
    )
    if (story.flags.krona === 1)
      await story.say("keeper", "Kronan ligger på botten av vaken nu.", "stern")
    await story.say("kallfors", "Bra. Då är vi överens.", "smug")
    await story.say("keeper", "Nej. Då är vi båda skyldiga.", "angry")
  }
  await story.say(
    "kallfors",
    story.flags.exposed
      ? "Och ni andra då? Här har vi en finsk spion, en sångerska som hjälper honom och en man som säljer tips. Ni såg hur det gick för fru Wallin. Vem vill berätta något för badmästarn nu?"
      : "Och ni andra då? Här har vi en finsk spion, en sångerska som hjälper honom, en man som säljer tips och en tant som har en ny ålder åt var och en som frågar. Vem av er vill prata med polisen?",
    ["scared", "angry"],
  )
  await story.wait(1000)
  // Nobody can stand behind a keeper who has shown them nothing.
  if (story.flags.lost) {
    await unheard(ctx)
    return
  }
  const speakers = standing(story.flags)
  const held = forced(story.flags)
  if (speakers.pertti)
    await story.say("pertti", "Jag.", "stern", held ? "keeper" : "kallfors")
  if (held) {
    await story.narrate(
      "Han tittar på dig när han säger det, inte på Kallfors.",
    )
    await story.say("vivi", "Jag med. Det var ju det vi kom överens om.", [
      "tired",
      "cold",
    ])
    await story.say(
      "kallfors",
      "Kom överens? Jaså, badmästarn håller också reda på vad folk har för sig. Då har ni lärt er något av mig.",
      ["surprised", "smug"],
    )
  } else if (speakers.vivi)
    await story.say("vivi", "Jag med. För Tommys skull.", ["stern", "warm"])
  if (speakers.kullberg)
    await story.say(
      "kullberg",
      "Jag har ändå inget kvar att sälja. Jag med.",
      ["tired", "warm"],
      "keeper",
    )
  else
    await story.narrate(
      "Bullberg säger ingenting. Han drar handduken tätare om sig.",
      "kullberg",
    )
  if (voices(story.flags) < VOICES) {
    await unheard(ctx)
    return
  }
  const bench = BENCH.filter((id) => speakers[id])
  if (speakers.agda)
    await story.say("agda", "Kasta på, lilla vän.", "warm", "keeper")
  else {
    await scene.perform("agda", [
      { s: 0.2 },
      { arc: 1, s: 0.3, to: { x: upper(0).x + 4 } },
      { s: 0.15 },
      { arc: 1, s: 0.3, to: { x: upper(0).x + 7 } },
    ])
    await story.narrate(
      "Agda säger ingenting. Men hon flyttar sig lite, så att du kommer åt hinken.",
      "agda",
    )
    await story.say("vivi", "Kasta på.", "warm")
  }
  await story.narrate(
    "Du tar ner Tommys skopa från kroken. Den har hängt orörd hela natten.",
    "everyone",
  )
  /** It takes one more ladle each time, and he is worse at hiding it. */
  const LINES: Omit<Remark, "who">[] = [
    {
      feeling: ["uneasy", "stern"],
      text: "Varmt det är. Men det gör ingenting. Ordning det måste vara.",
    },
    {
      feeling: ["tired", "angry"],
      text: "Ni förstår inte, badmästarn. Allt jag har ordnat! Alles ist in Ordnung!",
    },
    {
      feeling: ["scared", "scared", "angry"],
      text: "Två skopor! Zwei! Das ist die Regel! Wer hat die dritte Skopa geworfen?",
    },
    {
      feeling: ["angry", "angry", "surprised", "scared"],
      text: "Ein Buchhalter! Ein Dichter! Hundertdreiundvierzig Donnerstage! Wie sollte ich das wissen?!",
    },
  ]
  for (const [index, { feeling, text }] of LINES.entries()) {
    await story.choose(["”Får jag kasta på?”"])
    if (index === 0) await story.cutIn("KASTA PÅ!")
    scene.turn("left", ...bench)
    for (const who of bench) story.bubble(who, "Kasta på!", 1600)
    story.music("finale", index)
    await story.throwWater(index > 1 ? "megaSteam" : "steam")
    story.heat(index + 2)
    await story.say("kallfors", text, feeling)
  }
  await story.choose(["”Får jag kasta på?”"])
  for (const who of bench) story.bubble(who, "KASTA PÅ!", 1600)
  await story.throwWater("megaSteam")
  const agdaLeft = elseMarieLocked(story.flags) && !story.flags.exposed
  if (agdaLeft) scene.remove("agda")
  await story.outburst("kallfors", "TRE SKOPOR IST KEINE BASTU!", "crack")
  await story.say(
    "kallfors",
    "Tre skopor ist keine Bastu, ihr Schwächlinge!",
    "angry",
  )
  await scene.walk("kallfors", floor(lower(4).x), "stand", false)
  await story.unveil("kallfors")
  await story.say("kallfors", "Ich bin‖ Oberst von Kaltfuß!", "angry")
  await story.wait(900)
  await story.say("pertti", "~Kaltfuß.", "cold")
  const mine = introduced("kaltfuss", story.name)
  if (mine) await story.thought(mine)
  story.veil()
  story.heat(null)
  story.music("none")
  story.sound("achtung")
  scene.swanTo(SPOT.ladder.x + 22, "left")
  void story.walk("kallfors", floor(SPOT.saunaDoor.x + 30))
  await story.task("Följ efter honom ut", SPOT.saunaDoor, { pose: "stand" })
  scene.setBase({ x: SPOT.ladder.x, y: 122 })
  await story.walk("kallfors", floor(SPOT.ladder.x - 6))
  const rears = menace(scene)
  story.sound("hiss")
  await story.caption("[Gunde väser]", { x: SPOT.ladder.x, y: 150 }, 1400)
  await rears
  await story.narrate(
    "Gunde har väntat hela natten på en man i träskor. Nu står han där, och han har inte ens skor på sig.",
  )
  // On a phone held sideways, the line would cover most of it.
  story.closeLine()
  await slip(scene, floor(SPOT.ladder.x + 4))
  scene.letLightIn(0.55)
  await story.narrate(
    "Gunde hugger till. Kallfors halkar och sätter sig på sin egen blöta handduk, och på tre sekunder har den frusit fast i däcket.",
  )
  story.sound("ice", 0.6)
  await story.say(
    "kallfors",
    "Ich… jag… jag sitter fast.",
    ["surprised", "scared", "shy"],
    "keeper",
  )
  const herald = speakers.agda ? "agda" : held ? "kullberg" : "vivi"
  void story.walk(herald, floor(SPOT.ladder.x - 15), "stand", false)
  await story.walk("keeper", floor(SPOT.ladder.x - 32), "stand", false)
  await story.say(
    herald,
    "Nu har ni verkligen fått kalla fötter, direktörn.",
    "sly",
  )
  if (agdaLeft) {
    story.music("ice")
    await story.narrate(
      "Agda sitter inte kvar på laven, och omklädningsrummet står öppet. Två personer har gått ut på isen, sida vid sida.",
      "everyone",
    )
  }
}

export const epilogue = async (ctx: Ctx) => {
  const { scene, story } = ctx
  const result = ending(story.flags)
  if (result === "accident" || result === "swallow")
    return accident(ctx, result)
  const agdaHere = standing(story.flags).agda
  const exposed = !!story.flags.exposed
  story.mode("play")
  stage(ctx, {
    clock: "06:30",
    clogs: story.flags.voice ? "swan" : "rack",
    date: FRIDAY,
    drowned: true,
    keeper: floor(SPOT.ladder.x - 32),
    people: {
      ...((agdaHere || exposed) && { agda: floor(SPOT.ladder.x - 15) }),
      kallfors: { x: SPOT.ladder.x + 4, y: SPOT.deck.y },
      kullberg: floor(SPOT.ladder.x + 24),
      pertti: floor(SPOT.ladder.x + 41),
      vivi: floor(SPOT.ladder.x + 57),
    },
  })
  story.music(after(story.flags))
  scene.setPose("kallfors", "sit")
  for (const id of ["kullberg", "pertti", "vivi"] as const)
    scene.setPose(id, "stand", true)
  scene.setFrost(SPOT.ladder.x + 4)
  scene.swanTo(SPOT.ladder.x + 22, "left")
  scene.setBase({ x: SPOT.ladder.x + 22, y: 122 })
  scene.cast("kling", SPOT.gangway, "stand", true)
  scene.hold("kling", "lamp")
  await lookDown(ctx, true)
  await story.narrate(
    "En ensam polis kommer över landgången med en cykellykta i handen. Han är illröd om näsan.",
  )
  await story.walk("kling", floor(SPOT.ladder.x + 75), "stand", true)
  await story.say(
    "kling",
    "Konstapel Kling från polisen i Liljeholmen. I telefon sa de att det var en olycka, och det hoppas jag verkligen. Vem är det som sitter fastfrusen där?",
    ["stern", "uneasy", "surprised"],
  )
  const shared = introduced("kling", story.name)
  if (shared) await story.thought(shared)
  const reply = await story.choose([
    "”Vår ordförande.”",
    "”Fråga honom själv.”",
  ])
  if (reply === 0) await story.say("keeper", "Vår ordförande.", "smug")
  await story.say(
    "kallfors",
    "Direktör Sten Kallfors! Jag kräver att få tala med legationen!",
    "angry",
    "kling",
  )
  scene.hiss()
  await story.wait(600)
  await story.say("kling", "Det där låter inte som en olycka.", "doubtful")
  if (exposed) await swim(ctx, SPOT.ladder.x - 15)
  await story.thought("Nu är det jag som bestämmer vad polisen får veta.")
  const pick = await story.choose([
    "Överlämna Kallfors till konstapel Kling",
    ...(agdaHere ? ["Överlämna Kallfors till Agdas vänner"] : []),
    "Överlämna Kallfors till Vivis vänner",
  ])
  const fate = pick === 1 && !agdaHere ? 2 : pick
  if (fate === 0) {
    await story.say(
      "keeper",
      "Det var han som gick med Tommy till stegen, konstapeln. Han har erkänt på två språk.",
      "stern",
    )
    story.closeLine()
    // Room for one on each side of him.
    void story.walk("kullberg", floor(SPOT.ladder.x + 74), "stand", true)
    if (scene.has("agda"))
      void story.walk("agda", floor(SPOT.ladder.x - 34), "stand", false)
    await cuff(scene)
    const loose = thaw(scene)
    await story.narrate(
      "Kling sätter handbojor på Kallfors, men han sitter fortfarande fast. Det krävs en hink varmt vatten och en god stund innan han kommer loss.",
    )
    await loose
    scene.hold("kling", "pad")
    await story.say(
      "kling",
      "Legationen får väl hem honom på måndag. Men i mina papper står hans namn, och bredvid det skriver jag ”mord”.",
      ["tired", "stern"],
    )
  }
  if (fate === 1) {
    await story.say(
      "agda",
      "Vi har en båt som ändå ska över i kväll, konstapeln. Han kan få åka med.",
      ["warm", "sly"],
    )
    await story.say(
      "kling",
      "Det där hörde jag inte. Jag har väl frusit om öronen.",
      "sly",
    )
    scene.dress("kallfors", "blanket")
    await story.narrate(
      "Kallfors får en filt om axlarna så länge. Båten går inte förrän det blir mörkt, men han sitter ju ändå fast.",
      "kallfors",
    )
  }
  if (fate === 2) {
    await story.say(
      "vivi",
      "Jag känner några herrar som gärna vill prata med en tysk överste. Det kan nog ta ett tag.",
      ["sly", "cold"],
    )
    await story.narrate(
      "En svart bil väntar redan vid Hornstull. Den åker till Östermalm så fort Kallfors har tinat loss.",
      "everyone",
    )
    await story.say(
      "kling",
      "Vilken bil? Jag ser så dåligt med den här cykellyktan.",
      "sly",
    )
  }
  if (!exposed) scene.hold("kling", "pad")
  if (!exposed)
    await story.say(
      "kling",
      agdaHere
        ? "Och damen där borta, såg hon något?"
        : "Det ligger en stickning på laven. Var det inte en dam till här?",
      "thoughtful",
    )
  const agda = exposed
    ? 1
    : await story.choose([
        "Säg ingenting om Agda",
        "Berätta om Agda och båtarna",
      ])
  if (exposed) {
    await story.narrate(
      "Kling har fortfarande handduken över armen. Han frågar ingenting mer om Agda.",
      "kling",
    )
  } else if (!agdaHere) {
    if (agda === 0) scene.hold("keeper", "scarf")
    await story.say(
      "keeper",
      agda === 0
        ? "Nej, konstapeln. Det är min. Jag har börjat sticka."
        : "Hon hjälpte människor över fjärden, konstapeln. Nu har hon gått.",
      agda === 0 ? ["uneasy", "warm"] : "stern",
    )
    await story.narrate(
      agda === 0
        ? "Kling tittar på halsduken, som är fyra meter lång. ”Vad duktig du är”, säger han."
        : "Kling tittar ut över isen. Där syns inte en människa. ”Har hon gått över där?” säger han.",
    )
  } else if (agda === 0) {
    await story.say(
      "agda",
      "Jag är sjuttiotvå år, konstapeln. Jag ser ingenting när det är mörkt.",
      ["warm", "sly"],
    )
    scene.hold("agda", "knitting")
    await story.narrate(
      "Kling nickar och skriver ”72 år, såg ingenting” i sitt block. Agda fortsätter att sticka.",
      "kling",
    )
    await story.thought(
      "Åttioett, sextioåtta och nu sjuttiotvå. Jag har låtit bli att säga saker förut, men den här gången vet jag varför.",
    )
  } else {
    await story.say(
      "keeper",
      "Hon hjälper människor över fjärden, konstapeln. I natt var det elva stycken.",
      "uneasy",
    )
    await story.narrate("Kling skriver länge. Agda tittar på dig.", "kling")
    await story.say(
      "agda",
      "Du gjorde nog rätt, lilla vän. Men bra blev det inte.",
      ["warm", "sad"],
    )
    await story.narrate(
      "Agda vänder sig om och tittar ut över isen. Hon säger inget mer.",
      "agda",
    )
  }
  scene.hold("kling", "pad")
  await story.say(
    "kling",
    "Och badmästarn själv? Var höll ni hus under övningen?",
    ["thoughtful", "doubtful"],
  )
  const self = await story.choose(["Berätta om kronan", "Säg ingenting"])
  if (self === 0) {
    await story.say(
      "keeper",
      "Jag fick en krona för att hålla det mörkt. Och när någon ropade mitt namn kom jag inte.",
      "sad",
    )
    await story.say("kling", "En krona.", "sad")
    await story.narrate(
      "Han skriver ner det noga. Nu står det i polisens papper, och där står du också.",
    )
    await story.say(
      "kling",
      "Det är inte olagligt att släcka en lampa, badmästarn. Men det är bra att ni berättar.",
      ["sad", "warm"],
    )
  } else {
    await story.narrate(
      "Du säger ingenting, och ingen frågar igen. Det är aldrig någon som frågar badmästarn om något. Det har du alltid tyckt var skönt, fram till i natt.",
    )
  }
  if (result === "empty") {
    await story.say("vivi", "Nu är vi kvitt, badmästarn.", "cold")
    await story.say("pertti", "Kvitt.", "cold", "keeper")
    void story.walk("pertti", SPOT.gangway)
    await story.walk("vivi", SPOT.gangway)
    scene.remove("pertti")
    scene.remove("vivi")
    await story.narrate(
      "De går i land utan att vända sig om. Du kan fortfarande koden utantill, men du har ingen att prata med.",
      "everyone",
    )
  }
  const kept = agdaHere && agda === 0
  const fates: Outcome[] = [
    {
      line: "På måndagen satt Kallfors på ett tåg söderut. Men hans namn finns kvar hos polisen.",
      shot: "train",
    },
    {
      line: "Kallfors lämnade pontonen i en roddbåt. Ingen i Stockholm såg honom igen.",
      shot: "boat",
    },
    {
      line: "Kallfors pratade länge på Östermalm, på ett språk som han inte trodde att han kunde.",
      shot: "salon",
    },
  ]
  const taken = fates[fate] ?? fates[0]!
  const decided: Dawn = {
    agda: kept ? "kept" : agdaHere ? "named" : "gone",
    confessed: self === 0,
    taker: (["police", "agda", "vivi"] as const)[fate] ?? "police",
  }
  const all: (Outcome | false)[] = [
    taken,
    kept
      ? {
          line: "Ibland tänds Agdas blå lampa fortfarande. Då tittar du åt ett annat håll.",
          shot: "blueLamp",
        }
      : !agdaHere
        ? {
            line: "Agda och Else-Marie kom över, men Agda kom aldrig tillbaka. Du lämnade ut den ena och förlorade båda.",
            shot: "overTheIce",
          }
        : {
            line: "Det går inga båtar längre. Agda stickar fortfarande, men halsduken blir aldrig klar.",
          },
    !standing(story.flags).kullberg && {
      line: "Bullberg ställde aldrig upp för dig. När det gällde ville han hellre komma hem.",
      shot: "silentKullberg",
    },
    onRecord(self === 0),
    kept
      ? { line: "Agda kom med bullen och sa ditt namn.", shot: "bunFromAgda" }
      : {
          line: "Pertti kom med bullen. Han sa bara ett ord, och det var ditt namn.",
          shot: "bunFromPertti",
        },
  ]
  const outcomes = all.filter((each) => each !== false)
  await aWeekPasses(
    ctx,
    // That ending has lines of its own, and shares only these scenes.
    result === "empty" ? [taken, onRecord(self === 0)] : outcomes,
  )
  await story.task("Tänd kaminen", SPOT.stove, { act: "light" })
  story.sound("ignite")
  scene.lightFire()
  await story.narrate(
    "Kaminen tar sig, som den alltid gör. Allt annat är annorlunda.",
  )
  if (result === "empty") return empty(ctx, taken, decided)
  await aWeekLater(ctx, decided)
  story.clock("19:00")
  const who = kept ? "agda" : "pertti"
  await comeIn(ctx, who, floor(SPOT.bucket.x + 18), "bun")
  await story.closeup(
    bun(story.name),
    "En kanelbulle i papper från bageriet, med ditt namn i den där fina handstilen. Papperet låg kvar i skåp 7.",
  )
  await give(scene, who, "bun")
  if (kept) {
    await story.say(
      "agda",
      "Han beställde alltid en vecka i förväg. Bageriet visste inte vad som hade hänt. Och cykeln står kvar i hans sängkammare. Alla frågar vad den kostade, men ingen vill ha den.",
      ["thoughtful", "sad"],
    )
    await story.wait(900)
    await story.say("agda", "God afton,‖ {name}.", ["warm", "happy"])
    const noted = remark("agdaSaysIt", story.name)
    if (noted) await story.narrate(noted)
  } else {
    await story.narrate(
      "Pertti lägger bullen i din hand och tittar länge på den.",
      "pertti",
    )
    await story.wait(900)
    await story.say("pertti", "~{name}.", "warm")
    const noted = remark("perttiSaysIt", story.name)
    if (noted) await story.narrate(noted)
  }
  await story.wait(1200)
  scene.hold("keeper", null)
  await story.say(who, "Får jag kasta på?", "warm")
  await story.choose(["”Tre skopor, inte fler.”"])
  await story.say("keeper", "Tre skopor, inte fler.", "sad")
  await story.throwWater()
  await story.wait(1400)
  return finish(ctx, result, outcomes)
}
