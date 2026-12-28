import { channel, hands, ledger, poem } from "./art.ts"
import { FLOOR_Y } from "./layout.ts"
import { comeFor, hideFace, lookAway, takePaper, throwCode } from "./moments.ts"
import { suspected } from "./paths.ts"
import { DOOR, SPOT } from "./scenery.ts"
import { floor, lower, openChapter, upper, type Ctx } from "./stage.ts"

/** What came out about each in the quarrel, so nobody has to recall it. */
const AGAINST = {
  agda: "Bröt upp isen vid stegen",
  kallfors: "Ville ha det mörkt",
  kullberg: "Kan inte förklara 500 kronor",
  pertti: "Blev vit när Tommy räknade",
  vivi: "Hotade Tommy",
}

/** What the one the keeper suspects does about being watched. */
const EYES = {
  agda: "Du håller ett öga på Agda. Hon märker det, och flyttar stickningen så att du ska se bättre.",
  kallfors:
    "Du håller ett öga på direktör Kallfors. Han nickar tillbaka, som om det hörde till dina uppgifter.",
  kullberg:
    "Du håller ett öga på herr Bullberg. Han skrattar åt något, fast ingen har sagt något.",
  pertti:
    "Du håller ett öga på Pertti. Han tittar tillbaka tills det är du som tittar bort.",
  vivi: "Du håller ett öga på Vivi Stern. Hon är van vid att folk tittar, men inte på det här sättet.",
}

