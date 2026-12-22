import { hands, ledger, poem } from "./art.ts"
import { SPOT } from "./scene.ts"
import { floor, lower, stage, upper, type Ctx } from "./stage.ts"

export const ch1 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.clock("23:00")
  story.dark("black")
  await story.chapterCard("Kapitel I", "Ett olyckligt fall", "23:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(1),
    pertti: upper(1),
    vivi: upper(3),
  })
  story.observe = {
    agda: [
      {
        id: "agdaStill",
        text: "Agda stickar inte i natt. Händerna ligger stilla i knät, och hon tittar på dörren.",
      },
      {
        id: "agdaRope",
        text: "Repbrännskador i båda handflatorna. Färskare nu än i eftermiddags.",
      },
    ],
    kallfors: [
      {
        id: "kallforsLower",
        text: "Han sitter längst ner, närmast dörren. ”Hjärtat”, säger han, till ingen. ”Läkarordination.”",
      },
      {
        id: "kallforsScar",
        text: "Ärret på vänster kind lyser vitt i värmen. ”Kälkolycka”, säger han, innan du hunnit fråga.",
      },
    ],
    kullberg: [
      {
        id: "kullbergRustle",
        text: "Kullberg håller handduken hårt mot magen. Den prasslar när han rör sig. Det är papper i den.",
      },
      {
        id: "kullbergTowel",
        text: "Guldbjörnen med nyckeln. HOTEL LINDEN · BERLIN.",
      },
    ],
    pertti: [
      {
        id: "perttiCounts",
        text: "Pertti stirrar på stenarna. Hans läppar rör sig. Långa och korta.",
      },
    ],
    vivi: [
      {
        id: "viviEyes",
        text: "Vivis ögon är röda. ”Ångan”, säger hon, när hon ser att du tittar.",
      },
    ],
  }
  await story.radio(
    "Radiotjänst, nattmeddelanden. Kallfront över Mälardalen. Liljeholmsbron hålls öppen i natt för ångaren Birgitta, som frusit fast vid Långholmen. Trafiken beräknas återupptas i gryningen.",
  )
  await story.narrate(
    "Ingen vill vara ute. Det enda varma rummet är bastun, så där sitter de. Tredje brädan från kaminen är tom.",
  )
  await story.narrate(
    "Grinden till landgången är låst. Direktören har lagt nyckeln i liggaren.",
  )
  story.gain("gate")
  await story.freeLook(
    "Titta på dem. Tryck på någon, eller gå vidare.",
    "Gå vidare",
  )
  await story.say(
    "kallfors",
    "Mina damer och herrar. Vi är alla upprörda. Men låt oss vara ordentliga.",
  )
  if (story.flags.objected)
    await story.say(
      "kallfors",
      "Badmästaren hade invändningar vid stegen. Bra. Då tar vi det ordentligt.",
    )
  if (story.flags.voice) {
    await story.say(
      "kallfors",
      "För ordningens skull: badmästaren var ute på däcket under larmet. Jag hörde dörren till vedboden.",
    )
    story.gain("heardDoor", true)
    story.flags.doubt = (story.flags.doubt ?? 0) + 1
    await story.narrate(
      "Alla tittar på dig. Det är första gången på sex år, och du tycker inte om det.",
    )
  }
  await story.say(
    "kallfors",
    "Polisen kommer i gryningen, och då ska vi ha ett enkelt besked att ge dem. Jag sammanfattar, så att vi alla är överens.",
  )
  await story.testimony(
    "Olyckan",
    [
      {
        text: "Herr Empsson tog sina tre skopor, som alltid.",
        who: "kallfors",
      },
      {
        text: "Han tålde inte värmen i kväll och blev yr.",
        who: "kallfors",
      },
      { text: "Han gick ut på däcket för att svalka sig.", who: "kallfors" },
      {
        text: "Vid stegen halkade han och föll genom isen.",
        who: "kallfors",
      },
      {
        text: "Han var ensam därute. Ingen såg något, ingen hörde något.",
        who: "kallfors",
      },
    ],
    [
      {
        at: 1,
        evidence: ["neverFaints", "agdaRule"],
        run: async () => {
          await story.say(
            "keeper",
            "Han har aldrig svimmat. Inte på elva år. Tre skopor, inte fler, så svimmar man aldrig.",
          )
          await story.say(
            "kallfors",
            "Allting händer en första gång, badmästare.",
          )
        },
      },
      {
        at: 2,
        evidence: ["coolsInside", "neverSwims"],
        run: async () => {
          await story.say(
            "keeper",
            "Andreas svalkar sig alltid i omklädningsrummet. Med slutna ögon. Han går aldrig ut på däcket.",
          )
          await story.say(
            "agda",
            "Han badade aldrig. Inte en enda gång på elva år.",
          )
          await story.say(
            "kallfors",
            "Då var det väl första gången för det också. Fortsätt.",
          )
        },
      },
      {
        at: 3,
        evidence: ["glasses"],
        run: async () => {
          await story.say(
            "keeper",
            "Hans glasögon låg hopvikta på isen. Den som halkar viker inte ihop glasögonen först.",
          )
          await story.say(
            "kallfors",
            "Han var en ordentlig man. Det har ni själv sagt.",
          )
        },
      },
      {
        at: 4,
        evidence: ["sawFolding"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag gick ut. Någon stod vid stegen och vek ihop hans glasögon.",
          )
          await story.say(
            "kallfors",
            "Då var det alltså ni som var därute, badmästare. Det ska polisen få veta.",
          )
        },
      },
      {
        at: 4,
        evidence: ["d2140"],
        run: async () => {
          await story.say("keeper", "Någon ropade mitt namn i mörkret.")
          await story.say(
            "kallfors",
            "Badmästaren hörde flyglarmet. Det låter som mycket i mörker.",
          )
        },
      },
      {
        at: 4,
        evidence: ["printsTwo"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Han var inte ensam. Jag skrapade däcket klockan nio. Efter det gick två personer till stegen. Bara en kom tillbaka.",
          )
          await story.say("kallfors", "Spår. I mörkret. Med en lykta.")
          await story.say(
            "kullberg",
            "Det kan ju ha varit vem som helst! Någon från… från land!",
          )
        },
      },
    ],
    {
      hint: () =>
        story.say(
          "agda",
          "Tänk på däcket, lilla vän. Det håller tiden, sa du ju själv.",
        ),
      lost: async () => {
        await story.say("kallfors", "Då är vi överens. En olycka.")
        await story.narrate(
          "De andra nickar. Det är lättare så. Bara Agda tittar på däcket.",
        )
      },
    },
  )
  await story.thought(
    "Två spår till stegen. Det ena barfota, med fyra tår på vänsterfoten. Det andra i stora träskor, dit och tillbaka.",
  )
  await story.deduce(
    "Vems var det barfota spåret? Lägg ihop två saker.",
    "printsBare",
    ["nineToes", "andreasToes"],
    "bareAndreas",
    "Fyra tår på vänsterfoten. Vem på pontonen räknar sina tår?",
  )
  await story.deduce(
    "Den i träskor kom tillbaka. Vart tog han vägen?",
    "printsClogs",
    "gate",
    "cameBack",
    "Grinden är låst. Ingen har gått i land sedan klockan tio.",
  )
  const aloud = await story.choose(["Säg det högt.", "Viska det till Agda."])
  if (aloud === 1) {
    await story.say(
      "agda",
      "Säg det högt, lilla vän. Annars har du inte sagt det.",
    )
  }
  await story.say(
    "keeper",
    "Någon följde honom till stegen. Och den som gjorde det sitter fortfarande här.",
  )
  await story.narrate("Det blir tyst. Bara kaminen knäpper.")
  story.sound("log", 0.6)
  await story.wait(1200)
  await story.say(
    "kallfors",
    "Det är allvarliga ord, badmästare. Kom ihåg vem som betalar er lön.",
  )
  await story.say(
    "kallfors",
    "Vi samlas här igen klockan tolv. Ingen lämnar pontonen.",
  )
  void story.walk("kallfors", floor(300))
  await story.wait(1600)
  scene.hiss()
  story.sound("honk")
  await story.narrate(
    "Hans träskor klapprar över däcket. Någonstans under pontonen väser Gustav.",
  )
}

