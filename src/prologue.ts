import { FLOOR_Y } from "./layout.ts"
import { bun, clogSole, prints } from "./art.ts"
import { DARK, GAME_TITLE, THURSDAY } from "./chapters.ts"
import { FROM } from "./ear.ts"
import {
  breakIce,
  climbOut,
  comeFor,
  give,
  pay,
  plunge,
  returnClog,
  ROBBED_X,
  stealClog,
  surface,
  TUG_AT,
  tugClog,
  writeLog,
} from "./moments.ts"
import { remark, welcome } from "./namesake.ts"
import type { Cast, Point } from "./scene.ts"
import { SPOT } from "./scenery.ts"
import {
  arrange,
  backdrop,
  floor,
  lower,
  stage,
  upper,
  type Ctx,
} from "./stage.ts"
import type { Observation, Speaker } from "./story.ts"

type Beat = { at: string; run: () => Promise<void> }

const LOOKS: Partial<Record<Speaker, Observation[]>> = {
  agda: [
    {
      id: "agdaRope",
      text: "Agda har brännsår efter ett rep i båda handflatorna, och de är alldeles färska. ”Det är stickningen”, säger hon när hon ser att du tittar. Men så ser ingen ut av att sticka.",
    },
    {
      id: "agdaScarf",
      text: "Du känner inte igen mönstret i halsduken. Agda räknar maskorna så noga att hon rör på läpparna.",
    },
    {
      id: "agdaIce",
      text: "Hon tittar inte på stickningen utan på isen, bortom stegen, mot Långholmen.",
    },
  ],
  tommy: [
    {
      id: "tommyToes",
      text: "Han har bara fyra tår på vänsterfoten. Den femte blev han av med i en skridskoolycka 1909, och han berättar gärna om det för den som frågar.",
    },
  ],
  gunde: [
    {
      id: "gundeClogs",
      text: "Gunde är svanen som bor under pontonen. Han avskyr alla människor, men allra mest avskyr han träskor.",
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
  ],
  kullberg: [
    {
      id: "kullbergTowel",
      text: "På handduken finns ett broderat märke, en guldbjörn som håller i en nyckel. Under den står det HOTEL LINDEN · BERLIN.",
    },
    {
      id: "kullbergSun",
      text: "Herr Bullberg är solbränd, trots att det är november och han bor i Stockholm.",
    },
  ],
  pertti: [
    {
      id: "perttiCounts",
      text: "Pertti räknar tyst för sig själv när han kastar på, men det är inte skoporna han räknar.",
    },
  ],
  vivi: [
    {
      id: "viviExits",
      text: "Vivi ser hastigt på var och en i rummet, ungefär som man kollar var nödutgångarna finns.",
    },
  ],
}

export const prologue = (ctx: Ctx) => {
  const { scene, story } = ctx
  for (const [id, looks] of Object.entries(LOOKS))
    story.observe[id as Speaker] = looks

  const agda = { ...SPOT.agdaCrate, flip: true, hold: "knitting" as const }
  const kallfors = { ...SPOT.ledger, flip: true }
  const kullberg = SPOT.hutBenchLeft
  const survivors = {
    agda,
    kallfors,
    kullberg,
    pertti: SPOT.perttiSeat,
    vivi: SPOT.viviSeat,
  }
  /** Tommy always shuts his eyes when he cools down. */
  const resting = { ...SPOT.hutBench, pose: "rest" as const }
  const evening = { ...survivors, tommy: resting }

  /** Someone comes from the changing room, and takes their seat in the sauna. */
  const sitDown = (who: Cast, seat: Point) => {
    scene.cast(who, SPOT.hutDoor, "stand", true)
    return story.walk(who, seat, "sit", false)
  }

  const beats: Beat[] = [
    {
      at: "cold",
      run: async () => {
        backdrop(ctx)
        await story.title(
          [GAME_TITLE, "Ett mord på Hornstulls Bad & Bastu"],
          "Börja",
          "cover",
        )
        await story.askName()
        // The keeper puts out the light, and only learns at 21:30 what for.
        stage(ctx, {
          clock: DARK,
          date: THURSDAY,
          ice: "hole",
          keeper: SPOT.switch,
          people: evening,
        })
        story.mode("play")
        story.music("none")
        story.siren(5)
        await story.caption("[flyglarm över vattnet]", { x: 214, y: 46 }, 1400)
        await story.task("Släck ljuset", SPOT.switch, { act: "pull" })
        story.sound("thud")
        scene.setSwitch(false)
        scene.setCityLights(false)
        story.dark("blackout")
        void story.ticking(DARK, "21:40", 380)
        await story.wait(900)
        scene.hiss()
        story.sound("hiss")
        await story.caption("[en svan väser]", { x: 240, y: 150 }, 1300)
        story.sound("ice")
        await story.caption("[isen spricker]", { x: 240, y: 140 }, 1300)
        story.sound("splash")
        scene.shake(0.4)
        await story.wait(500)
        await story.stillness(1300)
        story.sound("cry")
        await story.caption("”{NAME}!”", null, 1900, "name")
        // Not the choice at 21:40. That one is made when it counts.
        const go = await story.choose([
          "Gå ut och se efter.",
          "Stanna i vedboden.",
        ])
        if (go === 0) {
          story.sound("creak")
          await story.caption(
            "[du går ut från vedboden och tar ett par steg. Isen lyser svagt i mörkret.]",
            { x: 226, y: 130 },
            2400,
          )
          story.closeLine()
          scene.remove("agda")
          scene.focus({ x: 240, y: 132 })
          // Only a glimpse. The glasses are not seen until 21:40.
          scene.setShade("empty")
          await story.wait(1300)
          scene.setShade("watching")
          // Heard at the moment the face has come round.
          await story.wait(560)
          story.sound("spotted", 0.6)
          await story.wait(1900)
        } else {
          story.closeLine()
          scene.setInShed(true)
          await story.wait(1100)
          // Unhurried, from the ladder and up to the door.
          for (const [index, x] of [250, 242, 234, 226, 218, 210].entries()) {
            scene.stepOutside(x, 0.3)
            story.sound("clog", 0.6 + index * 0.25, [0.95 - index * 0.08, 0.5])
            await story.wait(620 + index * 40)
          }
          // Long enough to hope that they will go on.
          await story.stillness(2200)
          scene.stepUp(0.5)
          story.sound("clog", 2.4)
          await story.wait(700)
        }
        scene.veil(true, go === 0 ? 0.9 : 0.2)
        await story.wait(1200)
        scene.setShade(null)
        scene.setInShed(false)
        // The hour that is left out runs by in the dark.
        const clock = setInterval(() => story.sound("click", 0.5), 230)
        await story.ticking("21:40", "23:00", 28)
        clearInterval(clock)
        await story.wait(400)
        // The five that are left, with nobody in the seat Tommy always takes.
        stage(ctx, {
          clock: "23:00",
          inside: true,
          keeper: SPOT.stove,
          people: {
            agda: upper(4),
            kallfors: lower(2),
            kullberg: lower(4),
            pertti: upper(0),
            vivi: upper(3),
          },
        })
        story.music("none")
        // From one to the next, and on to the place where nobody sits.
        scene.sweep({ x: 170, y: 122 }, { x: 122, y: 118 }, 4)
        scene.veil(false, 1.4)
        await story.wait(4700)
        scene.widen()
        await story.wait(1300)
        await story.narrate(
          "En av de här fem är en mördare,‖ och det var du som släckte ljuset.",
        )
        await story.narrate("Du fick till och med betalt för det.")
        story.closeLine()
        story.dark("black")
        await story.title([
          "Fem timmar tidigare",
          "Torsdagen den 25 november 1943",
        ])
      },
    },
    {
      at: "17:50",
      run: async () => {
        stage(ctx, {
          clock: "17:50",
          ice: "whole",
          keeper: SPOT.woodshed,
          people: { agda: { ...SPOT.hutDoor, flip: true } },
        })
        await story.walk("agda", { x: 246, y: FLOOR_Y }, "stand", true)
        await story.say(
          "agda",
          "Jag är åttioett, lilla vän. Håll i handduken, så ska du få se.",
          "sly",
          "keeper",
        )
        scene.hold("keeper", "towel")
        await story.task("Håll i Agdas handduk", { x: 222, y: FLOOR_Y })
        await story.walk("agda", SPOT.ladder, "stand", true)
        scene.focus({ x: SPOT.ladder.x + 8, y: 130 }, 4)
        let crash = Promise.resolve()
        await breakIce(scene, () => {
          crash = story.caption("[krasch]", { x: 246, y: 116 }, 900)
        })
        await crash
        await plunge(scene)
        await surface(scene)
        await story.wait(700)
        await story.say(
          "agda",
          "Man tar armbågen först, det gör man alltid. Kom ihåg det om du skulle få för dig att börja.",
          ["warm", "sly"],
        )
        story.closeLine()
        scene.focus({ x: SPOT.ladder.x + 8, y: 130 }, 4)
        await climbOut(scene)
        scene.hold("keeper", null)
        await scene.toss(
          ["held_towel"],
          { x: 229, y: FLOOR_Y - 10 },
          { x: 242, y: FLOOR_Y - 12 },
          { arc: 6, s: 0.4 },
        )
        scene.addPrints(246, 262, { by: "agda" })
        await story.walk("agda", { x: 262, y: FLOOR_Y })
        scene.focus(null)
        await story.walk("agda", SPOT.agdaCrate, "sit", true)
        scene.hold("agda", "knitting")
      },
    },
    {
      at: "18:00",
      run: async () => {
        arrange(ctx, {
          clock: "18:00",
          ice: "hole",
          keeper: floor(302),
          onward: true,
          people: { agda, kallfors: SPOT.gangway },
        })
        story.sound("chime")
        // Everything there is to know about him is seen before it is said.
        const robbed = { x: 244, y: FLOOR_Y }
        scene.focus({ x: 262, y: 124 })
        const going = story.walk("kallfors", robbed, "stand", true)
        await story.wait(1800)
        scene.hiss()
        story.sound("hiss")
        story.bubble("gunde", "HSSSS!")
        await going
        scene.focus({ x: 246, y: 126 })
        await stealClog(scene)
        await story.say(
          "kallfors",
          "God afton, badmästarn. Svanen har tagit min träsko.",
          "stern",
          "keeper",
        )
        await story.say(
          "agda",
          "Den har han väntat på i flera år.",
          "sly",
          "kallfors",
        )
        await story.say(
          "kallfors",
          "På däcket bär man träskor. Det gäller även badsällskapets ordförande. Vill ni vara så vänlig och hämta den?",
          ["stern", "smug", "cold"],
          "keeper",
        )
        const fetch = await story.choose([
          "Hämta träskon.",
          "Låt direktören stå där en stund.",
        ])
        if (fetch === 1) {
          story.closeLine()
          await story.wait(1400)
          await story.say(
            "kallfors",
            "Tolv sekunder. Tretton. Jag räknar, badmästarn.",
            "cold",
            "keeper",
          )
        }
        story.gain("kallforsCounts", true)
        story.gain("gundeClogs", true)
        for (const [index, label] of [
          "Dra i träskon",
          "Dra hårdare",
          "Dra allt vad du orkar",
        ].entries()) {
          await story.task(label, TUG_AT, { flip: true, pose: "stand" })
          scene.focus({ x: 238, y: 126 })
          if (index === 1) story.bubble("gunde", "HSSSS!")
          await tugClog(scene, index === 2)
        }
        await story.closeup(clogSole, "På sulan står det 46.")
        story.gain("kallfors46", true)
        await story.walk("keeper", floor(ROBBED_X + 15), "stand", true)
        await returnClog(scene)
        await story.say(
          "kallfors",
          "En sak till. Klockan halv tio är det mörkläggningsövning. Då släcker ni allt här ute, och ni tänder inte igen förrän tio i tio.",
          "stern",
          "keeper",
        )
        await story.say(
          "keeper",
          "Men övningen slutar kvart i, direktörn.",
          "doubtful",
          "kallfors",
        )
        await story.say("kallfors", "För andra, ja.", "cold", "keeper")
        await pay(scene, "kallfors")
        await story.say("kallfors", "En. Det blir en krona.", "smug", "keeper")
        // He pays the wages, so there is only one answer.
        await story.choose(["Tack, direktörn."])
        story.gain("krona")
        await story.walk("kallfors", SPOT.ledger, "stand", false)
      },
    },
    {
      at: "19:00",
      run: async () => {
        arrange(ctx, {
          clock: "19:00",
          ice: "hole",
          keeper: floor(300),
          onward: true,
          people: {
            agda,
            tommy: { ...SPOT.gangway, hold: "bun" },
            kallfors,
          },
        })
        await story.walk("tommy", { x: 318, y: FLOOR_Y }, "stand", true)
        await story.say("tommy", "God afton, {name}.", "happy")
        const shared = remark("greeting", story.name)
        if (shared) await story.say("tommy", shared, "warm", "keeper")
        for (const { feeling, text, who } of welcome(story.name))
          await story.say(who, text, feeling)
        // It is by this that one knows whom he calls for at 21:40.
        await story.narrate(
          "Ingen annan här kallar dig vid namn. Tommy Empsson har gjort det varje torsdag i sex år.",
          "tommy",
        )
        await story.closeup(
          bun(story.name),
          "En kanelbulle från bageriet. Tommy har skrivit ditt namn på papperet. Han har den finaste handstilen på hela Söder.",
        )
        story.gain("bun")
        await give(scene, "tommy", "bun")
        await story.say(
          "tommy",
          "De hade kardemummabullar också, men jag vet ju att du helst vill ha kanel.",
          "warm",
        )
        story.sound("plink")
        await story.say(
          "tommy",
          "Det klirrar om dig i kväll. Har du fått dricks?",
          ["surprised", "happy"],
          "keeper",
        )
        const told = await story.choose([
          "”En krona, för att hålla mörkt.”",
          "”Det är bara nycklarna.”",
        ])
        story.happened(told === 0 ? "toldTommy" : "hidItFromTommy")
        if (told === 0)
          await story.say(
            "tommy",
            "Då är det alltså du som bestämmer när det blir ljust igen. Det känns tryggt.",
            ["thoughtful", "warm"],
            "keeper",
          )
        else
          await story.say(
            "tommy",
            "Jag är bokhållare. Jag hör skillnad på nycklar och pengar. Men det är ingen fara.",
            ["shy", "thoughtful", "warm"],
            "keeper",
          )
        await story.say(
          "agda",
          "Vaken är öppen om du vill ha ett dopp, Tommy.",
          "sly",
          "tommy",
        )
        await story.say(
          "tommy",
          "Jag badar bastu. Jag är ingen säl.",
          "smug",
          "agda",
        )
        story.gain("neverSwims", true)
        await story.say(
          "tommy",
          "Ska vi gå in i värmen? Jag har bara nio tår kvar, och dem vill jag behålla.",
          ["warm", "happy"],
          "keeper",
        )
        story.gain("nineToes", true)
        // Beside the bucket, so that both are in view on a phone.
        void story.walk(
          "keeper",
          { x: SPOT.bucket.x + 12, y: FLOOR_Y },
          "stand",
          false,
        )
        await story.walk("tommy", SPOT.tommySeat, "sit")
        // It is used again at dawn, and nobody touches it until then.
        await story.narrate(
          "Du tar ner Tommys skopa från kroken. Den har han haft i elva år, och ingen annan använder den.",
        )
        await story.choose(["”Får jag kasta på?”"])
        await story.say("tommy", "Tre skopor, inte fler.", "stern")
        let startled = false
        for (let throws = 0; throws < 3; throws++) {
          const force = await story.throwWater()
          // A big one does it at once, and three small ones in the end.
          if ((force > 1 || throws === 2) && !startled) {
            startled = true
            await story.outburst("tommy", "HERREGUD, VAD DET BRÄNNER!")
            await story.stillness(700)
            story.bubble("tommy", "Oj! Den kändes!")
          }
        }
        await story.say(
          "tommy",
          "Det är Agda som har lärt mig att sluta vid tre. Första vintern svimmade jag två gånger, men det har jag inte gjort en enda gång sedan dess.",
          ["shy", "happy"],
        )
        story.gain("agdaRule", true)
        story.gain("neverFaints", true)
      },
    },
    {
      at: "21:00",
      run: async () => {
        arrange(ctx, {
          clock: "21:00",
          ice: "hole",
          keeper: floor(337),
          onward: true,
          people: {
            agda,
            tommy: resting,
            kallfors,
          },
        })
        story.sound("chime")
        scene.addPrints(250, 286, { age: 30 })
        await story.task(
          "Klockan är nio, dags att skrapa däcket",
          { x: 246, y: FLOOR_Y },
          { act: "scrape" },
        )
        scene.clearPrints()
        await story.task("Lägg in mer ved", SPOT.stove, { act: "stoke" })
        // They come in one at a time, and each wants something. What one of
        // them is told has to be stood by in front of the next.
        scene.focus({ x: SPOT.saunaDoor.x - 20, y: 122 })
        story.sound("creak", 0.6)
        await sitDown("kullberg", lower(1))
        await story.say(
          "kullberg",
          "Badmästarn! Just dig ville jag prata med.",
          "happy",
        )
        await story.say(
          "kullberg",
          "Jag säljer kullager för miljoner, men min egen skåpnyckel kan jag inte hålla reda på.",
          "thoughtful",
        )
        await story.say(
          "kullberg",
          "Kan du låta bli att låsa nyckelskåpet under övningen? Då slipper jag leta i mörkret. Du får två kronor.",
          ["shy", "uneasy", "sly"],
        )
        const vivi = sitDown("vivi", SPOT.viviSeat)
        const take = await story.choose([
          "Ta emot pengarna.",
          "Nyckelskåpet ska vara låst, herr Bullberg.",
        ])
        if (take === 0) {
          await pay(scene, "kullberg", 2)
          story.gain("kronor")
        } else {
          story.happened("refusedBullberg")
          await story.say(
            "kullberg",
            "Självklart, självklart! Då säger vi att jag aldrig har frågat.",
            ["happy", "sly"],
            "keeper",
          )
        }
        story.closeLine()
        await vivi
        await story.say(
          "vivi",
          "På klubben där jag sjunger får jag blommor. Här ligger det en dikt i mitt skåp varje torsdag, och jag vet inte vem den är från.",
          "uneasy",
          "keeper",
        )
        story.gain("poemsVivi", true)
        await story.say(
          "vivi",
          "Jag sitter här i bara handduken och undrar vem av er det är. Ska jag vara rädd, badmästarn?",
          ["cold", "uneasy"],
          "keeper",
        )
        const verdict = await story.choose([
          "”Ja, det låter som ett hot.”",
          "”Nej, det är nog bara en beundrare.”",
        ])
        story.happened(verdict === 0 ? "calledItAThreat" : "calledItAnAdmirer")
        if (verdict === 0)
          await story.say(
            "vivi",
            "Då vet jag vad jag ska göra.",
            "cold",
            "keeper",
          )
        else
          await story.say(
            "vivi",
            "En beundrare talar om vad han heter.",
            "cold",
            "keeper",
          )
        const pertti = sitDown("pertti", SPOT.perttiSeat)
        await story.say(
          "vivi",
          "Nyckelskåpet är väl låst i kväll?",
          "doubtful",
          "keeper",
        )
        await story.narrate("Bullberg tittar i taket.", "kullberg")
        await story.narrate("En badmästare ser allt men säger inget.")
        story.closeLine()
        await pertti
        await story.say(
          "pertti",
          "Halv tio. Släpp inte in någon.",
          "stern",
          "keeper",
        )
        await story.narrate(
          "Pertti Mäkelä brukar säga fyra ord om dagen. Så här pratsam har han inte varit sedan vinterkriget.",
          "pertti",
        )
        const coin = await story.choose([
          "Ta emot hans femmarksmynt.",
          "”Vad ska ni göra där inne?”",
        ])
        if (coin === 0) {
          await pay(scene, "pertti")
          story.gain("mark")
        } else {
          story.happened("refusedPertti")
          await story.say("pertti", "Basta.", "stern", "keeper")
          await story.narrate("Han stoppar undan myntet igen.", "pertti")
        }
        await story.thought(
          "Halv tio, halv tio. Vad är det som är så viktigt med halv tio?",
        )
      },
    },
    {
      at: "21:28",
      run: async () => {
        arrange(ctx, {
          clock: "21:20",
          ice: "hole",
          keeper: floor(337),
          onward: true,
          people: evening,
        })
        // He has to be seen before anything is told about him. The view goes
        // over there along with the keeper, and neither out nor in on the way.
        story.closeLine()
        await scene.panOver("kallfors", 3, (ms) => story.wait(ms))
        const ticking = story.ticking("21:20", "21:28", 160)
        // He goes on writing for as long as he needs, and nobody waits for it.
        void writeLog(scene)
        await story.narrate(
          "I omklädningsrummet skriver direktör Kallfors långsamt en rad i sällskapets loggbok. Sedan torkar han bläcket med läskpapper, slår igen boken och tittar på klockan.",
          "kallfors",
        )
        await ticking
        story.gain("ledgerTime", true)
        story.gain("coolsInside", true)
        // It is by his glasses, folded on the ice, that one sees it was no
        // accident. So he has to say first what they are to him.
        story.gain("tommyGlasses", true)
        await story.say(
          "tommy",
          "Glasögonen tar jag aldrig av mig, {name}. Utan dem ser jag bara att det är någon snäll.",
          "warm",
        )
        // The last he says to the keeper, but for the name.
        await story.say(
          "tommy",
          "Men jag blundar ju ändå, så för min del får det gärna bli mörkt.‖ Vi ses när det blir ljust igen.",
          ["calm", "warm"],
        )
        await story.task("Gå till vedboden och huvudströmbrytaren", SPOT.switch)
      },
    },
    {
      at: DARK,
      run: async () => {
        story.mark("dark")
        arrange(ctx, {
          clock: DARK,
          date: THURSDAY,
          ice: "hole",
          keeper: SPOT.switch,
          people: evening,
        })
        story.siren(9)
        await story.caption(
          "[flyglarmet går i hela stan]",
          { x: 214, y: 90 },
          1800,
        )
        await story.task("Slå av strömmen", SPOT.switch, {
          act: "pull",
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
        const water = async (rhythm: string) => {
          for (const throwIt of rhythm) {
            story.sound("schhh", throwIt === "-" ? 1 : 0.4, FROM.sauna)
            await story.wait(throwIt === "-" ? 700 : 320)
          }
        }
        story.listen(true)
        await story.wait(900)
        story.clock("21:31")
        void water("..-")
        await story.hear("[någon kastar på i bastun]", FROM.sauna)
        story.gain("d2131", true)
        story.clock("21:32")
        story.sound("creak", 1, FROM.lockers)
        await story.hear("[en skåpdörr öppnas långsamt]", FROM.lockers)
        story.gain("d2132", true)
        story.clock("21:33")
        await story.hear(
          "[någon säger lågt: ”…det gäller sällskapet… kan ni följa med ut ett tag…”]",
          FROM.lockers,
          {
            faint: [
              {
                at: FROM.sauna,
                id: "faintWhisper",
                text: "[två viskar, och den ena räknar tyst]",
              },
            ],
            ms: 3800,
          },
        )
        story.gain("d2133", true)
        story.clock("21:34")
        const clogs = setInterval(
          () => story.sound("click", 0.3, FROM.deck),
          420,
        )
        await story.hear(
          "[någon i träskor går över däcket, och någon går barfota bredvid]",
          FROM.deck,
        )
        story.gain("d2134", true)
        story.clock("21:35")
        clearInterval(clogs)
        story.sound("hiss", 1, FROM.swan)
        scene.hiss()
        await story.hear("[Gunde väser]", FROM.swan, {
          faint: [
            {
              at: FROM.belowFloor,
              id: "faintSneeze",
              text: "[någon nyser under golvet]",
            },
            {
              at: FROM.behindLockers,
              id: "faintPaper",
              text: "[någon bläddrar bland papper i ett skåp]",
            },
          ],
          ms: 3800,
        })
        story.gain("d2135", true)
        story.clock("21:36")
        void water("-.--")
        await story.hear(
          "[nu är det någon annan som kastar på i bastun]",
          FROM.sauna,
        )
        story.gain("d2136", true)
        story.clock("21:37")
        await story.hear(
          "[några pratar vid stegen, men du hör inte vad de säger]",
          FROM.deck,
          {
            faint: [
              {
                at: FROM.ladder,
                id: "faintBookkeeper",
                text: "[”…men jag är ju bokhållare…”]",
              },
              {
                at: FROM.farOut,
                id: "faintOars",
                text: "[någon ror sakta, långt där ute]",
              },
            ],
            ms: 3800,
          },
        )
        story.gain("d2137", true)
        story.clock("21:38")
        scene.setBlueLamp(true)
        await story.hear(
          "[är det ett blått ljus där ute på däcket? Nu är det borta.]",
          FROM.corner,
          { kind: "light", ms: 2600 },
        )
        story.gain("d2138", true)
        story.clock("21:39")
        scene.setBlueLamp(false)
        story.sound("ice", 1, FROM.ladder)
        scene.setIce("broken")
        await story.hear("[isen spricker]", FROM.ladder, { ms: 2000 })
        story.gain("d2139", true)
        story.clock("21:40")
        story.sound("splash", 1, FROM.ladder)
        await story.wait(600)
        await story.stillness(1500)
        story.sound("cry", 1, FROM.ladder)
        await story.hear("”{NAME}!”", FROM.ladder, { kind: "shout", ms: 2400 })
        story.gain("d2140", true)
        story.listen(false)
        const whose = remark("shout", story.name)
        if (whose) await story.thought(whose)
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
          scene.remove("agda")
          const ladder = { x: 240, y: 132 }
          scene.focus(ladder)
          scene.setShade("open")
          await story.wait(1500)
          let turned = false
          const fold = async () => {
            await story.wait(1600)
            if (!turned) scene.setShade("folded")
            await story.wait(2000)
          }
          const folding = fold()
          await story.narrate(
            "Vid stegen, bara tre steg bort, står någon lång och rakryggad. Du ser bara en skugga. Den håller i något litet och fäller försiktigt ihop det, som man fäller ihop ett par glasögon.",
          )
          await story.orTap(folding)
          turned = true
          story.closeLine()
          scene.focus(ladder)
          story.gain("sawFolding", true)
          scene.setShade("turned")
          await story.orTap(story.wait(1100))
          await story.narrate(
            "Skuggan vänder på huvudet. I samma stund är det någon som tar dig i armen.",
          )
          scene.setShade(null)
          scene.focus(null)
          scene.cast("agda", { x: 262, y: FLOOR_Y }, "stand", true)
          await story.walk("agda", { x: 226, y: FLOOR_Y }, "stand", true)
          await story.say(
            "agda",
            "Det är bara någon som tar sig ett dopp, lilla vän.‖ Gå in igen innan du fryser.",
            ["warm", "uneasy"],
          )
          story.gain("d2141", true)
          await story.narrate(
            "Hon drar in dig och stänger dörren. Någon i träskor kommer fram och stannar utanför. Du hinner räkna till tio innan fotstegen försvinner igen.",
          )
          void story.walk("agda", SPOT.agdaCrate, "sit", true)
        } else {
          await story.caption(
            "[någon går förbi vedboden och stannar utanför dörren]",
            { x: 226, y: 140 },
            2200,
          )
          await story.say(
            "agda",
            "Det är bara någon som tar sig ett dopp, lilla vän. Stanna där inne så att du inte fryser.",
            ["warm", "uneasy"],
          )
          story.gain("d2141", true)
          await story.narrate("Du hade inte sagt något, men hon svarade ändå.")
        }
        story.closeLine()
        story.clock("21:41")
        const back = setInterval(() => story.sound("click", 0.25), 520)
        await story.orTap(
          story.caption(
            "[någon i träskor går lugnt därifrån]",
            { x: 280, y: 146 },
            2600,
          ),
        )
        story.gain("d2142", true)
        clearInterval(back)
        await story.ticking("21:41", "21:45", 300, true)
        story.siren(4, true)
        await story.orTap(
          story.caption("[faran över]", { x: 214, y: 90 }, 1800),
        )
      },
    },
    {
      at: "21:45",
      run: async () => {
        arrange(ctx, {
          clock: "21:45",
          dark: "city",
          keeper: SPOT.switch,
          people: { ...survivors, kullberg: SPOT.hutBench },
          power: false,
        })
        await story.narrate(
          "Ljusen tänds i stan igen, i Liljeholmen, på bron och i fönstren uppe i backen. På pontonen ska det vara mörkt i fem minuter till. Det är ju det du har fått betalt för.",
        )
        await story.ticking("21:45", "21:50", 400, true)
        await story.task("Slå på strömmen igen", SPOT.switch, {
          act: "pull",
        })
        story.sound("thud")
        scene.setSwitch(true)
        story.dark("none")
      },
    },
    {
      at: "22:00",
      run: async () => {
        arrange(ctx, {
          clock: "21:58",
          keeper: SPOT.switch,
          people: {
            agda,
            kallfors,
            kullberg: SPOT.hutBench,
            pertti: SPOT.perttiSeat,
            vivi: SPOT.viviSeat,
          },
        })
        await story.task(
          "Ring i klockan, det är dags att stänga",
          { x: 276, y: FLOOR_Y },
          { act: "ring" },
        )
        story.clock("22:00")
        story.sound("closing")
        await story.say(
          "kallfors",
          "Mina damer och herrar, nu stänger vi. Jag räknar in alla innan jag låser upp grinden.",
          "stern",
        )
        void story.walk("agda", floor(316), "stand", true)
        void story.walk("pertti", floor(290), "stand")
        void story.walk("vivi", floor(337), "stand", true)
        await story.task("Lås omklädningsrummet", SPOT.locker7)
        await story.narrate(
          "I skåp 7 hänger Tommys kläder kvar. Där är rocken, hatten och de välputsade skorna med snörena instoppade. Han brukar vara först med att klä på sig.",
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
        arrange(ctx, {
          clock: "22:05",
          dark: "lamp",
          keeper: { ...floor(262), hold: "lantern" },
          lamp: false,
          onward: true,
          people: {
            agda: { ...floor(316), flip: true },
            kallfors,
            kullberg: SPOT.hutBench,
            pertti: floor(290),
            vivi: { ...floor(337), flip: true },
          },
          prints: true,
        })
        await story.task(
          "Undersök däcket",
          { x: 268, y: FLOOR_Y },
          { act: "look" },
        )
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
        scene.showDrowned(true, true)
        scene.focus({ x: SPOT.ladder.x + 6, y: 160 })
        story.sound("drip", 0.6)
        await story.wait(2600)
        await story.narrate(
          "På isen vid stegen ligger Tommys glasögon, prydligt hopfällda, som om han bara skulle tvätta ansiktet. Själv ligger han i vattnet, med ansiktet nedåt.",
        )
        story.gain("glasses", true)
        const call = await story.choose(["Säg hans namn.", "Säg ingenting."])
        if (call === 0) {
          await story.say("keeper", "Tommy?", "scared", "tommy")
          await story.wait(900)
          await story.narrate("Det var alltid han‖ som sa andras namn.")
          const mine = remark("called", story.name)
          if (mine) await story.thought(mine)
        } else await story.wait(1200)
        await story.narrate(
          "Tommy badar ju aldrig. ”Jag är ingen säl”, brukar han säga.",
        )
        story.gain("neverSwims", true)
      },
    },
    {
      at: "22:10",
      run: async () => {
        arrange(ctx, {
          clock: "22:10",
          drowned: true,
          glasses: true,
          keeper: { ...SPOT.ladder, hold: "lantern" },
          onward: true,
          people: {
            agda: floor(316),
            kallfors: floor(300),
            kullberg: floor(358),
            pertti: floor(330),
            vivi: floor(344),
          },
          prints: true,
        })
        scene.trample(true)
        const clogs = story.walk(
          "kallfors",
          { x: 258, y: FLOOR_Y },
          "stand",
          true,
        )
        void story.walk("agda", { x: 274, y: FLOOR_Y }, "stand", true)
        void story.walk("pertti", { x: 290, y: FLOOR_Y }, "stand", true)
        void story.walk("vivi", { x: 306, y: FLOOR_Y }, "stand", true)
        void story.walk("kullberg", { x: 324, y: FLOOR_Y }, "stand", true)
        await story.wait(900)
        scene.hiss()
        story.sound("hiss")
        story.bubble("gunde", "HSSSS!")
        await clogs
        await story.say(
          "kallfors",
          "Backa, allihop! Ni också, badmästarn. Gå bort från däcket.",
          "angry",
        )
        await story.narrate("Alla fem går rakt över spåren.", "everyone")
        await story.say(
          "kallfors",
          "Det är en fruktansvärd olycka. Han tålde inte värmen, så han gick ut för att svalka sig och svimmade vid stegen. Sådant händer varje vinter.",
          ["sad", "stern", "calm"],
        )
        await story.say("pertti", "En olycka.", "uneasy")
        await story.say(
          "kallfors",
          "Jag ringer polisen i Liljeholmen. Men bron är öppen för ett fartyg som har fastnat i isen, så de kommer inte hit förrän i gryningen.",
          "calm",
        )
        await story.say(
          "kallfors",
          "Innan dess får ingen röra honom, och ingen får lämna pontonen. Hämta mer ved, badmästarn.",
          "stern",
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
            ["smug", "angry"],
          )
        }
        await story.thought(
          "Han har aldrig tagit mer än tre skopor på elva år, och han har aldrig doppat sig en enda gång.",
        )
        await story.thought("Någon gick med honom till stegen.")
        await comeFor(ctx, "fox")
      },
    },
  ]

  return beats
}
