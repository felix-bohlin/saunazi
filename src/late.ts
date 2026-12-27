import { introduced } from "./namesake.ts"
import { clogs, deckWindow, ledger, scarf } from "./art.ts"
import { BENCH, elseMarieLocked, enough, forced, onMySide } from "./paths.ts"
import { give, HATCH_X, overIce, throughHatch } from "./moments.ts"
import { SPOT } from "./scenery.ts"
import { floor, lower, openChapter, stage, upper, type Ctx } from "./stage.ts"

export const ch4 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await openChapter(ctx, "ch4", {
    people: {
      agda: { ...upper(0), hold: "knitting" },
      kallfors: lower(4),
      pertti: upper(2),
      vivi: upper(4),
    },
  })
  await story.radio(
    "Det här är Radiotjänst. Vid Skeppsholmen är det arton minusgrader, och alla som kan uppmanas att stanna inne.",
  )
  await story.narrate(
    "Kullberg har inte kommit tillbaka, och han gick utan handduk.",
  )
  await story.say("kallfors", "Herr Kullberg har säkert gått hem.", "smug")
  await story.say(
    "vivi",
    "Grinden är ju låst, direktörn. Det var ni själv som låste den.",
    ["doubtful", "angry"],
  )
  await story.closeup(
    deckWindow,
    "Ingen gör något, så du torkar av rutan och tittar ut. Det ligger något vitt på däcket borta vid stegen.",
    true,
  )
  scene.setBase(null)
  scene.cast("keeper", SPOT.saunaDoor)
  scene.showTowel(floor(SPOT.ladder.x + 10))
  scene.addPrints(SPOT.ladder.x + 2, SPOT.woodshed.x + 4)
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
      "Det är ingen i omklädningsrummet. I skåp 7 ligger Tommys saker kvar, en vikt skjorta och ett slätt papper från bageriet.",
    )
    await story.narrate(
      "Det står ditt namn på det redan. Det var tänkt till nästa torsdag.",
    )
    await story.wait(900)
  }
  await story.task("Öppna luckan i vedboden", SPOT.woodshed, { act: "look" })
  story.sound("creak")
  scene.setHatch(true)
  scene.clearPrints()
  await scene.walk("keeper", floor(SPOT.woodshed.x + 14), "stand", true)
  await story.say("kullberg", "Gå härifrån! Det är ingen här!", "scared")
  await story.say("elseMarie", "Det er greit. Det er bare badmästarn.", "tired")
  story.closeLine()
  scene.cast("elseMarie", { x: HATCH_X, y: SPOT.deck.y + 30 })
  await throughHatch(scene, "elseMarie", "up")
  await story.walk("elseMarie", floor(SPOT.woodshed.x - 10), "stand", false)
  scene.hold("elseMarie", "thermos")
  scene.cast("kullberg", { x: HATCH_X, y: SPOT.deck.y + 30 })
  scene.dress("kullberg", "sack")
  await throughHatch(scene, "kullberg", "up")
  await story.walk("kullberg", floor(SPOT.woodshed.x + 31), "stand", true)
  await story.narrate(
    "En ung kvinna i grön jacka klättrar upp genom luckan. Efter henne kommer Kullberg, insvept i en säck och blå om läpparna.",
  )
  await story.say(
    "elseMarie",
    "Else-Marie. Jeg er ikke här. Jeg har ikke vært här sedan i tisdags. Det er viktigt.",
    "stern",
  )
  const shared = introduced("elseMarie", story.name)
  if (shared) await story.thought(shared)
  await story.say(
    "kullberg",
    "Hon har legat här under hela kvällen, badmästarn! Rakt under oss, med en filt och en termos!",
    "surprised",
  )
  await story.say(
    "elseMarie",
    "Kaffet er godt. Det er mer än man kan säga om dikterna.",
    ["warm", "sly"],
  )
  await story.thought(
    "Utrymmet där nere ligger precis under stegen. Om någon har hört vad som hände så är det hon.",
  )
  await story.testimony(
    "Under däcket",
    [
      {
        again: "Ingenting. Jeg såg ingenting. Det har jeg sagt.",
        feeling: "stern",
        more: [
          {
            feeling: ["tired", "doubtful"],
            text: "Det er mørkt under et däck, badmästarn. Også uten övning.",
            who: "elseMarie",
          },
        ],
        text: "Jeg låg under däcket hele kvällen. Jeg såg ingenting.",
        who: "elseMarie",
      },
      {
        again: "Träskor. Tunga. Lugna. Skal jeg si det en gang till?",
        feeling: "stern",
        more: [
          {
            feeling: "thoughtful",
            text: "Som en mann som har bestemt seg.",
            who: "elseMarie",
          },
        ],
        text: "Jeg hørte träskor på däcket. Tunga. Lugna.",
        who: "elseMarie",
      },
      {
        again: "Svanen er sint. Den er alltid sint.",
        feeling: "tired",
        more: [
          {
            feeling: "tired",
            text: "Hver gang jeg skal sove väser den.",
            who: "elseMarie",
          },
          {
            feeling: "angry",
            text: "Den har bitit mig i handduken!",
            who: "kullberg",
          },
        ],
        text: "Svanen väste. Den väser mot alle.",
        who: "elseMarie",
      },
      {
        again: "Bare isen. Spør om noe annet.",
        feeling: "calm",
        more: [
          {
            feeling: ["stern", "uneasy"],
            text: "Isen knäpper. Den sier ikke ord.",
            who: "elseMarie",
          },
        ],
        text: "Jeg hørte ingen röster. Bare isen.",
        who: "elseMarie",
      },
    ],
    [
      {
        at: 0,
        evidence: ["d2138"],
        run: async () => {
          await story.say(
            "keeper",
            "Du låg med fjärden framför dig. Jag såg ett blått ljus där ute. Det gjorde väl du också?",
            ["thoughtful", "thoughtful", "doubtful"],
          )
          await story.say(
            "elseMarie",
            "Jeg såg et ljus. Det var ikke mitt ljus. Spør ikke mer om ljuset.",
            ["uneasy", "uneasy", "stern"],
          )
        },
      },
      {
        at: 0,
        evidence: ["faintSneeze"],
        run: async () => {
          await story.say(
            "keeper",
            "Någon nös under golvet i vedboden. Det måste ha varit du. Och kunde jag höra dig, så kunde du höra oss.",
            ["thoughtful", "thoughtful", "stern"],
          )
          await story.say(
            "elseMarie",
            "Det er kaldt der nede. Greit. Da får du høre hva jeg hørte.",
            ["surprised", "tired", "stern"],
          )
        },
      },
      {
        at: 0,
        evidence: ["sawFolding"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag såg någon stå vid stegen. Du låg ju precis under.",
            ["thoughtful", "doubtful"],
          )
          await story.say(
            "elseMarie",
            "Jeg låg med et helt däck over ansiktet. Jeg såg plankor, badmästarn.",
            ["tired", "stern"],
          )
        },
      },
      {
        at: 2,
        evidence: ["gundeClogs"],
        run: async () => {
          await story.say(
            "keeper",
            "Gunde avskyr alla, men allra mest avskyr han träskor.",
            "thoughtful",
          )
          await story.say(
            "elseMarie",
            "Da väste den mot träskorna. Ja. Det stemmer.",
            ["surprised", "thoughtful", "stern"],
          )
        },
      },
      {
        at: 3,
        evidence: ["faintOars"],
        run: async () => {
          await story.say(
            "keeper",
            "Jag hörde mer än isen. Det var någon som rodde.",
            ["thoughtful", "doubtful"],
          )
          await story.say(
            "elseMarie",
            "Jeg hørte ingen båt. Og spør ikke mer om båten.",
            ["uneasy", "stern"],
          )
        },
      },
      {
        at: 3,
        evidence: [
          "d2137",
          "d2133",
          "faintBookkeeper",
          "faintWhisper",
          "d2140",
          "d2141",
        ],
        final: true,
        hint: "Else-Marie säger att hon inte hörde några röster. Men jag hörde ju själv något borta vid stegen.",
        run: async (shown) => {
          await story.say(
            "keeper",
            shown === "d2137" || shown === "faintBookkeeper"
              ? "Jag hörde att några pratade vid stegen. Du låg ju mycket närmare än jag."
              : "Jag hörde röster här ute när det var mörkt, ända bort till vedboden. Då måste du också ha hört dem.",
            "stern",
          )
          await story.wait(700)
          await story.say("elseMarie", "…Ja.", "sad")
          await story.say(
            "elseMarie",
            "En mann. Han pratade lågt og snällt, som til et barn. Han sa: ”Ruhig, Herr Empsson.‖ Ganz ruhig.”",
            ["sad", "scared"],
          )
          await story.say("elseMarie", "~Og så‖ isen.", ["scared", "sad"])
          story.gain("elseMarieRuhig")
        },
      },
    ],
    {
      over: [
        { feeling: "tired", text: "En gang till, da.", who: "elseMarie" },
        {
          feeling: "doubtful",
          text: "Du hører dårlig, badmästarn.",
          who: "elseMarie",
        },
        {
          feeling: "stern",
          text: "Det blir ikke annerledes.",
          who: "elseMarie",
        },
      ],
      hint: () =>
        story.thought(
          "Vad hörde jag själv vid stegen när det var mörkt? Det finns i förklädet.",
        ),
      lost: async () => {
        await story.say(
          "elseMarie",
          "Du spør om allt, utom det du er rädd for. Greit. Jeg hørte en mann.",
          ["doubtful", "tired", "uneasy"],
        )
        await story.say(
          "elseMarie",
          "Han pratade lågt og snällt, som til et barn. ”Ruhig, Herr Empsson. Ganz ruhig.” Og så isen.",
          ["sad", "scared", "scared", "sad"],
        )
        story.gain("elseMarieRuhig")
      },
    },
  )
  await story.deduce(
    "Vad vet jag säkert om mannen vid stegen? Välj två ledtrådar.",
    "elseMarieRuhig",
    [
      "printsClogs",
      "bareTommy",
      "printsTwo",
      "cameBack",
      "sawFolding",
      "glasses",
      "viviHeard",
      "d2133",
      "d2134",
      "d2137",
      "d2142",
      "faintBookkeeper",
    ],
    "germanKiller",
    "En ledtråd ska säga vad som sades vid stegen. Den andra ska säga att Tommy inte var ensam där.",
    {
      d2135:
        "Gunde väser åt träskor, så det säger något om vem som gick förbi. Men en svan är inget vittne. Finns det något som säger det rakt ut?",
      gundeClogs:
        "Gunde väser åt träskor, så det säger något om vem som gick förbi. Men en svan är inget vittne. Finns det något som säger det rakt ut?",
      heardDoor:
        "Då var Kallfors ute på däcket. Men det bevisar inte att det var han som stod vid stegen. Vad vet jag säkert om den som var där med Tommy?",
      kallforsAsks:
        "”Att ni alltid samma sak svarar.” Så lägger man orden på tyska. Men det bevisar inte vem som stod vid stegen. Vad vet jag säkert om den som var där med Tommy?",
      kullbergTowel:
        "En handduk från Berlin räcker inte för att man ska tala tyska. Vad vet jag säkert om den som var där med Tommy?",
      kallforsWords:
        "”Varmt det är i kväll.” Så säger man på tyska. Men det bevisar inte vem som stod vid stegen. Vad vet jag säkert om den som var där med Tommy?",
    },
  )
  await story.say(
    "kullberg",
    "Tyska. Herregud. Då är… då är det ju mitt fel.",
    ["surprised", "scared", "scared", "sad"],
  )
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
        "Jag sålde ett tips i oktober, för femhundra kronor. Det var till en herre som letade efter en kurir. Eisvogel, kallas han visst. Det betyder kungsfiskare.",
        ["shy", "uneasy", "thoughtful"],
      )
      const mine = introduced("eisvogel", story.name)
      if (mine) await story.thought(mine)
      await story.say(
        "kullberg",
        "På klubben där fröken Stern sjunger satt en kurir som hade druckit för mycket. Han sa att Eisvogel går hit på torsdagarna och svarar något om tre skopor. Det var bara fyllesnack, badmästarn! Bara fyllesnack!",
        ["uneasy", "thoughtful", "scared", "sad"],
      )
      story.gain("kullbergTip")
    }
    if (question === questions[1]) {
      await story.say(
        "kullberg",
        "Vi träffades i en kolsvart bastu på Centralbadet, så jag såg aldrig hur han såg ut. Men han räknade pengarna två gånger, högt och på tyska.",
        ["thoughtful", "uneasy"],
      )
      story.gain("countedGerman")
      await story.say(
        "kullberg",
        "Sådana herrar jobbar på tyska legationen. De har likadana hattar, hälsar likadant och har likadana ärr på kinden. De fick dem när de fäktades på universitetet, och de är så stolta över dem.",
        ["thoughtful", "doubtful"],
      )
      story.gain("legationScar")
    }
    if (question === questions[2]) {
      await story.say(
        "kullberg",
        "Jag var i omklädningsrummet. Jag letade igenom skåpen efter hennes meddelanden, för dem tänkte jag också sälja.",
        ["scared", "shy"],
      )
      await story.say(
        "kullberg",
        "Någon kom och hämtade Empsson, och jag vågade inte ens andas. Efter det var det ingen annan där, inte på hela övningen.",
        ["scared", "uneasy"],
      )
      story.gain("roomEmpty")
      await story.say("elseMarie", "Du er en usling, Kullberg.", "angry")
      await story.say("kullberg", "Ja, men jag lever i alla fall.", "shy")
      await story.say("elseMarie", "Än så lenge.", "cold")
    }
  }
  await story.thought(
    "Nu börjar jag förstå vad det var jag hörde. Pertti och Vivi satt i bastun. Kullberg stod vid skåpen.",
  )
  await story.darkness(1)
  story.gain("notInRoom", true)
  await story.thought(
    "Kallfors säger att han satt i omklädningsrummet. Men där var bara Kullberg kvar. Kallfors ljuger.",
  )
  story.sound("click", 0.4)
  await story.narrate(
    "Någon i träskor kommer gående över däcket och räknar sina steg högt.",
    "everyone",
  )
  await story.say("kallfors", "Badmästarn? Vem är det ni pratar med?", [
    "doubtful",
    "cold",
  ])
  await story.say("elseMarie", "Vær så snäll.", "scared")
  await story.thought(
    "Hon är den enda som hörde mördaren. Och ingen får veta att hon är här.",
  )
  const elseMarie = await story.choose([
    "Göm Else-Marie.",
    "Ta in Else-Marie som vittne.",
  ])
  // Nobody makes anything of it until she has been locked in.
  if (elseMarie === 1) story.happened("tookElseMarieIn", false)
  if (elseMarie === 0) {
    story.closeLine()
    scene.hold("elseMarie", null)
    await throughHatch(scene, "elseMarie", "down")
    scene.remove("elseMarie")
    story.sound("creak")
    scene.setHatch(false)
    // The thermos is left behind, for anyone to see.
    scene.put("held_thermos", floor(SPOT.woodshed.x + 21))
    scene.cast("kallfors", SPOT.hutDoor, "stand", true)
    void story.walk("kallfors", floor(SPOT.woodshed.x + 66), "stand", true)
    await story.say(
      "keeper",
      "Med herr Kullberg, direktörn. Han är genomfrusen.",
      ["uneasy", "calm"],
    )
    await story.say("kallfors", "Jag tyckte att jag hörde två röster.", "cold")
    await story.say("kullberg", "Jag pratar med mig själv! På norska!", [
      "scared",
      "happy",
    ])
    const leave = async () => {
      await story.wait(1800)
      await story.walk("kallfors", lower(4), "sit", false)
    }
    void leave()
    await story.narrate(
      "Kallfors tittar länge på termosen vid dina fötter. Sedan går han tillbaka och räknar stegen en gång till.",
      "everyone",
    )
    await story.say("elseMarie", "Takk. Jeg er fortfarande ikke här.", [
      "warm",
      "sly",
    ])
  } else {
    await story.say("elseMarie", "Du vet ikke hva du gör.", "tired")
    scene.put("blanket", { x: SPOT.woodshed.x + 4, y: SPOT.deck.y - 14 })
    await story.narrate(
      "Hon låter inte arg. Hon tar med sig termosen, men filten viker hon ihop och lägger på vedtraven, som om någon annan kunde behöva den.",
    )
    scene.setHatch(false)
  }
  await story.narrate(
    "Du tar Kullberg under armen, och ni går tillbaka in i värmen.",
    "everyone",
  )
  stage(ctx, {
    inside: true,
    people: {
      agda: { ...upper(0), hold: "knitting" },
      kallfors: lower(4),
      kullberg: lower(0),
      pertti: upper(2),
      vivi: upper(4),
    },
  })
  if (elseMarie === 1) {
    scene.cast("elseMarie", floor(SPOT.saunaDoor.x + 20), "stand", true)
    scene.hold("elseMarie", "thermos")
    await story.walk("elseMarie", floor(lower(2).x))
    scene.hold("agda", null)
    await story.narrate(
      "Alla tystnar när hon kommer in. Agda slutar sticka mitt i en maska.",
    )
    await story.say(
      "keeper",
      "Här är ett vittne. Berätta vad du hörde.",
      "stern",
    )
    await story.say("elseMarie", "En mann vid stegen. ”Ruhig, Herr Empsson.”", [
      "stern",
      "sad",
    ])
    await story.say("vivi", "Det är ju tyska.", "surprised")
    await story.say(
      "kallfors",
      "En norska utan papper som gömmer sig under vårt däck! Sådana säger vad som helst för en varm filt. Vi låser in henne i omklädningsrummet tills polisen kommer.",
      ["surprised", "smug", "cold"],
    )
    await story.walk("elseMarie", floor(SPOT.saunaDoor.x))
    scene.remove("elseMarie")
    story.sound("thud")
    scene.turn("left", "agda")
    await story.narrate(
      "Du hör nyckeln vridas om. Agda tittar inte mot dörren, utan på dig.",
      "agda",
    )
    scene.turn("right", "agda")
    await story.say(
      "vivi",
      "Jag tror på henne. Och på dig.",
      ["stern", "warm"],
      "keeper",
    )
    story.happened("viviBelievesElseMarie")
  }
  await story.say(
    "kallfors",
    "Herr Kullberg! Så skönt att se er. Vi var oroliga.",
    ["surprised", "warm", "smug"],
  )
  const tell = await story.choose([
    "Berätta vem som var i omklädningsrummet.",
    "Säg ingenting än.",
  ])
  if (tell === 0) {
    await story.say(
      "keeper",
      "Ni satt inte i omklädningsrummet under övningen, direktörn. Herr Kullberg var där, och när Tommy hade gått var han ensam.",
      "stern",
    )
    await story.say(
      "kallfors",
      "Då satt jag väl på bänken utanför. Man ser dåligt när det är mörkt, badmästarn. Det borde ni om någon veta.",
      ["uneasy", "stern", "cold"],
    )
  }
  await story.say(
    "kullberg",
    "Jag har sålt ett tips till en tysk. Det gällde en kurir som kallas Eisvogel, en av stammisarna här, som svarar något om tre skopor.",
    ["shy", "uneasy"],
    "all",
  )
  scene.setPose("kallfors", "lean")
  await story.narrate(
    "Kallfors lutar sig fram. Det är första gången i kväll som han ser intresserad ut.",
    "kallfors",
  )
  await story.say(
    "kallfors",
    "Jaså, minsann. Då finns det alltså en riktig spion här. Polisen vill säkert veta vem som hittade på det där med tre skopor.",
    ["surprised", "smug", "cold"],
  )
  scene.setPose("kallfors", "sit")
  scene.turn("left", "agda", "kallfors", "kullberg", "pertti", "vivi")
  await story.narrate(
    "Ingen säger något. Alla tittar på hinken och skopan, som om de skulle kunna svara.",
    "everyone",
  )
  scene.focus(SPOT.bucket)
  await story.wait(1000)
  scene.focus(null)
}

