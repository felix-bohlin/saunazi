import { bun } from "./art.ts"
import {
  ending,
  forced,
  kariLocked,
  standing,
  VOICES,
  voices,
} from "./paths.ts"
import { SPOT } from "./scene.ts"
import { floor, lower, stage, upper, type Ctx } from "./stage.ts"
import { accident, empty, swim, unheard } from "./unheard.ts"

const BENCH = ["agda", "kullberg", "pertti", "vivi"] as const

export const dawn = async (ctx: Ctx) => {
  const { scene, story } = ctx
  const stands = standing(story.flags)
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("6:00")
  story.dark("black")
  await story.chapterCard("Gryning", "Kasta på", "06:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(0),
    pertti: upper(2),
    vivi: upper(4),
  })
  story.observe = {}
  story.heat(1)
  await story.radio(
    "Radiotjänst. Klockan är sex. Liljeholmsbron är stängd. God morgon, Stockholm.",
  )
  await story.say(
    "kallfors",
    "Nå, badmästare. Polisen är på väg över bron. Ni har väl ordnat ert besked?",
  )
  if (story.flags.kariFree) {
    await story.say(
      "kallfors",
      "Omklädningsrummet är tomt, ser jag. Någon har låst upp. Det finns bara en här med fickor.",
    )
    if (!story.flags.exposed)
      await story.say("agda", "Dörrar slår upp i kylan, direktörn.")
  }
  if (story.flags.exposed)
    await story.say(
      "kallfors",
      "Fru Wallin tar vi först. Tack vare badmästaren. Sedan olyckan.",
    )
  else if (!stands.agda) {
    await story.say("kallfors", "Fru Wallin har något att säga.")
    await story.say("agda", "Det var en olycka. Jag såg det.")
    await story.narrate(
      "Hon säger det till golvet. Under hennes hand på laven ligger nyckeln till omklädningsrummet. Agdas ledtrådar har alltid varit sanna. Det här är ingen ledtråd.",
    )
  }
  await story.say(
    "keeper",
    "Nej, direktörn. Det var ni som gick med Andreas till stegen.",
  )
  await story.narrate("Ingen andas. Kaminen knäpper.")
  await story.say("kallfors", "Jaså. Då får vi ta det från början. Ordentligt.")
  await story.testimony(
    "Direktörens besked",
    [
      {
        text: "Under övningen satt jag i omklädningsrummet och förde liggaren.",
        who: "kallfors",
      },
      {
        text: "Klockan 21:45 skrev jag: Övning genomförd. Allt i ordning.",
        who: "kallfors",
      },
      {
        text: "Jag har inte satt min fot på däcket i natt. Mina fötter tål inte kylan.",
        who: "kallfors",
      },
      {
        text: "Herr Empsson var en spion. Han sa aldrig var han bodde. Det förstod väl alla.",
        who: "kallfors",
      },
      {
        text: "Jag är en svensk affärsman. Ärret är från en kälkolycka, i Falun, 1911.",
        who: "kallfors",
      },
    ],
    [
      {
        at: 0,
        evidence: ["notInRoom", "roomEmpty", "viviHeard"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Omklädningsrummet var tomt under hela övningen. Herr Kullberg var där och gick igenom skåpen.",
          )
          await story.say("kullberg", "Det är sant! Tyvärr!")
        },
      },
      {
        at: 1,
        evidence: ["ledgerEarly", "ledgerTime"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Ni skrev raden klockan 21:28. Jag såg det. Och klockan 21:45 var det kolmörkt, för ni hade betalt mig för att hålla det så.",
          )
          await story.say("kallfors", "En ordningsman planerar.")
          await story.say(
            "keeper",
            "En ordningsman skriver inte i förväg att allt gick bra.",
          )
        },
      },
      {
        at: 2,
        evidence: ["clogs46", "floatingClog", "frozenClogs"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            story.flags.voice
              ? "Ni kastade era träskor i vaken i natt. Men trä flyter, direktörn, och Gustav har legat på den ena sedan dess. Storlek 46. Samma som spåren till stegen."
              : "Era träskor står längst in i stället, med is i sulorna. Storlek 46. Samma som spåren till stegen.",
          )
          await story.say(
            "kallfors",
            "Det finns många stora fötter i Stockholm.",
          )
          await story.say("pertti", "Inte här.")
        },
      },
      {
        at: 2,
        evidence: ["sawFolding"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag stod tre steg bort. Jag såg er vika ihop hans glasögon.",
          )
          await story.say(
            "kallfors",
            "Ni såg en skugga, badmästare. Skuggor har inga skor.",
          )
        },
      },
      {
        at: 3,
        evidence: ["andreasSatra", "satraTicket"],
        run: async () => {
          await story.say(
            "keeper",
            "Han sa aldrig var han bodde för att han bodde i Sätra.",
          )
          await story.narrate("Det blir alldeles tyst på bänkarna.")
          await story.say(
            "kallfors",
            "Sätra. Det gör honom knappast mindre misstänkt.",
          )
          await story.say(
            stands.agda ? "agda" : "kullberg",
            "Det gör honom till en man med smak, direktörn. Han åkte hela vägen hit.",
          )
        },
      },
      {
        at: 3,
        evidence: ["poemsAndreas", "poem"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Andreas var ingen spion. Han skrev dikter. Hundrafyrtiotre torsdagar.",
          )
          await story.wait(800)
          await story.say("vivi", "Till mig.")
        },
      },
      {
        at: 4,
        evidence: ["fencingScar", "legationScar"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Ett rent, snett ärr på vänster kind. Sådana får man inte av en kälke. Sådana får man av fäktning, på ett tyskt universitet.",
          )
          await story.say("kullberg", "Precis som herrarna på legationen!")
          await story.say("kallfors", "Det var en mycket… brant backe.")
        },
      },
      {
        at: 4,
        evidence: ["perfectSchwalbe"],
        run: async () => {
          await story.say(
            "keeper",
            "Säg Schwalbe en gång till, direktörn. Ni säger det så fint.",
          )
          await story.narrate("Han säger det inte en gång till.")
        },
      },
    ],
    {
      hint: () =>
        stands.agda
          ? story.say(
              "agda",
              "Ta en sak i taget, lilla vän. Allt du behöver ligger i förklädet.",
            )
          : story.thought(
              "En sak i taget. Allt jag behöver ligger i förklädet.",
            ),
      lost: async () => {
        story.flags.doubt = Math.max(2, story.flags.doubt ?? 0)
        await story.say(
          "kallfors",
          "Är badmästaren klar? Då har vi hört det. Det var mycket ånga och lite värme.",
        )
        await story.narrate(
          "Kullberg tittar i golvet. Han vill tro dig. Han vill ännu hellre komma hem.",
        )
      },
    },
  )
  await story.wait(700)
  await story.say(
    "kallfors",
    "Ni fick betalt, badmästare. En krona. Vi är alla neutrala här. Ni, jag, Sverige. Ingen här har rena händer.",
  )
  const answer = await story.choose([
    "”Neutral är också ett val.”",
    "”Ni har rätt. Jag tog er krona.”",
  ])
  if (answer === 0) {
    await story.say(
      "keeper",
      "Neutral är också ett val, direktörn. Jag har gjort det länge nog.",
    )
  } else {
    await story.say(
      "keeper",
      "Ni har rätt. Jag tog er krona. Jag höll lampan släckt, och när han ropade mitt namn gick jag tillbaka in.",
    )
    if (story.flags.krona === 1)
      await story.say("keeper", "Den ligger på botten av vaken nu.")
    await story.say("kallfors", "Så. Då är vi överens.")
    await story.say("keeper", "Nej. Då är vi två.")
  }
  await story.say(
    "kallfors",
    story.flags.exposed
      ? "Och ni andra? En finsk spion, en sångerska som talar med Moskva och en tipsförsäljare. Ni såg vad som hände fru Wallin. Vem av er vill anförtro sig åt badmästaren?"
      : "Och ni andra? En finsk spion, en sångerska som talar med Moskva, en tipsförsäljare och en tant med en blå lampa. Vem av er vill prata med polisen?",
  )
  await story.wait(1600)
  const speakers = standing(story.flags)
  const held = forced(story.flags)
  if (speakers.pertti) await story.say("pertti", "Jag.")
  if (held) {
    await story.narrate("Han säger det till dig, inte till Kallfors.")
    await story.say("vivi", "Jag också. Det var ju vad vi kom överens om.")
    await story.say(
      "kallfors",
      "Överens? Så badmästaren för också bok över folk. Då har ni lärt er något av mig.",
    )
  } else if (speakers.vivi) await story.say("vivi", "Jag också. För Andreas.")
  if (speakers.kullberg)
    await story.say("kullberg", "Jag har ingenting kvar att sälja. Jag också.")
  else await story.narrate("Kullberg säger ingenting. Han drar upp handduken.")
  if (voices(story.flags) < VOICES) {
    await unheard(ctx)
    return
  }
  const bench = BENCH.filter((id) => speakers[id])
  if (speakers.agda) await story.say("agda", "Kasta på, lilla vän.")
  else {
    await story.narrate(
      "Agda säger ingenting. Men hon flyttar sig en halv meter, så att du kommer åt hinken.",
    )
    await story.say("vivi", "Kasta på.")
  }
  const LINES = [
    "Varmt det är. Det gör ingenting. Ordning det måste vara.",
    "Ni förstår inte, badmästare. Jag har ordnat allt. Alles ist in Ordnung!",
    "Två skopor! Zwei! Das ist die Regel! Wer hat die dritte Skopa geworfen?",
    "Ein Buchhalter! Ein Dichter! Hundertdreiundvierzig Donnerstage! Wie sollte ich das wissen?!",
  ]
  for (const [index, line] of LINES.entries()) {
    await story.choose(["”Får jag kasta på?”"])
    await story.say("keeper", "Får jag kasta på?")
    if (index === 0) await story.cutIn("KASTA PÅ!")
    if (index === 1 && !speakers.kullberg) {
      await story.say("kullberg", "Äsch. Kasta på, då!")
      bench.push("kullberg")
    }
    for (const who of bench) story.bubble(who, "Kasta på!", 1600)
    scene.cast("keeper", SPOT.stove, "work", true)
    story.sound(index > 1 ? "megaSteam" : "steam")
    await story.wait(700)
    scene.cast("keeper", SPOT.bucket)
    story.heat(index + 2)
    await story.say("kallfors", line)
  }
  await story.choose(["”Får jag kasta på?”"])
  await story.say("keeper", "Får jag kasta på?")
  for (const who of bench) story.bubble(who, "KASTA PÅ!", 1600)
  scene.cast("keeper", SPOT.stove, "work", true)
  story.sound("megaSteam")
  await story.wait(700)
  scene.cast("keeper", SPOT.bucket)
  const agdaLeft = kariLocked(story.flags) && !story.flags.exposed
  if (agdaLeft) scene.remove("agda")
  await story.cutIn("TRE SKOPOR IST KEINE BASTU!", "crack")
  await story.say("kallfors", "Tre skopor ist keine Bastu, ihr Schwächlinge!")
  scene.cast("kallfors", floor(lower(4).x))
  await story.say("kallfors", "Ich bin Oberst von Kaltfuß!")
  await story.wait(900)
  await story.say("pertti", "Kaltfuß.")
  story.heat(null)
  story.sound("achtung")
  scene.swanTo(SPOT.ladder.x + 14)
  void story.walk("kallfors", floor(SPOT.saunaDoor.x + 30))
  await story.wait(700)
  scene.setBase(null)
  scene.focus({ x: SPOT.ladder.x, y: 122 })
  await story.walk("kallfors", floor(SPOT.ladder.x - 6))
  scene.hiss()
  story.sound("honk")
  await story.caption("[Gustav väser]", { x: SPOT.ladder.x, y: 150 }, 1400)
  await story.narrate(
    "Gustav har väntat hela natten under pontonen. Han hatar alla, och träskor mest av allt, och nu står det en man på hans däck som inte ens har träskor på sig.",
  )
  story.sound("snap")
  scene.cast("kallfors", floor(SPOT.ladder.x + 4), "sit")
  story.sound("thud")
  scene.setFrost(SPOT.ladder.x + 4)
  await story.narrate(
    "Ett hugg. Kallfors backar, halkar och sätter sig rakt ner i sin egen blöta handduk. Det är arton grader kallt. Handduken fryser fast i däcket på tre sekunder.",
  )
  story.sound("ice", 0.6)
  await story.say("kallfors", "Ich… jag… jag sitter fast.")
  const herald = speakers.agda ? "agda" : held ? "kullberg" : "vivi"
  scene.cast(herald, floor(SPOT.ladder.x - 22))
  scene.cast("keeper", floor(SPOT.ladder.x - 34))
  await story.say(herald, "Kalla fötter, direktörn.")
  if (agdaLeft)
    await story.narrate(
      "Agdas plats på laven är tom. Omklädningsrummet står öppet. Två rader spår leder ut på isen, sida vid sida.",
    )
  scene.focus(null)
}

