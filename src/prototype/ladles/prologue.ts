import { FLOOR_Y } from "../../sim/layout.ts"
import {
  SPOT,
  type Cast,
  type LadlesScene,
  type Point,
  type Pose,
} from "./scene.ts"
import { escape, type Observation, type Speaker, type Story } from "./story.ts"

type Beat = { at: string; run: () => Promise<void> }

const LOOKS: Partial<Record<Speaker, Observation[]>> = {
  agda: [
    {
      note: "Agda: repbrännskador i båda handflatorna",
      text: "Repbrännskador tvärs över Agdas handflator. Färska. ”Stickning”, säger hon när hon ser att du tittar. Sådant får man inte av stickning.",
    },
    {
      note: "Agda: en halsduk utan mönster",
      text: "Halsduken har inget mönster du känner igen. Rät, avig, avig, rät, en lång rad aviga. Det upprepar sig aldrig.",
    },
    {
      note: "Agda håller ögonen på isen",
      text: "Hon tittar inte på stickorna. Hon tittar på isen, ut förbi stegen, mot Långholmen.",
    },
  ],
  andreas: [
    {
      note: "Andreas: fyra tår på vänsterfoten",
      text: "Vänsterfoten har fyra tår. En skridsko tog den femte 1909, och han berättar gärna om det för den som frågar.",
    },
    {
      note: "Andreas: glasögonen alltid immiga",
      text: "Runda glasögon, ständigt immiga. Han putsar dem på handduken var fjärde minut, som ett urverk.",
    },
  ],
  gustav: [
    {
      note: "Gustav hatar träskor",
      text: "Gustav, svanen som bor under pontonen. Han hatar alla, och träskor mest av allt. Han kläcktes i Sätra och har aldrig förlåtit dem det.",
    },
  ],
  kallfors: [
    {
      note: "Kallfors: ärret från ”kälkolyckan”",
      text: "Ett rent, snett ärr över vänster kind. ”Kälkolycka”, säger han innan du hunnit fråga. Han säger det alltid innan någon hunnit fråga.",
    },
    {
      note: "Kallfors: träskor i storlek 46",
      text: "De största träskorna i stället. 46, målat under sulan. Ingen annan är ens i närheten.",
    },
    {
      note: "Kallfors räknar högt",
      text: "Han räknar allt högt. Steg, mynt, medlemmar. Tyst, men högt.",
    },
    {
      note: "Kallfors: alltid kalla fötter",
      text: "”Kalla fötter”, säger han och knackar träskorna mot varandra. ”Har alltid haft. Därav träskorna.” Han säger det som om det vore ett läkarintyg.",
    },
  ],
  kullberg: [
    {
      note: "Kullberg: en hotellhandduk från Berlin",
      text: "Handduken har ett broderat vapen: en guldbjörn som håller en nyckel, och HOTEL LINDEN · BERLIN.",
    },
    {
      note: "Kullberg: solbränd i november",
      text: "Herr Kullberg är solbränd. I november. I Stockholm.",
    },
  ],
  pertti: [
    {
      note: "Pertti räknar sina kast konstigt",
      text: "Pertti räknar sina kast tyst för sig själv. Inte ett, två, tre. Något med långa och korta.",
    },
  ],
  vivi: [
    {
      note: "Vivi räknar utgångarna",
      text: "Vivi Strand från Klubb Albatross. Hon tittar på varje ansikte en gång, snabbt, så som andra räknar nödutgångar.",
    },
  ],
}