export const ch5 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  await openChapter(ctx, "ch5", {
    people: {
      agda: { ...upper(0), hold: "knitting" },
      kallfors: lower(4),
      kullberg: lower(0),
      pertti: upper(2),
      vivi: upper(4),
    },
  })
  story.observe = {
    agda: [
      {
        id: "agdaScarf",
        text: "Agda stickar igen: en rät, fyra aviga, en rät, fyra aviga. Halsduken har blivit lång i natt.",
      },
      {
        id: "agdaRope",
        text: "Agda har brännsår efter ett rep i båda handflatorna. Sådana får man om man drar en båt.",
      },
    ],
  }
  await story.radio(
    "Det här är Radiotjänst. Klockan är tre. Ångaren Birgitta har kommit loss, och klockan sex stängs Liljeholmsbron så att trafiken kan komma i gång igen.",
    true,
  )
  await story.thought(
    "Mannen vid stegen letade efter Eisvogel, en stammis som svarar något om tre skopor. Och det var Tommy han tog.",
  )
  await story.deduce(
    "Varför trodde mannen att Tommy var Eisvogel? Välj två ledtrådar.",
    "kullbergTip",
    ["kallforsAsks", "agdaRule"],
    "countersign",
    "Vem frågar ”Får jag kasta på?” varje torsdag, och vad brukar Tommy svara?",
  )
  await story.thought(
    "Tommy har fått kodfrågan hundra gånger och svarat rätt varje gång, utan att veta om det. Men någon måste ha hittat på koden.",
  )
  await story.thought(
    "Jag frågar dem om jag får kasta på, så får jag höra vad de svarar.",
  )
  await story.freeLook({ button: "Börja fråga" })
  const people = ["Pertti", "Vivi", "Kullberg", "Kallfors", "Agda"]
  const left = [...people]
  /** Agda has been asked while Kallfors could hear, and has put it off. */
  let putOff = false
  while (left.includes("Agda") || left.length > 2) {
    const asked = left.filter(
      (person) => person !== "Agda" || !putOff || !left.includes("Kallfors"),
    )
    const pick =
      asked[await story.choose(asked.map((person) => `Fråga ${person}`))]
    await story.say("keeper", "Får jag kasta på?", "calm")
    // He bought that answer, so she does not give it where he can hear it.
    if (pick === "Agda" && left.includes("Kallfors")) {
      putOff = true
      await story.say(
        "agda",
        "Fråga direktörn först, lilla vän. Han har ju regler för allt.",
        "sly",
        "keeper",
      )
      continue
    }
    left.splice(left.indexOf(pick ?? ""), 1)
    if (pick === "Pertti") await story.say("pertti", "Ja.", "stern")
    if (pick === "Vivi")
      await story.say("vivi", "Ja, om du nu måste. Det brukar du ju.", [
        "tired",
        "doubtful",
      ])
    if (pick === "Kullberg")
      await story.say(
        "kullberg",
        "Ja, ja, kasta på! Ta mycket! Jag fryser fortfarande!",
        "happy",
      )
    if (pick === "Kallfors") {
      await story.say("kallfors", "Två skopor, inte fler.", "stern")
      await story.narrate(
        "Han svarar snabbt, som om han hade väntat på frågan.",
      )
      await story.say(
        "kallfors",
        "Ni får ursäkta mig. Det är värmen, och hjärtat.",
        ["uneasy", "tired"],
      )
      void story.walk("kallfors", floor(300))
      await story.wait(900)
      scene.remove("kallfors")
    }
    if (pick === "Agda") {
      await story.say("agda", "Tre skopor, inte fler,‖ lilla vän.", [
        "calm",
        "surprised",
      ])
      await story.wait(800)
      scene.hold("agda", null)
      await story.narrate(
        "Hon hör det själv, samtidigt som du. Hon slutar sticka.",
      )
      story.gain("agdaAnswers")
    }
  }
  await story.who(
    "Vem hittade på koden?",
    ["agda", "kullberg", "pertti", "vivi"],
    "agda",
    "agdaCode",
    "Vem lärde Tommy regeln den där första vintern? Och vem svarade precis likadant nyss?",
  )
  await story.narrate(
    "Agda tar upp stickningen igen, som om ingenting hade hänt. En rät, fyra aviga.",
  )
  scene.hold("agda", "knitting")
  await story.deduce(
    "Vad är det Agda stickar? Välj två ledtrådar.",
    "agdaScarf",
    ["perttiVivi", "perttiCounts"],
    "scarfSigns",
    "Mönstret består av två sorters maskor. Vem mer här håller reda på två sorter?",
  )
  await story.closeup(
    scarf(0),
    "De räta maskorna är korta och de aviga är långa.",
  )
  await story.thought(
    "Jag kan inte morse. Men det finns en här som inte kan låta bli att räkna.",
  )
  await story.walk("keeper", SPOT.stove, "work", true)
  await story.morse(
    ".----",
    "Hur börjar halsduken? En rät maska är ett kort kast, och en avig är ett långt.",
    async () => {
      await story.narrate(
        "Pertti rynkar pannan utan att öppna ögonen. Så började inte halsduken.",
      )
    },
  )
  await story.wait(700)
  await story.say("pertti", "~Ett.", "tired")
  await story.narrate(
    "Han säger det utan att öppna ögonen, som man svarar på en fråga i sömnen. Agda slutar sticka mitt i en maska.",
  )
  await story.walk("keeper", SPOT.bucket)
  await story.say(
    "agda",
    "Pertti, lilla vän, kan du hjälpa mig att räkna maskorna?",
    "sly",
    "pertti",
  )
  await give(scene, "agda", "scarf", "pertti")
  await story.narrate(
    "Hon ger honom halsduken, och Pertti läser den som om det var en tidning.",
    "pertti",
  )
  await story.outburst("pertti", "MEN DET ÄR JU MORSE ALLTIHOP!")
  await story.stillness(800)
  await story.say("pertti", "Elva. Över.", "happy")
  await story.closeup(scarf(6), "11 ÖVER")
  story.gain("scarfMorse")
  await story.say(
    "agda",
    "Kom, lilla vän, så går vi ut. Jag vill titta till isen.",
    ["warm", "thoughtful"],
    "keeper",
  )
  story.closeLine()
  scene.setBase(null)
  story.music("ice")
  scene.remove("kallfors")
  void story.walk("agda", SPOT.ladder, "stand", false)
  await story.walk("keeper", floor(SPOT.ladder.x - 16), "stand", false)
  story.dark("lamp")
  story.sound("ice", 0.4)
  await story.wait(1400)
  if (elseMarieLocked(story.flags)) {
    await story.say(
      "agda",
      "Elva kom över i natt. Den tolfte sitter inlåst i ditt omklädningsrum.",
      ["warm", "uneasy"],
    )
    await story.say(
      "agda",
      "Hon är tjugotre år. Hon skulle ha åkt med den sista båten, men hon stannade kvar under däcket för att hålla utkik åt de andra.",
      "sad",
    )
    await story.wait(900)
  }
  await story.say(
    "agda",
    "Nå, lilla vän. Säg vad du tror om mig. Har du rätt ska jag inte neka.",
    ["sly", "calm"],
  )
  await story.deduce(
    "Vem är Eisvogel? Välj två ledtrådar.",
    "countersign",
    ["agdaCode", "scarfMorse"],
    "eisvogel",
    "Mannen vid stegen letade efter den som brukar få frågan och ge svaret. Vems fråga och svar var det från början?",
    {
      agdaAge:
        "Hon har en ny ålder åt var och en som frågar. Det är konstigt, men det säger inte vem mannen letade efter.",
      agdaIce:
        "Hon håller ögonen på isen. Det visar att hon väntar på någon, men inte vem mannen letade efter.",
      agdaPrints:
        "Hon var vid stegen före åtta. Det visar att hon har ärenden där, men inte vem mannen letade efter.",
      agdaRope:
        "Hon har dragit en båt i natt. Det visar vad hon gör, men inte vem mannen letade efter.",
    },
  )
  await story.say(
    "keeper",
    "Det var dig han letade efter vid stegen. Det är du som är Eisvogel.",
    ["thoughtful", "stern"],
  )
  await story.wait(900)
  await story.say(
    "agda",
    "Du är klokare än du ser ut, lilla vän. Det är menat som beröm.",
    ["sly", "warm"],
  )
  await story.say(
    "agda",
    "För elva år sedan gav jag honom regeln för att han skulle sluta svimma. Sedan började jag använda den som kod.",
    ["warm", "sad"],
  )
  const blame = await story.choose([
    "”Du utnyttjade honom.”",
    "”Varför just Tommy?”",
  ])
  await story.say(
    "agda",
    blame === 0
      ? "Ja. Jag gömde mig bakom honom utan att fråga om lov. Det är mitt fel, och det får jag leva med."
      : "Det är ju ingen som lägger märke till en bokhållare som tar tre skopor. Jag frågade honom aldrig om lov, och det får jag leva med.",
    "sad",
  )
  await story.wait(700)
  await story.unveil("agda")
  await story.say(
    "agda",
    "I år har jag hjälpt fyrtioåtta människor över fjärden. I natt kom elva till över, medan den där mannen höll på med stackars Tommy.",
    ["warm", "sad"],
  )
  // It takes a question like that to make her a small old lady again.
  story.veil()
  await story.say("keeper", "Är du ens åttioett år?", "doubtful")
  await story.say(
    "agda",
    "Det säger jag bara till dig. Alla här har fått höra olika saker om mig, lilla vän. Då kan ingen råka berätta något som stämmer.",
    "sly",
  )
  await story.say(
    "agda",
    "Men du hörde mer i mörkret än du har sagt till någon. Var var jag då?",
    ["thoughtful", "uneasy"],
  )
  await story.darkness(2)
  await story.say(
    "keeper",
    "Det lyste blått här ute vid hörnet. Det var din lampa.",
    "thoughtful",
  )
  await story.say(
    "agda",
    "Jag stod här i hörnet med min blå lampa och såg två personer gå mot stegen. Den ena hade träskor. Jag trodde att de letade efter mig, så jag släckte lampan och stod alldeles stilla.",
    ["thoughtful", "uneasy", "sad"],
  )
  story.gain("agdaSaw")
  await story.say(
    "keeper",
    "Det är bara någon som tar sig ett dopp, lilla vän. Det var du som sa det.",
    ["thoughtful", "stern"],
  )
  story.gain("agdaVoice", true)
  await story.wait(900)
  await story.say("agda", "~Ja,‖ det var jag.", "sad")
  await story.say(
    "agda",
    story.flags.voice
      ? "Du var bara tre steg ifrån honom, och han hade redan hört dig. Hade du gått fram hade du legat bredvid Tommy nu."
      : "Han ropade på dig. Hade du gått dit hade du gått rakt på den där mannen, och då hade du legat bredvid Tommy nu.",
    "sad",
  )
  await story.wait(1400)
  await story.say(
    "agda",
    "Förlåt mig, lilla vän. Men jag skulle göra om det.",
    ["sad", "stern"],
  )
  const reply = await story.choose(["Säg ingenting.", "”Jag vet.”"])
  if (reply === 1) await story.say("keeper", "Jag vet.", "sad")
  else await story.wait(900)
  story.dark("city")
  await story.wait(700)
  scene.turn("right", "agda", "keeper")
  scene.signalBlue(1)
  await story.narrate(
    "Långt ute på isen blinkar ett blått ljus till. Agda är nära att vinka.",
    "everyone",
  )
  scene.setBlueLamp(false)
  if (elseMarieLocked(story.flags))
    await story.say(
      "agda",
      "I gryningen kommer jag att säga vad som helst för att få ut henne. Kom ihåg det, lilla vän.",
      ["stern", "warm"],
    )
  story.dark("none")
  story.music("night")
  story.sound("click", 0.4)
  scene.cast("kallfors", floor(300), "stand", true)
  await story.walk("kallfors", floor(SPOT.ladder.x + 26), "stand", true)
  await story.say(
    "kallfors",
    "Badmästarn och fru Wallin! Vad är det ni tittar på där ute?",
    ["angry", "doubtful"],
  )
  await story.thought(
    "Hon har räddat fyrtioåtta människor. Men Tommy fick aldrig veta vad han hjälpte till med.",
  )
  const secret = await story.choose([
    "”Vi tittar på stjärnorna.”",
    "”Det är hon som är Eisvogel.”",
  ])
  if (secret === 1) story.happened("exposedAgda", false)
  if (secret === 0) {
    await story.say("keeper", "Vi tittar på stjärnorna, direktörn.", "calm")
    await story.say(
      "kallfors",
      "Det måste ni ha gjort hela natten.",
      "doubtful",
    )
    await story.say(
      "agda",
      "Man ser fler ju längre man står här, direktörn.",
      "sly",
    )
    const leave = async () => {
      await story.wait(1200)
      await story.walk("kallfors", floor(300))
    }
    void leave()
    await story.narrate(
      "Han tittar på dig, på henne och på dig igen. Sedan går han, och för en gångs skull glömmer han att räkna stegen.",
      "everyone",
    )
  } else {
    await story.say(
      "keeper",
      "Det är hon som är Eisvogel. Det där med tre skopor var hennes kod, och det visste inte Tommy om.",
      ["stern", "uneasy"],
    )
    await story.wait(1400)
    await story.say("kallfors", "~Eisvogel.", "cold")
    await story.narrate(
      "Han säger det mjukt, med perfekt tyskt uttal. Det är inte första gången han säger det ordet.",
    )
    story.gain("perfectEisvogel")
    await story.say("agda", "Jaha, lilla vän. Då blev det så.", "sad", "keeper")
    await story.say(
      "kallfors",
      "Tack ska ni ha, badmästarn. Då får polisen sin spion och vi får vår olycka. Nu är allt i sin ordning.",
      ["warm", "smug"],
    )
    scene.setDoor(true)
    scene.hold("pertti", null)
    void story.walk("vivi", floor(SPOT.saunaDoor.x + 5), "stand", false)
    await story.walk("pertti", floor(SPOT.saunaDoor.x - 10), "stand", false)
    await story.narrate(
      "Dörren till bastun står på glänt, och Pertti och Vivi har hört alltihop. De ser på dig som om du hade lämnat ytterdörren öppen i januari.",
      "everyone",
    )
    story.weigh()
    await story.thought(
      "Jag sa ju bara sanningen. Varför känns det som om jag har gjort något dumt?",
    )
  }
  scene.remove("kallfors")
}

