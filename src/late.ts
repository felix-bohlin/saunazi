import { clogs, ledger, scarf } from "./art.ts"
import { forced, kariLocked } from "./paths.ts"
import { SPOT } from "./scene.ts"
import { floor, lower, stage, upper, type Ctx } from "./stage.ts"

export const ch4 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("2:00")
  story.dark("black")
  await story.chapterCard("Kapitel IV", "Den försvunne", "02:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    pertti: upper(2),
    vivi: upper(4),
  })
  story.observe = {}
  await story.radio(
    "Radiotjänst. Isbrytaren Atle har passerat Dalarö. Arton grader kallt vid Skeppsholmen. Den som inte måste gå ut ombeds stanna inne.",
  )
  await story.narrate(
    "Kullberg har inte kommit tillbaka. Det är arton grader kallt, och han gick ut utan handduk.",
  )
  await story.say("kallfors", "Herr Kullberg har säkert gått hem.")
  await story.say(
    "vivi",
    "Grinden är låst, direktörn. Det har ni själv sett till.",
  )
  await story.narrate("Ingen reser sig. Det gör du.")
  scene.setBase(null)
  scene.cast("keeper", SPOT.saunaDoor)
  scene.showTowel(SPOT.ladder.x + 10)
  scene.addPrints(SPOT.ladder.x + 2, SPOT.woodshed.x + 4, { toes: 5 })
  await story.task("Leta efter Kullberg på däcket", {
    x: SPOT.ladder.x + 10,
    y: SPOT.deck.y,
  })
  story.gain("towelFound")
  await story.narrate(
    "Guldbjörnen ligger vid stegen, stelfrusen. Bredvid den: färska barfotaspår, små och snabba, mot vedboden.",
  )
  scene.showTowel(null)
  let searched = false
  for (;;) {
    const where = await story.choose(
      searched
        ? ["Följ spåren till vedboden"]
        : ["Följ spåren till vedboden", "Titta i omklädningsrummet först"],
    )
    if (where === 0) break
    searched = true
    await story.task("Gå till skåp 7", SPOT.locker7, { pose: "stand" })
    await story.narrate(
      "Omklädningsrummet är tomt. Skåp 7 står fortfarande fullt. Andreas skjorta, hopvikt. Ett paket i bryggeripapper.",
    )
    await story.narrate("Det står ditt namn på paketet. Det är nästa torsdags.")
    await story.wait(900)
  }
  await story.task("Öppna luckan i vedboden", SPOT.woodshed)
  story.sound("creak")
  scene.setHatch(true)
  scene.clearPrints()
  scene.cast("keeper", floor(SPOT.woodshed.x + 12), "stand", true)
  await story.say("kullberg", "Gå härifrån! Det finns ingen här!")
  await story.say("kari", "Det er greit. Det er bare badmesteren.")
  scene.cast("kari", floor(SPOT.woodshed.x - 6))
  scene.cast("kullberg", floor(SPOT.woodshed.x + 28), "stand", true)
  await story.narrate(
    "En ung kvinna i grön jacka klättrar upp ur krypgrunden, och efter henne Kullberg, blå om läpparna, insvept i en säck.",
  )
  await story.say(
    "kari",
    "Kari. Jeg er ikke her. Jeg har ikke vært her siden tirsdag. Det er viktig.",
  )
  await story.say(
    "kullberg",
    "Hon har legat där under hela kvällen, badmästarn! Under oss! Med en filt och en termos!",
  )
  await story.say(
    "kari",
    "Kaffen er god. Det er mer enn man kan si om diktene.",
  )
  await story.thought(
    "Krypgrunden ligger rakt under stegen. Om någon hörde något i mörkret, så var det hon.",
  )
  await story.testimony(
    "Under däcket",
    [
      {
        text: "Jeg lå under dekket hele kvelden. Jeg så ingenting.",
        who: "kari",
      },
      { text: "Jeg hørte tresko på dekket. Tunge. Rolige.", who: "kari" },
      { text: "Svanen hveste. Den hveser mot alle.", who: "kari" },
      { text: "Jeg hørte ingen stemmer. Bare isen.", who: "kari" },
    ],
    [
      {
        at: 0,
        evidence: ["d2138"],
        run: async () => {
          await story.say(
            "keeper",
            "Du såg ett blått ljus. Det gjorde jag också.",
          )
          await story.say(
            "kari",
            "Jeg så et lys. Det var ikke mitt lys. Spør ikke mer om lyset.",
          )
        },
      },
      {
        at: 2,
        evidence: ["gustavClogs"],
        run: async () => {
          await story.say(
            "keeper",
            "Gustav hatar alla. Men träskor hatar han mest av allt.",
          )
          await story.say(
            "kari",
            "Da hveste den mot treskoene. Ja. Det passer.",
          )
        },
      },
      {
        at: 3,
        evidence: ["d2137", "d2133"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde röster vid stegen. Du låg närmare än jag.",
          )
          await story.wait(700)
          await story.say("kari", "…Ja.")
          await story.say(
            "kari",
            "En mann. Han snakket lavt og pent, som til et barn. Han sa: ”Ruhig, Herr Empsson. Ganz ruhig.”",
          )
          await story.say("kari", "Og så isen.")
          story.gain("kariRuhig")
        },
      },
    ],
    {
      hint: () =>
        story.thought(
          "Vad hörde du själv i mörkret, nära stegen? Det finns i förklädet.",
        ),
      lost: async () => {
        await story.say(
          "kari",
          "Du spør om alt, unntatt det du er redd for. Greit. Jeg hørte en mann.",
        )
        await story.say(
          "kari",
          "Han snakket lavt og pent, som til et barn. ”Ruhig, Herr Empsson. Ganz ruhig.” Og så isen.",
        )
        story.gain("kariRuhig")
      },
    },
  )
  await story.deduce(
    "Vad betyder det? Lägg ihop två saker.",
    "kariRuhig",
    ["printsClogs", "bareAndreas"],
    "germanKiller",
    "Den som gick med Andreas till stegen. Vilket språk talade han?",
  )
  await story.say(
    "kullberg",
    "Tyska. Herregud. Det var ju… det var ju mitt fel.",
  )
  const questions = [
    "”Vad sålde du?”",
    "”Vem köpte det?”",
    "”Var var du under övningen?”",
  ]
  const left = [...questions]
  while (left.length > 0) {
    const question = left[await story.choose(left)] ?? ""
    left.splice(left.indexOf(question), 1)
    if (question === questions[0]) {
      await story.say(
        "kullberg",
        "Ett tips. Femhundra kronor, i oktober. Till en herre som letade efter en kurir som kallas Schwalbe.",
      )
      await story.say(
        "kullberg",
        "Jag hade hört på Linden att Schwalbe är en torsdagsstammis här, som svarar med tre skopor. Ett rykte, badmästarn! Bara ett rykte!",
      )
      story.gain("kullbergTip")
    }
    if (question === questions[1]) {
      await story.say(
        "kullberg",
        "Vi möttes i en kolsvart bastu på Centralbadet. Jag såg aldrig hans ansikte. Han räknade pengarna två gånger. Högt. På tyska.",
      )
      story.gain("countedGerman")
      await story.say(
        "kullberg",
        "Sådana herrar kommer från tyska legationen. Samma hatt, samma handslag, samma ärr på kinden från fäktningen på universitetet. De är så stolta över dem.",
      )
      story.gain("legationScar")
    }
    if (question === questions[2]) {
      await story.say(
        "kullberg",
        "I omklädningsrummet. Jag gick igenom skåpen efter hennes meddelanden, så att jag kunde sälja dem också. Det var tomt där inne, badmästarn. Hela övningen. Bara jag.",
      )
      story.gain("roomEmpty")
      await story.say("kari", "Du er en usling, Kullberg.")
      await story.say("kullberg", "Ja. Men en levande usling.")
      await story.say("kari", "Foreløpig.")
    }
  }
  await story.deduce(
    "Någon har ljugit om omklädningsrummet. Lägg ihop två saker.",
    "roomEmpty",
    "kallforsAlibi",
    "notInRoom",
    "Vem sa att han satt i omklädningsrummet hela övningen?",
  )
  story.sound("click", 0.4)
  await story.narrate(
    "Träskor på däcket. De kommer närmare, och någon räknar stegen högt.",
  )
  await story.say("kallfors", "Badmästare? Vem talar ni med?")
  await story.say("kari", "Vær så snill.")
  await story.thought(
    "Hon är den enda som hörde mördaren. Och hon är inte här.",
  )
  const kari = await story.choose(["Göm Kari.", "Ta in henne. Hon är vittnet."])
  story.flags.kariIn = kari
  if (kari === 0) {
    scene.remove("kari")
    story.sound("creak")
    scene.setHatch(false)
    scene.cast("kallfors", floor(SPOT.woodshed.x + 66), "stand", true)
    await story.say("keeper", "Med herr Kullberg, direktörn. Han har frusit.")
    await story.say("kallfors", "Jag hörde två röster.")
    await story.say("kullberg", "Jag pratar med mig själv! På norska!")
    await story.narrate(
      "Kallfors tittar på termosen vid dina fötter. Länge. Sedan går han, och räknar stegen tillbaka.",
    )
    scene.remove("kallfors")
    await story.say("kari", "Takk. Jeg er fortsatt ikke her.")
  } else {
    await story.say("kari", "Du vet ikke hva du gjør.")
    await story.narrate(
      "Hon säger det utan ilska. Hon tar med sig termosen. Filten viker hon ihop och lägger på vedtraven, som om någon annan ska behöva den.",
    )
    scene.setHatch(false)
  }
  await story.narrate(
    "Du tar Kullberg under armen, och ni går tillbaka till det enda varma rummet.",
  )
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(0),
    pertti: upper(2),
    vivi: upper(4),
  })
  if (kari === 1) {
    scene.cast("kari", floor(lower(2).x))
    await story.narrate(
      "Ingen säger något när hon kommer in. Agdas stickor stannar mitt i en maska.",
    )
    await story.say("keeper", "Ett vittne. Berätta vad du hörde.")
    await story.say("kari", "En mann ved stigen. ”Ruhig, Herr Empsson.”")
    await story.say("vivi", "Tyska.")
    await story.say(
      "kallfors",
      "En norska utan papper, under vårt däck. Sådana säger vad som helst för en filt. Hon låses in i omklädningsrummet tills polisen kommer.",
    )
    await story.walk("kari", floor(SPOT.saunaDoor.x))
    scene.remove("kari")
    story.sound("thud")
    await story.narrate(
      "Nyckeln vrids om. Agda tittar inte på dörren. Hon tittar på dig.",
    )
    await story.say("vivi", "Jag tror henne. Och dig.")
    story.flags.doubt = Math.max(0, (story.flags.doubt ?? 0) - 1)
  }
  await story.say("kallfors", "Herr Kullberg. Så bra. Vi var oroliga.")
  const tell = await story.choose([
    "Säg det om omklädningsrummet.",
    "Säg ingenting. Inte än.",
  ])
  if (tell === 0) {
    await story.say(
      "keeper",
      "Omklädningsrummet var tomt under övningen, direktörn. Herr Kullberg var där.",
    )
    await story.say(
      "kallfors",
      "Då satt jag väl på bänken utanför dörren. I mörker ser man illa, badmästare. Det borde ni veta bättre än någon.",
    )
  }
  await story.say(
    "kullberg",
    "Jag sålde ett tips. Om en stammis. Som tar tre skopor.",
  )
  await story.narrate(
    "Kallfors lutar sig fram. För första gången i kväll ser han intresserad ut.",
  )
  await story.say(
    "kallfors",
    "Jaså. Så det finns en riktig spion bland oss. Polisen kommer att vilja veta vem som hittade på tre skopor.",
  )
  await story.narrate(
    "Ingen säger något. Alla tittar på hinken och skopan, som om de kunde svara.",
  )
  scene.focus(SPOT.bucket)
  await story.wait(1600)
  scene.focus(null)
}