const BUN = (name: string) => `
<svg viewBox="0 0 120 80" role="img" aria-label="En kanelbulle i bryggeripapper med ditt namn på">
  <rect x="8" y="10" width="104" height="62" rx="3" fill="#c9a877"/>
  <rect x="8" y="10" width="104" height="62" rx="3" fill="none" stroke="#7a5a32" stroke-width="2"/>
  <circle cx="92" cy="26" r="9" fill="none" stroke="#9c3c2c" stroke-width="1.5"/>
  <text x="92" y="29" font-size="6" text-anchor="middle" fill="#9c3c2c" font-family="serif">HB</text>
  <text x="18" y="24" font-size="6" fill="#7a5a32" font-family="serif" letter-spacing="1">HORNSTULLS BRYGGERI</text>
  <text x="60" y="54" font-size="15" text-anchor="middle" fill="#2b2a4c" font-family="'Brush Script MT', 'Segoe Script', cursive" font-style="italic">${escape(name)}</text>
  <path d="M30 60 Q60 64 90 60" stroke="#2b2a4c" stroke-width="0.8" fill="none"/>
</svg>`

const foot = (x: number, y: number, toes: number) => {
  const toe = Array.from({ length: toes }, (_, index) => {
    const spread = (index - (toes - 1) / 2) * 1.9
    return `<circle cx="${x - 8 + Math.abs(spread) * 0.3}" cy="${y + spread}" r="1.1"/>`
  }).join("")
  return `<g fill="#e8f4ff" stroke="#9fc4d4" stroke-width="0.4"><ellipse cx="${x - 2}" cy="${y}" rx="4.5" ry="3"/><ellipse cx="${x + 4.5}" cy="${y}" rx="2.8" ry="2.2"/>${toe}</g>`
}

const clog = (x: number, y: number, left: boolean) =>
  `<g fill="#f4f6f8" stroke="#9fc4d4" stroke-width="0.4"><rect x="${x - 8}" y="${y - 3.5}" width="16" height="7" rx="3"/><rect x="${left ? x + 5 : x - 8}" y="${y - 3}" width="3" height="6" fill="#c7dce6"/></g>`

