import { channel, hands, ledger, poem } from "./art.ts"
import { FLOOR_Y } from "./layout.ts"
import { hideFace, lookAway, takePaper, throwCode } from "./moments.ts"
import { suspected } from "./paths.ts"
import { Whereabouts } from "./places.ts"
import { DOOR, SPOT } from "./scenery.ts"
import { floor, lower, openChapter, upper, type Ctx } from "./stage.ts"

/** What the one the keeper suspects does about being watched. */
const EYES = {
  agda: "Du håller ett öga på Agda. Hon märker det, och flyttar stickningen så att du ska se bättre.",
  kallfors:
    "Du håller ett öga på direktör Kallfors. Han nickar tillbaka, som om det hörde till dina uppgifter.",
  kullberg:
    "Du håller ett öga på herr Kullberg. Han skrattar åt något, fast ingen har sagt något.",
  pertti:
    "Du håller ett öga på Pertti. Han tittar tillbaka tills det är du som tittar bort.",
  vivi: "Du håller ett öga på Vivi Stern. Hon är van vid att folk tittar, men inte på det här sättet.",
}

export const ch1 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await openChapter(ctx, "ch1", {
    people: {
      agda: upper(0),
      kallfors: lower(4),
      kullberg: lower(1),
      // He keeps his eyes on the stones.
      pertti: { ...upper(1), flip: true },
      vivi: upper(3),
    },
  })
  scene.dress("vivi", "teary")
  story.observe = {
    agda: [
      {
        id: "agdaStill",
        text: "Agda stickar inte längre. Hon sitter med händerna i knät och tittar mot dörren.",
      },
      {
        id: "agdaRope",
        text: "Agda har brännsår efter ett rep i båda handflatorna. De ser värre ut än i eftermiddags.",
      },
    ],
    kallfors: [
      {
        id: "kallforsLower",
        text: "Han sitter längst ner, närmast dörren. ”Det är hjärtat”, säger han utan att någon har frågat. ”Läkaren har sagt till mig.”",
      },
      {
        id: "kallforsScar",
        text: "Ärret på vänster kind syns tydligt i värmen. ”Kälkolycka”, säger han innan du hinner fråga.",
      },
    ],
    kullberg: [
      {
        id: "kullbergRustle",
        text: "Kullberg trycker handduken mot magen. Den prasslar när han rör sig, som om det låg ett papper i den.",
      },
      {
        id: "kullbergTowel",
        text: "På handduken finns guldbjörnen med nyckeln och texten HOTEL LINDEN · BERLIN.",
      },
    ],
    pertti: [
      {
        id: "perttiCounts",
        text: "Pertti stirrar på stenarna och rör på läpparna. Han räknar långa och korta.",
      },
    ],
    vivi: [
      {
        id: "viviEyes",
        text: "Vivi är röd om ögonen. ”Det är ångan”, säger hon när hon ser att du tittar.",
      },
    ],
  }
  await story.radio(
    "Det här är Radiotjänst. En kallfront drar in över Mälardalen. Liljeholmsbron är öppen hela natten för ångaren Birgitta, som har frusit fast vid Långholmen. Trafiken väntas komma i gång igen i gryningen.",
  )
  await story.narrate(
    "Ingen vill vara ute i kylan, så alla sitter i bastun. På tredje brädan från kaminen sitter det ingen.",
  )
  await story.narrate(
    "Grinden till landgången har varit låst sedan före övningen, och direktören har nyckeln.",
  )
  story.gain("gate")
  await story.freeLook({
    button: "Gå vidare",
    label:
      "När ingen pratar kan du se dig omkring. Tryck på någon, eller dra med fingret.",
    lesson: true,
  })
  await story.say(
    "kallfors",
    "Mina damer och herrar. Vi är alla uppskakade, men nu måste vi ta det lugnt och sköta det här ordentligt.",
    "stern",
  )
  if (story.flags.objected)
    await story.say(
      "kallfors",
      "Badmästarn höll inte med mig vid stegen. Det är bra, då går vi igenom det ordentligt.",
      ["doubtful", "smug"],
    )
  if (story.flags.voice) {
    await story.say(
      "kallfors",
      "En sak till, för ordningens skull. Badmästarn var ute på däcket under larmet. Jag hörde dörren till vedboden.",
      ["thoughtful", "cold", "smug"],
    )
    story.gain("heardDoor", true)
    story.happened("caughtOutside", false)
    const all = ["kallfors", "kullberg", "vivi", "agda"] as const
    scene.turn("left", ...all)
    await story.narrate(
      "Alla tittar på dig. Det har aldrig hänt på sex år, och du tycker inte om det.",
      "everyone",
    )
    scene.turn("right", ...all)
  }
  await story.say(
    "kallfors",
    "I gryningen kommer polisen, och då är det bäst att vi alla säger samma sak. Därför tänkte jag gå igenom vad som hände.",
    "calm",
  )
  await story.thought(
    "Säger alla som han blir det en olycka. Polisen lyssnar inte på en ensam badmästare, så jag måste ha minst tre av de andra på min sida när de kommer.",
  )
  story.takeSides()
  let told = false
  /** Either lie leads here: there was someone else at the ladder. */
  const twoPeople = async () => {
    if (told) return
    told = true
    await story.say(
      "keeper",
      "Han var inte ensam. Jag skrapade däcket klockan nio, och efter det har två personer gått till stegen. Bara en av dem kom tillbaka.",
      "stern",
    )
    await story.say(
      "kallfors",
      "Såg ni fotspår i mörkret, med en lykta?",
      "doubtful",
    )
    await story.say(
      "kullberg",
      "Det kan ju ha varit vem som helst! Någon som kom från… från land!",
      ["scared", "thoughtful", "scared"],
    )
  }
  await story.testimony(
    "Olyckan",
    [
      {
        again: "Tre skopor, badmästarn. Som han brukar. Det vet ni ju redan.",
        feeling: "calm",
        more: [
          {
            feeling: "smug",
            text: "Jag frågade först och kastade sedan. Allt gick rätt till.",
            who: "kallfors",
          },
        ],
        text: "Herr Empsson tog sina tre skopor, som han brukar.",
        who: "kallfors",
      },
      {
        again: "Han tålde inte värmen, säger jag. Han blev yr.",
        feeling: "stern",
        more: [
          {
            feeling: ["thoughtful", "smug"],
            text: "Han var blek om näsan. Det såg ni väl själv, badmästarn.",
            who: "kallfors",
          },
          {
            feeling: "stern",
            text: "Det är han alltid, direktörn.",
            who: "agda",
          },
        ],
        mutters: { text: "Han? Yr?", who: "agda" },
        text: "Men i kväll tålde han inte värmen, och han blev yr.",
        who: "kallfors",
      },
      {
        again: "Han gick ut för att svalka sig. Det gör man när man är varm.",
        feeling: "calm",
        more: [
          {
            feeling: "smug",
            text: "Frisk luft, badmästarn. Det är det man har ett däck till.",
            who: "kallfors",
          },
          { feeling: "stern", text: "Tolv minus.", who: "pertti" },
        ],
        text: "Då gick han ut på däcket för att svalka sig.",
        who: "kallfors",
      },
      {
        again: "Han halkade. Is är halt, badmästarn.",
        feeling: "stern",
        more: [
          {
            feeling: ["stern", "angry"],
            text: "Is är halt. Det är ingenting att hålla förhör om.",
            who: "kallfors",
          },
        ],
        text: "Vid stegen halkade han och gick genom isen.",
        who: "kallfors",
      },
      {
        again: "Ensam, säger jag! Ingen såg och ingen hörde.",
        feeling: "calm",
        more: [
          {
            feeling: ["surprised", "smug"],
            text: "Hur jag vet det? Om någon hade sett något hade den väl sagt det.",
            who: "kallfors",
          },
          {
            feeling: ["scared", "uneasy"],
            text: "Ingen här har sett någonting! Inte jag i alla fall!",
            who: "kullberg",
          },
        ],
        mutters: { text: "Säger ni, ja.", who: "vivi" },
        text: "Han var ensam där ute. Ingen såg eller hörde något.",
        who: "kallfors",
      },
    ],
    [
      {
        at: 0,
        beside: true,
        evidence: ["d2131", "d2136"],
        run: () =>
          story.thought(
            "Någon kastade på när det var mörkt. Men då hade Tommy redan tagit sina tre skopor, strax efter nio. Så det här stämmer nog.",
          ),
      },
      {
        at: 1,
        evidence: ["neverFaints", "agdaRule"],
        run: async () => {
          await story.say(
            "keeper",
            "Han har inte svimmat på elva år. Det är därför han alltid har nöjt sig med tre skopor.",
            "sad",
          )
          await story.say(
            "kallfors",
            "Någon gång ska vara den första, badmästarn.",
            "smug",
          )
        },
      },
      {
        at: 2,
        evidence: ["coolsInside", "neverSwims"],
        run: async () => {
          await story.say(
            "keeper",
            "Tommy går aldrig ut på däcket. Han sitter alltid i omklädningsrummet och blundar när han ska svalka sig.",
            "stern",
          )
          await story.say(
            "agda",
            "Han doppade sig aldrig, inte en enda gång på elva år.",
            "sad",
          )
          await story.say(
            "kallfors",
            "Då var väl det också första gången. Fortsätt.",
            ["smug", "stern"],
          )
        },
      },
      {
        at: 4,
        evidence: ["sawFolding"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag gick ut. Det stod någon vid stegen och fällde ihop hans glasögon.",
            ["uneasy", "stern"],
          )
          await story.say(
            "kallfors",
            "Ni var där ute, det har jag redan sagt. Och det ni såg var en skugga. Det kommer polisen att få veta.",
            ["angry", "smug", "cold"],
          )
        },
      },
      {
        at: 4,
        evidence: ["faintBookkeeper"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde någon vid stegen säga att han var bokhållare. Vem sa han det till?",
            ["thoughtful", "stern"],
          )
          await story.say(
            "kallfors",
            "Till sig själv. Sådant händer när man är yr, badmästarn.",
            ["uneasy", "smug"],
          )
        },
      },
      {
        at: 4,
        evidence: [
          "d2140",
          "d2133",
          "d2137",
          "d2138",
          "d2139",
          "d2141",
          "d2135",
          "faintOars",
          "faintSneeze",
          "d2131",
          "d2132",
          "d2136",
          "d2143",
          "faintPaper",
          "faintWhisper",
        ],
        run: async () => {
          await story.say(
            "keeper",
            "Jag var vaken hela tiden. Det hände saker där ute i mörkret, och de hördes.",
            "stern",
          )
          await story.say(
            "kallfors",
            "Ni hörde flyglarmet, badmästarn. Man hör så mycket konstigt när det är mörkt.",
            "smug",
          )
        },
      },
      {
        at: 2,
        evidence: ["d2133"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde någon be om en pratstund ute på däcket. Han gick inte ut av sig själv.",
            "stern",
          )
          await story.say(
            "kallfors",
            "Folk pratar så mycket, badmästarn. Det behöver inte ha varit med honom.",
            "smug",
          )
        },
      },
      {
        at: 4,
        evidence: ["glasses"],
        run: async () => {
          await story.say(
            "keeper",
            "Hans glasögon låg hopfällda på isen.",
            "stern",
          )
          await story.say(
            "kallfors",
            "Det klarar man av på egen hand, badmästarn. Innan man halkar.",
            ["uneasy", "smug"],
          )
        },
      },
      {
        at: 4,
        evidence: ["d2134", "d2142"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde någon i träskor gå över däcket.",
            "stern",
          )
          await story.say(
            "kallfors",
            "Ni hörde is, badmästarn. Den knäpper så här års.",
            ["uneasy", "stern"],
          )
        },
      },
      {
        at: 4,
        evidence: ["heardDoor"],
        run: async () => {
          await story.say(
            "keeper",
            "Ni hörde ju dörren till vedboden, direktörn. Då var det någon som hörde något.",
            ["thoughtful", "smug"],
          )
          await story.say(
            "kallfors",
            "En dörr är inget vittne, badmästarn.",
            "stern",
          )
        },
      },
      {
        at: 4,
        evidence: ["printsTwo", "printsClogs", "printsBare"],
        final: true,
        hint: "Var Tommy verkligen ensam där ute? Jag skrapade ju däcket klockan nio, så alla spår måste ha kommit efter det.",
        run: twoPeople,
      },
      {
        at: 3,
        evidence: ["glasses", "sawFolding"],
        final: true,
        hint: "Halkade han verkligen? Tänk på vad som låg på isen, och hur det låg.",
        run: async () => {
          if (told) return
          await story.say(
            "keeper",
            "Hans glasögon låg hopfällda på isen. Man hinner inte fälla ihop glasögonen när man halkar.",
            ["thoughtful", "stern"],
          )
          await story.say(
            "kallfors",
            "Han var en ordningsam man. Det vet ni bättre än någon.",
            ["uneasy", "smug"],
          )
          await story.say(
            "keeper",
            "Ingen är så ordningsam att han fäller ihop glasögonen medan han ramlar. Det var någon annan som gjorde det.",
            ["doubtful", "stern"],
          )
          await story.say(
            "kallfors",
            "Vem skulle det ha varit? Han var ensam.",
            ["smug", "stern"],
          )
          await twoPeople()
        },
      },
    ],
    {
      over: [
        {
          feeling: ["tired", "smug"],
          text: "Då tar vi det från början igen, badmästarn. Lyssna den här gången.",
          who: "kallfors",
        },
        {
          feeling: ["tired", "angry"],
          text: "En gång till, då. Jag har hela natten på mig, men inte hela tålamodet.",
          who: "kallfors",
        },
        {
          feeling: "angry",
          text: "För allra sista gången, badmästarn!",
          who: "kallfors",
        },
      ],
      hint: () =>
        story.say(
          "agda",
          "Tänk på däcket, lilla vän. Du skrapade det ju klockan nio.",
          ["thoughtful", "sly"],
          "keeper",
        ),
      lost: async () => {
        await story.say(
          "kallfors",
          "Då säger vi det. Det var en olycka.",
          "smug",
        )
        await story.narrate(
          "De andra nickar, för det är enklast så. Bara Agda tittar ut mot däcket.",
          "everyone",
        )
      },
      need: 1,
    },
  )
  await story.thought(
    "Det fanns två spår till stegen. Den ena gick barfota och hade fyra tår på vänsterfoten. Den andra hade stora träskor och gick både dit och tillbaka.",
  )
  await story.deduce(
    "Vem var det som gick barfota? Välj två ledtrådar.",
    "printsBare",
    ["nineToes", "tommyToes", "glasses", "faintBookkeeper"],
    "bareTommy",
    "Den som gick barfota hade fyra tår på vänsterfoten. Vem här saknar en tå?",
  )
  await story.deduce(
    "Den som hade träskor gick tillbaka. Var är den personen nu? Välj två ledtrådar.",
    ["printsClogs", "d2142", "printsTwo"],
    "gate",
    "cameBack",
    "Grinden var låst under hela övningen, så ingen har kunnat gå i land.",
  )
  const aloud = await story.choose([
    "Säg det så att alla hör.",
    "Viska det till Agda.",
  ])
  if (aloud === 1) {
    await story.say(
      "agda",
      "Säg det så att alla hör, lilla vän. Annars är det ingen idé.",
      ["stern", "warm"],
    )
  }
  await story.say(
    "keeper",
    "Någon gick med honom till stegen,‖ och den personen är kvar här inne.",
    ["thoughtful", "stern"],
  )
  await story.narrate(
    "Ingen säger något. Det enda som hörs är knäppandet från kaminen.",
    "everyone",
  )
  story.sound("log", 0.6)
  await story.wait(1200)
  await story.say(
    "kallfors",
    "Det där är en allvarlig anklagelse, badmästarn. Glöm inte vem som betalar er lön. Vi ses här igen klockan tolv, och ingen får lämna pontonen.",
    ["angry", "cold", "stern"],
  )
  await story.thought(
    "Pertti blev rädd när Tommy räknade hans kast. Kullberg har femhundra kronor som han inte kan förklara. Vivi hotade honom. Agda var ute vid stegen. Och direktören ville ha det mörkt.",
  )
  await story.suspect("Vem tror du själv att det var?")
  void story.walk("kallfors", floor(300))
  await story.wait(1600)
  scene.hiss()
  story.sound("hiss")
  await story.narrate(
    "Hans träskor klapprar över däcket, och under pontonen väser Gunde.",
  )
}