export const ch5 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("3:00")
  story.dark("black")
  await story.chapterCard("Kapitel V", "Tre skopor", "03:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(0),
    pertti: upper(2),
    vivi: upper(4),
  })
  story.observe = {
    agda: [
      {
        id: "agdaScarf",
        text: "Agda stickar igen. Rät, avig, avig, rät. Halsduken har blivit lång i natt.",
      },
      {
        id: "agdaRope",
        text: "Repbrännskador i båda handflatorna. Man får sådana av att dra en båt.",
      },
    ],
  }
  await story.radio(
    "Radiotjänst. Klockan är tre. Ångaren Birgitta är loss. Liljeholmsbron stängs klockan sex, och trafiken återupptas.",
  )
  await story.thought(
    "Mannen vid stegen letade efter Schwalbe. En stammis som svarar med tre skopor. Andreas svarade så varje torsdag.",
  )
  await story.deduce(
    "Vad trodde han att han hörde? Lägg ihop två saker.",
    "kullbergTip",
    "kallforsAsks",
    "countersign",
    "Vem frågar ”Får jag kasta på?” varje torsdag, och vad svarar Andreas?",
  )
  await story.thought(
    "Andreas hörde tecknet hundra gånger och svarade rätt hundra gånger, utan att veta det. Men någon valde svaret.",
  )
  await story.thought("Fråga dem. ”Får jag kasta på?”")
  const people = ["Pertti", "Vivi", "Kullberg", "Kallfors", "Agda"]
  const left = [...people]
  while (left.includes("Agda") || left.length > 2) {
    const pick =
      left[await story.choose(left.map((person) => `Fråga ${person}`))]
    left.splice(left.indexOf(pick ?? ""), 1)
    await story.say("keeper", "Får jag kasta på?")
    if (pick === "Pertti") await story.say("pertti", "Ja.")
    if (pick === "Vivi") await story.say("vivi", "Om du måste. Du brukar.")
    if (pick === "Kullberg")
      await story.say(
        "kullberg",
        "Ja, ja, kasta på! Mer! Jag fryser fortfarande!",
      )
    if (pick === "Kallfors") {
      await story.say("kallfors", "Två skopor. Inte fler.")
      await story.narrate("Han säger det snabbt. Han har väntat på frågan.")
    }
    if (pick === "Agda") {
      await story.say("agda", "Tre skopor, inte fler, lilla vän.")
      await story.wait(800)
      await story.narrate(
        "Hon hör det själv i samma stund som du. Stickorna slutar röra sig.",
      )
      story.gain("agdaAnswers")
    }
  }
  await story.say("kallfors", "Ursäkta mig. Värmen. Mitt hjärta.")
  void story.walk("kallfors", floor(300))
  await story.wait(900)
  scene.remove("kallfors")
  await story.deduce(
    "Vems kod var det? Lägg ihop två saker.",
    "countersign",
    ["agdaRule", "agdaAnswers"],
    "agdaCode",
    "Vem gav Andreas regeln, hans första vinter?",
  )
  await story.say("agda", "Pertti, kära du. Hjälp mig med maskorna.")
  await story.narrate(
    "Hon räcker honom halsduken. Pertti läser den som en tidning.",
  )
  await story.closeup(scarf(0), "Rät är kort. Avig är lång.")
  await story.say("pertti", "Elva. Över.")
  await story.closeup(scarf(6), "11 ÖVER")
  story.gain("scarfMorse")
  await story.say("agda", "Kom, lilla vän. Följ med mig ut. Jag vill se isen.")
  scene.setBase(null)
  story.dark("lamp")
  scene.cast("agda", SPOT.ladder)
  scene.cast("keeper", floor(SPOT.ladder.x - 14))
  scene.remove("kallfors")
  scene.remove("kullberg")
  scene.remove("pertti")
  scene.remove("vivi")
  scene.focus({ x: SPOT.ladder.x, y: 122 })
  story.sound("ice", 0.4)
  await story.wait(1400)
  if (kariLocked(story.flags)) {
    await story.say(
      "agda",
      "Elva gick över i natt. Den tolfte sitter inlåst i ditt omklädningsrum.",
    )
    await story.say(
      "agda",
      "Hon är tjugotre år. Hon skulle ha gått med sista båten, men hon stannade och höll lampan åt de andra.",
    )
    await story.wait(900)
  } else
    await story.say(
      "agda",
      "Du är klokare än du ser ut, lilla vän. Det är ett beröm.",
    )
  await story.say(
    "agda",
    "Jag gav honom regeln för elva år sedan, så att han skulle sluta svimma. Sen blev den mitt tecken. Ingen tittar två gånger på en bokhållare som tar tre skopor.",
  )
  await story.say(
    "agda",
    "Jag gjorde honom till en sköld utan att fråga honom. Det är mitt fel, och det ska jag bära.",
  )
  await story.wait(1200)
  await story.say(
    "agda",
    "Jag har flyttat fyrtioett människor över fjärden i år. I natt gick elva till, medan den där mannen var upptagen med stackars Andreas.",
  )
  await story.say(
    "agda",
    "Jag stod här i hörnet med min blå lampa. Jag såg två gestalter gå mot stegen. En i träskor. Jag trodde att det var mig de letade efter, så jag släckte lampan och höll andan.",
  )
  story.gain("agdaSaw")
  await story.deduce(
    "Någon mer var på däcket i mörkret. Lägg ihop två saker.",
    "d2141",
    "agdaSaw",
    "agdaVoice",
    "Vem kallar alla ”lilla vän”?",
  )
  await story.wait(900)
  await story.say("agda", "Ja. Det var jag.")
  await story.say(
    "agda",
    story.flags.voice
      ? "Du hade tre steg kvar till honom, och han hade redan hört dig. Tre steg till, och du hade legat bredvid Andreas nu."
      : "Han ropade ditt namn. Du skulle ha gått rakt in i honom. Du skulle ha legat bredvid Andreas nu.",
  )
  await story.wait(1400)
  await story.say("agda", "Jag är ledsen, lilla vän. Jag skulle göra det igen.")
  const reply = await story.choose(["Säg ingenting.", "”Jag vet.”"])
  if (reply === 1) await story.say("keeper", "Jag vet.")
  else await story.wait(1600)
  story.dark("city")
  await story.wait(700)
  scene.flashBlue(SPOT.ladder.x + 54, 156, 2800)
  await story.narrate(
    "Långt ute på isen blinkar något blått, en gång. Agda lyfter handen, nästan.",
  )
  if (kariLocked(story.flags))
    await story.say(
      "agda",
      "I gryningen säger jag vad som helst för att få ut henne. Vad som helst, lilla vän. Kom ihåg det.",
    )
  story.dark("none")
  story.sound("click", 0.4)
  scene.cast("kallfors", floor(300), "stand", true)
  await story.walk("kallfors", floor(SPOT.ladder.x + 26), "stand", true)
  await story.say(
    "kallfors",
    "Badmästare. Fru Wallin. Vad finns det att se på isen?",
  )
  await story.thought(
    "Fyrtioett människor. Och en bokhållare som aldrig fick veta varför.",
  )
  const secret = await story.choose([
    "”Stjärnorna, direktörn.”",
    "”Hon är Schwalbe.”",
  ])
  story.flags.exposed = secret
  if (secret === 0) {
    await story.say("keeper", "Stjärnorna, direktörn.")
    await story.say("kallfors", "Dem har ni tittat på hela natten.")
    await story.say("agda", "De brukar gå sin väg om man slutar, direktörn.")
    await story.narrate(
      "Han ser från dig till henne och tillbaka. Sedan går han, och för en gångs skull glömmer han att räkna.",
    )
  } else {
    await story.say(
      "keeper",
      "Det är hon som är Schwalbe. Tre skopor var hennes tecken. Andreas visste ingenting.",
    )
    await story.wait(1400)
    await story.say("kallfors", "Schwalbe.")
    await story.narrate(
      "Han säger det mjukt, med rätt ljud på rätt plats. Ingen har lärt honom ordet i natt.",
    )
    story.gain("perfectSchwalbe")
    await story.say("agda", "Jaha, lilla vän. Så blev det.")
    await story.say(
      "kallfors",
      "Tack, badmästare. Polisen får sin spion, och vi får vår olycka. Ordning.",
    )
    await story.narrate(
      "Dörren till bastun står på glänt. Pertti och Vivi har hört vartenda ord. De tittar på dig som man tittar på en dörr som någon lämnat öppen i januari.",
    )
    await story.thought(
      "Jag sa sanningen. Varför känns det som om jag tappade något i vaken?",
    )
  }
  scene.remove("kallfors")
}