export const ch2 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("0:00")
  story.dark("black")
  await story.chapterCard("Kapitel II", "Alla ljuger", "00:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(0),
    pertti: upper(3),
    vivi: upper(1),
  })
  story.observe = {
    agda: [
      {
        id: "agdaIce",
        text: "Agda tittar genom dörrspringan, ut mot isen. Hon har gjort det hela kvällen.",
      },
    ],
    kallfors: [
      {
        id: "kallforsCold",
        text: "Han har ställt träskorna prydligt vid dörren. ”Kalla fötter”, säger han. ”Har alltid haft.”",
      },
      {
        id: "kallforsCounts",
        text: "Han räknar de närvarande med blicken. Läpparna rör sig. Fem.",
      },
    ],
    kullberg: [
      {
        id: "kullbergSun",
        text: "Kullberg är solbränd, och han svettas som en ishink i juli.",
      },
    ],
    pertti: [
      {
        id: "perttiCounts",
        text: "Pertti har satt sig bredvid Vivi. Han tittar inte på henne. Det gör han mycket noga.",
      },
    ],
    vivi: [
      {
        id: "viviExits",
        text: "Vivi har satt sig bredvid Pertti, närmast dörren. Hon räknar utgångarna. Det finns en.",
      },
    ],
  }
  story.heat(1)
  await story.radio(
    "Klockan är tolv. Radiotjänst sänder i natt särskilda meddelanden om isläget. Ångaren Birgitta sitter fortfarande fast. Bron förblir öppen.",
  )
  await story.say(
    "agda",
    "Vill du veta vad folk gjorde i mörkret, lilla vän, så fråga dem. Och lyssna på det de inte säger.",
  )
  await story.freeLook(
    "Titta på dem. Tryck på någon, eller gå vidare.",
    "Fråga dem",
  )
  await story.say("keeper", "Var var ni klockan halv tio, när ljuset gick?")
  await story.testimony(
    "Mörkläggningen",
    [
      { text: "Bastun. Ensam.", who: "pertti" },
      {
        text: "I omklädningsrummet. Jag satt och väntade på ljuset.",
        who: "vivi",
      },
      {
        text: "Ute på däcket och tittade på stjärnorna! Mörkt i hela stan. Utmärkt sikt.",
        who: "kullberg",
      },
      {
        text: "På däcket, med stickningen. Man behöver inte se för att sticka.",
        who: "agda",
      },
      {
        text: "I omklädningsrummet. Jag förde liggaren, som alltid.",
        who: "kallfors",
      },
    ],
    [
      {
        at: 0,
        evidence: ["mark"],
        run: async () => {
          await story.say(
            "keeper",
            "Du betalade mig för att hålla bastun tom från halv tio. Varför, om du ändå skulle sitta här ensam?",
          )
          await story.narrate("Pertti säger ingenting. Det är inget nytt.")
        },
      },
      {
        at: 0,
        evidence: ["d2131", "d2136", "d2143"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Ensam? Jag hörde vatten på stenarna. Kort, kort, långt. Sen långt, kort, långt, långt. Någon svarade dig, Pertti.",
          )
          await story.narrate(
            "Pertti tittar på stenarna. Vivi tittar på dörren.",
          )
        },
      },
      {
        at: 1,
        evidence: ["d2132"],
        run: async () => {
          await story.say(
            "keeper",
            "En skåpdörr öppnades i mörkret, klockan 21:32.",
          )
          await story.say("vivi", "Inte mitt skåp. Fråga någon annan.")
        },
      },
      {
        at: 2,
        evidence: ["kronor"],
        run: async () => {
          await story.say(
            "keeper",
            "Två kronor för att nyckeltavlan skulle stå olåst. För stjärnornas skull?",
          )
          await story.say(
            "kullberg",
            "För min nyckel! Jag är en glömsk man, badmästarn, det vet hela Söder.",
          )
        },
      },
      {
        at: 3,
        evidence: ["d2138"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag såg ett blått ljus, långt ute på däcket.",
          )
          await story.say(
            "agda",
            "Det var nog stjärnorna, lilla vän. Herr Kullberg såg dem också.",
          )
        },
      },
      {
        at: 4,
        evidence: ["heardDoor"],
        run: async () => {
          await story.say(
            "keeper",
            "Ni hörde dörren till vedboden, direktörn. Från omklädningsrummet? Genom två väggar och ett flyglarm?",
          )
          await story.say("kallfors", "Jag har god hörsel.")
          await story.say(
            "vivi",
            "Det har direktören aldrig haft när jag sjunger.",
          )
        },
      },
      {
        at: 4,
        evidence: ["ledgerTime"],
        run: async () => {
          await story.thought(
            "Du såg honom stänga liggaren klockan 21:28. Men en man som skriver i förväg är bara en ordningsman. Inte än. Du sparar det.",
          )
        },
      },
    ],
    {
      hint: () =>
        story.say(
          "agda",
          "Lyssna på mörkret igen, lilla vän. Vad hörde du i bastun?",
        ),
      lost: async () => {
        await story.say(
          "kallfors",
          "Badmästaren förhör gästerna nu. Jag antecknar det.",
        )
        await story.say(
          "agda",
          "Ensam, sa Pertti. Men stenarna fräste åt två håll, lilla vän. Jag är gammal, inte döv.",
        )
      },
    },
  )
  await story.say("keeper", "Är du spion, Pertti?")
  await story.wait(900)
  await story.narrate(
    "Pertti säger ingenting. Pertti säger fyra ord om dagen. Fem om det är riktigt varmt.",
  )
  await story.thought("Värmen. I värmen kommer sanningen ut.")
  let heat = 1
  let asked = false
  let rude = false
  while (heat < 4) {
    const way = await story.choose([
      "”Får jag kasta på?”",
      "Kasta på utan att fråga",
    ])
    if (way === 0 && !asked) {
      asked = true
      await story.say("keeper", "Får jag kasta på?")
      await story.say("agda", "Kasta på, lilla vän.")
      await story.say("kullberg", "Ja, för guds skull.")
      await story.say("kallfors", "Två skopor. Inte fler.")
    } else if (way === 1 && !rude) {
      rude = true
      story.flags.rude = 1
      await story.say("kallfors", "Man FRÅGAR, badmästare.")
    }
    scene.cast("keeper", SPOT.stove, "work", true)
    story.sound("steam")
    await story.wait(700)
    scene.cast("keeper", SPOT.bucket)
    heat++
    story.heat(heat)
    if (heat === 2) {
      story.bubble("kullberg", "Puh!")
      await story.say("kallfors", "Varmt det är i kväll.")
      story.gain("kallforsWords")
    }
    if (heat === 3) {
      await story.say("kallfors", "Ursäkta mig. Mitt hjärta.")
      void story.walk("kallfors", floor(300))
      story.gain("kallforsHeat")
      await story.wait(600)
    }
  }
  await story.wait(700)
  await story.say("pertti", "…Ja.")
  const why = await story.choose(["”Varför?”", "”Hur?”"])
  if (why === 0)
    await story.say(
      "pertti",
      "Finland vill ut ur kriget. Någon måste fråga Moskva hur.",
    )
  await story.say(
    "pertti",
    "Med vatten. Väggarna här har öron. Kort, kort, långt: är vi ensamma? Långt, kort, långt, långt: ja.",
  )
  await story.narrate(
    "Pertti har sagt fler ord i natt än på hela förra året. Något är mycket fel.",
  )
  await story.thought("Någon svarade honom. Vem?")
  const suspects = ["Agda", "Kullberg", "Vivi"]
  for (;;) {
    const pick =
      suspects[await story.choose(suspects.map((name) => `Titta på ${name}`))]
    if (pick === "Vivi") break
    suspects.splice(suspects.indexOf(pick ?? ""), 1)
    if (pick === "Agda")
      await story.say(
        "agda",
        "Inte jag, lilla vän. Jag kastar inte vatten på folk. Jag har uppfostran.",
      )
    if (pick === "Kullberg")
      await story.say(
        "kullberg",
        "Jag? Jag kan inte morse! Jag kan knappt räkna mina egna kronor!",
      )
  }
  await story.say(
    "vivi",
    "Ja. Det var jag. Vi satt här i mörkret och kastade vatten på varandra som två idioter.",
  )
  await story.say(
    "vivi",
    "Och nej, jag dödade inte er bokhållare. Jag trodde att dikterna var hot.",
  )
  story.gain("perttiVivi")
  await story.say("kullberg", "Spioner! På mitt torsdagsbad!")
  scene.cast("kallfors", floor(300))
  await story.walk("kallfors", lower(4), "sit")
  await story.say(
    "kallfors",
    "Så. Två spioner och en olycka. Polisen kommer att bli förtjust.",
  )
  await story.say(
    "kallfors",
    "Själv satt jag i omklädningsrummet och förde liggaren. Det står svart på vitt.",
  )
  await story.closeup(
    ledger,
    "”21:45. Övning genomförd. Allt i ordning.” Prydlig handstil. Rak rad.",
  )
  story.gain("kallforsAlibi")
  if (story.has("ledgerTime")) {
    const ask = await story.choose([
      "Säg ingenting. Inte än.",
      "Fråga om klockan 21:28.",
    ])
    if (ask === 1) {
      await story.say(
        "keeper",
        "Jag såg er stänga liggaren klockan 21:28, direktörn.",
      )
      await story.say(
        "kallfors",
        "En ordningsman skriver sin dagbok i god tid, badmästare. Det kallas planering.",
      )
    }
  }
  story.heat(null)
  await story.narrate(
    "Kullberg torkar pannan med handduken. Något prasslar i den. Han trycker handduken hårdare mot magen.",
  )
  story.gain("kullbergRustle")
  scene.setBase(null)
  await story.task("Fyll hinken vid stegen", SPOT.ladder, { ms: 900 })
  story.sound("drip")
  scene.cast("vivi", floor(SPOT.saunaDoor.x + 20))
  await story.walk("vivi", floor(SPOT.ladder.x - 16))
  await story.narrate(
    "Vivi har följt efter dig ut. Hon har sjalen om axlarna och ångan står om henne.",
  )
  await story.say(
    "vivi",
    "Direktören vet att vi pratade. Han vet inte vad vi sa. Det kan kosta en man i Helsingfors livet.",
  )
  await story.say(
    "vivi",
    "Men du stod och lyssnade i mörkret, och nu har Pertti lärt dig koden. Hur många kast minns du?",
  )
  const hold = await story.choose([
    "”Inga alls. Det var mörkt.”",
    "”Vartenda ett.”",
  ])
  story.flags.hold = hold
  if (hold === 0) {
    await story.say("keeper", "Inga alls. Det var mörkt.")
    await story.say(
      "vivi",
      "Du ljuger uselt, badmästarn. Jag har stått på scen med sämre.",
    )
    await story.wait(700)
    await story.say("vivi", "Tack.")
    return
  }
  await story.say(
    "keeper",
    "Vartenda ett. I gryningen vittnar ni för mig, du och Pertti. Annars får polisen höra takten.",
  )
  await story.wait(900)
  await story.say("vivi", "Jaså. Du är en sådan.")
  await story.narrate("Hon drar sjalen tätare. Hon låter inte arg. Hon räknar.")
  await story.say(
    "vivi",
    "Då får du något på köpet. Klockan 21:33 gick ett par träskor från omklädningsrummet. Ut. Inte in.",
  )
  story.gain("viviHeard")
  await story.say("vivi", "Vi vittnar. Det var väl det du ville ha.")
}

