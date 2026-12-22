import { clogs, ledger, scarf } from "./art.ts"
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
    "Det här är Radiotjänst. Isbrytaren Atle har passerat Dalarö. Vid Skeppsholmen är det arton minusgrader, och alla som kan uppmanas att stanna inne.",
  )
  await story.narrate(
    "Kullberg har inte kommit tillbaka. Det är arton minusgrader ute, och han gick utan handduk.",
  )
  await story.say("kallfors", "Herr Kullberg har säkert gått hem.")
  await story.say(
    "vivi",
    "Grinden är ju låst, direktörn. Det var ni själv som låste den.",
  )
  await story.narrate("Ingen gör något, så du reser dig och går ut.")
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
    "Handduken med guldbjörnen ligger stelfrusen vid stegen. Bredvid den ser du färska spår av bara fötter. Någon har småsprungit mot vedboden.",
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
      "Det är ingen i omklädningsrummet. I skåp 7 ligger Andreas saker kvar, en vikt skjorta och ett paket i papper från bryggeriet.",
    )
    await story.narrate(
      "Det står ditt namn på paketet. Det var tänkt till nästa torsdag.",
    )
    await story.wait(900)
  }
  await story.task("Öppna luckan i vedboden", SPOT.woodshed)
  story.sound("creak")
  scene.setHatch(true)
  scene.clearPrints()
  scene.cast("keeper", floor(SPOT.woodshed.x + 12), "stand", true)
  await story.say("kullberg", "Gå härifrån! Det är ingen här!")
  await story.say("kari", "Det er greit. Det er bare badmesteren.")
  scene.cast("kari", floor(SPOT.woodshed.x - 6))
  scene.cast("kullberg", floor(SPOT.woodshed.x + 28), "stand", true)
  await story.narrate(
    "En ung kvinna i grön jacka klättrar upp genom luckan. Efter henne kommer Kullberg, insvept i en säck och blå om läpparna.",
  )
  await story.say(
    "kari",
    "Kari. Jeg er ikke her. Jeg har ikke vært her siden tirsdag. Det er viktig.",
  )
  await story.say(
    "kullberg",
    "Hon har legat här under hela kvällen, badmästarn! Rakt under oss, med en filt och en termos!",
  )
  await story.say(
    "kari",
    "Kaffen er god. Det er mer enn man kan si om diktene.",
  )
  await story.thought(
    "Utrymmet där nere ligger precis under stegen. Om någon har hört vad som hände så är det hon.",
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
            "Du såg ett blått ljus. Det gjorde jag med.",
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
            "Gustav avskyr alla, men allra mest avskyr han träskor.",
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
            "Jag hörde att några pratade vid stegen. Du låg ju mycket närmare än jag.",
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
          "Vad hörde du själv vid stegen när det var mörkt? Titta i förklädet.",
        ),
    },
  )
  await story.deduce(
    "Vad säger det om mannen vid stegen? Välj två ledtrådar.",
    "kariRuhig",
    ["printsClogs", "bareAndreas"],
    "germanKiller",
    "Vilket språk talade mannen som gick med Andreas till stegen?",
  )
  await story.say("kullberg", "Tyska. Herregud. Då är… då är det ju mitt fel.")
  const questions = [
    "”Vad var det du sålde?”",
    "”Vem var det som köpte?”",
    "”Var var du under övningen?”",
  ]
  const left = [...questions]
  while (left.length > 0) {
    const question = left[await story.choose(left)] ?? ""
    left.splice(left.indexOf(question), 1)
    if (question === questions[0]) {
      await story.say(
        "kullberg",
        "Jag sålde ett tips i oktober, för femhundra kronor. Det var till en herre som letade efter en kurir. Schwalbe, kallas han visst.",
      )
      await story.say(
        "kullberg",
        "På hotell Linden sa de att Schwalbe går hit på torsdagarna och svarar något om tre skopor. Det var bara ett rykte, badmästarn! Bara ett rykte!",
      )
      story.gain("kullbergTip")
    }
    if (question === questions[1]) {
      await story.say(
        "kullberg",
        "Vi träffades i en kolsvart bastu på Centralbadet, så jag såg aldrig hur han såg ut. Men han räknade pengarna två gånger, högt och på tyska.",
      )
      story.gain("countedGerman")
      await story.say(
        "kullberg",
        "Sådana herrar jobbar på tyska legationen. De har likadana hattar, hälsar likadant och har likadana ärr på kinden. De fick dem när de fäktades på universitetet, och de är så stolta över dem.",
      )
      story.gain("legationScar")
    }
    if (question === questions[2]) {
      await story.say(
        "kullberg",
        "Jag var i omklädningsrummet. Jag letade igenom skåpen efter hennes meddelanden, för dem tänkte jag också sälja. Det var ingen annan där, badmästarn, inte på hela övningen.",
      )
      story.gain("roomEmpty")
      await story.say("kari", "Du er en usling, Kullberg.")
      await story.say("kullberg", "Ja, men jag lever i alla fall.")
      await story.say("kari", "Foreløpig.")
    }
  }
  await story.deduce(
    "Någon har ljugit om omklädningsrummet. Välj två ledtrådar.",
    "roomEmpty",
    "kallforsAlibi",
    "notInRoom",
    "Vem påstår att han satt i omklädningsrummet under hela övningen?",
  )
  await story.say("kari", "Jeg går ned igjen. Jeg er fortsatt ikke her.")
  scene.remove("kari")
  story.sound("creak")
  scene.setHatch(false)
  await story.narrate(
    "Luckan stängs. Du tar Kullberg under armen, och ni går tillbaka in i värmen.",
  )
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(0),
    pertti: upper(2),
    vivi: upper(4),
  })
  await story.say(
    "kallfors",
    "Herr Kullberg! Så skönt att se er. Vi var oroliga.",
  )
  const tell = await story.choose([
    "Berätta vem som var i omklädningsrummet.",
    "Säg ingenting än.",
  ])
  if (tell === 0) {
    await story.say(
      "keeper",
      "Ni var inte i omklädningsrummet under övningen, direktörn. Herr Kullberg var där, och han var ensam.",
    )
    await story.say(
      "kallfors",
      "Då satt jag väl på bänken utanför. Man ser dåligt när det är mörkt, badmästarn. Det borde ni om någon veta.",
    )
  }
  await story.say(
    "kullberg",
    "Jag har sålt ett tips om en av stammisarna. Han som tar tre skopor.",
  )
  await story.narrate(
    "Kallfors lutar sig fram. Det är första gången i kväll som han ser intresserad ut.",
  )
  await story.say(
    "kallfors",
    "Jaså, minsann. Då finns det alltså en riktig spion här. Polisen vill säkert veta vem som hittade på det där med tre skopor.",
  )
  await story.narrate(
    "Ingen säger något. Alla tittar på hinken och skopan, som om de skulle kunna svara.",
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
        text: "Agda stickar igen: en rät, två aviga, en rät. Halsduken har blivit lång i natt.",
      },
      {
        id: "agdaRope",
        text: "Agda har brännsår efter ett rep i båda handflatorna. Sådana får man om man drar en båt.",
      },
    ],
  }
  await story.radio(
    "Det här är Radiotjänst. Klockan är tre. Ångaren Birgitta har kommit loss, och klockan sex stängs Liljeholmsbron så att trafiken kan komma i gång igen.",
  )
  await story.thought(
    "Mannen vid stegen letade efter Schwalbe, en stammis som svarar något om tre skopor. Det gjorde ju Andreas varje torsdag.",
  )
  await story.deduce(
    "Vad trodde han att han hade hört? Välj två ledtrådar.",
    "kullbergTip",
    "kallforsAsks",
    "countersign",
    "Vem frågar ”Får jag kasta på?” varje torsdag, och vad brukar Andreas svara?",
  )
  await story.thought(
    "Andreas har fått kodfrågan hundra gånger och svarat rätt varje gång, utan att veta om det. Men någon måste ha hittat på koden.",
  )
  await story.thought(
    "Fråga dem om du får kasta på, så får du höra vad de svarar.",
  )
  const people = ["Pertti", "Vivi", "Kullberg", "Kallfors", "Agda"]
  const left = [...people]
  while (left.includes("Agda") || left.length > 2) {
    const pick =
      left[await story.choose(left.map((person) => `Fråga ${person}`))]
    left.splice(left.indexOf(pick ?? ""), 1)
    await story.say("keeper", "Får jag kasta på?")
    if (pick === "Pertti") await story.say("pertti", "Ja.")
    if (pick === "Vivi")
      await story.say("vivi", "Om du måste. Det brukar du ju göra.")
    if (pick === "Kullberg")
      await story.say(
        "kullberg",
        "Ja, ja, kasta på! Ta mycket! Jag fryser fortfarande!",
      )
    if (pick === "Kallfors") {
      await story.say("kallfors", "Två skopor, inte fler.")
      await story.narrate(
        "Han svarar snabbt, som om han hade väntat på frågan.",
      )
    }
    if (pick === "Agda") {
      await story.say("agda", "Tre skopor, inte fler, lilla vän.")
      await story.wait(800)
      await story.narrate(
        "Hon hör det själv, samtidigt som du. Hon slutar sticka.",
      )
      story.gain("agdaAnswers")
    }
  }
  await story.say("kallfors", "Ni får ursäkta mig. Det är värmen, och hjärtat.")
  void story.walk("kallfors", floor(300))
  await story.wait(900)
  scene.remove("kallfors")
  await story.deduce(
    "Vem hittade på koden? Välj två ledtrådar.",
    "countersign",
    ["agdaRule", "agdaAnswers"],
    "agdaCode",
    "Vem lärde Andreas regeln den där första vintern?",
  )
  await story.say(
    "agda",
    "Pertti, lilla vän, kan du hjälpa mig att räkna maskorna?",
  )
  await story.narrate(
    "Hon ger honom halsduken, och Pertti läser den som om det var en tidning.",
  )
  await story.closeup(
    scarf(0),
    "De räta maskorna är korta och de aviga är långa.",
  )
  await story.say("pertti", "Elva. Över.")
  await story.closeup(scarf(6), "11 ÖVER")
  story.gain("scarfMorse")
  await story.say(
    "agda",
    "Kom, lilla vän, så går vi ut. Jag vill titta till isen.",
  )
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
  await story.say(
    "agda",
    "Du är klokare än du ser ut, lilla vän. Det är menat som beröm.",
  )
  await story.say(
    "agda",
    "För elva år sedan gav jag honom regeln för att han skulle sluta svimma. Sedan började jag använda den som kod. Det är ju ingen som lägger märke till en bokhållare som tar tre skopor.",
  )
  await story.say(
    "agda",
    "Jag gömde mig bakom honom utan att fråga om lov. Det är mitt fel, och det får jag leva med.",
  )
  await story.wait(1200)
  await story.say(
    "agda",
    "I år har jag hjälpt fyrtioåtta människor över fjärden. I natt kom elva till över, medan den där mannen höll på med stackars Andreas.",
  )
  await story.say(
    "agda",
    "Jag stod här i hörnet med min blå lampa och såg två personer gå mot stegen. Den ena hade träskor. Jag trodde att de letade efter mig, så jag släckte lampan och stod alldeles stilla.",
  )
  story.gain("agdaSaw")
  await story.deduce(
    "Någon mer var ute på däcket när det var mörkt. Välj två ledtrådar.",
    "d2141",
    "agdaSaw",
    "agdaVoice",
    "Vem är det som säger ”lilla vän” till alla?",
  )
  await story.wait(900)
  await story.say("agda", "Ja, det var jag.")
  await story.say(
    "agda",
    "Han ropade på dig. Hade du gått dit hade du gått rakt på den där mannen, och då hade du legat bredvid Andreas nu.",
  )
  await story.wait(1400)
  await story.say("agda", "Förlåt mig, lilla vän. Men jag skulle göra om det.")
  const reply = await story.choose(["Säg ingenting.", "”Jag vet.”"])
  if (reply === 1) await story.say("keeper", "Jag vet.")
  else await story.wait(1600)
  story.dark("city")
  await story.wait(700)
  scene.flashBlue(SPOT.ladder.x + 54, 156, 2800)
  await story.narrate(
    "Långt ute på isen blinkar ett blått ljus till. Agda är nära att vinka.",
  )
  story.dark("none")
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
    "Det här är Radiotjänst. Klockan är fem. Om en timme stängs Liljeholmsbron. Polisen är underrättad.",
  )
  await story.narrate(
    "De andra har somnat i värmen. Till och med Perttis snarkningar går kort, kort, långt. Du har en timme på dig. Nu ska det bli ordning på det här, precis som direktören vill.",
  )
  await story.thought(
    "Nu är det bara en sak kvar. Vem var det i träskor som gick med Andreas till stegen?",
  )
  const PLACES = [
    "Träskostället",
    "Loggboken",
    "Kallfors sover",
    "Kullberg är vaken",
  ]
  const left = [...PLACES]
  while (left.length > 0) {
    const place = left[await story.choose(left)] ?? ""
    left.splice(left.indexOf(place), 1)
    if (place === PLACES[0]) {
      await story.task("Titta på träskorna", SPOT.hutDoor, {
        pose: "stand",
      })
      await story.closeup(
        clogs,
        "Längst in i träskostället står ett par träskor med is under sulorna. De är i storlek 46.",
      )
      story.gain("frozenClogs")
      await story.deduce(
        "Vem äger träskorna? Välj två ledtrådar.",
        "frozenClogs",
        "kallfors46",
        "clogs46",
        "Vem har störst träskor här?",
      )
    }
    if (place === PLACES[1]) {
      await story.task("Öppna loggboken", SPOT.ledger, { pose: "stand" })
      await story.closeup(
        ledger,
        "”21:45. Övning genomförd. Allt i ordning.” Raden är alldeles rak, utan en enda bläckplump.",
      )
      await story.deduce(
        "När skrev han det där? Välj två ledtrådar.",
        ["kallforsAlibi", "ledgerTime"],
        "krona",
        "ledgerEarly",
        "Hur mörkt var det på pontonen klockan 21:45? Och vem var det som betalade för det?",
      )
    }
    if (place === PLACES[2]) {
      await story.task("Titta på Kallfors", floor(lower(4).x), {
        pose: "stand",
      })
      story.bubble("kallfors", "zzz", 3600)
      await story.narrate(
        "Han sover sittande med rak rygg och händerna på knäna. Ärret lyser vitt i skenet från kaminen. Det är så rakt att det kunde vara draget med linjal.",
      )
      await story.thought(
        "Han sa att det var en kälkolycka, innan någon ens hade frågat.",
      )
      await story.deduce(
        "Hur fick han ärret? Välj två ledtrådar.",
        "kallforsScar",
        "legationScar",
        "fencingScar",
        "Vilka har sådana ärr, enligt Kullberg?",
      )
    }
    if (place === PLACES[3]) {
      await story.task("Sätt dig hos Kullberg", floor(lower(0).x), {
        pose: "stand",
      })
      story.bubble("pertti", "z z zzz", 3600)
      await story.say(
        "kullberg",
        "Jag kan inte sova, badmästarn. Så fort jag blundar hör jag honom räkna pengarna. Han räknade dem två gånger, som om han inte litade på siffrorna.",
      )
      await story.deduce(
        "Vem köpte tipset av Kullberg? Välj två ledtrådar.",
        "kallforsCounts",
        "countedGerman",
        "buyer",
        "Hur räknade köparen pengarna? Och vem här räknar allting högt?",
      )
    }
  }
  await story.task("Gå ut till stegen", SPOT.ladder, { pose: "stand" })
  await story.thought(
    "Nu är det bara en sak som inte är utredd. Vad gjorde du själv klockan 21:40?",
  )
  await story.deduce(
    "Vad har du själv för del i det här? Välj två ledtrådar.",
    "krona",
    "d2140",
    "yourPart",
    "Vem betalade dig för mörkret, och vad gjorde du när någon ropade?",
  )
  await story.wait(1200)
  await story.narrate(
    "Kronan ligger kvar i förklädet. Den är iskall, som allt annat här.",
  )
  const keep = await story.choose(["Behåll kronan.", "Släpp ner den i vaken."])
  story.flags.krona = keep
  if (keep === 1) {
    story.sound("plink")
    await story.narrate("Den sjunker ljudlöst, och ingen ser det.")
  }
  await story.narrate(
    "Det är fortfarande mörkt, för det är november. Men klockan blir sex i alla fall.",
  )
  scene.setBase(null)
}