export const epilogue = async (ctx: Ctx) => {
  const { scene, story } = ctx
  const result = ending(story.flags)
  if (result === "accident" || result === "swallow")
    return accident(ctx, result)
  const agdaHere = standing(story.flags).agda
  const exposed = !!story.flags.exposed
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("6:30")
  story.dark("none")
  stage(
    ctx,
    {
      ...((agdaHere || exposed) && { agda: floor(SPOT.ladder.x - 10) }),
      kallfors: { x: SPOT.ladder.x + 4, y: SPOT.deck.y },
      kullberg: floor(SPOT.ladder.x + 24),
      pertti: floor(SPOT.ladder.x + 38),
      vivi: floor(SPOT.ladder.x + 52),
    },
    floor(SPOT.ladder.x - 22),
    false,
  )
  scene.setPose("kallfors", "sit")
  for (const id of ["kullberg", "pertti", "vivi"] as const)
    scene.setPose(id, "stand", true)
  scene.setFrost(SPOT.ladder.x + 4)
  scene.swanTo(SPOT.ladder.x + 14)
  scene.focus({ x: SPOT.ladder.x + 26, y: 122 })
  scene.cast("olsson", SPOT.gangway, "stand", true)
  await story.narrate(
    "Över landgången kommer en ensam polis med en cykellykta och en mycket röd näsa.",
  )
  await story.walk("olsson", floor(SPOT.ladder.x + 68), "stand", true)
  await story.say(
    "olsson",
    "Konstapel Olsson, Söders polis. Det var en olycka, sa de i telefon. Jag hoppas verkligen att det var en olycka. Det är arton grader kallt.",
  )
  await story.say("olsson", "Och vem är det där som sitter fastfrusen?")
  await story.say(
    "kallfors",
    "Direktör Sten Kallfors! Jag kräver att få tala med legationen!",
  )
  scene.hiss()
  await story.wait(600)
  await story.say("olsson", "Det låter inte som en olycka.")
  if (exposed) await swim(ctx)
  await story.thought(
    exposed
      ? "Det är ditt besked nu. Två beslut."
      : "Det är ditt besked nu. Tre beslut.",
  )
  const pick = await story.choose([
    "Lämna Kallfors till konstapel Olsson",
    ...(agdaHere ? ["Lämna Kallfors till Agdas folk"] : []),
    "Lämna Kallfors till Vivis folk",
  ])
  const fate = pick === 1 && !agdaHere ? 2 : pick
  story.flags.fate = fate
  if (fate === 0) {
    await story.say(
      "keeper",
      "Han gick med Andreas till stegen, konstapeln. Han har erkänt, på två språk.",
    )
    await story.narrate(
      "Olsson sätter handbojor på en man som sitter fastfrusen. Det tar en stund, och en hink varmt vatten.",
    )
    await story.narrate(
      "På måndag hämtar legationen honom med bil, och han sitter på ett tåg söderut innan kvällen. Men hans namn står i polisens bok, och bredvid det står ordet mord.",
    )
  }
  if (fate === 1) {
    await story.say(
      "agda",
      "Vi har en båt som ändå ska över i kväll, konstapeln. Han kan få följa med.",
    )
    await story.say(
      "olsson",
      "Jag har inte hört någonting. Jag är för kall för att höra.",
    )
    await story.narrate(
      "Direktör Kallfors lämnar pontonen i en roddbåt, insvept i en filt, med en ung kvinna i grön jacka vid årorna. Ingen i Stockholm ser honom igen.",
    )
  }
  if (fate === 2) {
    await story.say(
      "vivi",
      "Jag känner några herrar som gärna pratar med en tysk överste. Länge.",
    )
    await story.narrate(
      "En svart bil väntar vid Hornstull. Direktör Kallfors får skjuts till en adress på Östermalm, där han pratar mycket och länge, på ett språk han inte trodde att han kunde.",
    )
  }
  if (!exposed)
    await story.say(
      "olsson",
      agdaHere
        ? "Och den gamla damen? Såg hon något?"
        : "Det ligger en stickning på laven. Var det inte en dam till?",
    )
  const agda = exposed
    ? 1
    : await story.choose([
        "Säg ingenting om Agda",
        "Berätta om Agda och båtarna",
      ])
  story.flags.agda = agda
  if (exposed) {
    await story.narrate(
      "Olsson har fortfarande handduken över armen. Han frågar inte om den gamla damen.",
    )
  } else if (!agdaHere) {
    await story.say(
      "keeper",
      agda === 0
        ? "Nej, konstapeln. Den är min. Jag har börjat sticka."
        : "Hon flyttade människor över fjärden, konstapeln. Hon har gått.",
    )
    await story.narrate(
      agda === 0
        ? "Olsson tittar på halsduken, som är fyra meter lång. ”Bra jobbat”, säger han."
        : "Olsson tittar ut över isen. Den är vit och tom hela vägen till andra sidan. ”I de skorna?” säger han.",
    )
  } else if (agda === 0) {
    await story.say(
      "agda",
      "Jag är sjuttiotvå år, konstapeln. Jag ser ingenting efter mörkrets inbrott.",
    )
    await story.narrate(
      "Olsson nickar och skriver ”ingenting”. Agda stickar vidare.",
    )
    await story.thought(
      "Du har tittat bort förut. Den här gången vet du åt vilket håll.",
    )
  } else {
    await story.say(
      "keeper",
      "Hon flyttar människor över fjärden, konstapeln. I natt elva stycken.",
    )
    await story.narrate("Olsson skriver länge. Agda tittar på dig.")
    await story.say(
      "agda",
      "Det är rätt av dig, lilla vän. Det är bara inte bra.",
    )
    await story.narrate("Den blå lampan i hörnet tänds aldrig mer.")
  }
  await story.say(
    "olsson",
    "Och badmästarn? Var var badmästarn under övningen?",
  )
  const self = await story.choose(["Berätta om kronan", "Säg ingenting"])
  story.flags.self = self
  if (self === 0) {
    await story.say(
      "keeper",
      "Jag tog betalt för mörkret. En krona. Och när någon ropade mitt namn gick jag tillbaka in.",
    )
    await story.say("olsson", "En krona.")
    await story.narrate(
      "Han skriver ner det, noga. Det står i polisens bok nu. Det står du också.",
    )
    await story.say(
      "olsson",
      "Det är inte olagligt att släcka en lampa, badmästarn. Men det är bra att någon säger det högt.",
    )
  } else {
    await story.narrate(
      "Du säger ingenting. Ingen frågar igen. Ingen frågar badmästarn någonting. Det har du alltid tyckt om, fram till i natt.",
    )
  }
  if (result === "empty") {
    await story.say("vivi", "Nu är vi kvitt, badmästarn.")
    await story.say("pertti", "Kvitt.")
    void story.walk("pertti", SPOT.gangway)
    await story.walk("vivi", SPOT.gangway)
    scene.remove("pertti")
    scene.remove("vivi")
    await story.narrate(
      "De går i land utan att vända sig om. Du har takten kvar i huvudet, och ingen att kasta den till.",
    )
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
    "Kaminen tar sig. Den gör alltid det. Det är det enda som är som vanligt.",
  )
  const kept = agdaHere && agda === 0
  const fates = [
    "Kallfors satt på ett tåg söderut innan måndagen var slut. Hans namn står i polisens bok.",
    "Kallfors lämnade pontonen i en roddbåt. Ingen i Stockholm såg honom igen.",
    "Kallfors pratade länge på Östermalm, på ett språk han inte trodde att han kunde.",
  ]
  if (result === "empty") return empty(ctx, fates[fate] ?? "", kept)
  const who = kept ? "agda" : "pertti"
  scene.cast(who, SPOT.saunaDoor, "stand", true)
  await story.walk(who, floor(SPOT.bucket.x + 18), "stand", true)
  await story.closeup(
    bun(story.name),
    "En kanelbulle i bryggeripapper. Den låg kvar i skåp 7. Prydlig handstil.",
  )
  if (kept) {
    await story.say(
      "agda",
      "Han beställde den i förväg. Varje vecka. Bageriet visste inte.",
    )
    await story.wait(900)
    await story.say("agda", "God kväll, {name}.")
  } else {
    await story.narrate(
      "Pertti lägger bullen i din hand. Han tittar på den länge.",
    )
    await story.wait(900)
    await story.say("pertti", "{name}.")
  }
  await story.wait(1200)
  await story.say(who, "Får jag kasta på?")
  await story.choose(["”Tre skopor, inte fler.”"])
  await story.say("keeper", "Tre skopor, inte fler.")
  story.sound("steam")
  await story.wait(1400)
  const lines = [
    fates[fate],
    kept
      ? "Agdas blå lampa tänds fortfarande, vissa torsdagar. Du tittar åt rätt håll."
      : !agdaHere
        ? "Agda och Kari kom över. Agda kom aldrig tillbaka. Du lämnade ut den ena, och förlorade båda."
        : "Agdas båtar slutade gå. Hon stickar fortfarande. Halsduken blir aldrig klar.",
    self === 0
      ? "Ditt namn står i polisens bok. Det är första gången det står någonstans."
      : "Ingen vet vad du gjorde under övningen. Utom du.",
    kept
      ? "Agda kom med bullen. Hon sa ditt namn."
      : "Pertti kom med bullen. Han sa ett ord. Det var ditt namn.",
  ].filter((line): line is string => Boolean(line))
  return story.end(result, lines)
}