export const ch3 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  story.mode("play")
  story.date("Fre 26 nov 1943")
  story.clock("1:00")
  story.dark("black")
  await story.chapterCard("Kapitel III", "Dikter", "01:00")
  stage(ctx, {
    agda: upper(0),
    kallfors: lower(4),
    kullberg: lower(1),
    pertti: upper(1),
    vivi: upper(4),
  })
  story.observe = {
    agda: [
      {
        id: "agdaScarf",
        text: "Agda har tagit fram stickningen igen. Rät, avig, avig, rät. Hon räknar maskorna med läpparna.",
      },
    ],
    vivi: [
      {
        id: "viviEyes",
        text: "Vivi har satt sig längst bort från alla. Hon har inte sminkat om sig.",
      },
    ],
  }
  await story.radio(
    "Radiotjänst. Isbrytaren Atle är på väg från Norrköping. Det är fjorton grader kallt i Stockholm, och det blir kallare.",
  )
  story.bubble("kullberg", "zzz", 3600)
  await story.narrate(
    "Kullberg har somnat på underlaven med munnen öppen. Handduken har glidit ner. Ett hopvikt papper sticker ut ur den.",
  )
  await story.task("Ta pappret ur Kullbergs handduk", {
    x: lower(1).x,
    y: SPOT.deck.y,
  })
  story.sound("scratch", 0.5)
  await story.say("kullberg", "Va? Det där är mitt! Det är… jag hittade det!")
  await story.narrate("Ett hopvikt papper. En dikt. ”Till fröken S.”")
  const aloud = await story.choose(["Läs den högt.", "Läs den tyst."])
  if (aloud === 1)
    await story.say("vivi", "Nej. Läs den högt. Den är till mig, eller hur?")
  await story.closeup(poem, "Du läser den högt. Ingen avbryter dig.")
  story.gain("poem")
  story.sound("log", 0.5)
  await story.wait(1400)
  await story.say(
    "vivi",
    "Hundrafyrtiotre torsdagar. Det var inte hot. Det var… det här.",
  )
  await story.say("vivi", "Och jag sa åt honom att sluta förfölja mig.")
  await story.narrate(
    "Vivi Strand från Klubb Albatross drar handduken över ansiktet. Ingen tittar på henne.",
  )
  await story.deduce(
    "Vem skrev dikten? Lägg ihop två saker.",
    "poem",
    "bun",
    "poemsAndreas",
    "Handstilen. Var har du sett den förut, varje torsdag?",
  )
  await story.closeup(
    hands(story.name),
    "Samma lutning, samma öglor. Bokhållarens handstil.",
  )
  await story.thought(
    "Andreas var ingen spion. Han var en bokhållare som var kär. Varför skulle någon vilja döda honom?",
  )
  await story.say(
    "kullberg",
    "Men han sa aldrig var han bodde! Elva år! Så gör bara den som har något att dölja.",
  )
  await story.deduce(
    "Varför sa Andreas aldrig var han bodde? Lägg ihop två saker.",
    "svager",
    "satraTicket",
    "andreasSatra",
    "Svågern som tar sju skopor i kofta. Och biljetten i rockfickan.",
  )
  await story.thought("Hellre misstänkt än från Sätra.")
  await story.say(
    "agda",
    "Han steg av en hållplats för tidigt, lilla vän. Varje torsdag i elva år. Så att ingen skulle se varifrån han kom.",
  )
  await story.say("kullberg", "Sätra. Stackars karl.")
  await story.narrate("”Stackars Andreas”, säger Agda tyst, till ingen.")
  await story.say("keeper", "Var fick du dikten ifrån, Kullberg?")
  await story.testimony(
    "Pappret",
    [
      {
        text: "Jag hittade pappret på golvet i omklädningsrummet.",
        who: "kullberg",
      },
      {
        text: "Efter övningen, när ljuset kom tillbaka. Det låg bara där.",
        who: "kullberg",
      },
      {
        text: "Jag har aldrig rört någon annans skåp. Aldrig!",
        who: "kullberg",
      },
      {
        text: "Jag tänkte lämna tillbaka det. Till… ägaren.",
        who: "kullberg",
      },
    ],
    [
      {
        at: 0,
        evidence: ["poemsVivi"],
        run: async () => {
          await story.say(
            "keeper",
            "Dikterna läggs i fröken Strands skåp. Varje torsdag. Inte på golvet.",
          )
          await story.say("kullberg", "Då… föll den väl ut!")
        },
      },
      {
        at: 1,
        evidence: ["d2132"],
        run: async () => {
          await story.say(
            "keeper",
            "En skåpdörr öppnades i mörkret. Klockan 21:32. Inte efteråt.",
          )
          await story.say("kullberg", "Det kan ha varit vinden!")
        },
      },
      {
        at: 2,
        evidence: ["kronor"],
        final: true,
        run: async () => {
          await story.say(
            "keeper",
            "Du betalade mig två kronor för att nyckeltavlan skulle stå olåst under övningen.",
          )
          await story.say("kullberg", "Det… det var för min egen nyckel!")
          await story.say(
            "keeper",
            "Dikten låg i fröken Strands skåp. Inte i ditt.",
          )
          await story.say(
            "kullberg",
            "Ja, ja! Jag gick igenom skåpen i mörkret. Jag trodde att det var meddelanden. Samma skåp, samma torsdag, ett papper. Det ser ju ut som en brevlåda!",
          )
          story.gain("kullbergLockers")
        },
      },
    ],
    {
      hint: () =>
        story.say(
          "agda",
          "Vad betalade han dig för, lilla vän? Det är sällan folk betalar för ingenting.",
        ),
      lost: async () => {
        await story.say(
          "vivi",
          "Sluta fråga, badmästarn. Jag gör det själv. Det luktar ditt hårvatten i mitt skåp, Kullberg.",
        )
        await story.say(
          "kullberg",
          "Ja, ja! Jag gick igenom skåpen i mörkret! Jag trodde att det var meddelanden!",
        )
        story.gain("kullbergLockers")
      },
    },
  )
  await story.say("kullberg", "Men om dikterna bara var dikter…")
  await story.wait(800)
  await story.say("kullberg", "…då var det ju…")
  await story.narrate(
    "Kullberg blir grå i ansiktet. Han reser sig och går ut utan handduk, rakt ut i kylan.",
  )
  void story.walk("kullberg", floor(330))
  await story.wait(1200)
  await story.narrate(
    "Direktör Kallfors följer honom med blicken. Han räknar något tyst för sig själv.",
  )
  scene.remove("kullberg")
}
