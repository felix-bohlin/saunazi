import { FLOOR_Y } from "./layout.ts"
import { bun, glasses, prints, smallPrints } from "./art.ts"
import { GAME_TITLE, THURSDAY } from "./chapters.ts"
import { FROM } from "./ear.ts"
import {
  breakIce,
  climbOut,
  give,
  pay,
  plunge,
  surface,
  writeLog,
} from "./moments.ts"
import { remark, welcome } from "./namesake.ts"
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
      text: "Du känner inte igen mönstret i halsduken. Först en rät och fyra aviga, sedan en rät och fyra aviga till. Efter det blir det något helt annat.",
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
    {
      id: "tommyGlasses",
      steamy: glasses,
      text: "Hans runda glasögon immar igen hela tiden. Var fjärde minut torkar han av dem på handduken, punktligt som ett urverk.",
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
      text: "Vivi ser hastigt på var och en i rummet, ungefär som man kollar var nödutgångarna finns.",
    },
  ],
}

export const DARK = "21:30"

/**
 * The keeper sees to the guests before the drill, in whatever order the player
 * likes. It is the last quiet moment with Tommy.
 */
const lastRound = async ({ scene, story }: Ctx) => {
  const see = async (id: "kallfors" | "pertti" | "vivi", at: number) => {
    const look = LOOKS[id]?.[at]
    if (!look) return
    await story.narrate(look.text)
    story.gain(look.id)
  }
  const guests = [
    {
      ask: "Se till Tommy",
      run: async () => {
        await story.closeup(
          glasses,
          "Tommys runda glasögon immar igen hela tiden. Du torkar av dem åt honom på förklädet.",
          true,
        )
        story.gain("tommyGlasses")
        await story.say(
          "tommy",
          "Tack, {name}. Utan dem ser jag bara att det är någon snäll.",
          "warm",
        )
      },
      x: SPOT.tommySeat.x,
    },
    {
      ask: "Se till Pertti",
      run: () => see("pertti", 0),
      x: SPOT.perttiSeat.x,
    },
    { ask: "Se till Vivi", run: () => see("vivi", 0), x: SPOT.viviSeat.x },
    {
      ask: "Se till direktören",
      run: () => see("kallfors", 1),
      x: SPOT.lowerSeat.x,
    },
  ]
  // Close enough for everyone to be in the picture on an upright phone.
  await story.walk("keeper", { x: 128, y: FLOOR_Y }, "stand", false)
  await story.narrate(
    "Snart är det mörkläggning. Du hinner se till gästerna först.",
  )
  while (guests.length > 0) {
    const pick = await story.choose([
      ...guests.map(({ ask }) => ask),
      "Gå vidare",
    ])
    const [guest] = guests.splice(pick, 1)
    if (!guest) break
    await story.walk("keeper", { x: guest.x - 12, y: FLOOR_Y }, "stand", false)
    await guest.run()
    story.closeLine()
  }
  await story.walk("keeper", SPOT.stove, "work", true)
  scene.setPose("keeper", "stand")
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
        story.closeLine()
        story.dark("black")
        await story.title([
          "Sju timmar tidigare",
          "Torsdagen den 25 november 1943",
        ])
      },
    },
    {
      at: "16:00",
      run: async () => {
        stage(ctx, {
          clock: "16:00",
          fire: false,
          ice: "whole",
          keeper: SPOT.woodshed,
        })
        await story.task("Tänd kaminen", SPOT.stove, {
          act: "light",
          flip: true,
        })
        scene.lightFire()
        story.sound("ignite")
        await story.narrate(
          "Efter sex vintrar är kaminen fortfarande den enda på pontonen som gör som du säger.",
        )
      },
    },
    {
      at: "16:30",
      run: async () => {
        arrange(ctx, {
          clock: "16:30",
          ice: "whole",
          keeper: SPOT.stove,
          people: { agda: { ...SPOT.hutDoor, flip: true } },
        })
        void story.walk("agda", { x: 262, y: FLOOR_Y }, "stand", true)
        await story.task("Se hur isen ser ut vid stegen", SPOT.ladder)
        await story.say(
          "agda",
          "God afton, badmästarn. Tror du att isen går att resonera med i kväll?",
          ["warm", "sly"],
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
          ["warm", "sly"],
        )
        await story.walk("agda", SPOT.ladder, "stand", true)
        story.closeLine()
        scene.focus({ x: SPOT.ladder.x + 8, y: 130 }, 4)
        void story.walk("keeper", { x: 222, y: FLOOR_Y }, "stand", false)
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
          "Man tar armbågen först, det gör man alltid. Kom ihåg det.",
          ["warm", "sly"],
        )
        story.closeLine()
        scene.focus({ x: SPOT.ladder.x + 8, y: 130 }, 4)
        await climbOut(scene)
        scene.addPrints(246, 262, { by: "agda" })
        await story.walk("agda", { x: 262, y: FLOOR_Y })
        scene.focus(null)
        await story.walk("agda", SPOT.agdaCrate, "sit", true)
        scene.hold("agda", "knitting")
        await story.narrate(
          "Blöta fotspår fryser fast i däcket och blir vita av frost. Agdas är mindre än din hand. Du skrapar däcket en gång i timmen, så hittar du spår efter det vet du att de är nya.",
        )
        await story.task(
          "Skrapa däcket",
          { x: 246, y: FLOOR_Y },
          { act: "scrape" },
        )
        scene.clearPrints()
        await story.say(
          "agda",
          "Så fint det blev! Svanen Gunde ligger väl där nere någonstans och planerar något otyg.",
          ["happy", "sly"],
        )
        await story.narrate("En badmästare ser allt men säger inget.")
        await story.narrate(
          "Agda har brännsår efter ett rep i båda handflatorna, och de är alldeles färska. ”Det är stickningen”, säger hon när hon ser att du tittar. Men så ser ingen ut av att sticka.",
        )
        story.gain("agdaRope")
      },
    },
    {
      at: "18:00",
      run: async () => {
        arrange(ctx, {
          clock: "18:00",
          ice: "hole",
          keeper: floor(251),
          onward: true,
          people: { agda, kallfors: SPOT.gangway },
        })
        story.sound("chime")
        await story.narrate(
          "Klockan är sex och badet öppnar. Ordföranden kommer först, som vanligt.",
        )
        const going = story.walk(
          "kallfors",
          { x: 288, y: FLOOR_Y },
          "stand",
          true,
        )
        await story.wait(1400)
        scene.hiss()
        story.sound("hiss")
        story.bubble("gunde", "HSSSS!")
        await going
        await story.say(
          "kallfors",
          "God afton, badmästarn. Tolv minuter per omgång, träskor på däcket av hygieniska skäl, och man frågar innan man kastar på.",
          "stern",
        )
        const bird = await story.choose([
          "Ja, direktörn.",
          "Gunde tycker inte om träskor, direktörn.",
        ])
        if (bird === 1)
          await story.say(
            "kallfors",
            "Då får han vänja sig. Det har alla andra fått göra.",
            ["angry", "stern"],
          )
        await story.walk("kallfors", SPOT.ledger, "stand", false)
        await story.say(
          "agda",
          "Kalla fötter har han, och regler för allting. Och så klampar han. Det har Gunde aldrig kunnat förlåta.",
          ["doubtful", "doubtful", "sly"],
          "keeper",
        )
        story.gain("gundeClogs", true)
      },
    },
    {
      at: "18:30",
      run: async () => {
        arrange(ctx, {
          clock: "18:30",
          ice: "hole",
          keeper: floor(336),
          onward: true,
          people: { agda, kallfors },
        })
        await story.say(
          "kallfors",
          "Badmästarn, får jag tala med er ett ögonblick?",
          "calm",
        )
        scene.setPose("kallfors", "bow")
        await story.say(
          "kallfors",
          "Klockan halv tio i kväll är det mörkläggningsövning i hela stan. Då ska varenda lampa här på pontonen vara släckt, och ni tänder dem inte igen förrän tio i tio.",
          "stern",
        )
        const ask = await story.choose([
          "Varför just tio i, direktörn?",
          "Ja, direktörn.",
        ])
        if (ask === 0)
          await story.say(
            "kallfors",
            "För att resten av stan kommer att slarva, men det gör inte vi. Huvudströmbrytaren sitter i vedboden, och där är ni ju ändå och eldar.",
            ["smug", "calm"],
          )
        scene.setPose("kallfors", "stand")
        await pay(scene, "kallfors")
        await story.say(
          "kallfors",
          "Det här är för besväret. En krona.",
          "smug",
        )
        await story.narrate(
          "Han räknar upp det enda myntet i din hand. Han räknar allt högt: steg, mynt och medlemmar.",
        )
        story.gain("kallforsCounts", true)
        story.gain("krona")
        await story.narrate(
          "Du är den enda här som har kläder på sig, och därför den enda med fickor. Allt du får hamnar i förklädet.",
        )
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
        const greet = await story.choose([
          "God afton, Tommy.",
          "God afton, herr Empsson.",
        ])
        if (greet === 1)
          await story.say("tommy", "Tommy räcker bra, det vet du.", "warm")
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
          "Cykeln fick stå hemma i sängkammaren i kväll. Den tål inte snö.",
          "thoughtful",
        )
        await story.narrate(
          "Tommy har lagt elva års sparpengar på en racercykel. Alla på pontonen vet vad den kostade, och ingen förstår varför.",
        )
        await story.say("tommy", "Den väger nästan ingenting.", "happy")
        await story.say(
          "agda",
          "Det gör inte din plånbok heller, lilla vän.",
          "sly",
        )
        story.gain("raceBicycle", true)
        await story.say(
          "tommy",
          "Ska vi gå in i värmen? Jag har bara nio tår kvar, och dem vill jag behålla.",
          ["warm", "happy"],
        )
        story.gain("nineToes", true)
        const reply = await story.choose([
          "Blir det inget dopp i kväll heller, herr Empsson?",
          "Då går vi in, herr Empsson.",
        ])
        if (reply === 0) {
          await story.say("tommy", "Jag badar bastu. Jag är ingen säl.", "smug")
          story.gain("neverSwims", true)
        }
        await story.walk("tommy", SPOT.tommySeat, "sit")
        // Beside the bucket, so that both are in view on a phone.
        await story.task(
          "Hämta skopan",
          { x: SPOT.bucket.x + 12, y: FLOOR_Y },
          { flip: true, ms: 500 },
        )
        await story.say(
          "tommy",
          "Det kan väl få bli lite varmare här inne?",
          "happy",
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
          "Den regeln fick jag av Agda, när jag hade svimmat två gånger den första vintern. Det är elva år sedan nu, och jag har inte svimmat en enda gång till.",
          ["shy", "happy"],
        )
        story.gain("agdaRule", true)
        story.gain("neverFaints", true)
      },
    },
    {
      at: "19:20",
      run: async () => {
        arrange(ctx, {
          clock: "19:20",
          ice: "hole",
          keeper: SPOT.deck,
          onward: true,
          people: {
            agda,
            tommy: SPOT.tommySeat,
            kallfors,
            kullberg: SPOT.gangway,
          },
        })
        await story.walk("kullberg", { x: 252, y: FLOOR_Y }, "stand", true)
        await story.say(
          "kullberg",
          "Badmästarn! Den enda i hela Stockholm som har fickor!",
          "happy",
        )
        await story.narrate(
          "Han har lånat ett par av badets träskor. De är för stora och slår i däcket när han går.",
        )
        story.gain("kullbergClogs", true)
        await story.say(
          "kullberg",
          "Är det Empsson som sitter där inne, han med racercykeln? Jag lever på att sälja kullager, men så mycket har jag aldrig sett någon betala för något som rullar.",
          ["doubtful", "surprised"],
        )
        await story.say(
          "kullberg",
          "Och så sköter han mina böcker om kvällarna. Nu frågar han om femhundra kronor som jag inte kan förklara.",
          ["thoughtful", "uneasy"],
        )
        story.gain("kullbergBooks", true)
        await story.say(
          "kullberg",
          "Jag skulle vilja be om en liten tjänst. Kan du låta bli att låsa nyckelskåpet under övningen? Jag tappar alltid bort min nyckel, och när det dessutom är mörkt… ja, du förstår. Du får två kronor.",
          ["shy", "uneasy", "shy", "shy", "sly"],
        )
        const take = await story.choose([
          "Ta emot pengarna.",
          "Nyckelskåpet ska vara låst, herr Kullberg.",
        ])
        if (take === 1) {
          await story.say(
            "kullberg",
            "Självklart, självklart! Då säger vi att pengarna är en present, och presenter kan man inte tacka nej till.",
            ["happy", "sly"],
          )
          await story.narrate(
            "Innan du hinner säga ifrån har han stoppat ner mynten i ditt förkläde.",
          )
        }
        await pay(scene, "kullberg", 2)
        story.gain("kronor")
        await story.walk("kullberg", SPOT.hutBench, "sit")
      },
    },
    {
      at: "19:40",
      run: async () => {
        arrange(ctx, {
          clock: "19:40",
          ice: "hole",
          keeper: SPOT.deck,
          onward: true,
          people: {
            agda,
            tommy: SPOT.tommySeat,
            kallfors,
            kullberg: SPOT.hutBench,
            pertti: SPOT.gangway,
          },
        })
        await story.walk("pertti", { x: 250, y: FLOOR_Y }, "stand", true)
        await story.narrate(
          "Pertti Mäkelä är finländare och säger ungefär fyra ord om dagen. Du har börjat räkna dem.",
          "pertti",
        )
        await story.say(
          "pertti",
          "Halv tio. Släpp inte in någon.",
          "stern",
          "keeper",
        )
        await pay(scene, "pertti")
        await story.narrate(
          "Han trycker ett finskt femmarksmynt i handen på dig. Här i Sverige går det inte att handla för, och det ser han ut att veta.",
          "everyone",
        )
        story.gain("mark")
        const why = await story.choose([
          "Jag ska se till att ingen går in efter halv tio.",
          "Varför just halv tio, herr Mäkelä?",
        ])
        if (why === 1) {
          await story.say("pertti", "Mörkt.", "stern")
          await story.narrate("Han säger det som om det förklarade allt.")
        }
        await story.walk("pertti", SPOT.perttiSeat, "sit")
        await story.narrate(
          "Så mycket har Pertti inte sagt sedan vinterkriget.",
          "pertti",
        )
        await story.say(
          "tommy",
          "Har herr Mäkelä tänkt på att han kastar på i takt? Kort, kort, långt. Jag har räknat det varje torsdag.",
          ["happy", "thoughtful", "happy"],
          "pertti",
        )
        scene.hold("pertti", "ladle")
        await story.narrate(
          "Pertti håller i skopan så hårt att knogarna vitnar.",
          "pertti",
        )
        await story.say("pertti", "Räkna inte.", "cold")
        story.gain("tommyCounts", true)
        story.closeLine()
        scene.addPrints(262, 236)
        scene.addPrints(236, 262)
        await story.who(
          "Vem har varit ute vid stegen?",
          ["agda", "tommy", "kallfors", "kullberg", "pertti"],
          "agda",
          "agdaPrints",
          "Två av dem går i träskor och en saknar en tå. Vem av de andra lämnade små spår här i eftermiddags?",
          {
            kept: "Små spår av bara fötter, med alla fem tårna.",
            not: {
              kallfors:
                "Kallfors går alltid i träskor på däcket. Det här är spår av bara fötter.",
              kullberg:
                "Kullberg går i träskor som är för stora för honom. Det här är spår av bara fötter.",
              pertti:
                "Pertti går barfota, men han har stora fötter. De här spåren är mindre än din hand.",
              tommy: "Tommy har bara nio tår. Här syns alla tio.",
            },
            picture: smallPrints,
            text: "Däcket är nyskrapat, men här går färska spår av bara fötter till stegen och tillbaka. Alla fem tårna syns, och hela foten är mindre än din hand.",
          },
        )
        await story.say(
          "agda",
          "Jag tittade bara till isen, lilla vän. Den sjunger så fint i kväll.",
          ["surprised", "warm"],
          "keeper",
        )
      },
    },
    {
      at: "20:00",
      run: async () => {
        arrange(ctx, {
          clock: "20:00",
          ice: "hole",
          keeper: { ...floor(337), flip: true },
          onward: true,
          people: {
            agda,
            tommy: resting,
            kallfors,
            kullberg: SPOT.lowerSeat,
            pertti: SPOT.perttiSeat,
            vivi: { ...SPOT.locker7, flip: true },
          },
        })
        story.sound("chime")
        await story.narrate(
          "Klockan är åtta. Efter sina tre skopor sitter Tommy alltid i omklädningsrummet och svalkar sig, och då blundar han.",
        )
        story.gain("coolsInside", true)
        story.sound("creak")
        await story.wait(500)
        await story.narrate(
          "Vivi Stern sjunger på en nattklubb. Hon kommer alltid sist, och ser alltid ut att vara på väg därifrån.",
          "vivi",
        )
        // She talks to the keeper over the head of the one who wrote it.
        scene.setPose("vivi", "stand", false)
        scene.hold("vivi", "paper")
        await story.say(
          "vivi",
          "Hör på det här. Det låg i mitt skåp nu igen.",
          "angry",
          "keeper",
        )
        await story.say(
          "vivi",
          "”Din röst är bryggeriets lunchvissla. / Den säger mig att det är dags för lunch, / och för dig.”",
          "doubtful",
        )
        await story.say(
          "vivi",
          "Så där håller det på varje torsdag, och aldrig något namn. Vem har nyckel till mitt skåp, badmästarn?",
          ["tired", "stern"],
        )
        story.gain("poemsVivi", true)
        await story.choose([
          "Fröken själv. Och en hänger i nyckelskåpet.",
          "Den enda hänger i nyckelskåpet.",
        ])
        await story.say(
          "vivi",
          "Och nyckelskåpet är det du som sköter. Då kan du hälsa min beundrare från mig, vem det nu är och vad han nu vill.",
          ["doubtful", "cold"],
        )
      },
    },
    {
      at: "20:30",
      run: async () => {
        arrange(ctx, {
          clock: "20:30",
          ice: "hole",
          keeper: { ...floor(337), flip: true },
          onward: true,
          people: {
            agda,
            tommy: SPOT.hutBench,
            kallfors,
            kullberg: SPOT.lowerSeat,
            pertti: SPOT.perttiSeat,
            vivi: SPOT.locker7,
          },
        })
        void story.walk("tommy", floor(SPOT.hutBench.x), "stand", true)
        await story.say(
          "vivi",
          "Är ni överallt? Varje torsdag sitter ni på samma bänk med samma handduk, och varje lördag står er racercykel utanför klubben där jag sjunger.",
          "angry",
          "tommy",
        )
        await story.say("tommy", "Va… ja? Fröken Stern, jag skulle bara…", [
          "surprised",
          "surprised",
          "shy",
        ])
        await story.say(
          "vivi",
          "Sluta förfölja mig. Annars ser jag till att ni slutar, och det vill ni inte vara med om.",
          ["angry", "cold"],
        )
        story.gain("stopFollowing", true)
        await story.walk("vivi", SPOT.viviSeat, "sit")
        await story.wait(600)
        await story.say("tommy", "Brukar jag förfölja folk, {name}?", "sad")
        const answer = await story.choose([
          "Ni brukar följa reglerna, herr Empsson.",
          "Bara till bastun, herr Empsson.",
        ])
        await story.say(
          "tommy",
          answer === 0
            ? "Ha! Ja, det gör jag verkligen. Tre skopor."
            : "Ha! Ja, till tredje brädan från kaminen, varenda gång.",
          ["happy", "warm"],
        )
        await story.walk("tommy", SPOT.hutBench, "rest")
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
            kullberg: SPOT.lowerSeat,
            pertti: SPOT.perttiSeat,
            vivi: SPOT.viviSeat,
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
        await story.say(
          "agda",
          "På söndag bär isen, och sedan kommer det inga båtar över fjärden förrän i april. Var försiktig vid stegen i kväll, lilla vän.",
          ["thoughtful", "uneasy"],
        )
        const kallforsWalk = story.walk("kallfors", SPOT.lowerSeat, "sit")
        story.walk("kullberg", kullberg, "sit")
        await story.walk("tommy", SPOT.tommySeat, "sit")
        await kallforsWalk
        await story.walk("keeper", SPOT.stove, "work", true)
        story.sound("log")
        await story.say(
          "kallfors",
          "Får jag kasta på, herr Empsson?",
          "calm",
          "tommy",
        )
        await story.say("tommy", "Tre skopor, inte fler.", "stern")
        await story.say(
          "tommy",
          "Det har direktörn frågat mig varje torsdag i tre år nu.",
          "warm",
        )
        await story.say(
          "kallfors",
          "Det tycker jag om. Att ni alltid samma sak svarar.",
          "smug",
        )
        story.gain("kallforsAsks", true)
        story.observe.kallfors = [
          {
            id: "kallforsLower",
            text: "Han sitter alltid på den nedre laven. ”Det är hjärtat. Läkaren har sagt till mig.” En svettdroppe rinner längs ärret.",
          },
          ...(LOOKS.kallfors ?? []),
        ]
        await lastRound(ctx)
        await story.walk("kallfors", SPOT.ledger, "stand", true)
        await story.walk("tommy", SPOT.hutBench, "rest")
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
        const ticking = story.ticking("21:20", "21:28", 160)
        const writing = writeLog(scene)
        await story.narrate(
          "Han skriver långsamt en rad i sällskapets loggbok. Sedan torkar han bläcket med läskpapper, slår igen boken och tittar på klockan.",
        )
        await ticking
        await writing
        await story.say(
          "kallfors",
          "Tack ska ni ha, badmästarn. Allt är i sin ordning.",
          "smug",
        )
        story.gain("ledgerTime", true)
        await story.say(
          "agda",
          "Badmästarn, klockan är snart halv! Skynda dig till vedboden, annars drar han av på lönen.",
          ["surprised", "uneasy"],
        )
        // The last he says to the keeper, but for the name.
        await story.say(
          "tommy",
          "Jag blundar ju ändå, {name}, så för min del får det gärna bli mörkt.‖ Vi ses när det blir ljust igen.",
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
        await story.wait(1500)
        story.clock("21:31")
        void water("..-")
        await story.hear(
          "[någon kastar på i bastun: kort, kort, långt]",
          FROM.sauna,
        )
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
          "[någon kastar på i bastun: långt, kort, långt, långt]",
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
          const fold = async () => {
            await story.wait(1600)
            scene.setShade("folded")
            await story.wait(2000)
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
          await story.wait(1100)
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
        await story.caption(
          "[någon i träskor går lugnt därifrån]",
          { x: 280, y: 146 },
          2600,
        )
        story.gain("d2142", true)
        clearInterval(back)
        story.clock("21:43")
        void water("..")
        await story.caption(
          "[någon kastar på i bastun: kort, kort]",
          { x: 110, y: 110 },
          1800,
        )
        story.gain("d2143", true)
        await story.ticking("21:43", "21:45", 900)
        story.siren(4, true)
        await story.caption("[faran över]", { x: 214, y: 90 }, 1800)
      },
    },
    {
      at: "21:45",
      run: async () => {
        arrange(ctx, {
          clock: "21:45",
          dark: "city",
          keeper: SPOT.switch,
          people: survivors,
          power: false,
        })
        await story.narrate(
          "Ljusen tänds i stan igen, i Liljeholmen, på bron och i fönstren uppe i backen. Men på pontonen är det fortfarande mörkt.",
        )
        await story.narrate(
          "Det är fem minuter kvar. Det är ju det du har fått betalt för.",
        )
        await story.ticking("21:45", "21:50", 900)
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
          "Mina damer och herrar, nu stänger vi. Ni har tolv minuter på er att klä på er. Jag räknar in alla innan jag låser upp grinden.",
          "stern",
        )
        story.walk("pertti", floor(290), "stand")
        story.walk("vivi", floor(337), "stand", true)
        await story.task("Lås omklädningsrummet", SPOT.locker7)
        await story.narrate(
          "I skåp 7 hänger Tommys kläder kvar. Där är rocken, hatten och de välputsade skorna med snörena instoppade. Han brukar vara först med att klä på sig.",
        )
        await story.narrate("Han har aldrig gått sist härifrån förut.")
        await story.task("Se efter om han är kvar i bastun", SPOT.tommySeat)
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
        arrange(ctx, {
          clock: "22:05",
          dark: "lamp",
          keeper: { ...floor(262), hold: "lantern" },
          lamp: false,
          onward: true,
          people: {
            kallfors,
            kullberg: SPOT.hutBench,
            pertti: floor(290),
            vivi: { ...floor(337), flip: true },
          },
          prints: true,
        })
        await story.narrate(
          "Lampan på däcket når inte bort till stegen. Du håller ner lyktan mot golvet.",
        )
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
        await story.narrate(
          "På isen vid stegen ligger hans glasögon, prydligt hopfällda, som om han bara skulle tvätta ansiktet. I skenet från lyktan ser du en vit handduk med guldkant under isen.",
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
        const clogs = story.walk(
          "kallfors",
          { x: 258, y: FLOOR_Y },
          "stand",
          true,
        )
        story.walk("agda", { x: 274, y: FLOOR_Y }, "stand", true)
        story.walk("pertti", { x: 290, y: FLOOR_Y }, "stand", true)
        story.walk("vivi", { x: 306, y: FLOOR_Y }, "stand", true)
        story.walk("kullberg", { x: 324, y: FLOOR_Y }, "stand", true)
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
          "Jag har ringt polisen, men bron är öppen för ett fartyg som har fastnat i isen, så de kommer inte förrän i gryningen. Ingen får lämna pontonen innan dess. Hämta mer ved, badmästarn.",
          ["calm", "stern"],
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
      },
    },
    {
      at: "end",
      run: async () => {
        story.dark("black")
        await story.title([GAME_TITLE, "Ett mord på Hornstulls Bad & Bastu"])
      },
    },
  ]

  return beats
}