/** What the keeper knows of the dark at midnight, before anyone is asked. */
const inTheDark = () => {
  const places = new Whereabouts()
  places.settle("tommy", "ladder")
  places.settle("keeper", "woodshed")
  places.note(
    "sauna",
    "21:31 kastade någon på.",
    "21:36 var det någon annan som kastade på.",
  )
  places.note(
    "lockers",
    "21:32 öppnade någon ett skåp.",
    "21:33 bad någon en annan att följa med ut.",
  )
  places.note(
    "deck",
    "21:34 gick två förbi, en i träskor och en barfota.",
    "21:38 lyste det blått.",
  )
  places.note(
    "ladder",
    "21:39 sprack isen.",
    "21:40 ropade Tommy på mig. Någon var där med honom.",
  )
  places.note(
    "woodshed",
    "Här stod jag och eldade.",
    "21:40 pratade Agda med mig utanför dörren.",
  )
  return places
}

/** Everyone says where they were, and one of the places does not add up. */
const hearing = async ({ story }: Ctx, places: Whereabouts) => {
  await story.say("pertti", "Bastun. Ensam.", "stern")
  places.claims("pertti", "sauna", "”Bastun. Ensam.”")
  await story.say("kullberg", "Så pratsam!", "happy")
  await story.say(
    "vivi",
    "Jag satt i omklädningsrummet och väntade på att ljuset skulle komma tillbaka.",
    "tired",
  )
  places.claims("vivi", "lockers", "”Jag väntade på ljuset.”")
  await story.say(
    "kullberg",
    "Jag var ute på däcket och tittade på stjärnorna! När hela stan är mörklagd ser man dem så bra.",
    "happy",
  )
  places.claims("kullberg", "deck", "”Jag tittade på stjärnorna!”")
  await story.say(
    "agda",
    "Jag satt på däcket och stickade. Det klarar jag utan att se något.",
    "warm",
  )
  places.claims("agda", "deck", "”Jag satt och stickade.”")
  await story.say(
    "kallfors",
    "Jag satt i omklädningsrummet och skrev i loggboken, som jag brukar.",
    "stern",
  )
  places.claims("kallfors", "lockers", "”Jag skrev i loggboken.”")
  for (;;) {
    const at = await story.where(
      "Vilken plats stämmer inte med det du hörde?",
      {
        answer: "sauna",
        hint: "Hur många var det som kastade på när det var mörkt?",
      },
    )
    if (at === "sauna") break
    if (at === "lockers") {
      await story.say(
        "keeper",
        "Då satt ni där båda två. Hörde ni varandra?",
        "thoughtful",
      )
      await story.say("vivi", "Jo då. Direktören andades.", ["uneasy", "sly"])
      await story.say(
        "kallfors",
        "Fröken Stern satt så tyst att jag inte märkte henne.",
        "smug",
      )
      await story.thought(
        "Hon hörde honom andas, och han märkte henne inte ens. Så trevligt de verkar ha haft det.",
      )
      places.note(
        at,
        "Vivi säger att hon hörde Kallfors. Han märkte inte henne.",
      )
    }
    if (at === "deck") {
      await story.say(
        "keeper",
        "Då måste du ha sett Agda, Kullberg.",
        "thoughtful",
      )
      await story.say(
        "kullberg",
        "Javisst! Hon satt ju där… där hon brukar sitta!",
        ["happy", "uneasy"],
      )
      await story.say(
        "agda",
        "Och herr Kullberg stod så stilla att jag inte såg honom alls.",
        "sly",
      )
      await story.say("kullberg", "Precis! Alldeles stilla!", "happy")
      places.note(at, "Agda säger att hon inte såg Kullberg.")
    }
    if (at === "woodshed") {
      await story.say(
        "keeper",
        "Klockan 21:40 var du vid vedboden, Agda. Du pratade med mig.",
        "doubtful",
      )
      await story.say(
        "agda",
        "Stickningen hade jag med mig, lilla vän.",
        "uneasy",
      )
    }
    if (at === "ladder")
      await story.thought(
        "Ingen säger att de var vid stegen. Men någon stod där med Tommy.",
      )
  }
  await story.cutIn()
  await story.say(
    "keeper",
    "Du var inte ensam. Jag hörde att det var två som kastade på. Vem var den andra, Pertti?",
    ["stern", "thoughtful", "stern"],
  )
  await story.narrate(
    "Pertti tittar på stenarna, och Vivi tittar på dörren.",
    "everyone",
  )
}

