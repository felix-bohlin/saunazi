import { FLOOR_Y } from "./layout.ts"
import { bun, prints } from "./art.ts"
import {
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import { type Observation, type Speaker, type Story } from "./story.ts"

type Beat = { at: string; run: () => Promise<void> }

const LOOKS: Partial<Record<Speaker, Observation[]>> = {
  agda: [
    {
      id: "agdaRope",
      text: "Agda har brännsår efter ett rep i båda handflatorna, och de är alldeles färska. ”Det är stickningen”, säger hon när hon ser att du tittar. Men så ser ingen ut av att sticka.",
    },
    {
      id: "agdaScarf",
      text: "Du känner inte igen mönstret i halsduken. Först en rät, sedan två aviga, en rät igen och så en lång rad aviga. Det upprepar sig aldrig.",
    },
    {
      id: "agdaIce",
      text: "Hon tittar inte på stickningen utan på isen, bortom stegen, mot Långholmen.",
    },
  ],
  andreas: [
    {
      id: "andreasToes",
      text: "Han har bara fyra tår på vänsterfoten. Den femte blev han av med i en skridskoolycka 1909, och han berättar gärna om det för den som frågar.",
    },
    {
      id: "andreasGlasses",
      text: "Hans runda glasögon immar igen hela tiden. Var fjärde minut torkar han av dem på handduken, punktligt som ett urverk.",
    },
  ],
  gustav: [
    {
      id: "gustavClogs",
      text: "Gustav är svanen som bor under pontonen. Han avskyr alla människor, men allra mest avskyr han träskor. Han kläcktes i Sätra och har aldrig kommit över det.",
    },
  ],
  kallfors: [
    {
      id: "kallforsCold",
      text: "”Jag fryser om fötterna”, säger han och slår ihop träskorna. ”Kalla fötter har jag haft i hela mitt liv. Det är därför jag går i de här.” Det låter som om han läser ur ett läkarintyg.",
    },
    {
      id: "kallforsScar",
      text: "Han har ett långt, snett ärr på vänster kind. ”Kälkolycka”, säger han innan du hinner fråga. Det gör han alltid.",
    },
    {
      id: "kallfors46",
      text: "Ingen har större träskor än Kallfors. Det står 46 under sulan.",
    },
    {
      id: "kallforsCounts",
      text: "Han räknar allt han ser: steg, mynt och medlemmar. Han mumlar, men det hörs.",
    },
  ],
  kullberg: [
    {
      id: "kullbergTowel",
      text: "På handduken finns ett broderat märke, en guldbjörn som håller i en nyckel. Under den står det HOTEL LINDEN · BERLIN.",
    },
    {
      id: "kullbergSun",
      text: "Herr Kullberg är solbränd, trots att det är november och han bor i Stockholm.",
    },
  ],
  pertti: [
    {
      id: "perttiCounts",
      text: "Pertti räknar tyst för sig själv när han kastar på. Men han räknar inte ett, två, tre, utan något med långa och korta.",
    },
  ],
  vivi: [
    {
      id: "viviExits",
      text: "Vivi Strand sjunger på Klubb Albatross. Hon ser hastigt på var och en i rummet, ungefär som man kollar var nödutgångarna finns.",
    },
  ],
}

export const DARK = "21:30"

export const prologue = (story: Story, scene: LadlesScene) => {
  for (const [id, looks] of Object.entries(LOOKS))
    story.observe[id as Speaker] = looks

  const place = (id: Cast, at: Point, pose: Pose = "stand", flip = false) =>
    scene.cast(id, at, pose, flip)

  const beats: Beat[] = [
    {
      at: "cold",
      run: async () => {
        story.mode("intro")
        story.dark("black")
        await story.title(
          ["Tre skopor, inte fler", "Ett mord på Hornstulls Bad & Bastu"],
          "Tryck för att börja",
        )
        story.mode("play")
        story.siren(7)
        await story.caption("[flyglarm över vattnet]", null, 2200)
        story.sound("schhh")
        await story.caption(
          "[någon kastar vatten på heta stenar: kort, kort, långt]",
          null,
          2200,
        )
        story.sound("honk")
        await story.caption("[en svan väser]", null, 1400)
        story.sound("ice")
        await story.caption("[isen spricker]", null, 1400)
        await story.caption("[någon ropar ett namn]", null, 2200, "shout")
        await story.wait(600)
        await story.title([
          "Torsdagen den 25 november 1943",
          "Sex timmar tidigare",
          "Hornstulls Bad & Bastu, Stockholm",
        ])
        await story.askName()
      },
    },
    {
      at: "16:00",
      run: async () => {
        story.clock("16:00")
        place("keeper", SPOT.woodshed)
        scene.snapCamera()
        story.dark("none")
        await story.narrate(
          "Det är åtta minusgrader ute, och i natt har fjärden börjat frysa. Badet öppnar klockan sex, så du har två timmar på dig att få fart på kaminen.",
        )
        await story.task("Hämta ett fång ved i vedboden", SPOT.woodshed)
        story.sound("logs")
        await story.task("Tänd kaminen", SPOT.stove, {
          flip: true,
          ms: 1100,
        })
        scene.lightFire()
        story.sound("ignite")
        await story.narrate(
          "Du har skött den här kaminen i sex vintrar. Den är den enda på pontonen som gör som du säger.",
        )
      },
    },
    {
      at: "16:30",
      run: async () => {
        story.clock("16:30")
        place("keeper", SPOT.stove)
        scene.lightFire()
        place("agda", SPOT.gangway)
        await story.task("Se hur isen ser ut vid stegen", SPOT.ladder)
        await story.walk("agda", { x: 262, y: FLOOR_Y }, "stand", true)
        await story.say(
          "agda",
          "God afton, badmästarn. Tror du att isen går att resonera med i kväll?",
        )
        const polite = await story.choose([
          "Den ger sig nog, fru Wallin.",
          "Det är åtta minus. Då ska man väl inte bada.",
        ])
        await story.say(
          "agda",
          polite === 0
            ? "Så bra. När man har hunnit bli åttioett år vill man inte bråka i onödan."
            : "Det är mycket man inte ska göra, lilla vän. Jag har gjort det ändå i åttioett år.",
        )
        await story.walk("agda", SPOT.ladder, "stand", true)
        story.sound("ice")
        scene.setIce("hole")
        await story.caption("[krasch]", { x: 246, y: 150 }, 900)
        story.sound("splash")
        scene.cast("agda", SPOT.agdaSwim, "swim")
        await story.wait(1800)
        await story.say(
          "agda",
          "Man tar armbågen först, det gör man alltid. Kom ihåg det om du skulle få för dig att börja.",
        )
        await story.say(
          "agda",
          "De vinterbadar i Sätra också, ska du veta. Fast de gör det i augusti, och med badvakt.",
        )
        scene.cast("agda", SPOT.ladder, "stand")
        await story.walk("agda", { x: 262, y: FLOOR_Y })
        scene.addPrints(246, 262, { toes: 5 })
        await story.walk("agda", SPOT.agdaCrate, "sit", true)
        await story.narrate(
          "Blöta fotspår fryser fast i däcket och blir vita av frost. Du skrapar däcket en gång i timmen, så hittar du spår efter det vet du att de är nya.",
        )
        await story.task("Skrapa däcket", { x: 254, y: FLOOR_Y }, { ms: 1400 })
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "Så fint det blev! Gustav ligger väl där nere någonstans och planerar något otyg.",
        )
        await story.narrate("En badmästare ser allt men säger inget.")
        await story.lookAt(
          "agda",
          "Tryck på Agda för att titta närmare på henne",
        )
        story.hint(
          "Tryck på någon för att titta närmare på dem. Dra med fingret för att se dig omkring.",
        )
      },
    },
    {
      at: "18:00",
      run: async () => {
        story.clock("18:00")
        place("keeper", { x: 254, y: FLOOR_Y })
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.gangway)
        story.sound("chime")
        await story.narrate(
          "Klockan är sex och badet öppnar. Ordföranden kommer först, som vanligt.",
        )
        const going = story.walk(
          "kallfors",
          { x: 278, y: FLOOR_Y },
          "stand",
          true,
        )
        await story.wait(1400)
        scene.hiss()
        story.sound("honk")
        story.bubble("gustav", "HSSSS!")
        await going
        await story.say(
          "kallfors",
          "God afton, badmästarn. Tolv minuter per omgång, träskor på däcket av hygieniska skäl, och man frågar innan man kastar på.",
        )
        const bird = await story.choose([
          "Ja, direktörn.",
          "Gustav tycker inte om träskor, direktörn.",
        ])
        if (bird === 1)
          await story.say(
            "kallfors",
            "Då får han vänja sig. Det har alla andra fått göra.",
          )
        await story.walk("kallfors", SPOT.ledger, "stand", false)
        await story.say(
          "agda",
          "Kalla fötter har han, och regler för allting. Och så har han fyrtiosex i skor! Ingen här har större träskor, och det har Gustav aldrig kunnat förlåta.",
        )
        story.gain("kallfors46", true)
        story.gain("gustavClogs", true)
        await story.task("Vik handdukarna i omklädningsrummet", SPOT.hutBench, {
          ms: 1100,
        })
      },
    },
    {
      at: "18:30",
      run: async () => {
        story.clock("18:30")
        place("keeper", { x: 336, y: FLOOR_Y })
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        await story.say(
          "kallfors",
          "Badmästarn, får jag tala med er ett ögonblick?",
        )
        await story.narrate(
          "Han lutar sig fram. På vänster kind har han ett långt, snett ärr. ”Kälkolycka”, säger han, fast du inte har frågat.",
        )
        story.gain("kallforsScar", true)
        await story.say(
          "kallfors",
          "Klockan halv tio i kväll är det mörkläggningsövning i hela stan. Då ska varenda lampa här på pontonen vara släckt, och ni tänder dem inte igen förrän tio i tio.",
        )
        const ask = await story.choose([
          "Varför just tio i, direktörn?",
          "Ja, direktörn.",
        ])
        if (ask === 0)
          await story.say(
            "kallfors",
            "För att resten av stan kommer att slarva, men det gör inte vi. Huvudströmbrytaren sitter i vedboden, och där är ni ju ändå och eldar.",
          )
        story.sound("plink")
        await story.say("kallfors", "Det här är för besväret. En krona.")
        await story.narrate(
          "Han räknar upp det enda myntet i din hand. Han räknar allt högt: steg, mynt och medlemmar.",
        )
        story.gain("kallforsCounts", true)
        story.gain("krona")
        await story.narrate(
          "Du är den enda här som har kläder på dig, och därför den enda med fickor. Allt du får hamnar i förklädet.",
        )
      },
    },
    {
      at: "19:00",
      run: async () => {
        story.clock("19:00")
        place("keeper", { x: 300, y: FLOOR_Y })
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("andreas", SPOT.gangway)
        await story.walk("andreas", { x: 318, y: FLOOR_Y }, "stand", true)
        await story.say("andreas", "God afton, {name}.")
        const greet = await story.choose([
          "God afton, Andreas.",
          "God afton, herr Empsson.",
        ])
        if (greet === 1)
          await story.say("andreas", "Andreas räcker bra, det vet du.")
        await story.narrate(
          "Ingen annan här kallar dig vid namn. Andreas Empsson har gjort det varje torsdag i sex år.",
        )
        await story.say(
          "andreas",
          "De hade kardemummabullar också, men jag vet ju att du helst vill ha kanel.",
        )
        await story.closeup(
          bun(story.name),
          "En kanelbulle i papper från bryggeriet, med ditt namn på. Han har den finaste handstilen på hela Söder.",
        )
        story.gain("bun")
        await story.say(
          "andreas",
          "Elva år, nio tår och tre skopor, så brukar jag säga. Ska vi gå in?",
        )
        story.gain("nineToes", true)
        const reply = await story.choose([
          "Blir det inget dopp i kväll heller, herr Empsson?",
          "Då går vi in, herr Empsson.",
        ])
        if (reply === 0) {
          await story.say("andreas", "Jag badar bastu. Jag är ingen säl.")
          story.gain("neverSwims", true)
        }
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await story.task(
          "Ge Andreas skopan",
          { x: 132, y: FLOOR_Y },
          { ms: 500 },
        )
        await story.say(
          "andreas",
          "Min svåger badar i Sätra, och han tar sju skopor. Sju! Och ändå måste han ha kofta på sig.",
        )
        story.gain("svager", true)
        await story.narrate(
          "Han säger ”Sätra” lite för snabbt och tittar ner på sina tår.",
        )
        await story.say("andreas", "Nu får du fråga mig.")
        await story.choose(["”Får jag kasta på?”"])
        await story.say("andreas", "Tre skopor, inte fler.")
        for (let throws = 0; throws < 3; throws++) {
          story.sound("steam")
          await story.wait(650)
        }
        await story.say(
          "andreas",
          "Det är Agda som har lärt mig det. Första vintern svimmade jag två gånger, och då sa hon: ”Tre skopor, Andreas, inte fler, så svimmar du aldrig mer.” Och det har jag inte gjort heller, inte på elva år.",
        )
        story.gain("agdaRule", true)
        story.gain("neverFaints", true)
      },
    },
    {
      at: "19:20",
      run: async () => {
        story.clock("19:20")
        place("keeper", { x: 132, y: FLOOR_Y })
        place("andreas", SPOT.andreasSeat, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.gangway)
        await story.task("Ta med vattenhinken ut och fyll den", SPOT.deck, {
          ms: 600,
        })
        await story.walk("kullberg", { x: 252, y: FLOOR_Y }, "stand", true)
        await story.say(
          "kullberg",
          "Badmästarn! Den enda i hela Stockholm som har fickor! Jag är riktigt avundsjuk.",
        )
        await story.say(
          "kullberg",
          "Och ångan är mycket bättre än i Sätra. Jag var där en gång, och jag har blivit varmare mottagen på skattekontoret.",
        )
        await story.narrate(
          "Inne i bastun hör du Andreas hosta. Han håller på länge.",
        )
        await story.say(
          "kullberg",
          "Jag skulle vilja be om en liten tjänst. Kan du låta bli att låsa nyckelskåpet under övningen? Jag tappar alltid bort min nyckel, och när det dessutom är mörkt… ja, du förstår. Du får två kronor.",
        )
        const take = await story.choose([
          "Ta emot pengarna.",
          "Nyckelskåpet ska vara låst, herr Kullberg.",
        ])
        if (take === 1) {
          await story.say(
            "kullberg",
            "Självklart, självklart! Då säger vi att pengarna är en present, och presenter kan man inte tacka nej till. Tänk att ha fickor! Jag skulle sälja min egen mor för ett par fickor.",
          )
          await story.narrate(
            "Innan du hinner säga ifrån har han stoppat ner mynten i ditt förkläde.",
          )
        }
        story.sound("plink")
        story.gain("kronor")
        await story.walk("kullberg", SPOT.hutBench, "sit")
      },
    },
    {
      at: "19:40",
      run: async () => {
        story.clock("19:40")
        place("keeper", SPOT.deck)
        place("andreas", SPOT.andreasSeat, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.hutBench, "sit")
        place("pertti", SPOT.gangway)
        await story.walk("pertti", { x: 226, y: FLOOR_Y }, "stand", true)
        await story.say("pertti", "Halv tio. Släpp inte in någon.")
        story.sound("plink")
        await story.narrate(
          "Han trycker ett finskt femmarksmynt i handen på dig. Det går inte att handla för här, och det ser han ut att veta.",
        )
        story.gain("mark")
        const rival = await story.choose([
          "Jag ska se till att ingen går in efter halv tio.",
          "Har herr Mäkelä provat bastun i Sätra?",
        ])
        if (rival === 1) {
          await story.say("pertti", "Sätra.")
          await story.narrate(
            "Han säger det som andra finländare säger ”Moskva”.",
          )
        }
        await story.walk("pertti", SPOT.perttiSeat, "sit")
        await story.narrate(
          "Så mycket har Pertti inte sagt sedan vinterkriget.",
        )
        await story.task("Fyll hinken vid stegen", SPOT.ladder, {
          ms: 900,
        })
        story.sound("drip")
        await story.task("Bär tillbaka hinken till kaminen", SPOT.bucket, {
          flip: true,
          ms: 600,
        })
      },
    },
    {
      at: "20:00",
      run: async () => {
        story.clock("20:00")
        place("keeper", SPOT.bucket)
        place("andreas", SPOT.hutBench, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.lowerSeat, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.gangway)
        story.sound("chime")
        await story.narrate(
          "Klockan är åtta. Andreas har kastat på sina tre skopor och sitter nu i omklädningsrummet och svalkar sig. Han blundar, som han alltid gör.",
        )
        story.gain("coolsInside", true)
        await story.walk("vivi", SPOT.locker7, "stand", true)
        story.sound("creak")
        await story.walk("vivi", { x: 297, y: FLOOR_Y }, "stand", true)
        await story.task("Ge Vivi Strand en handduk", {
          x: 304,
          y: FLOOR_Y,
        })
        await story.say("vivi", "Hör på det här. Det låg i mitt skåp nu igen.")
        await story.say(
          "vivi",
          "”Din röst är bryggeriets lunchvissla. / Den säger mig att det är dags för lunch, / och för dig.”",
        )
        await story.say(
          "vivi",
          "Så där håller det på varje torsdag, och aldrig något namn. Vem har nyckel till mitt skåp, badmästarn?",
        )
        story.gain("poemsVivi", true)
        const keys = await story.choose([
          "Fröken själv. Och en hänger i nyckelskåpet.",
          "Den enda hänger i nyckelskåpet.",
        ])
        await story.say(
          "vivi",
          keys === 0
            ? "Och vem är det som står vid nyckelskåpet hela kvällen?"
            : "Och vem är det som håller koll på nyckelskåpet?",
        )
        await story.choose(["Det är väl jag…"])
        await story.say(
          "vivi",
          "Då kan du hälsa min beundrare från mig, vem det nu är och vad han nu vill.",
        )
        await story.walk("vivi", SPOT.viviSeat, "sit")
      },
    },
    {
      at: "20:30",
      run: async () => {
        story.clock("20:30")
        place("keeper", { x: 304, y: FLOOR_Y })
        place("andreas", SPOT.hutBench, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.lowerSeat, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        await story.task(
          "Häng de blöta handdukarna bakom omklädningsrummet",
          { x: 362, y: FLOOR_Y },
          { ms: 1200 },
        )
        await story.walk("vivi", { x: 322, y: FLOOR_Y }, "stand", false)
        scene.setPose("andreas", "stand", true)
        await story.say(
          "vivi",
          "Är ni här jämt? Varje torsdag sitter ni på samma bänk med samma handduk.",
        )
        await story.say("andreas", "Va… ja? Fröken Strand, jag skulle bara…")
        await story.say("vivi", "Sluta förfölja mig. Jag menar det.")
        story.gain("stopFollowing", true)
        await story.walk("vivi", SPOT.viviSeat, "sit")
        await story.wait(600)
        await story.say("andreas", "Brukar jag förfölja folk, {name}?")
        const answer = await story.choose([
          "Ni brukar följa reglerna, herr Empsson.",
          "Bara till bastun, herr Empsson.",
        ])
        await story.say(
          "andreas",
          answer === 0
            ? "Ha! Ja, det gör jag verkligen. Tre skopor."
            : "Ha! Ja, till tredje brädan från kaminen, varenda gång.",
        )
        scene.setPose("andreas", "sit", false)
      },
    },
    {
      at: "21:00",
      run: async () => {
        story.clock("21:00")
        place("keeper", { x: 340, y: FLOOR_Y })
        place("andreas", SPOT.hutBench, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.lowerSeat, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        story.sound("chime")
        scene.addPrints(250, 286, { age: 30, toes: 5 })
        await story.task(
          "Klockan är nio, dags att skrapa däcket",
          { x: 262, y: FLOOR_Y },
          { ms: 1400 },
        )
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "På söndag är isen så tjock att man kan gå på den, och sedan kommer det inga båtar över fjärden förrän i april. Var försiktig vid stegen i kväll, lilla vän. Det blir mörkt.",
        )
        const kallforsWalk = story.walk("kallfors", SPOT.lowerSeat, "sit")
        story.walk("kullberg", SPOT.hutBench, "sit")
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await kallforsWalk
        await story.task("Lägg in ved i kaminen", SPOT.stove, {
          flip: true,
          ms: 900,
        })
        story.sound("log")
        await story.say("kallfors", "Får jag kasta på, herr Empsson?")
        await story.say("andreas", "Tre skopor, inte fler.")
        await story.say("kallfors", "Tre.")
        await story.say(
          "andreas",
          "Det frågar direktörn mig varje torsdag. Det har han gjort i tre år nu.",
        )
        await story.say(
          "kallfors",
          "Det tycker jag om. Att ni alltid samma sak svarar.",
        )
        story.gain("kallforsAsks", true)
        story.observe.kallfors = [
          {
            id: "kallforsLower",
            text: "Han sitter alltid på den nedre laven. ”Det är hjärtat. Läkaren har sagt till mig.” En svettdroppe rinner längs ärret.",
          },
          ...(LOOKS.kallfors ?? []),
        ]
        await story.wait(600)
        await story.walk("kallfors", SPOT.ledger, "stand", true)
        await story.walk("andreas", SPOT.hutBench, "sit")
      },
    },
    {
      at: "21:28",
      run: async () => {
        story.clock("21:20")
        place("keeper", SPOT.stove)
        place("andreas", SPOT.hutBench, "sit")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("kullberg", SPOT.hutBench, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        story.remove("kullberg")
        place("kullberg", { x: 330, y: 142 }, "sit")
        await story.task("Ge direktören en ren handduk", {
          x: 340,
          y: FLOOR_Y,
        })
        const ticking = story.ticking("21:20", "21:28", 160)
        await story.narrate(
          "Han skriver långsamt en rad i sällskapets loggbok. Sedan läskar han den, slår igen boken och tittar på klockan.",
        )
        await ticking
        await story.say(
          "kallfors",
          "Tack ska ni ha, badmästarn. Allt är i sin ordning.",
        )
        story.gain("ledgerTime", true)
        await story.say(
          "agda",
          "Badmästarn, klockan är snart halv! Skynda dig till vedboden, annars drar han av på lönen.",
        )
        await story.task("Gå till vedboden och huvudströmbrytaren", SPOT.switch)
      },
    },
    {
      at: DARK,
      run: async () => {
        story.mark("dark")
        story.date("Tors 25 nov 1943")
        story.clock(DARK)
        scene.showGlasses(false)
        scene.clearPrints()
        scene.setIce("hole")
        place("keeper", SPOT.switch, "stand", false)
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("andreas", SPOT.hutBench, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        if (!scene.has("kullberg")) place("kullberg", { x: 330, y: 142 }, "sit")
        story.siren(9)
        await story.caption(
          "[flyglarmet går i hela stan]",
          { x: 214, y: 90 },
          1800,
        )
        await story.task("Slå av strömmen", SPOT.switch, {
          ms: 400,
          pose: "work",
        })
        story.sound("thud")
        scene.setSwitch(false)
        scene.setCityLights(false)
        story.dark("blackout")
        await story.wait(1200)
        await story.narrate(
          "Det blir kolsvart. Du ser inte handen framför dig. Du trevar dig fram, lägger in mer ved och lyssnar.",
        )
        story.closeLine()
        const dark = story.ticking("21:30", "21:45", 2000)
        const water = async (rhythm: string) => {
          for (const throwIt of rhythm) {
            story.sound("schhh", throwIt === "-" ? 1 : 0.4)
            await story.wait(throwIt === "-" ? 700 : 320)
          }
        }
        await story.wait(1500)
        void water("..-")
        await story.caption("[någon kastar på i bastun: kort, kort, långt]", {
          x: 110,
          y: 110,
        })
        story.gain("d2131", true)
        story.sound("creak")
        await story.caption("[en skåpdörr öppnas långsamt]", { x: 306, y: 118 })
        story.gain("d2132", true)
        await story.caption(
          "[någon säger lågt: ”…det gäller sällskapet… kan ni följa med ut ett tag…”]",
          { x: 320, y: 120 },
          2800,
        )
        story.gain("d2133", true)
        const clogs = window.setInterval(() => story.sound("click", 0.3), 420)
        await story.caption(
          "[någon i träskor går över däcket, och någon går barfota bredvid]",
          { x: 280, y: 146 },
          2200,
        )
        story.gain("d2134", true)
        window.clearInterval(clogs)
        story.sound("honk")
        scene.hiss()
        await story.caption("[Gustav väser]", { x: 230, y: 150 }, 1800)
        story.gain("d2135", true)
        void water("-.--")
        await story.caption(
          "[någon kastar på i bastun: långt, kort, långt, långt]",
          {
            x: 110,
            y: 110,
          },
        )
        story.gain("d2136", true)
        await story.caption(
          "[några pratar vid stegen, men du hör inte vad de säger]",
          { x: 246, y: 140 },
          2200,
        )
        story.gain("d2137", true)
        scene.setBlueLamp(true)
        await story.caption(
          "[är det ett blått ljus där ute på däcket? Nu är det borta.]",
          { x: 376, y: 130 },
          2400,
          "light",
        )
        story.gain("d2138", true)
        scene.setBlueLamp(false)
        story.sound("ice")
        scene.setIce("broken")
        await story.caption("[isen spricker]", { x: 246, y: 152 }, 1400)
        story.gain("d2139", true)
        story.sound("splash")
        await story.caption("”{NAME}!”", { x: 246, y: 138 }, 2200, "shout")
        story.gain("d2140", true)
        const go = await story.choose(["Gå mot rösten.", "Stanna där du är."])
        if (go === 0) {
          story.happened("wentToTheVoice")
          story.sound("creak")
          await story.caption(
            "[du går ut från vedboden och tar ett par steg. Isen lyser svagt i mörkret.]",
            { x: 226, y: 130 },
            2400,
          )
          story.closeLine()
          story.remove("agda")
          const ladder = { x: 240, y: 132 }
          scene.focus(ladder)
          scene.setShade("open")
          await story.wait(1500)
          const fold = async () => {
            await story.wait(1600)
            scene.setShade("folding")
            await story.wait(900)
            scene.setShade("folded")
          }
          const folding = fold()
          await story.narrate(
            "Vid stegen, bara tre steg bort, står någon lång och rakryggad. Du ser bara en skugga. Den håller i något litet och fäller försiktigt ihop det, som man fäller ihop ett par glasögon.",
          )
          await folding
          story.closeLine()
          scene.focus(ladder)
          story.gain("sawFolding", true)
          scene.setShade("turned")
          await story.wait(700)
          await story.narrate(
            "Skuggan vänder på huvudet. I samma stund är det någon som tar dig i armen.",
          )
          scene.setShade(null)
          scene.focus(null)
          scene.cast("agda", { x: 226, y: FLOOR_Y }, "stand", true)
          await story.say(
            "agda",
            "Det är bara någon som tar sig ett dopp, lilla vän. Gå in igen innan du fryser.",
          )
          story.gain("d2141", true)
          await story.narrate(
            "Hon drar in dig och stänger dörren. Någon i träskor kommer fram och stannar utanför. Du hinner räkna till tio innan stegen försvinner igen.",
          )
          scene.cast("agda", SPOT.agdaCrate, "sit", true)
        } else {
          await story.caption(
            "[någon går förbi vedboden och stannar utanför dörren]",
            { x: 226, y: 140 },
            2200,
          )
          await story.say(
            "agda",
            "Det är bara någon som tar sig ett dopp, lilla vän. Stanna där inne så att du inte fryser.",
          )
          story.gain("d2141", true)
          await story.narrate("Du hade inte sagt något, men hon svarade ändå.")
        }
        story.closeLine()
        const back = window.setInterval(() => story.sound("click", 0.25), 520)
        await story.caption(
          "[någon i träskor går lugnt därifrån]",
          { x: 280, y: 146 },
          2600,
        )
        story.gain("d2142", true)
        window.clearInterval(back)
        void water("..")
        await story.caption(
          "[någon kastar på i bastun: kort, kort]",
          { x: 110, y: 110 },
          1800,
        )
        story.gain("d2143", true)
        await dark
        story.siren(4, true)
        await story.caption("[faran över]", { x: 214, y: 90 }, 1800)
      },
    },
    {
      at: "21:45",
      run: async () => {
        story.clock("21:45")
        place("keeper", SPOT.switch)
        scene.setSwitch(false)
        scene.setIce("broken")
        scene.setCityLights(true)
        story.dark("city")
        await story.narrate(
          "Ljusen tänds i stan igen, i Liljeholmen, på bron och i fönstren uppe i backen. Men på pontonen är det fortfarande mörkt.",
        )
        await story.narrate(
          "Det är fem minuter kvar. Det är ju det du har fått betalt för.",
        )
        await story.ticking("21:45", "21:50", 900)
        await story.task("Slå på strömmen igen", SPOT.switch, {
          ms: 400,
        })
        story.sound("thud")
        scene.setSwitch(true)
        story.dark("none")
      },
    },
    {
      at: "22:00",
      run: async () => {
        story.clock("21:58")
        place("keeper", SPOT.switch)
        scene.setIce("broken")
        story.remove("andreas")
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        if (!scene.has("kullberg")) place("kullberg", { x: 330, y: 142 }, "sit")
        await story.task(
          "Ring i klockan, det är dags att stänga",
          { x: 270, y: FLOOR_Y },
          { ms: 600 },
        )
        story.clock("22:00")
        story.sound("closing")
        await story.say(
          "kallfors",
          "Mina damer och herrar, nu stänger vi. Ni har tolv minuter på er att klä på er. Jag räknar in alla innan jag låser.",
        )
        story.walk("pertti", SPOT.locker7, "stand")
        story.walk("vivi", { x: 296, y: FLOOR_Y }, "stand")
        await story.task("Lås omklädningsrummet", SPOT.locker7)
        await story.narrate(
          "I skåp 7 hänger Andreas kläder kvar. Där är rocken, hatten och de välputsade skorna med snörena instoppade. Han brukar vara först med att klä på sig.",
        )
        await story.narrate(
          "En returbiljett sticker upp ur rockfickan. Det står Hornstull–Sätra på den, och den är stämplad i kväll.",
        )
        story.gain("satraTicket")
        await story.narrate("Han har aldrig gått sist härifrån förut.")
        await story.task("Se efter om han är kvar i bastun", SPOT.andreasSeat)
        await story.narrate(
          "Det sitter ingen på tredje brädan från kaminen. Hans skopa hänger kvar där du hängde den.",
        )
        await story.task("Ta med lyktan och leta på däcket", {
          x: 262,
          y: FLOOR_Y,
        })
      },
    },
    {
      at: "22:05",
      run: async () => {
        story.clock("22:05")
        place("keeper", { x: 262, y: FLOOR_Y })
        story.remove("andreas")
        story.remove("agda")
        scene.setIce("broken")
        scene.setDeckLamp(false)
        scene.clearPrints()
        scene.addPrints(250, 286, { age: 40, toes: 4 })
        scene.addPrints(250, 286, { age: 40, clog: true })
        scene.addPrints(286, 250, { age: 40, clog: true })
        story.dark("lamp")
        await story.narrate(
          "Lampan på däcket är släckt igen. Någon måste ha stött till den. Du håller ner lyktan mot golvet.",
        )
        await story.task("Undersök däcket", { x: 268, y: FLOOR_Y }, { ms: 900 })
        await story.closeup(
          prints,
          "Fotspåren har frusit och blivit vita av frost. Du skrapade däcket klockan nio, och efter det har två personer gått till stegen. Bara en av dem har gått tillbaka.",
        )
        story.gain("printsTwo")
        await story.narrate(
          "Den ena gick barfota och har bara fyra tår på vänsterfoten.",
        )
        story.gain("printsBare", true)
        await story.narrate("Den andra hade stora träskor.")
        story.gain("printsClogs", true)
        await story.task("Gå till stegen", SPOT.ladder, { ms: 1200 })
        scene.showGlasses(true)
        await story.narrate(
          "På isen vid stegen ligger hans glasögon, prydligt hopfällda, som om han bara skulle tvätta ansiktet. I skenet från lyktan ser du en vit handduk med guldkant under isen.",
        )
        story.gain("glasses", true)
        const call = await story.choose(["Säg hans namn.", "Säg ingenting."])
        if (call === 0) {
          await story.say("keeper", "Andreas?")
          await story.wait(900)
          await story.narrate("Det var alltid han som sa andras namn.")
        } else await story.wait(1200)
        await story.narrate(
          "Andreas badar ju aldrig. ”Jag är ingen säl”, brukar han säga.",
        )
        story.gain("neverSwims", true)
      },
    },
    {
      at: "22:10",
      run: async () => {
        story.clock("22:10")
        place("keeper", SPOT.ladder, "stand", false)
        scene.setIce("broken")
        scene.showGlasses(true)
        story.dark("none")
        scene.setDeckLamp(true)
        place("kallfors", { x: 300, y: FLOOR_Y })
        place("agda", { x: 316, y: FLOOR_Y })
        place("pertti", { x: 330, y: FLOOR_Y })
        place("vivi", { x: 344, y: FLOOR_Y })
        place("kullberg", { x: 358, y: FLOOR_Y })
        const clogs = story.walk(
          "kallfors",
          { x: 258, y: FLOOR_Y },
          "stand",
          true,
        )
        story.walk("agda", { x: 272, y: FLOOR_Y }, "stand", true)
        story.walk("pertti", { x: 286, y: FLOOR_Y }, "stand", true)
        story.walk("vivi", { x: 298, y: FLOOR_Y }, "stand", true)
        story.walk("kullberg", { x: 312, y: FLOOR_Y }, "stand", true)
        await story.wait(900)
        scene.hiss()
        story.sound("honk")
        story.bubble("gustav", "HSSSS!")
        await clogs
        await story.say(
          "kallfors",
          "Backa, allihop! Ni också, badmästarn. Gå bort från däcket.",
        )
        await story.narrate("Alla fem går rakt över spåren.")
        await story.say(
          "kallfors",
          "Det är en fruktansvärd olycka. Han tålde inte värmen, så han gick ut för att svalka sig och svimmade vid stegen. Sådant händer varje vinter.",
        )
        await story.say("pertti", "En olycka.")
        await story.say(
          "kallfors",
          "Jag har ringt polisen, men bron är öppen för ett fartyg som har fastnat i isen, så de kommer inte förrän i gryningen. Ingen får lämna pontonen innan dess. Hämta mer ved, badmästarn.",
        )
        const objection = await story.choose([
          "Ja, direktörn.",
          "Han svimmade inte, direktörn.",
        ])
        if (objection === 1) {
          story.happened("objected")
          await story.say(
            "kallfors",
            "Ni har haft en lång kväll, badmästarn. Hämta mer ved, sa jag.",
          )
        }
        await story.thought(
          "Han har aldrig tagit mer än tre skopor på elva år, och han har aldrig doppat sig en enda gång.",
        )
        await story.thought("Någon gick med honom till stegen.")
      },
    },
    {
      at: "end",
      run: async () => {
        story.dark("black")
        await story.title([
          "Tre skopor, inte fler",
          "Ett mord på Hornstulls Bad & Bastu",
        ])
      },
    },
  ]

  return beats
}
