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
      note: "Agda: rope burns on both palms",
      text: "Rope burns across both of Agda's palms. Fresh ones. \"Knitting,\" she says, when she catches you looking. Knitting doesn't do that.",
    },
    {
      note: "Agda: a scarf with no pattern",
      text: "Her scarf has no pattern you know. Knit, purl, purl, knit, a long run of purl. It never repeats.",
    },
    {
      note: "Agda watches the ice",
      text: "She isn't watching her needles. She's watching the ice, out past the ladder, toward Långholmen.",
    },
  ],
  andreas: [
    {
      note: "Andreas: four toes on his left foot",
      text: "His left foot has four toes. A skate took the fifth in 1909, and he tells the story to anyone who asks, happily.",
    },
    {
      note: "Andreas: glasses always fogged",
      text: "Round glasses, permanently fogged. He polishes them on his towel every four minutes, like a clock.",
    },
  ],
  gustav: [
    {
      note: "Gustav hates clogs",
      text: "Gustav, the swan who lives under the pontoon. He hates everyone, and clogs most of all. He was hatched at Sätra and has never forgiven it.",
    },
  ],
  kallfors: [
    {
      note: 'Kallfors: the "sledding" scar',
      text: 'A clean diagonal scar on his left cheek. "Sledding accident," he says, before you ask. He always says it before anyone asks.',
    },
    {
      note: "Kallfors: size-46 clogs",
      text: "The biggest clogs on the rack. 46, painted on the sole. Nobody else comes close.",
    },
    {
      note: "Kallfors counts out loud",
      text: "He counts everything out loud. Steps, coins, members. Quietly, but out loud.",
    },
  ],
  kullberg: [
    {
      note: "Kullberg: a Berlin hotel towel",
      text: "His towel has a crest on it: a gold bear holding a key, and HOTEL LINDEN · BERLIN in thread.",
    },
    {
      note: "Kullberg: sunburnt in November",
      text: "Herr Kullberg is sunburnt. In November. In Stockholm.",
    },
  ],
  pertti: [
    {
      note: "Pertti counts his throws strangely",
      text: "Pertti counts his throws under his breath. Not one, two, three. Something with long ones and short ones.",
    },
  ],
  vivi: [
    {
      note: "Vivi counts the exits",
      text: "Vivi Strand of Klubb Albatross. She looks at each face once, quickly, the way other people count exits.",
    },
  ],
}