/** The keeper asks with water, and has to look at the right one. */
const whoAnswers = async (ctx: Ctx) => {
  const { story } = ctx
  const left: ("agda" | "kullberg" | "vivi")[] = ["agda", "kullberg", "vivi"]
  for (;;) {
    const who = await story.pick("Vem tittar du på när du frågar?", left)
    await throwCode(ctx, "..-")
    await story.wait(700)
    for (const knock of "-.--") {
      story.sound("rap", knock === "-" ? 1 : 0.4)
      await story.wait(knock === "-" ? 700 : 320)
    }
    if (who === "vivi") return
    left.splice(left.indexOf(who), 1)
    await story.narrate(
      who === "agda"
        ? "Någon knackar på laven. Men det är inte Agda, för hon har händerna fulla med stickningen."
        : "Någon knackar på laven. Men det är inte Kullberg, för han håller i handduken med båda händerna.",
      who,
    )
  }
}

export const ch2 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await openChapter(ctx, "ch2", {
    people: {
      agda: { ...upper(0), hold: "knitting" },
      kallfors: lower(4),
      kullberg: lower(0),
      // Next to Vivi, and careful not to look at her.
      pertti: { ...upper(3), flip: true },
      vivi: upper(4),
    },
  })
  story.observe = {
    agda: [
      {
        id: "agdaIce",
        steamy: channel,
        text: "Agda har suttit och tittat ut mot isen hela kvällen, så du torkar av rutan och tittar ut, du också. Långt där ute går en mörk ränna i isen, som om någon hade rott där.",
      },
    ],
    kallfors: [
      {
        id: "kallforsCold",
        text: "Han har ställt träskorna prydligt vid dörren. ”Jag fryser om fötterna”, säger han. ”Det har jag alltid gjort.”",
      },
      {
        id: "kallforsCounts",
        text: "Han räknar hur många som är här, och du ser hur läpparna rör sig. Han kommer till fem.",
      },
    ],
    kullberg: [
      {
        id: "kullbergSun",
        text: "Kullberg är solbränd, och svetten rinner om honom.",
      },
    ],
    pertti: [
      {
        id: "perttiCounts",
        text: "Pertti har satt sig bredvid Vivi. Han är väldigt noga med att inte titta på henne.",
      },
    ],
    vivi: [
      {
        id: "viviExits",
        text: "Vivi har satt sig bredvid Pertti, närmast dörren. Hon ser sig om efter fler vägar ut, men det finns ingen.",
      },
    ],
  }
  const places = inTheDark()
  story.places(places)
  story.heat(1)
  await story.radio(
    "Klockan är tolv. Ångaren Birgitta sitter fortfarande fast, och bron är öppen tills vidare.",
    true,
  )
  const eyes = suspected(story.flags)
  if (eyes) await story.narrate(EYES[eyes])
  await story.task("Lägg in mer ved", SPOT.stove, { act: "stoke" })
  scene.cast("keeper", SPOT.bucket)
  await story.say(
    "kullberg",
    "Att ni orkar sitta uppe så här sent, fru Wallin! Ni som är sextioåtta!",
    "happy",
    "agda",
  )
  await story.say(
    "agda",
    "Det är stickningen som håller mig vaken, herr Kullberg.",
    "sly",
  )
  await story.thought(
    "Sextioåtta? Till mig sa hon att hon var åttioett. Varför ljuger man om det?",
  )
  story.gain("agdaAge")
  await story.say(
    "agda",
    "Om du vill veta vad folk gjorde när det var mörkt får du fråga dem, lilla vän. Men lägg märke till vad de inte säger också.",
    ["thoughtful", "sly"],
    "keeper",
  )
  await story.freeLook({ button: "Börja fråga" })
  await story.narrate(
    "I sex år har du sagt herr och fru till dem. I natt säger du du, till alla utom direktören.",
    "everyone",
  )
  await story.say(
    "keeper",
    "Var höll ni hus vid halv tio, när det blev mörkt?",
    "stern",
  )
  await hearing(ctx, places)
  await story.say("keeper", "Är du spion, Pertti?", "stern")
  await story.wait(900)
  await story.narrate(
    "Pertti svarar inte. Hans fyra ord är slut för länge sedan. Men när det är riktigt varmt brukar han klämma fram ett femte.",
    "pertti",
  )
  await story.thought(
    "Om det är riktigt varmt, ja. Då kanske han berättar sanningen.",
  )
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
      await story.say("keeper", "Får jag kasta på?", "calm")
      await story.say("agda", "Kasta på, lilla vän.", "warm")
      await story.say("kullberg", "Ja, för Guds skull.", "tired")
      await story.say("kallfors", "Två skopor, inte fler.", "stern")
    } else if (way === 1 && !rude) {
      rude = true
      await story.say("kallfors", "Man FRÅGAR först, badmästarn!", "angry")
    }
    const before = heat
    heat += await story.throwWater("steam", true)
    story.heat(heat)
    if (before < 2) {
      story.bubble("kullberg", "Puh!")
      await story.say("kallfors", "Varmt det är i kväll.", "uneasy")
      story.gain("kallforsWords")
    }
    if (before < 3 && heat >= 3) {
      await story.say("kallfors", "Ni får ursäkta mig. Det är hjärtat.", [
        "uneasy",
        "tired",
      ])
      void story.walk("kallfors", floor(300))
      story.gain("kallforsHeat")
      await story.wait(600)
    }
  }
  await story.wait(500)
  await story.outburst("vivi", "JAG KOKAR JU, FÖR TUSAN!")
  await story.stillness(900)
  await story.say("pertti", "~…‖Ja.", ["uneasy", "stern"])
  const why = await story.choose(["”Varför?”", "”Hur?”"])
  const reason = () =>
    story.say(
      "pertti",
      "Finland vill ut ur kriget. Någon måste fråga Moskva hur.",
      ["tired", "stern"],
    )
  if (why === 0) await reason()
  await story.say(
    "pertti",
    "Vi pratar med vatten, för här kan vem som helst lyssna. Korta och långa kast. Jag frågade om vi var ensamma, och jag fick ett ja.",
    ["stern", "thoughtful"],
  )
  if (why === 1) await reason()
  await story.narrate(
    "Pertti har sagt mer i natt än på hela förra året. Nu måste det vara allvar.",
  )
  await story.thought(
    "Det var någon som svarade honom. Om jag frågar på samma sätt kanske den personen svarar igen.",
  )
  await whoAnswers(ctx)
  await story.narrate(
    "Någon knackar på laven till svar. Vivi tittar på sin egen hand som om den tillhörde någon annan.",
    "vivi",
  )
  await story.say(
    "vivi",
    "Ja, det var jag. Vi satt här i mörkret och kastade vatten som två idioter.",
    ["surprised", "tired"],
  )
  await story.say(
    "vivi",
    "Men det var inte jag som dödade er bokhållare. Jag sa åt honom att hålla sig undan, och mer var det inte.",
    ["stern", "sad"],
  )
  story.gain("perttiVivi")
  places.settle("pertti", "sauna")
  places.settle("vivi", "sauna")
  await story.wherever("Nu vet jag var två av dem var.", "sauna")
  await story.say("kullberg", "Är ni spioner? På mitt torsdagsbad!", [
    "surprised",
    "angry",
  ])
  scene.cast("kallfors", floor(300))
  await story.walk("kallfors", lower(4), "sit")
  await story.say(
    "kallfors",
    "Jaha, då har vi två spioner och en olycka. Det kommer polisen att uppskatta.",
    "smug",
  )
  await story.say(
    "kallfors",
    "Jag satt som sagt i omklädningsrummet och skrev i loggboken. Där står det svart på vitt.",
    ["stern", "smug"],
  )
  await story.closeup(
    ledger(),
    "”21:45. Övning genomförd. Allt i ordning.” Handstilen är prydlig och raden är alldeles rak.",
  )
  story.gain("kallforsAlibi")
  await story.thought(
    "Vivi var aldrig i omklädningsrummet. Då är det bara direktören själv som säger att han satt där.",
  )
  if (story.has("ledgerTime")) {
    const ask = await story.choose([
      "Säg ingenting än.",
      "Fråga om klockan 21:28.",
    ])
    if (ask === 1) {
      await story.say(
        "keeper",
        "Men jag såg er slå igen loggboken redan klockan 21:28, direktörn.",
        "doubtful",
      )
      await story.say(
        "kallfors",
        "Jag tycker om att vara ute i god tid, badmästarn. Det kallas planering.",
        ["uneasy", "smug"],
      )
    }
  }
  story.heat(null)
  scene.setPose("kullberg", "wipe")
  await story.narrate(
    "Kullberg torkar sig i pannan med handduken, och då prasslar det i den. Han trycker den snabbt mot magen igen.",
    "kullberg",
  )
  scene.setPose("kullberg", "sit")
  story.gain("kullbergRustle")
  scene.setBase(null)
  await story.task("Fyll hinken vid stegen", SPOT.ladder, { act: "fill" })
  scene.dress("vivi", "shawl")
  await story.walk("vivi", floor(SPOT.ladder.x - 16))
  scene.fume("vivi")
  await story.narrate(
    "Vivi har följt efter dig ut. Hon har sjalen om axlarna och det ryker om henne i kylan.",
  )
  await story.say(
    "vivi",
    "Direktören vet att vi pratade med varandra, men inte vad vi sa. Om det kommer ut kan en man i Helsingfors få sätta livet till.",
    ["stern", "uneasy"],
  )
  await story.say(
    "vivi",
    "Men du stod och lyssnade i mörkret, och nu har Pertti lärt dig koden. Hur mycket minns du av det du hörde?",
    ["doubtful", "stern"],
  )
  const hold = await story.choose([
    "”Ingenting alls. Det var ju mörkt.”",
    "”Vartenda kast.”",
  ])
  if (hold === 1) story.happened("threatenedViviAndPertti")
  if (hold === 0) {
    await story.say("keeper", "Ingenting alls. Det var ju mörkt.", "uneasy")
    await story.say(
      "vivi",
      "Du är usel på att ljuga, badmästarn. Fast jag har stått på scen med sämre.",
      ["doubtful", "sly"],
    )
    await story.wait(700)
    await story.say("vivi", "Tack.", "warm")
    return
  }
  await story.say(
    "keeper",
    "Vartenda kast. När polisen kommer ställer ni upp och vittnar, du och Pertti. Annars berättar jag vad ni sa till varandra.",
    ["stern", "stern", "cold"],
  )
  await story.wait(900)
  await story.say("vivi", "Jaså, du är en sådan.", "cold")
  await story.narrate(
    "Hon drar sjalen tätare om sig. Hon låter inte arg, utan mer som om hon räknar på något.",
  )
  await story.say(
    "vivi",
    "Då ska du få en sak till på köpet. Klockan 21:33 hörde jag någon i träskor gå från omklädningsrummet. Ut, inte in.",
    ["sly", "thoughtful", "stern"],
  )
  story.gain("viviHeard")
  await story.say("vivi", "Vi ska vittna. Det var väl det du ville.", [
    "stern",
    "cold",
  ])
}