const PRINTS = `
<svg viewBox="0 0 160 90" role="img" aria-label="Frusna fotspår på däcket fram till stegen">
  <rect width="160" height="90" fill="#5a3c28"/>
  ${[0, 1, 2, 3, 4, 5].map((index) => `<rect y="${index * 15}" width="160" height="1" fill="#3e2a1c"/>`).join("")}
  <rect x="4" y="6" width="3" height="80" fill="#c9d2da"/><rect x="16" y="6" width="3" height="80" fill="#c9d2da"/>
  ${[14, 30, 46, 62, 78].map((y) => `<rect x="4" y="${y}" width="15" height="2" fill="#c9d2da"/>`).join("")}
  ${[34, 64, 94, 124].map((x, index) => foot(x, index % 2 ? 22 : 16, index % 2 ? 5 : 4)).join("")}
  ${[40, 72, 104, 136].map((x, index) => clog(x, index % 2 ? 46 : 40, true)).join("")}
  ${[46, 78, 110, 142].map((x, index) => clog(x, index % 2 ? 70 : 64, false)).join("")}
  <text x="24" y="86" font-size="6" fill="#e8f4ff" font-family="sans-serif">stegen</text>
</svg>`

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
          "[vatten på heta stenar. Kort, kort, långt.]",
          null,
          2200,
        )
        story.sound("honk")
        await story.caption("[en svan väser]", null, 1800)
        story.sound("ice")
        await story.caption("[is som brister]", null, 1800)
        await story.caption("[någon ropar ett namn]", null, 2600, "shout")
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
          "Åtta minusgrader och första isen på fjärden. Badet öppnar klockan sex. Du har två timmar och en kall kamin.",
        )
        await story.task("Hämta en famn ved i vedboden", SPOT.woodshed)
        story.sound("logs")
        await story.task("Tänd kaminen", SPOT.stove, {
          flip: true,
          ms: 1100,
        })
        scene.lightFire()
        story.sound("ignite")
        await story.narrate(
          "Sex vintrar har du skött den här kaminen. Den är det enda på pontonen som gör som den blir tillsagd.",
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
        await story.task("Titta till isen vid stegen", SPOT.ladder)
        await story.walk("agda", { x: 262, y: FLOOR_Y }, "stand", true)
        await story.say(
          "agda",
          "God afton, badmästarn. Går isen att förhandla med i kväll?",
        )
        const polite = await story.choose([
          "Den ger nog med sig, fru Wallin.",
          "Det är åtta minus. Ingen borde bada.",
        ])
        await story.say(
          "agda",
          polite === 0
            ? "Bra. Jag tycker inte om att bråka i onödan."
            : "Ingen borde göra en massa saker, lilla vän. Jag har gjort dem ändå i åttioett år.",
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
          "Armbågen först. Alltid armbågen först. Kom ihåg det, om du nånsin börjar.",
        )
        await story.say(
          "agda",
          "De vinterbadar i Sätra också, ska du veta. I augusti. Med livräddare.",
        )
        scene.cast("agda", SPOT.ladder, "stand")
        await story.walk("agda", { x: 262, y: FLOOR_Y })
        scene.addPrints(246, 262, { toes: 5 })
        await story.walk("agda", SPOT.agdaCrate, "sit", true)
        await story.narrate(
          "Våta fötter fryser fast i däcket på en minut. Färska spår blänker som glas. Efter tjugo minuter har frosten gjort dem vita.",
        )
        await story.narrate(
          "Därför skrapar du däcket varje hel timme. Allt som syns där efteråt är nytt. Däcket håller tiden.",
        )
        await story.task("Skrapa däcket", { x: 254, y: FLOOR_Y }, { ms: 1400 })
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "Prydligt. Gustav gillar ett prydligt däck. Han ligger där nere nånstans och smider planer.",
        )
        await story.narrate(
          "En badmästare ser allt och säger ingenting. Titta på folk. Det kostar ingenting.",
        )
        await story.lookAt("agda", "Tryck på Agda för att titta på henne")
        story.hint(
          "Tryck på vem som helst för att titta på dem. Dra för att se dig omkring.",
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
          "Klockan sex. Badet öppnar. Ordföranden är alltid först.",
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
          "Badmästare. Tolv minuter per omgång, efter min klocka. Handdukarna vikta. Låga röster. Man frågar innan man kastar på.",
        )
        await story.say(
          "kallfors",
          "Och träskor på däcket. Av hygieniska skäl. Någon borde göra något åt den där fågeln.",
        )
        await story.walk("kallfors", SPOT.ledger, "stand", false)
        await story.say(
          "agda",
          "Kalla fötter och varma regler. Vår ordförande.",
        )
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
        await story.say("kallfors", "Badmästare. Ett ord.")
        await story.say(
          "kallfors",
          "Staden håller mörkläggningsövning i kväll, halv tio. Varenda lampa på den här pontonen släcks. Och de förblir släckta till tio i tio.",
        )
        const ask = await story.choose([
          "Varför tio i, direktörn?",
          "Ja, direktörn.",
        ])
        if (ask === 0)
          await story.say(
            "kallfors",
            "Därför att staden kommer att slarva, och det gör inte vi. Huvudströmbrytaren sitter i din vedbod. Där står du ju ändå och eldar.",
          )
        story.sound("plink")
        await story.say("kallfors", "För besväret. Ett.")
        await story.narrate(
          "Han räknar upp ett enda mynt i din handflata. Högt.",
        )
        story.pocket("En krona från direktör Kallfors, för mörker till 21:50")
        await story.narrate(
          "Du är den enda på pontonen med kläder på, så du är den enda med fickor. Det folk lämnar åt dig hamnar i förklädet.",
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
        await story.narrate(
          "Ingen på pontonen säger ditt namn. Andreas Lund har sagt det varje torsdag i sex år.",
        )
        await story.say(
          "andreas",
          "Kanel. Bryggeribageriet hade kardemumma också, men jag vet var din lojalitet ligger.",
        )
        await story.closeup(
          BUN(story.name),
          "En kanelbulle i bryggeripapper, med ditt namn skrivet med den prydligaste handstilen på Söder.",
        )
        story.pocket("En kanelbulle i bryggeripapper, med ditt namn på")
        await story.say("andreas", "Elva år, nio tår, tre skopor. Ska vi?")
        await story.say(
          "andreas",
          "Min svåger badar i Sätra. Sju skopor tar han. Sju! Och ändå sitter han där i kofta.",
        )
        const reply = await story.choose([
          "Fortfarande inget dopp, herr Lund?",
          "Varsågod, herr Lund.",
        ])
        if (reply === 0)
          await story.say("andreas", "Jag är bastukarl, inte säl.")
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await story.task(
          "Ge Andreas skopan",
          { x: 132, y: FLOOR_Y },
          { ms: 500 },
        )
        await story.say("andreas", "Tack. Nå, fråga mig då.")
        await story.choose(["”Får jag kasta på?”"])
        await story.say("andreas", "Tre skopor, inte fler.")
        for (let throws = 0; throws < 3; throws++) {
          story.sound("steam")
          await story.wait(900)
        }
        await story.say(
          "andreas",
          "Det är Agdas regel. Min första vinter svimmade jag två gånger, och hon sa: Andreas, tre skopor, inte fler, så svimmar du aldrig mer.",
        )
        await story.say(
          "andreas",
          "Det har jag inte gjort heller. På elva år. Du kan ställa kaminen efter mig.",
        )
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
        await story.task("Bär ut vattenhinken och fyll den", SPOT.deck, {
          ms: 600,
        })
        await story.walk("kullberg", { x: 252, y: FLOOR_Y }, "stand", true)
        await story.say(
          "kullberg",
          "Badmästarn! Den ende i Stockholm med fickor! Vad jag avundas dig.",
        )
        await story.say(
          "kullberg",
          "Och bättre ånga än i Sätra. Jag provade Sätra en gång. Jag har fått varmare handslag av skattmasen.",
        )
        await story.say(
          "kullberg",
          "En liten sak bara. Under övningen, lämna nyckeltavlan olåst. Jag tappar jämt bort min nyckel, och i mörkret, ja, du förstår. Två kronor.",
        )
        const take = await story.choose([
          "Ta de två kronorna.",
          "Tavlan förblir låst, herr Kullberg.",
        ])
        if (take === 1) {
          await story.say(
            "kullberg",
            "Självklart gör den det. Så där. Nu är det en gåva, och det är oartigt att tacka nej till en gåva. Fickor! Jag skulle sälja min mor för ett par fickor.",
          )
          await story.narrate(
            "Mynten ligger i ditt förkläde innan du hinner stoppa honom.",
          )
        }
        story.sound("plink")
        story.pocket("Två kronor från herr Kullberg, för nyckeltavlan")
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
        await story.say("pertti", "Halv tio. Ingen in.")
        story.sound("plink")
        await story.narrate(
          "Han trycker ett finskt femmarksmynt i din hand. Det är inget värt här. Det verkar han veta.",
        )
        story.pocket(
          "Ett finskt femmarksmynt från Pertti, för en tom bastu halv tio",
        )
        const rival = await story.choose([
          "Ingen annan i bastun från halv tio. Uppfattat.",
          "Har herr Mäkelä provat bastun i Sätra?",
        ])
        if (rival === 1) {
          await story.say("pertti", "Sätra.")
          await story.narrate("Han säger det som andra finnar säger ”Moskva”.")
        }
        await story.walk("pertti", SPOT.perttiSeat, "sit")
        await story.narrate(
          "Det är det mesta Pertti har sagt sedan vinterkriget.",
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
          "Klockan åtta. Andreas har tagit sina tre och gått för att svalka sig i omklädningsrummet, med slutna ögon, som alltid.",
        )
        await story.walk("vivi", SPOT.locker7, "stand", true)
        story.sound("creak")
        await story.walk("vivi", { x: 297, y: FLOOR_Y }, "stand", true)
        await story.task("Ge Vivi Strand hennes handduk", {
          x: 304,
          y: FLOOR_Y,
        })
        await story.say("vivi", "Hör här. Det låg i mitt skåp igen.")
        await story.say(
          "vivi",
          "”Din röst är bryggeriets lunchvissla. / Den säger mig att det är dags för lunch, / och för dig.”",
        )
        await story.say(
          "vivi",
          "Varje torsdag. Inget namn. Vem har nycklar till mitt skåp, badmästarn?",
        )
        const keys = await story.choose([
          "Fröken själv, och nyckeltavlan.",
          "Bara nyckeltavlan.",
        ])
        await story.say(
          "vivi",
          keys === 0
            ? "Och vem står vid nyckeltavlan hela kvällen?"
            : "Och vem vaktar tavlan?",
        )
        await story.choose(["…Det gör jag."])
        await story.say(
          "vivi",
          "Då hälsar du min beundrare från mig. Vem han än är. Vad han än vill.",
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
          "Ni. Ni är alltid här. Torsdagar, samma bänk, samma handduk.",
        )
        await story.say("andreas", "Jag… ja? Fröken Strand, jag bara…")
        await story.say("vivi", "Sluta förfölja mig. Jag menar allvar.")
        await story.walk("vivi", SPOT.viviSeat, "sit")
        await story.wait(600)
        await story.say("andreas", "Förföljer jag folk, {name}?")
        const answer = await story.choose([
          "Ni följer regler, herr Lund.",
          "Bara till bastun.",
        ])
        await story.say(
          "andreas",
          answer === 0
            ? "Ha. Ja. Det gör jag. Tre skopor."
            : "Ha. Tredje brädan från kaminen. Varje gång.",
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
          "Skrapa däcket. Klockan är nio.",
          { x: 262, y: FLOOR_Y },
          { ms: 1400 },
        )
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "Isen bär en karl till söndag. Sen tar sig ingen över fjärden förrän i april. Akta dig vid stegen i kväll, lilla vän. Det blir mörkt.",
        )
        const kallforsWalk = story.walk("kallfors", SPOT.lowerSeat, "sit")
        story.walk("kullberg", SPOT.hutBench, "sit")
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await kallforsWalk
        await story.task("Lägg i kaminen", SPOT.stove, { flip: true, ms: 900 })
        story.sound("log")
        await story.say("kallfors", "Får jag kasta på, herr Lund?")
        await story.say("andreas", "Tre skopor, inte fler.")
        await story.say("kallfors", "Tre.")
        await story.say(
          "andreas",
          "Det frågar direktörn mig varje torsdag. I tre år nu.",
        )
        await story.say(
          "kallfors",
          "Det tycker jag om. Att ni alltid samma sak svarar.",
        )
        story.observe.kallfors = [
          {
            note: "Kallfors sitter aldrig på överlaven",
            text: "Han sitter på underlaven. Alltid underlaven. ”Hjärtat. Läkarordination.” En svettdroppe rinner nerför ärret.",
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
        await story.task("Ge direktörn hans rena handduk", {
          x: 340,
          y: FLOOR_Y,
        })
        const ticking = story.ticking("21:20", "21:28", 160)
        await story.narrate(
          "Han skriver i sällskapets liggare. En rad, långsamt. Han läskar den, stänger boken och tittar på klockan.",
        )
        await ticking
        await story.say("kallfors", "Tack, badmästare. Allt är i ordning.")
        story.pocket("Klockan när Kallfors stängde liggaren: 21:28")
        await story.say(
          "agda",
          "Badmästarn! Snart halv. Iväg till vedboden, annars drar han av på lönen.",
        )
        await story.task("Gå till huvudströmbrytaren i vedboden", SPOT.switch)
      },
    },
    {
      at: "21:30",
      run: async () => {
        story.clock("21:30")
        place("keeper", SPOT.switch, "stand", false)
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        place("andreas", SPOT.hutBench, "sit")
        place("pertti", SPOT.perttiSeat, "sit")
        place("vivi", SPOT.viviSeat, "sit")
        if (!scene.has("kullberg")) place("kullberg", { x: 330, y: 142 }, "sit")
        story.siren(9)
        await story.caption(
          "[flyglarm över hela staden]",
          { x: 214, y: 90 },
          1800,
        )
        await story.task("Slå av huvudströmmen", SPOT.switch, {
          ms: 400,
          pose: "work",
        })
        story.sound("thud")
        scene.setSwitch(false)
        scene.setCityLights(false)
        story.dark("blackout")
        await story.wait(1200)
        await story.narrate(
          "Svart. Du ser inte dina egna händer. Du lägger i kaminen på känn och lyssnar.",
        )
        story.closeLine()
        const dark = story.ticking("21:30", "21:45", 2300)
        const water = async (rhythm: string) => {
          for (const throwIt of rhythm) {
            story.sound("schhh", throwIt === "-" ? 1 : 0.4)
            await story.wait(throwIt === "-" ? 700 : 320)
          }
        }
        await story.wait(1500)
        void water("..-")
        await story.caption(
          "[vatten på stenarna i bastun. Kort, kort, långt.]",
          { x: 110, y: 110 },
        )
        story.sound("creak")
        await story.caption("[en skåpdörr, långsamt]", { x: 306, y: 118 })
        await story.caption(
          "[en mansröst, lågt: ”…sällskapsärende… ett ord utanför…”]",
          { x: 320, y: 120 },
          2800,
        )
        const clogs = window.setInterval(() => story.sound("click", 0.3), 420)
        await story.caption(
          "[träskor på däcket. Och bara fötter.]",
          { x: 280, y: 146 },
          2600,
        )
        window.clearInterval(clogs)
        story.sound("honk")
        scene.hiss()
        await story.caption("[Gustav väser]", { x: 230, y: 150 }, 1800)
        void water("-.--")
        await story.caption(
          "[vatten på stenarna. Långt, kort, långt, långt.]",
          {
            x: 110,
            y: 110,
          },
        )
        await story.caption(
          "[röster vid stegen. För lågt för att uppfatta.]",
          { x: 246, y: 140 },
          2600,
        )
        scene.setBlueLamp(true)
        await story.caption(
          "[ett blått ljus, långt ute på däcket? Sen ingenting.]",
          { x: 376, y: 130 },
          2400,
          "light",
        )
        scene.setBlueLamp(false)
        story.sound("ice")
        scene.setIce("broken")
        await story.caption("[is som brister]", { x: 246, y: 152 }, 1400)
        story.sound("splash")
        await story.caption("”{NAME}!”", { x: 246, y: 138 }, 2200, "shout")
        const go = await story.choose(["Gå och titta.", "Stanna på din post."])
        if (go === 0) {
          story.sound("creak")
          await story.caption(
            "[du öppnar dörren till vedboden. Bara mörker och kyla.]",
            { x: 226, y: 130 },
            2200,
          )
          await story.say(
            "agda",
            "Det är bara nån som tar sig ett dopp, lilla vän. In med dig innan du fryser.",
          )
          await story.narrate(
            "Du känner igen rösten. Du går in igen. Naturligtvis gör du det.",
          )
        } else {
          await story.caption(
            "[steg passerar dörren till vedboden, och stannar]",
            { x: 226, y: 140 },
            2200,
          )
          await story.say(
            "agda",
            "Det är bara nån som tar sig ett dopp, lilla vän. In med dig innan du fryser.",
          )
          await story.narrate("Du hade inte sagt något. Hon svarade ändå.")
        }
        story.closeLine()
        const back = window.setInterval(() => story.sound("click", 0.25), 520)
        await story.caption(
          "[träskor på däcket, på väg bort. Ingen brådska.]",
          { x: 280, y: 146 },
          2600,
        )
        window.clearInterval(back)
        void water("..")
        await story.caption(
          "[vatten på stenarna. Kort, kort.]",
          { x: 110, y: 110 },
          1800,
        )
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
          "Staden tänds igen. Liljeholmen, bron, varje fönster uppför backen. Pontonen förblir mörk.",
        )
        await story.narrate("Fem minuter till. Du har fått betalt för dem.")
        await story.ticking("21:45", "21:50", 900)
        await story.task("Slå på huvudströmmen igen", SPOT.switch, {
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
          "Ring i stängningsklockan",
          { x: 270, y: FLOOR_Y },
          { ms: 600 },
        )
        story.clock("22:00")
        story.sound("closing")
        await story.say(
          "kallfors",
          "Mina damer och herrar, vi stänger. Tolv minuter att klä sig. Jag räknar ut er.",
        )
        story.walk("pertti", SPOT.locker7, "stand")
        story.walk("vivi", { x: 296, y: FLOOR_Y }, "stand")
        await story.task("Lås omklädningsrummet", SPOT.locker7)
        await story.narrate(
          "Skåp 7 är fortfarande fullt. Andreas rock, hans hatt, hans prydliga skor med snörena instoppade. Han är alltid först påklädd.",
        )
        await story.narrate("Han har aldrig en enda gång varit sist.")
        await story.task("Leta efter honom i bastun", SPOT.andreasSeat)
        await story.narrate(
          "Tredje brädan från kaminen. Tom. Hans skopa hänger där du hängde den.",
        )
        await story.task("Ta lyktan och se efter på däcket", {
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
          "Däckslampan är släckt igen. Någon har slagit emot den. Du håller lyktan lågt.",
        )
        await story.task("Titta på däcket", { x: 268, y: FLOOR_Y }, { ms: 900 })
        await story.closeup(
          PRINTS,
          "Frusna spår, vita av frost. Däcket skrapades klockan nio. Sedan dess har två personer gått till stegen. En har gått tillbaka.",
        )
        story.pocket("Frusna spår: två till stegen, ett tillbaka")
        await story.narrate(
          "De ena spåren är barfota. Vänsterfoten har fyra tår.",
        )
        await story.narrate("De andra är träskor. Stora.")
        await story.task("Gå till stegen", SPOT.ladder, { ms: 1200 })
        scene.showGlasses(true)
        await story.narrate(
          "Hans glasögon ligger på isen vid stegen, hopvikta, som om han lagt ifrån sig dem för att tvätta ansiktet. Under iskanten, i ljuset från lyktan, en vit handduk med guldrand.",
        )
        await story.narrate(
          "Andreas badar aldrig. ”Jag är bastukarl, inte säl.”",
        )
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
          "Backa. Allihop, backa. Badmästarn också. Bort från däcket.",
        )
        await story.narrate("Fem par fötter går över spåren.")
        await story.say(
          "kallfors",
          "En fruktansvärd olycka. Han tålde inte värmen, gick ut för att svalka sig och svimmade vid stegen. Det händer någonstans varje vinter.",
        )
        await story.say("pertti", "Olycka.")
        await story.say(
          "kallfors",
          "Jag har ringt. Bron är uppe för ett fartyg som fastnat i isen, så polisen kommer i gryningen. Till dess lämnar ingen pontonen.",
        )
        await story.say(
          "kallfors",
          "Badmästare. Mer ved. Det blir en lång och kall natt, och det enda varma rummet är bastun.",
        )
        await story.narrate(
          "Tre skopor. Aldrig fler, på elva år. Aldrig en enda gång i vattnet.",
        )
        await story.narrate("Någon följde honom till stegen.")
        await story.choose(["Ja, direktörn."])
        await story.wait(400)
      },
    },
    {
      at: "end",
      run: async () => {
        story.dark("black")
        await story.title([
          "Tre skopor, inte fler",
          "Ett mord på Hornstulls Bad & Bastu",
          "Kapitel 1: Ett olyckligt fall · 23:00",
        ])
        story.end(
          "Härnäst: klockan 23, alla tillbaka på laven. En fråga för den första timmen: var det en olycka?",
          Object.values(LOOKS).reduce((sum, looks) => sum + looks.length, 1),
        )
      },
    },
  ]

  return beats
}