export const ch6 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("5:00")
  story.dark("black")
  await story.chapterCard("Kapitel VI", "Ordnung", "05:00")
  stage(
    ctx,
    {
      agda: upper(0),
      kallfors: lower(4),
      kullberg: lower(0),
      pertti: upper(2),
      vivi: upper(4),
    },
    SPOT.hutDoor,
    false,
  )
  story.observe = {}
  await story.radio(
    "Radiotjänst. Klockan är fem. Liljeholmsbron stängs om en timme. Polisen har meddelats.",
  )
  await story.narrate(
    "De andra slumrar i värmen. Pertti snarkar. Kort, kort, långt. Du har en timme. Ordning, skulle direktören säga. Gärna det.",
  )
  if (story.flags.exposed)
    await story.narrate(
      "Pertti och Vivi har flyttat sig så långt från dig som bänken räcker. Agda sitter vaken med händerna i knät. Stickningen är borta.",
    )
  await story.thought(
    "Bara en lucka kvar. Vem gick med Andreas till stegen, i träskor?",
  )
  const PLACES = [
    "Träskostället",
    "Liggaren",
    "Kallfors sover",
    "Kullberg är vaken",
    ...(kariLocked(story.flags) ? ["Dörren till Kari"] : []),
    ...(forced(story.flags) ? ["Vivi är vaken"] : []),
  ]
  const left = [...PLACES]
  while (left.length > 0) {
    const place = left[await story.choose(left)] ?? ""
    left.splice(left.indexOf(place), 1)
    if (place === PLACES[0]) {
      await story.task("Titta i träskostället", SPOT.hutDoor, {
        pose: "stand",
      })
      if (story.flags.voice) {
        await story.narrate(
          "Längst in i stället är det tomt. En ren fyrkant i dammet, större än de andra.",
        )
        await story.thought(
          "Han hörde mig i mörkret. Han vet att någon såg honom, och nu har han städat.",
        )
        await story.task("Gå ut till Gustav", SPOT.ladder, { pose: "stand" })
        scene.hiss()
        story.sound("honk")
        await story.narrate(
          "Gustav ligger på något, och han är rasande över det. En träsko, stor som en eka. Trä flyter. Det tänkte inte direktören på.",
        )
        story.gain("floatingClog")
      } else {
        await story.closeup(
          clogs,
          "Längst in i stället: ett par träskor med is i sulorna. Storlek 46.",
        )
        story.gain("frozenClogs")
      }
      await story.deduce(
        "Vems träskor? Lägg ihop två saker.",
        story.flags.voice ? "floatingClog" : "frozenClogs",
        "kallfors46",
        "clogs46",
        "Vem har de största träskorna i stället?",
      )
    }
    if (place === PLACES[1]) {
      await story.task("Öppna liggaren", SPOT.ledger, { pose: "stand" })
      await story.closeup(
        ledger,
        "”21:45. Övning genomförd. Allt i ordning.” Rak rad, ingen bläckplump.",
      )
      await story.deduce(
        "När skrevs raden? Lägg ihop två saker.",
        ["kallforsAlibi", "ledgerTime"],
        "krona",
        "ledgerEarly",
        "Hur mörkt var det på pontonen klockan 21:45? Och vem betalade för det?",
      )
    }
    if (place === PLACES[2]) {
      await story.task("Titta på Kallfors", floor(lower(4).x), {
        pose: "stand",
      })
      story.bubble("kallfors", "zzz", 3600)
      await story.narrate(
        "Han sover sittande, rak i ryggen, med händerna på knäna. Ärret lyser vitt i skenet från kaminen. Rent och snett, som dragit med linjal.",
      )
      await story.thought("Kälkolycka, sa han. Innan någon hunnit fråga.")
      await story.deduce(
        "Var kommer ärret ifrån? Lägg ihop två saker.",
        "kallforsScar",
        "legationScar",
        "fencingScar",
        "Vem har sådana ärr, enligt Kullberg?",
      )
    }
    if (place === PLACES[3]) {
      await story.task("Sätt dig hos Kullberg", floor(lower(0).x), {
        pose: "stand",
      })
      story.bubble("pertti", "z z zzz", 3600)
      await story.say(
        "kullberg",
        "Jag kan inte sova, badmästarn. Varje gång jag blundar hör jag honom räkna pengarna. Två gånger. Som om han inte litade på siffrorna.",
      )
      await story.deduce(
        "Vem köpte Kullbergs tips? Lägg ihop två saker.",
        "kallforsCounts",
        "countedGerman",
        "buyer",
        "Hur räknade köparen pengarna? Och vem räknar allt högt?",
      )
    }
    if (place === "Vivi är vaken") {
      await story.task("Gå till Vivi", floor(upper(4).x), { pose: "stand" })
      await story.say(
        "vivi",
        "Pertti sover inte. Han låtsas. Han räknar hur många som dör om du pratar.",
      )
      const release = await story.choose([
        "”Jag har glömt takten.”",
        "”Vi har en överenskommelse.”",
      ])
      if (release === 0) {
        story.flags.released = 1
        await story.say("keeper", "Jag har glömt takten.")
        await story.wait(900)
        await story.say("vivi", "Då gör vi som vi själva vill i gryningen.")
        await story.narrate(
          "Pertti slutar snarka. En stund senare börjar han igen, på riktigt.",
        )
      } else {
        await story.say("keeper", "Vi har en överenskommelse.")
        await story.say("vivi", "Så säger direktören också.")
      }
    }
    if (place === "Dörren till Kari") {
      await story.task("Gå till omklädningsrummet", SPOT.locker7, {
        pose: "stand",
      })
      await story.narrate(
        "Direktören har nyckeln. Men reservnyckeln hänger på nyckeltavlan, och ingen har någonsin frågat badmästaren var reservnycklarna hänger.",
      )
      const open = await story.choose(["Lås upp.", "Låt dörren vara låst."])
      if (open === 0) {
        story.flags.kariFree = 1
        story.flags.doubt = (story.flags.doubt ?? 0) + 1
        story.sound("creak")
        scene.cast("kari", floor(SPOT.locker7.x - 14), "stand", true)
        await story.say("kari", "Du bruker lang tid på å tenke.")
        await story.say("keeper", "Ja.")
        await story.walk("kari", floor(SPOT.ladder.x), "stand", true)
        scene.remove("kari")
        await story.narrate(
          "Hon går över isen med termosen under armen. I bastun rör sig ingen. Men stickorna har börjat klicka igen.",
        )
      } else
        await story.narrate(
          "Bakom dörren skruvar någon på locket till en termos. Du går därifrån så tyst du kan. Det är du bra på.",
        )
    }
  }
  await story.task("Gå ut till stegen", SPOT.ladder, { pose: "stand" })
  await story.thought(
    "Allt är i ordning. Utom en sak. Var stod du själv, klockan 21:40?",
  )
  await story.deduce(
    "Vad var din del? Lägg ihop två saker.",
    "krona",
    "d2140",
    "yourPart",
    "Vem betalade för mörkret, och vad gjorde du när någon ropade?",
  )
  await story.wait(1200)
  await story.narrate(
    "En krona. Den ligger fortfarande i förklädet. Den är kall, som allt annat.",
  )
  const keep = await story.choose(["Behåll kronan.", "Släpp den i vaken."])
  story.flags.krona = keep
  if (keep === 1) {
    story.sound("plink")
    await story.narrate("Den sjunker utan ett ljud. Ingen ser det.")
  }
  await story.narrate(
    "Det ljusnar inte. Det är november. Men klockan blir sex ändå.",
  )
  scene.setBase(null)
}