export const ch3 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await openChapter(ctx, "ch3", {
    people: {
      agda: { ...upper(0), hold: "knitting" },
      kallfors: lower(4),
      kullberg: { ...lower(1), pose: "sleep" },
      pertti: upper(1),
      vivi: upper(4),
    },
  })
  scene.dress("vivi", "teary")
  story.observe = {
    agda: [
      {
        id: "agdaScarf",
        text: "Agda har börjat sticka igen: en rät, fyra aviga, en rät, fyra aviga. Hon räknar maskorna tyst för sig själv.",
      },
    ],
    vivi: [
      {
        id: "viviEyes",
        text: "Vivi har satt sig så långt från de andra som det går. Hon har inte brytt sig om att bättra på sminket.",
      },
    ],
  }
  await story.radio(
    "Det här är Radiotjänst. Isbrytaren Atle är på väg från Norrköping. I Stockholm är det fjorton minusgrader, och det väntas bli ännu kallare.",
  )
  await story.narrate(
    "Kullberg har somnat på den nedre laven med öppen mun. Handduken har glidit ner, och ett hopvikt papper sticker fram.",
  )
  await story.task("Ta pappret ur Kullbergs handduk", {
    x: lower(1).x,
    y: SPOT.deck.y,
  })
  await takePaper(scene)
  await story.say("kullberg", "Va? Det där är mitt! Eller… jag hittade det!", [
    "surprised",
    "scared",
    "uneasy",
  ])
  await story.narrate(
    "Det är en dikt på ett hopvikt papper. Överst står det ”Till fröken S.”",
  )
  const aloud = await story.choose(["Läs dikten högt.", "Läs dikten tyst."])
  if (aloud === 1)
    await story.say("vivi", "Nej, läs den högt. Den är väl till mig?", [
      "stern",
      "doubtful",
    ])
  story.music("poem")
  await story.closeup(poem(), "Du läser dikten högt, och ingen avbryter dig.")
  story.gain("poem")
  story.sound("log", 0.5)
  await story.wait(1400)
  await story.say(
    "vivi",
    "Hundrafyrtiotre torsdagar.‖ Det var inga hot. Det var ju…‖ det här.",
    ["surprised", "sad"],
  )
  await story.say("vivi", "Och jag sa åt honom att sluta förfölja mig.", "sad")
  scene.hold("keeper", null)
  void lookAway(scene, "left", "pertti", "kullberg", "agda")
  await hideFace(scene, true)
  await story.narrate(
    "Vivi drar handduken över ansiktet. Alla tittar åt ett annat håll.",
    "everyone",
  )
  void lookAway(scene, "right", "agda", "pertti", "kullberg")
  await story.deduce(
    "Vem har skrivit dikten? Välj två ledtrådar.",
    "poem",
    "bun",
    "poemsTommy",
    "Titta på handstilen. Var brukar du se den varje torsdag?",
    {
      stopFollowing:
        "Han följde efter henne varje torsdag, så det kan mycket väl vara han. Men det bevisar inte vem som höll i pennan.",
    },
  )
  await story.closeup(
    hands(story.name),
    "Handstilen lutar likadant och har samma öglor. Det är Tommy som har skrivit båda.",
  )
  await story.thought(
    "Tommy var ingen spion. Han var bara kär. Varför skulle någon vilja döda honom?",
  )
  await hideFace(scene, false)
  await story.say(
    "kullberg",
    "Kär i hemlighet, och så la han allt han ägde på en cykel. Stackars karl.",
    ["thoughtful", "sad"],
  )
  await story.say("pertti", "Cykel.", "sad")
  await story.narrate(
    "”Stackars Tommy”, säger Agda tyst för sig själv.",
    "agda",
  )
  story.music("night")
  await story.say(
    "keeper",
    "Var fick du tag på dikten, Kullberg?",
    "stern",
    "kullberg",
  )
  let confessed = false
  /** Any of his lies leads here: he went through the lockers. */
  const confess = async () => {
    if (confessed) return
    confessed = true
    await story.say(
      "keeper",
      "Du gav mig två kronor för att jag inte skulle låsa nyckelskåpet under övningen.",
      "stern",
    )
    await story.say(
      "kullberg",
      "Det… det var ju för min egen nyckel!",
      "uneasy",
    )
    await story.say(
      "keeper",
      "Men dikten låg i fröken Sterns skåp, inte i ditt.",
      "stern",
    )
    await story.say(
      "kullberg",
      "Ja, ja, jag erkänner! Jag letade igenom skåpen när det var mörkt. Det låg ett papper i samma skåp varje torsdag, så jag trodde att det var hemliga meddelanden!",
      ["scared", "uneasy", "shy"],
    )
    story.gain("kullbergLockers")
  }
  await story.testimony(
    "Pappret",
    [
      {
        again: "På golvet, badmästarn! Golvet i omklädningsrummet!",
        feeling: "surprised",
        more: [
          {
            feeling: ["happy", "thoughtful", "uneasy"],
            text: "Precis där! Vid bänken! Eller möjligen vid den andra bänken!",
            who: "kullberg",
          },
        ],
        text: "Jag hittade pappret på golvet i omklädningsrummet.",
        who: "kullberg",
      },
      {
        again: "Efter övningen! Då var det ljust, och då låg det där!",
        feeling: "thoughtful",
        more: [
          {
            feeling: ["surprised", "uneasy"],
            text: "Jag tänkte: nämen, ett papper! Precis så tänkte jag!",
            who: "kullberg",
          },
          { feeling: "doubtful", text: "Hm.", who: "pertti" },
        ],
        mutters: { text: "Jaha, du.", who: "agda" },
        text: "Det var efter övningen, när ljuset hade kommit tillbaka. Det låg bara där.",
        who: "kullberg",
      },
      {
        again: "Aldrig ett enda skåp! Utom mitt eget, och det knappt!",
        feeling: "stern",
        more: [
          {
            feeling: ["scared", "uneasy"],
            text: "Jag har knappt öppnat mitt eget! Fråga vem som helst!",
            who: "kullberg",
          },
          {
            feeling: ["doubtful", "sly"],
            text: "Vem ska vi fråga, menar ni? Det var ju mörkt.",
            who: "vivi",
          },
        ],
        text: "Jag har aldrig öppnat någon annans skåp. Aldrig!",
        who: "kullberg",
      },
      {
        again: "Lämna tillbaka det, ja! Jag skulle precis göra det!",
        feeling: "warm",
        more: [
          {
            feeling: "uneasy",
            text: "Vem det nu är! Det stod ju inget namn på det!",
            who: "kullberg",
          },
          { feeling: "sad", text: "Nej. Det gör det aldrig.", who: "vivi" },
        ],
        text: "Jag tänkte lämna tillbaka det till… den som ägde det.",
        who: "kullberg",
      },
    ],
    [
      {
        at: 0,
        evidence: ["poemsVivi", "poem", "poemsTommy"],
        run: async () => {
          await story.say(
            "keeper",
            "Dikterna ligger alltid i fröken Sterns skåp på torsdagarna, inte på golvet.",
            "stern",
          )
          await story.say("kullberg", "Då… har den väl ramlat ut!", [
            "scared",
            "uneasy",
          ])
        },
      },
      {
        at: 1,
        evidence: ["d2132", "faintPaper"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde en skåpdörr öppnas klockan 21:32. Då var det fortfarande mörkt.",
            ["thoughtful", "stern"],
          )
          await story.say("kullberg", "Det kan väl ha varit vinden!", "uneasy")
        },
      },
      {
        at: 2,
        evidence: ["d2132", "faintPaper"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde någon vid skåpen när det var mörkt.",
            "stern",
          )
          await story.say(
            "kullberg",
            "Det kan ha varit mitt eget skåp! Man får väl öppna sitt eget skåp!",
            ["uneasy", "angry"],
          )
        },
      },
      {
        at: 3,
        evidence: ["kullbergRustle"],
        run: async () => {
          await story.say(
            "keeper",
            "Du har haft det i handduken hela kvällen. Det prasslar om dig.",
            ["stern", "doubtful"],
          )
          await story.say("kullberg", "Jag väntade på rätt tillfälle!", "shy")
        },
      },
      {
        at: 2,
        evidence: ["kronor", "poemsVivi"],
        final: true,
        hint: "Kullberg säger att han aldrig har öppnat någon annans skåp. Men vad var det han betalade mig för?",
        run: confess,
      },
      // The money says as much about how he came by it, whatever he says.
      ...[0, 1].map((at) => ({
        at,
        evidence: ["kronor" as const],
        final: true as const,
        hint: "Låg pappret verkligen bara där? Tänk på vad det var Kullberg betalade mig för.",
        run: confess,
      })),
    ],
    {
      warm: true,
      over: [
        {
          feeling: ["surprised", "uneasy", "happy"],
          text: "Från början? Ja, ja! Gärna!",
          who: "kullberg",
        },
        {
          feeling: ["uneasy", "happy"],
          text: "Jag säger samma sak varje gång! Då måste det ju vara sant!",
          who: "kullberg",
        },
        {
          feeling: "uneasy",
          text: "Kan vi inte prata om något annat?",
          who: "kullberg",
        },
      ],
      hint: () =>
        story.say(
          "agda",
          "Vad var det han betalade dig för, lilla vän? Folk betalar sällan för ingenting.",
          ["thoughtful", "sly"],
          "keeper",
        ),
      lost: async () => {
        await story.say(
          "vivi",
          "Låt mig ta det här, badmästarn. Det luktar ditt hårvatten i mitt skåp, Kullberg.",
          ["stern", "cold"],
        )
        await story.say(
          "kullberg",
          "Ja, ja, jag erkänner! Jag letade igenom skåpen när det var mörkt! Jag trodde att det var hemliga meddelanden!",
          ["scared", "uneasy", "shy"],
        )
        story.gain("kullbergLockers")
      },
      need: 1,
    },
  )
  await story.say(
    "kullberg",
    "Men om dikterna bara var dikter… då var det ju…",
    ["thoughtful", "scared"],
  )
  scene.dress("kullberg", "bare")
  scene.showTowel(lower(1))
  void story.walk("kullberg", floor(330))
  await story.narrate(
    "Kullberg bleknar. Han reser sig och går rakt ut i kylan utan handduk.",
    "everyone",
  )
  const after = await story.choose(["Gå efter honom.", "Låt honom gå."])
  if (after === 0)
    await story.say(
      "kallfors",
      "Låt honom vara, badmästarn. Han behöver nog lite luft.",
      "smug",
    )
  const vivi = scene.position("vivi")
  scene.showTowel(null)
  scene.setDoor(true)
  if (vivi)
    await scene.toss(
      ["towel"],
      { x: vivi.x + 8, y: vivi.y - 14 },
      { x: DOOR.x + 14, y: FLOOR_Y - 8 },
      { arc: 16, s: 0.8 },
    )
  scene.setDoor(false)
  await story.narrate(
    "Vivi slänger ut handduken på däcket efter honom.",
    "vivi",
  )
  await story.narrate(
    "Direktör Kallfors ser efter honom och räknar något tyst för sig själv.",
    "kallfors",
  )
  scene.remove("kullberg")
}