const BUN = (name: string) => `
<svg viewBox="0 0 120 80" role="img" aria-label="A cinnamon bun in brewery paper with your name on it">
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
<svg viewBox="0 0 160 90" role="img" aria-label="Frozen footprints on the deck leading to the ladder">
  <rect width="160" height="90" fill="#5a3c28"/>
  ${[0, 1, 2, 3, 4, 5].map((index) => `<rect y="${index * 15}" width="160" height="1" fill="#3e2a1c"/>`).join("")}
  <rect x="4" y="6" width="3" height="80" fill="#c9d2da"/><rect x="16" y="6" width="3" height="80" fill="#c9d2da"/>
  ${[14, 30, 46, 62, 78].map((y) => `<rect x="4" y="${y}" width="15" height="2" fill="#c9d2da"/>`).join("")}
  ${[34, 64, 94, 124].map((x, index) => foot(x, index % 2 ? 22 : 16, index % 2 ? 5 : 4)).join("")}
  ${[40, 72, 104, 136].map((x, index) => clog(x, index % 2 ? 46 : 40, true)).join("")}
  ${[46, 78, 110, 142].map((x, index) => clog(x, index % 2 ? 70 : 64, false)).join("")}
  <text x="24" y="86" font-size="6" fill="#e8f4ff" font-family="sans-serif">ladder</text>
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
          ["Three Ladles, No More", "Tre skopor, inte fler"],
          "Tap to begin",
        )
        story.mode("play")
        story.siren(7)
        await story.caption("[sirens over the water]", null, 2200)
        story.sound("schhh")
        await story.caption(
          "[water on hot stones. Short, short, long.]",
          null,
          2200,
        )
        story.sound("honk")
        await story.caption("[a swan hisses]", null, 1800)
        story.sound("ice")
        await story.caption("[ice breaks]", null, 1800)
        await story.caption("[somebody shouts a name]", null, 2600, "shout")
        await story.wait(600)
        await story.title([
          "Torsdag 25 november 1943",
          "Six hours earlier",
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
          "Minus eight, and the first ice on the bay. The bathhouse opens at six. You have two hours and a cold stove.",
        )
        await story.task(
          "Take an armful of wood from the woodshed",
          SPOT.woodshed,
        )
        story.sound("logs")
        await story.task("Light the stove", SPOT.stove, {
          flip: true,
          ms: 1100,
        })
        scene.lightFire()
        story.sound("ignite")
        await story.narrate(
          "You've kept this stove for six winters. It's the only thing on the pontoon that does what it's told.",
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
        await story.task("Check the ice by the ladder", SPOT.ladder)
        await story.walk("agda", { x: 262, y: FLOOR_Y }, "stand", true)
        await story.say(
          "agda",
          "Evening, keeper. Is the ice thin enough to be polite tonight?",
        )
        const polite = await story.choose([
          "Thin enough, Fru Wallin.",
          "It's minus eight. Nobody should swim.",
        ])
        await story.say(
          "agda",
          polite === 0
            ? "Good. I'd hate to be rude to it."
            : "Nobody should do a lot of things, dear. Eighty-one years I've been doing them anyway.",
        )
        await story.walk("agda", SPOT.ladder, "stand", true)
        story.sound("ice")
        scene.setIce("hole")
        await story.caption("[crack]", { x: 246, y: 150 }, 900)
        story.sound("splash")
        scene.cast("agda", SPOT.agdaSwim, "swim")
        await story.wait(1800)
        await story.say(
          "agda",
          "Elbow first. Always elbow first. Remember that, if you ever take it up.",
        )
        await story.say(
          "agda",
          "They winter-bathe at Sätra too, you know. In August. With a lifeguard.",
        )
        scene.cast("agda", SPOT.ladder, "stand")
        await story.walk("agda", { x: 262, y: FLOOR_Y })
        scene.addPrints(246, 262, { toes: 5 })
        await story.walk("agda", SPOT.agdaCrate, "sit", true)
        await story.narrate(
          "Wet feet freeze to the deck in a minute. Fresh prints shine like glass. After twenty minutes the frost turns them white.",
        )
        await story.narrate(
          "So on the hour, every hour, you scrape the deck clean. Anything on it after that is new. The deck tells time.",
        )
        await story.task(
          "Scrape the deck",
          { x: 254, y: FLOOR_Y },
          { ms: 1400 },
        )
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "Tidy. Gustav likes a tidy deck. He's down there somewhere, plotting.",
        )
        await story.narrate(
          "A keeper sees everything and mentions nothing. Look at people. It's free.",
        )
        await story.lookAt("agda", "Tap Agda to look at her")
        story.hint(
          "Tap anyone, any time, to look at them. Drag to look around.",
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
          "Six o'clock. The bathhouse opens. The chairman is always first.",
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
          "Keeper. Twelve-minute rounds, by my watch. Towels folded. Voices low. One asks before throwing water.",
        )
        await story.say(
          "kallfors",
          "And clogs on the deck. Hygiene. Someone should do something about that bird.",
        )
        await story.walk("kallfors", SPOT.ledger, "stand", false)
        await story.task(
          "Fold the towels in the changing room",
          SPOT.hutBench,
          { ms: 1100 },
        )
      },
    },
    {
      at: "18:30",
      run: async () => {
        story.clock("18:30")
        place("keeper", { x: 336, y: FLOOR_Y })
        place("agda", SPOT.agdaCrate, "sit", true)
        place("kallfors", SPOT.ledger, "stand", true)
        await story.say("kallfors", "Keeper. A word.")
        await story.say(
          "kallfors",
          "The city holds its blackout drill tonight at half past nine. Every lamp on this pontoon goes off. And they stay off until ten to ten.",
        )
        const ask = await story.choose([
          "Why ten to, Direktör?",
          "Ja, Direktör.",
        ])
        if (ask === 0)
          await story.say(
            "kallfors",
            "Because the city will be sloppy, and we will not. The main switch is in your woodshed. You'll be there anyway, stoking.",
          )
        story.sound("plink")
        await story.say("kallfors", "For your trouble. En.")
        await story.narrate("He counts a single coin into your palm. Out loud.")
        story.pocket(
          "One krona from Direktör Kallfors, for darkness until 21:50",
        )
        await story.narrate(
          "You're the only one on the pontoon with clothes on, so you're the only one with pockets. Whatever people hand you goes in your apron.",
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
        await story.say("andreas", "Good evening, {name}.")
        await story.narrate(
          "Nobody on the pontoon says your name. Andreas Lund has said it every Thursday for six years.",
        )
        await story.say(
          "andreas",
          "Cinnamon. The brewery bakery had cardamom, but I know where your loyalties lie.",
        )
        await story.closeup(
          BUN(story.name),
          "A cinnamon bun in brewery paper, with your name on it in the neatest hand on Södermalm.",
        )
        story.pocket("A cinnamon bun in brewery paper, with your name on it")
        await story.say(
          "andreas",
          "Eleven years, nine toes, three ladles. Shall we?",
        )
        await story.say(
          "andreas",
          "My brother-in-law bathes at Sätra. Seven ladles, he takes. Seven! And he still sits there in a cardigan.",
        )
        const reply = await story.choose([
          "Still not swimming, Herr Lund?",
          "After you.",
        ])
        if (reply === 0)
          await story.say("andreas", "I'm a sauna man, not a seal.")
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await story.task(
          "Bring Andreas the ladle",
          { x: 132, y: FLOOR_Y },
          { ms: 500 },
        )
        await story.say("andreas", "Thank you. Go on, then. Ask me.")
        await story.choose(['"Får jag kasta på?" (May I throw water?)'])
        await story.say(
          "andreas",
          "Tre skopor, inte fler. Three ladles, no more.",
        )
        for (let throws = 0; throws < 3; throws++) {
          story.sound("steam")
          await story.wait(900)
        }
        await story.say(
          "andreas",
          "It's Agda's rule. My first winter I fainted twice, and she said: Andreas, three ladles, no more, and you will never faint again.",
        )
        await story.say(
          "andreas",
          "I never have. Eleven years. You can set the stove by me.",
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
        await story.task("Carry the water bucket out to refill", SPOT.deck, {
          ms: 600,
        })
        await story.walk("kullberg", { x: 252, y: FLOOR_Y }, "stand", true)
        await story.say(
          "kullberg",
          "Keeper! The only man in Stockholm with pockets! How I envy you.",
        )
        await story.say(
          "kullberg",
          "Better steam than Sätra, too. I tried Sätra once. I've had warmer handshakes from the tax office.",
        )
        await story.say(
          "kullberg",
          "A small thing. During the drill, leave the key board open. I'm forever losing my key, and in the dark, well. Two kronor.",
        )
        const take = await story.choose([
          "Take the two kronor.",
          "The board stays locked, Herr Kullberg.",
        ])
        if (take === 1) {
          await story.say(
            "kullberg",
            "Of course it does. There. Now it's a gift, and refusing a gift is rude. Pockets! I'd sell my mother for pockets.",
          )
          await story.narrate(
            "The coins are in your apron before you can stop him.",
          )
        }
        story.sound("plink")
        story.pocket("Two kronor from Herr Kullberg, for the key board")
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
          "Half past nine. Nobody in. He presses a Finnish five-mark coin into your hand. It's worth nothing here. He seems to know that.",
        )
        story.pocket(
          "A Finnish five-mark coin from Pertti, for an empty sauna at half nine",
        )
        const rival = await story.choose([
          "Nobody else in the sauna from half nine. Understood.",
          "Ever tried the sauna at Sätra, Herr Mäkelä?",
        ])
        if (rival === 1) {
          await story.say("pertti", "Sätra.")
          await story.narrate('He says it the way other Finns say "Moscow".')
        }
        await story.walk("pertti", SPOT.perttiSeat, "sit")
        await story.narrate(
          "That's the most Pertti has said since the Winter War.",
        )
        await story.task("Fill the bucket at the ladder", SPOT.ladder, {
          ms: 900,
        })
        story.sound("drip")
        await story.task("Carry the bucket back to the stove", SPOT.bucket, {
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
          "Eight o'clock. Andreas has had his three and gone to cool off in the changing room, eyes shut, like always.",
        )
        await story.walk("vivi", SPOT.locker7, "stand", true)
        story.sound("creak")
        await story.walk("vivi", { x: 297, y: FLOOR_Y }, "stand", true)
        await story.task("Take Vivi Strand her towel", { x: 304, y: FLOOR_Y })
        await story.say("vivi", "Listen to this. It was in my locker again.")
        await story.say(
          "vivi",
          '"Your voice is the noon whistle at the brewery. / It tells me it is time for lunch, / and for you."',
        )
        await story.say(
          "vivi",
          "Every Thursday. No name. Who has keys to my locker, keeper?",
        )
        const keys = await story.choose([
          "You, and the key board.",
          "Only the board.",
        ])
        await story.say(
          "vivi",
          keys === 0
            ? "And who stands by the key board all night?"
            : "And who minds the board?",
        )
        await story.choose(["...I do."])
        await story.say(
          "vivi",
          "Then you tell my admirer from me. Whoever he is. Whatever he wants.",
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
          "Hang the wet towels behind the changing room",
          { x: 362, y: FLOOR_Y },
          { ms: 1200 },
        )
        await story.walk("vivi", { x: 322, y: FLOOR_Y }, "stand", false)
        scene.setPose("andreas", "stand", true)
        await story.say(
          "vivi",
          "You. You're always here. Thursdays, the same bench, the same towel.",
        )
        await story.say("andreas", "I... yes? Fröken Strand, I only...")
        await story.say("vivi", "Stop following me. I mean it.")
        await story.walk("vivi", SPOT.viviSeat, "sit")
        await story.wait(600)
        await story.say("andreas", "Do I follow people, {name}?")
        const answer = await story.choose([
          "You follow rules.",
          "Only to the sauna.",
        ])
        await story.say(
          "andreas",
          answer === 0
            ? "Ha. Yes. That I do. Three ladles."
            : "Ha. Third board from the stove. Every time.",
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
          "Scrape the deck. It's nine.",
          { x: 262, y: FLOOR_Y },
          { ms: 1400 },
        )
        story.sound("scratch")
        scene.clearPrints()
        await story.say(
          "agda",
          "Ice'll hold a man by Sunday. After that nobody crosses this bay till April. Mind the ladder tonight, dear. It'll be dark.",
        )
        const kallforsWalk = story.walk("kallfors", SPOT.lowerSeat, "sit")
        story.walk("kullberg", SPOT.hutBench, "sit")
        await story.walk("andreas", SPOT.andreasSeat, "sit")
        await kallforsWalk
        await story.task("Feed the stove", SPOT.stove, { flip: true, ms: 900 })
        story.sound("log")
        await story.say("kallfors", "Får jag kasta på, Herr Lund?")
        await story.say("andreas", "Tre skopor, inte fler.")
        await story.say("kallfors", "Tre.")
        await story.say(
          "andreas",
          "You ask me that every Thursday, Direktör. Three years now.",
        )
        await story.say(
          "kallfors",
          "And every Thursday the same you answer. Very reassuring it is.",
        )
        story.observe.kallfors = [
          {
            note: "Kallfors never sits on the upper bench",
            text: 'He sits on the lower bench. Always the lower bench. "My heart. Doctor\'s orders." A drop of sweat runs down the scar.',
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
        await story.task("Take the Direktör his clean towel", {
          x: 340,
          y: FLOOR_Y,
        })
        const ticking = story.ticking("21:20", "21:28", 160)
        await story.narrate(
          "He's writing in the society ledger. One line, slowly. He blots it, closes the book, and checks his watch.",
        )
        await ticking
        await story.say(
          "kallfors",
          "Thank you, keeper. Everything is in order.",
        )
        story.pocket("The time Kallfors closed his ledger: 21:28")
        await story.say(
          "agda",
          "Keeper! Half past soon. Off to your woodshed, or he'll dock you.",
        )
        await story.task("Go to the main switch in the woodshed", SPOT.switch)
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
          "[sirens, all across the city]",
          { x: 214, y: 90 },
          1800,
        )
        await story.task("Pull the main switch", SPOT.switch, {
          ms: 400,
          pose: "work",
        })
        story.sound("thud")
        scene.setSwitch(false)
        scene.setCityLights(false)
        story.dark("blackout")
        await story.wait(1200)
        await story.narrate(
          "Black. You can't see your own hands. You feed the stove by feel and listen.",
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
          "[water on stones, in the sauna. Short, short, long.]",
          { x: 110, y: 110 },
        )
        story.sound("creak")
        await story.caption("[a locker door, slowly]", { x: 306, y: 118 })
        await story.caption(
          '[a man\'s voice, low: "…society business… a word outside…"]',
          { x: 320, y: 120 },
          2800,
        )
        const clogs = window.setInterval(() => story.sound("click", 0.3), 420)
        await story.caption(
          "[clogs on the deck. And bare feet.]",
          { x: 280, y: 146 },
          2600,
        )
        window.clearInterval(clogs)
        story.sound("honk")
        scene.hiss()
        await story.caption("[Gustav hisses]", { x: 230, y: 150 }, 1800)
        void water("-.--")
        await story.caption("[water on stones. Long, short, long, long.]", {
          x: 110,
          y: 110,
        })
        await story.caption(
          "[voices by the ladder. Too low to make out.]",
          { x: 246, y: 140 },
          2600,
        )
        scene.setBlueLamp(true)
        await story.caption(
          "[a blue light, far out on the deck? Then nothing.]",
          { x: 376, y: 130 },
          2400,
          "light",
        )
        scene.setBlueLamp(false)
        story.sound("ice")
        scene.setIce("broken")
        await story.caption("[ice breaks]", { x: 246, y: 152 }, 1400)
        story.sound("splash")
        await story.caption('"{NAME}!"', { x: 246, y: 138 }, 2200, "shout")
        const go = await story.choose(["Go and see.", "Stay at your post."])
        if (go === 0) {
          story.sound("creak")
          await story.caption(
            "[you open the woodshed door. Nothing but dark and cold.]",
            { x: 226, y: 130 },
            2200,
          )
          await story.say(
            "agda",
            "Just someone taking a dip, dear. Back inside before you freeze.",
          )
          await story.narrate(
            "You know the voice. You go back inside. Of course you do.",
          )
        } else {
          await story.caption(
            "[footsteps pass the woodshed door, and stop]",
            { x: 226, y: 140 },
            2200,
          )
          await story.say(
            "agda",
            "Just someone taking a dip, dear. Back inside before you freeze.",
          )
          await story.narrate("You hadn't said anything. She answered anyway.")
        }
        story.closeLine()
        const back = window.setInterval(() => story.sound("click", 0.25), 520)
        await story.caption(
          "[clogs on the deck, walking away. Unhurried.]",
          { x: 280, y: 146 },
          2600,
        )
        window.clearInterval(back)
        void water("..")
        await story.caption(
          "[water on stones. Short, short.]",
          { x: 110, y: 110 },
          1800,
        )
        await dark
        story.siren(4, true)
        await story.caption("[all clear]", { x: 214, y: 90 }, 1800)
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
          "The city comes back on. Liljeholmen, the bridge, every window on the hill. The pontoon stays dark.",
        )
        await story.narrate("Five more minutes. You were paid for them.")
        await story.ticking("21:45", "21:50", 900)
        await story.task("Push the main switch back up", SPOT.switch, {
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
          "Ring the closing bell",
          { x: 270, y: FLOOR_Y },
          { ms: 600 },
        )
        story.clock("22:00")
        story.sound("closing")
        await story.say(
          "kallfors",
          "Closing, everyone. Twelve minutes to dress. I'll count you out.",
        )
        story.walk("pertti", SPOT.locker7, "stand")
        story.walk("vivi", { x: 296, y: FLOOR_Y }, "stand")
        await story.task("Lock up the changing room", SPOT.locker7)
        await story.narrate(
          "Locker 7 is still full. Andreas's coat, his hat, his tidy shoes with the laces tucked in. He's always first dressed.",
        )
        await story.narrate("He has never once been the last.")
        await story.task("Look for him in the sauna", SPOT.andreasSeat)
        await story.narrate(
          "Third board from the stove. Empty. His ladle hangs where you hung it.",
        )
        await story.task("Take the lamp and check the deck", {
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
          "The deck lamp is out again. Somebody has knocked it. You hold your lantern low.",
        )
        await story.task(
          "Look at the deck",
          { x: 268, y: FLOOR_Y },
          { ms: 900 },
        )
        await story.closeup(
          PRINTS,
          "Frozen prints, white with frost. The deck was scraped at nine. Since then, two people walked to the ladder. One walked back.",
        )
        story.pocket("Frozen prints: two sets to the ladder, one back")
        await story.narrate("One set is bare. The left foot has four toes.")
        await story.narrate("The other set is clogs. Big ones.")
        await story.task("Go to the ladder", SPOT.ladder, { ms: 1200 })
        scene.showGlasses(true)
        await story.narrate(
          "His glasses are on the ice by the ladder, folded, as if he'd put them down to wash his face. Under the ice edge, in your lamplight, a white towel with a gold stripe.",
        )
        await story.narrate(
          'Andreas never swims. "I\'m a sauna man, not a seal."',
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
          "Step back. Everyone, step back. Keeper, you too. Off the deck.",
        )
        await story.narrate("Five pairs of feet walk across the prints.")
        await story.say(
          "kallfors",
          "A terrible accident. He took the heat badly, went out to cool off, and fainted at the ladder. It happens every winter somewhere.",
        )
        await story.say("pertti", "Accident.")
        await story.say(
          "kallfors",
          "I have telephoned. The bridge is open for a ship stuck in the ice, so the police will come at dawn. Until then nobody leaves the pontoon.",
        )
        await story.say(
          "kallfors",
          "Keeper. More wood. It will be a long, cold night, and the only warm room is the sauna.",
        )
        await story.narrate(
          "Three ladles. Never more, in eleven years. Never once in the water.",
        )
        await story.narrate("Somebody walked him to the ladder.")
        await story.choose(["Ja, Direktör."])
        await story.wait(400)
      },
    },
    {
      at: "end",
      run: async () => {
        story.dark("black")
        await story.title([
          "Three Ladles, No More",
          "Tre skopor, inte fler",
          "Chapter 1: Ett olyckligt fall · 23:00",
        ])
        story.end(
          "Next: 23:00, everyone back on the benches. One question for the first hour: was it an accident?",
          Object.values(LOOKS).reduce((sum, looks) => sum + looks.length, 1),
        )
      },
    },
  ]

  return beats
}