export const ch6 = async (ctx: Ctx) => {
  const { scene, story } = ctx
  const { exposed } = story.flags
  /** As far from the keeper as it goes, with Vivi, if they have heard. */
  const pertti = exposed ? { ...upper(2), x: upper(2).x + 9 } : upper(2)
  await openChapter(ctx, "ch6", {
    clogs: story.flags.voice ? "swan" : "rack",
    inside: false,
    keeper: SPOT.hutDoor,
    people: {
      agda: { ...upper(0), pose: exposed ? "sit" : "doze" },
      kallfors: { ...lower(4), pose: "doze" },
      kullberg: lower(0),
      pertti: { ...pertti, pose: "sleep" },
      vivi: { ...upper(4), pose: forced(story.flags) ? "sit" : "doze" },
    },
  })
  await story.radio(
    "Klockan är fem. Om en timme stängs Liljeholmsbron. Polisen är underrättad.",
    true,
  )
  await story.narrate(
    "De andra har somnat i värmen. Till och med Perttis snarkningar går kort, kort, långt. Du har en timme på dig.",
  )
  if (exposed)
    await story.narrate(
      "Pertti och Vivi har satt sig så långt från dig som de kan. Agda är vaken och sitter med händerna i knät. Stickningen har hon lagt undan.",
    )
  await story.thought(
    "Kallfors ljög om var han satt, men en lögn räcker inte för polisen. Om en timme måste jag kunna visa vem det var som gick med Tommy till stegen.",
  )
  // While there is still time to do something about it.
  await story.thought(
    !enough(story.flags)
      ? "Och jag måste ha tre av de andra på min sida. Det har jag inte, som det ser ut nu."
      : forced(story.flags)
        ? "Och jag måste ha tre av de andra på min sida. Det har jag, men Vivi och Pertti är det bara för att de måste."
        : onMySide(story.flags) === BENCH.length
          ? "Och jag måste ha tre av de andra på min sida. Än så länge har jag alla fyra."
          : "Och jag måste ha tre av de andra på min sida. Det har jag precis, så ingen av dem får ändra sig nu.",
  )
  const PLACES = [
    "Träskostället",
    "Loggboken",
    "Kallfors sover",
    "Kullberg är vaken",
    ...(elseMarieLocked(story.flags) ? ["Dörren till Else-Marie"] : []),
    ...(forced(story.flags) ? ["Vivi är vaken"] : []),
  ]
  const left = [...PLACES]
  while (left.length > 0) {
    const place = left[await story.choose(left)] ?? ""
    left.splice(left.indexOf(place), 1)
    if (place === PLACES[0]) {
      await story.task("Titta på träskorna", SPOT.hutDoor, {
        pose: "stand",
      })
      if (story.flags.voice) {
        await story.narrate(
          "Längst in i träskostället är det tomt. I dammet ser man att det har stått ett par stora träskor där.",
        )
        await story.thought(
          "Någon hörde mig i mörkret och vet att jag såg något. Nu är träskorna borta.",
        )
        await story.task("Gå ut till Gunde", SPOT.ladder, { pose: "stand" })
        scene.hiss()
        story.sound("hiss")
        await story.narrate(
          "Gunde ligger på något och är rasande. Det är en enorm träsko, och under sulan står det 46. Den som slängde den tänkte visst inte på att trä flyter.",
        )
        story.gain("floatingClog")
      } else {
        await story.closeup(
          clogs,
          "Längst in i träskostället står ett par träskor med is under sulorna. De är i storlek 46.",
        )
        story.gain("frozenClogs")
      }
      await story.who(
        "Vem äger träskorna?",
        ["agda", "kallfors", "kullberg", "pertti", "vivi"],
        "kallfors",
        "clogs46",
        "Vem av dem har du sett gå i storlek 46? Det står i förklädet.",
      )
    }
    if (place === PLACES[1]) {
      await story.task("Öppna loggboken", SPOT.ledger, { pose: "stand" })
      await story.closeup(
        ledger(),
        "”21:45. Övning genomförd. Allt i ordning.” Raden är alldeles rak, utan en enda bläckplump.",
      )
      await story.thought("Klockan 21:45. Jag minns vad jag såg klockan 21:45.")
      await story.setHands(
        "När skrev han den raden?",
        "21:28",
        "ledgerTime",
        "ledgerEarly",
        "Jag såg honom slå igen boken innan det blev mörkt. Det står i förklädet, under ”Vad gjorde de andra under övningen?”",
      )
    }
    if (place === PLACES[2]) {
      await story.task("Titta på Kallfors", floor(lower(4).x), {
        pose: "stand",
      })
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
        ["tired", "scared", "uneasy"],
      )
      await story.deduce(
        "Vem köpte tipset av Kullberg? Välj två ledtrådar.",
        ["kallforsCounts", "kallforsWords", "perfectEisvogel", "fencingScar"],
        "countedGerman",
        "buyer",
        "Hur räknade köparen pengarna? Har du hört någon här räkna?",
      )
    }
    if (place === "Vivi är vaken") {
      await story.task("Gå till Vivi", floor(upper(4).x), { pose: "stand" })
      await story.say(
        "vivi",
        "Pertti sover inte, han låtsas bara. Han ligger och räknar hur många som dör om du pratar.",
        ["tired", "cold"],
      )
      const release = await story.choose([
        "”Jag har glömt vad jag hörde.”",
        "”Vi har kommit överens.”",
      ])
      if (release === 0) {
        story.happened("releasedViviAndPertti", false)
        await story.say("keeper", "Jag har glömt vad jag hörde.", "warm")
        await story.wait(900)
        await story.say(
          "vivi",
          "Då gör vi som vi själva vill när polisen kommer.",
          "warm",
        )
        story.weigh()
        await story.narrate(
          "Pertti slutar snarka. En stund senare börjar han igen, på riktigt.",
          "pertti",
        )
      } else {
        await story.say("keeper", "Vi har kommit överens.", "stern")
        await story.say("vivi", "Så brukar direktören också säga.", "cold")
      }
    }
    if (place === "Dörren till Else-Marie") {
      await story.task("Gå till omklädningsrummet", SPOT.locker7, {
        pose: "stand",
      })
      await story.narrate(
        "Direktören har tagit nyckeln. Men du har en egen i förklädet, och ingen har kommit på tanken att fråga dig om den.",
      )
      await story.thought(
        "Släpper jag ut henne har jag inget vittne kvar, och det kommer de där inne att märka. Men Agda har sagt vad hon gör i gryningen om dörren är låst.",
      )
      const open = await story.choose(["Lås upp dörren.", "Låt den vara låst."])
      if (open === 0) {
        story.happened("freedElseMarie", false)
        story.sound("creak")
        scene.cast("elseMarie", floor(SPOT.locker7.x - 14), "stand", true)
        scene.hold("elseMarie", "thermos")
        await story.say(
          "elseMarie",
          "Du behöver lang tid for å tänka.",
          "doubtful",
        )
        await story.say("keeper", "Ja.", "shy")
        // Past the hole, where the ice bears.
        await story.walk("elseMarie", floor(292), "stand", false)
        const away = async () => {
          await overIce(scene, "elseMarie")
          scene.remove("elseMarie")
        }
        const gone = away()
        scene.setPose("agda", "sit")
        scene.hold("agda", "knitting")
        await story.narrate(
          "Hon går ut på isen längs kanten, där den bär, med termosen under armen. Ingen i bastun rör sig, men du hör att Agda har börjat sticka igen.",
          "everyone",
        )
        story.weigh()
        await gone
      } else
        await story.narrate(
          "Du hör henne skruva på locket till termosen där inne. Du smyger därifrån utan ett ljud. Det är du bra på.",
        )
    }
  }
  await story.task("Gå ut till stegen", SPOT.ladder, { pose: "stand" })
  scene.hiss()
  story.sound("hiss")
  await story.narrate(
    "Gunde ligger i vaken och ser på dig. Han är den ende här som inte har något att dölja.",
  )
  await story.thought(
    "Om en timme ska jag säga det inför alla. Då får jag säga det till Gunde först: vem som var var i mörkret, från början till slut.",
  )
  await story.darkness(3)
  await story.narrate(
    "Gunde väser inte. Det är första gången i natt som någon har hört på dig utan att avbryta.",
  )
  await story.deduce(
    "Och du själv? Välj två ledtrådar.",
    "krona",
    "d2140",
    "yourPart",
    "Vad fick du betalt för? Och vad hörde du klockan 21:40?",
    {},
    "Jag höll pontonen mörk för en krona,‖ och när Tommy ropade på mig‖ kom jag inte.",
  )
  await story.wait(1200)
  await story.narrate(
    "Kronan ligger kvar i förklädet. Den är iskall, som allt annat här.",
  )
  const keep = await story.choose(["Behåll kronan.", "Släpp ner den i vaken."])
  if (keep === 1) {
    story.happened("sankTheKrona")
    await scene.toss(
      ["coin_0", "coin_1", "coin_2", "coin_1"],
      { x: SPOT.ladder.x + 6, y: SPOT.deck.y - 14 },
      { x: SPOT.ladder.x + 14, y: SPOT.deck.y + 15 },
      { arc: 12, s: 0.7 },
    )
    story.sound("drip")
    await story.narrate("Den sjunker ljudlöst, och ingen ser det.")
  }
  await story.narrate(
    "Det är fortfarande mörkt, för det är november. Men klockan blir sex i alla fall.",
  )
  scene.setBase(null)
}