/** The director's version, and the place that says something else. */
const accident = async ({ story }: Ctx) => {
  await story.where("Vilken plats visar att det inte stämmer?", {
    said: {
      text: "Han var ensam där ute. Ingen såg eller hörde något.",
      who: "kallfors",
    },
    answer: "ladder",
    hint: "Hur många gick till stegen, och hur många kom tillbaka?",
    replies: {
      sauna:
        "Någon kastade på när det var mörkt. Men då satt Tommy redan i omklädningsrummet och svalkade sig.",
      lockers: async () => {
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
      deck: async () => {
        await story.say(
          "keeper",
          "Jag hörde någon i träskor gå över däcket.",
          "stern",
        )
        await story.say(
          "kallfors",
          "Ni hörde is, badmästarn. Den knäpper så här års.",
          ["thoughtful", "stern"],
        )
        // Two people went by there, so he was not alone.
        return "enough"
      },
      woodshed: async () => {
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
  })
}

/**
 * Everyone passes the blame on to the next, and so tells what there is to hold
 * against each of them. It has to have been said before the keeper is asked
 * whom they suspect.
 */
const quarrel = async ({ story }: Ctx) => {
  await story.say(
    "kallfors",
    "Träskor? Herr Bullberg lånar ett par av våra varje torsdag.",
    ["surprised", "smug"],
    "kullberg",
  )
  story.gain("kullbergClogs")
  await story.say(
    "kullberg",
    "De är så stora att jag knappt kan gå i dem! Och det var fröken Stern som hotade honom!",
    ["scared", "angry"],
  )
  await story.say(
    "vivi",
    "Jag sa åt honom att sluta förfölja mig. Varje torsdag satt han här, och varje lördag stod hans racercykel utanför klubben.",
    ["angry", "uneasy"],
  )
  story.gain("stopFollowing")
  await story.say(
    "vivi",
    "Och ni då, herr Bullberg? Han skötte era böcker och hittade femhundra kronor som ni inte kunde förklara.",
    ["cold", "sly"],
    "kullberg",
  )
  story.gain("kullbergBooks")
  await story.say(
    "kullberg",
    "Han frågade om dem, ja! Man slår väl inte ihjäl sin bokhållare för en fråga! Då skulle det inte finnas några kvar!",
    ["scared", "angry", "uneasy"],
  )
  await story.say(
    "kullberg",
    "Fråga Pertti i stället! Empsson räknade hans kast, och då blev han vit i ansiktet.",
    ["scared", "uneasy"],
    "pertti",
  )
  story.gain("tommyCounts")
  await story.say("pertti", "Han räknade rätt.", "cold")
  await story.say(
    "kallfors",
    "Och vem var det som bröt upp isen vid stegen, fru Wallin?",
    "smug",
    "agda",
  )
  await story.say(
    "agda",
    "Det var jag, som alltid. Men jag går barfota. Vem är det som går i träskor och ville ha det mörkt, direktörn?",
    ["calm", "sly"],
    "kallfors",
  )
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
        text: "Agda har färska brännsår efter ett rep i båda handflatorna.",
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
        text: "Bullberg trycker handduken mot magen. Den prasslar när han rör sig, som om det låg ett papper i den.",
      },
      {
        id: "kullbergTowel",
        text: "På handduken finns guldbjörnen med nyckeln och texten HOTEL LINDEN · BERLIN.",
      },
    ],
    pertti: [
      {
        id: "perttiCounts",
        text: "Pertti stirrar på stenarna och rör på läpparna, som om han räknade något.",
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
    "Ingen vill vara ute i kylan, så alla sitter i bastun. Men på Tommys plats, tredje brädan från kaminen, sitter det ingen.",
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
      "Badmästarn höll inte med mig vid stegen. Det är bra, då tar vi det en gång till.",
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
    "Säger alla att det var en olycka så blir det en olycka. Polisen lyssnar inte på en ensam badmästare, så jag måste ha minst tre av de andra på min sida när de kommer.",
  )
  story.takeSides()
  await story.say(
    "kallfors",
    "Herr Empsson tog sina tre skopor, som han brukar.",
    "calm",
  )
  story.bubble("agda", "Han? Yr?")
  await story.say(
    "kallfors",
    "Men i kväll tålde han inte värmen, och han blev yr.",
    "stern",
  )
  await story.say(
    "kallfors",
    "Han var blek om näsan. Det såg ni väl själv, badmästarn.",
    ["thoughtful", "smug"],
  )
  await story.say("agda", "Det är han alltid, direktörn.", "stern", "kallfors")
  await story.say(
    "kallfors",
    "Då gick han ut på däcket för att svalka sig, och vid stegen halkade han och gick genom isen.",
    "stern",
  )
  story.bubble("vivi", "Säger ni, ja.")
  await story.say(
    "kallfors",
    "Han var ensam där ute. Ingen såg eller hörde något.",
    "calm",
  )
  await accident(ctx)
  await story.cutIn("NU LJUGER DU!", "objection", "kallfors")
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
    "keeper",
    "Hans glasögon låg hopfällda på isen.",
    "thoughtful",
  )
  await story.say(
    "kallfors",
    "Han var en ordningsam man. Det vet ni bättre än någon.",
    ["calm", "smug"],
  )
  await story.say(
    "keeper",
    "Ingen är så ordningsam att han fäller ihop glasögonen medan han ramlar.",
    "stern",
  )
  await story.say(
    "kullberg",
    "Det kan ju ha varit vem som helst! Någon som kom från… från land!",
    ["scared", "thoughtful", "scared"],
  )
  story.learn("someoneWithTommy")
  await story.wherever("Någon stod vid stegen med Tommy.", "ladder")
  await story.thought(
    "Det fanns två spår till stegen. Den ena gick barfota och hade fyra tår på vänsterfoten. Den andra hade stora träskor.",
  )
  await story.who(
    "Vem var det som gick barfota?",
    ["agda", "kullberg", "pertti", "tommy", "vivi"],
    "tommy",
    "bareTommy",
    "Den som gick barfota hade fyra tår på vänsterfoten. Vem här saknar en tå?",
  )
  await story.answer(
    "Vart tog den med träskorna vägen?",
    "cameBack",
    [
      {
        text: "Hem för att sova",
        why: "Grinden var låst under hela övningen, så ingen har kunnat gå i land.",
      },
      { text: "Tillbaka in till oss" },
      {
        text: "Ner i vattnet",
        why: "Träskorna gick tillbaka från stegen. Det var bara Tommy som inte gjorde det.",
      },
    ],
    "Spåren efter träskorna går tillbaka från stegen. Och grinden var låst.",
  )
  await story.say(
    "keeper",
    "Någon i träskor gick med honom till stegen,‖ och den personen är kvar här inne.",
    ["thoughtful", "stern"],
  )
  await story.narrate(
    "Ingen säger något. Det enda som hörs är knäppandet från kaminen.",
    "everyone",
  )
  story.sound("log", 0.6)
  await story.wait(1200)
  await quarrel(ctx)
  await story.say(
    "kallfors",
    "Det där är en allvarlig anklagelse, badmästarn. Glöm inte vem som betalar er lön. Vi ses här igen klockan tolv, och ingen får lämna pontonen.",
    ["angry", "cold", "stern"],
  )
  await story.thought("Det kan vara vem som helst av dem.")
  await story.suspect("Vem tror du själv att det var?", AGAINST)
  void story.walk("kallfors", floor(300))
  await story.wait(1600)
  scene.hiss()
  story.sound("hiss")
  await story.narrate(
    "Direktörens träskor klapprar över däcket, och under pontonen väser Gunde.",
  )
}

/** Everyone says where they were, and one of the places does not add up. */
const hearing = async ({ story }: Ctx) => {
  await story.say("pertti", "Bastun. Ensam.", "stern")
  story.learn("perttiClaims")
  await story.say("kullberg", "Så pratsam!", "happy")
  await story.say(
    "vivi",
    "Jag satt i omklädningsrummet och väntade på att ljuset skulle komma tillbaka.",
    "tired",
  )
  story.learn("viviClaims")
  await story.say(
    "kullberg",
    "Jag var ute på däcket och tittade på stjärnorna! Karlavagnen! Och så den där andra, som ser ut som en stekpanna!",
    "happy",
  )
  story.learn("kullbergClaims")
  await story.say("vivi", "Det är samma, herr Bullberg.", "tired", "kullberg")

  await story.say(
    "agda",
    "Jag satt på däcket och stickade. Det klarar jag utan att se något.",
    "warm",
  )
  story.learn("agdaClaims")
  await story.say(
    "kallfors",
    "Jag satt i omklädningsrummet och skrev i loggboken, som jag brukar.",
    "stern",
  )
  story.learn("kallforsClaims")
  await story.where("Vilken plats stämmer inte med det du hörde?", {
    said: { text: "Nu har alla sagt var de var." },
    answer: "sauna",
    hint: "Hur många var det som kastade på när det var mörkt?",
    replies: {
      lockers: async () => {
        await story.say(
          "keeper",
          "Då satt ni där båda två. Hörde ni varandra?",
          "thoughtful",
        )
        await story.say("vivi", "Jo då. Direktören andades.", [
          "thoughtful",
          "sly",
        ])
        await story.say(
          "kallfors",
          "Fröken Stern satt så tyst att jag inte märkte henne.",
          "smug",
        )
        await story.thought(
          "Hon hörde honom andas, och han märkte henne inte ens. Så trevligt de verkar ha haft det.",
        )
        story.learn("viviHeardKallfors")
      },
      deck: async () => {
        await story.say(
          "keeper",
          "Då måste du ha sett Agda, Bullberg.",
          "thoughtful",
        )
        await story.say(
          "kullberg",
          "Javisst! Hon satt ju där… där hon brukar sitta!",
          ["happy", "thoughtful"],
        )
        await story.say(
          "agda",
          "Och herr Bullberg stod så stilla att jag inte såg honom alls.",
          "sly",
        )
        await story.say("kullberg", "Precis! Alldeles stilla!", "happy")
        story.learn("agdaMissedKullberg")
      },
      woodshed: async () => {
        await story.say(
          "keeper",
          "Klockan 21:40 var du vid vedboden, Agda. Du pratade med mig.",
          "doubtful",
        )
        await story.say(
          "agda",
          "Stickningen hade jag med mig, lilla vän.",
          "calm",
        )
      },
      ladder:
        "Ingen säger att de var vid stegen. Men någon stod där med Tommy.",
    },
  })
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
    // With one left there is nothing to pick, so the keeper just asks again.
    const who =
      left.length > 1
        ? await story.pick("Vem tittar du på när du frågar?", left)
        : "vivi"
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
        : "Någon knackar på laven. Men det är inte Bullberg, för han håller i handduken med båda händerna.",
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
        text: "Bullberg är solbränd, och svetten rinner om honom.",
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
    "Det är stickningen som håller mig vaken, herr Bullberg.",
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
  await hearing(ctx)
  await story.say(
    "keeper",
    story.flags.refusedPertti
      ? "Du ville ge mig fem finska mark för att ingen skulle gå in i bastun. Är du spion, Pertti?"
      : "Du gav mig fem finska mark för att ingen skulle gå in i bastun. Är du spion, Pertti?",
    "stern",
  )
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
      // He has gone out by then if it is hot already.
      if (heat < 3)
        await story.say("kallfors", "Man FRÅGAR först, badmästarn!", "angry")
      else await story.say("agda", "Man frågar först, lilla vän.", "stern")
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
  story.learn("perttiAndViviInTheSauna")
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
      "Säg att han skrev det före övningen.",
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
    "Bullberg torkar sig i pannan med handduken, och då prasslar det i den. Han trycker den snabbt mot magen igen.",
    "kullberg",
  )
  scene.setPose("kullberg", "sit")
  story.gain("kullbergRustle")
  scene.setBase(null)
  await story.task("Skrapa däcket igen", SPOT.ladder, { act: "scrape" })
  await comeFor(ctx, "hawk")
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

/** Where Bullberg really was, whatever he says of the paper. */
const paper = async ({ story }: Ctx) => {
  await story.where("Var var Bullberg egentligen när det var mörkt?", {
    answer: "lockers",
    said: {
      text: "Jag har aldrig öppnat någon annans skåp. Aldrig!",
      who: "kullberg",
    },
    hint: "Dikten låg i Vivis skåp. Och någon öppnade ett skåp när det var mörkt.",
    replies: {
      deck: "Där säger han att han var. Men därifrån kommer man inte åt Vivis skåp.",
      ladder:
        "Vem som stod där vet jag inte än. Men dikten hittade han inte på isen.",
      sauna: "Där satt Pertti och Vivi, och de ville vara i fred.",
      woodshed: "Där stod jag själv. Bullberg hade jag märkt.",
    },
  })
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
    "Bullberg har somnat på den nedre laven med öppen mun. Handduken har glidit ner, och ett hopvikt papper sticker fram.",
  )
  await story.task("Ta pappret ur Bullbergs handduk", {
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
  if (story.flags.poem === 1)
    await story.say(
      "vivi",
      "Du sa att det lät som ett hot, badmästarn. Och jag trodde dig.",
      ["sad", "cold"],
      "keeper",
    )
  if (story.flags.poem === 2)
    await story.say(
      "vivi",
      "Du sa ju att det nog bara var en beundrare. Jag skulle ha lyssnat på dig.",
      "sad",
      "keeper",
    )
  scene.hold("keeper", null)
  void lookAway(scene, "left", "pertti", "kullberg", "agda")
  await hideFace(scene, true)
  await story.narrate(
    "Vivi drar handduken över ansiktet. Alla tittar åt ett annat håll.",
    "everyone",
  )
  void lookAway(scene, "right", "agda", "pertti", "kullberg")
  await story.who(
    "Vem har skrivit dikten?",
    ["kallfors", "kullberg", "pertti", "tommy"],
    "tommy",
    "poemsTommy",
    "Titta på handstilen. Var brukar du se den varje torsdag?",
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
  story.gain("raceBicycle")
  await story.say("pertti", "Cykel.", "sad")
  await story.narrate(
    "”Stackars Tommy”, säger Agda tyst för sig själv.",
    "agda",
  )
  story.music("night")
  await story.say(
    "keeper",
    "Var fick du tag på dikten, Bullberg?",
    "stern",
    "kullberg",
  )
  await story.say(
    "kullberg",
    "Jag hittade pappret på golvet i omklädningsrummet.",
    "thoughtful",
  )
  story.bubble("agda", "Jaha, du.")
  await story.say(
    "kullberg",
    "Det var efter övningen, när ljuset hade kommit tillbaka. Nämen, ett papper, tänkte jag. Precis så tänkte jag!",
    "thoughtful",
  )
  await story.say(
    "kullberg",
    "Jag har aldrig öppnat någon annans skåp. Aldrig!",
    "stern",
  )
  await paper(ctx)
  await story.cutIn("NU LJUGER DU!", "objection", "kullberg")
  await story.say(
    "keeper",
    story.flags.refusedKullberg
      ? "Du ville ge mig två kronor för att jag inte skulle låsa nyckelskåpet under övningen."
      : "Du gav mig två kronor för att jag inte skulle låsa nyckelskåpet under övningen.",
    "stern",
  )
  await story.say("kullberg", "Det… det var ju för min egen nyckel!", "uneasy")
  await story.say(
    "keeper",
    "Men dikten låg i Vivis skåp, inte i ditt.",
    "stern",
  )
  await story.say(
    "vivi",
    "Och det luktar ert hårvatten i mitt skåp, herr Bullberg.",
    "cold",
    "kullberg",
  )
  await story.say(
    "kullberg",
    "Ja, ja, jag erkänner! Jag letade igenom skåpen när det var mörkt. Det låg ett papper i samma skåp varje torsdag, så jag trodde att det var hemliga meddelanden!",
    ["scared", "uneasy", "shy"],
  )
  if (story.flags.refusedKullberg)
    await story.say(
      "kullberg",
      "Du sa ju nej, så jag tog nyckeln medan du pratade med Empsson.",
      "shy",
      "keeper",
    )
  story.gain("kullbergLockers")
  story.learn("kullbergAtTheLockers")
  await story.wherever("Bullberg var i omklädningsrummet.", "lockers")
  await story.say(
    "kullberg",
    "Men om dikterna bara var dikter… då var det ju…",
    ["thoughtful", "scared"],
  )
  scene.dress("kullberg", "bare")
  scene.showTowel(lower(1))
  // The prints that are found at two go on from there.
  void story.walk("kullberg", SPOT.ladder)
  await story.narrate(
    "Bullberg bleknar. Han reser sig och går rakt ut i kylan utan handduk.",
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
