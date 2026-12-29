# Döden på översta bänken (Death on the Top Bench)

_Saunazi story bible, draft 1. Spoils everything._

## The pitch

Stockholm, November 1943. Neutral Sweden is the spy capital of Europe, and every spy in the city has the same problem: you can't wear a wire, carry a gun or hide a paper in a sauna. So they all do business naked, at a floating bathhouse at Hornstull.

On the night of the first ice, the only bather who wasn't a spy is found dead at the swim ladder. Everyone agrees it was an accident. The only person who doesn't is the one nobody ever notices: you, the keeper.

## What it's about

**Neutral is a choice too.** Sweden stays out of the war by selling to both sides and looking away. Everyone on the pontoon does their own version of that, the player included. The story asks what looking away costs, and who pays for it. Tommy pays.

**The small, personal spine:** you are invisible. The bathers talk in front of you as if you were the stove. Tommy was the one who brought you a bun.

## Tone

A _mysdeckare_ (Swedish cosy crime) in a sauna: warm wood, frost, steam, cinnamon buns, a jazz singer, a furious swan. The comedy comes from naked dignity, strict sauna etiquette and the growing discovery that everyone in the room is a spy. The Nazi is vain, rule-obsessed and can't take the heat.

The murder is real, and so is the grief. The war and its victims stay offstage. We joke about the Nazis, never about the people they hunted.

## Language

The game is written in Swedish first, and then translated to English.

- The keeper is _badmästarn_. Guests say "badmästarn" or "du där". Tommy says your name when he comes in, and nobody makes a point of it.
- 1943 manners: titles in the third person ("Varför tio i, direktörn?", "Fröken själv"), and _god afton_.
- Kallfors speaks flawless Swedish. Under heat it slips first into German word order, with the verb last ("Att ni alltid samma sak svarar"), then into German-Swedish Germlish.
- Else-Marie mixes Norwegian and Swedish. The small words are Norwegian (_jeg_, _ikke_, _og_, _hva_, _hørte_), and every word that matters is Swedish (_träskor_, _röster_, _stegen_), so that nobody has to know Norwegian to follow her or solve anything.
- The stove is _kaminen_. Never "ugn".
- The society ledger is _loggboken_. Never "liggaren", which few players know.
- The key board is _nyckelskåpet_.
- Write whole sentences the way Swedes talk. Avoid clipped English-style fragments ("Badmästare. Ett ord."), and rewrite the sentence instead of swapping single words.

In English:

- British spelling, plain and dry, with the same manners: "Director", "Mr Bullberg", "Mrs Wallin", "keeper".
- "Lilla vän" is always "dear", since it is a clue. "Får jag kasta på?" is "May I throw water?" and the answer is "Three ladles, no more."
- Kallfors slips the same way: word order first ("Warm it is tonight"), then Germlish ("Three ladles ist keine Sauna!"). He says "one asks", never "you ask".
- Else-Marie speaks English with some Norwegian in it. Every word that matters is also said in English.
- The scarf reads "11 OVER".

## The setting

- **Hornstulls Bad & Bastu**, a fictional floating bathhouse moored off Hornstulls strand on Södermalm:
  - a wood-fired sauna with an upper and a lower bench, stoked from the woodshed outside the back wall
  - a cooling room (_vilrum_) with a bench and a window onto the bay
  - a changing room with numbered lockers, a key board and blackout curtains
  - a woodshed, with a hatch down to the crawlspace between the pontoon floats
  - an open deck with a swim ladder, a rack of society clogs and a deck lamp
  - a gangway to the quay
- **Across the water:** the factories of Liljeholmen and the Liljeholm bridge, which opens for ships.
- **The night:** Thursday 25 November 1943, minus eight in the afternoon and minus eighteen by dawn, the first ice in the bay. The city holds a blackout drill from 21:30 to 21:45: sirens, every light out.
- **The rule that drives everything:** wet bare feet freeze to the deck within minutes. Fresh prints are glassy, and after about twenty minutes frost feathers turn them white. On the hour, the keeper scrapes the deck clean with a hoe, so every print on it was made since the last scrape. The deck tells time.

## You, the keeper

- You light the stove, carry water and wood, hand out ladles and towels, enforce the society's rules and lock up.
- **You're the only clothed person on the pontoon, so you're the only one with pockets.** In a room full of naked spies, the person with pockets is the most useful person in Stockholm. People tip you for small favours and hand you things to hold, and you never ask why.
- **The player names the keeper at the start.** Tommy uses it at 19:00 and at 21:40, so that the player knows who is shouting. Everyone else says "keeper", "du där" (you there) or nothing.
- **A keeper who shares a name with someone in the story** is noticed (`src/namesake.ts`). Tommy remarks on it when he says good evening, and it comes back at the shout in the dark. The others don't know the keeper's name, so they say nothing. Where names are listed, the keeper's own then says "(du)".
- **Nine regulars get a greeting of their own** at 19:00 (`src/namesake.ts`), one line each from Tommy, Agda and Kallfors: Andreas is mocked for buying a Tesla, Ida is praised for her handsome husband, Julia is asked about her depressed dog, Ulf is asked not to give them any more squeaky toys, Amar is wished a happy 30th birthday, Kris is mocked for being hard to get hold of, Filip is told that someone that fit could have been a paratrooper, Jokke from the band Skuggorna leaves them star-struck, and Zvjezda or Zvjezdana is welcomed in Serbian. Only Tommy says the name.

## The cast

### Tommy Empsson, the victim

He was called Andreas at first, and then Attila. `src/renamed.ts` keeps nights that were saved then working.

- **Who he is:** 46, a bookkeeper at Hornstulls Bryggeri, with eleven years of Thursdays here. He always sits in the same spot: upper bench, third board from the stove.
- **His ritual:** when anyone asks "Får jag kasta på?" (may I throw water?), he answers "Tre skopor, inte fler." (Three ladles, no more.) He takes exactly three, then rests in the cooling room with his eyes closed. It's "Agda's rule": she gave it to him his first winter, and he has never broken it.
- **He never swims.** "I'm a sauna man, not a seal."
- **Every Thursday he brings the keeper a cinnamon bun** wrapped in bakery paper, with your name written on it in his tidy bookkeeper's hand. He orders the next one a week ahead and writes the paper in advance: next Thursday's lies in locker 7, with your name on it already.
- **He has nine toes**, and jokes about it: he wants to go in where it's warm, to keep the ones he has left. He never says that his feet are cold, since that is Kallfors's tell. He lost the tenth to a skate in 1909.
- **His secret:** he's in love with Vivi Stern, the singer. Every Thursday he leaves an unsigned poem in her locker. The poems are terrible. He has never spoken to her.
- **His bicycle:** he has spent eleven years of savings on a racing bicycle, and nobody understands why anyone would do that. Bullberg has never seen anyone pay so much for something that rolls, Vivi has seen it outside her club, Kallfors writes it in the ledger, Pertti spends one precious word on it, and the keeper thinks he could have had a car, with a roof. All he says for it is that it weighs almost nothing. It can't take the snow, so tonight it's at home in his bedroom and he came by bus. The money was his own savings, so it isn't a clue.
- **He's not a spy.** That's the twist and the tragedy. Everything secretive about him was love.

### Agda Wallin, "Eisvogel"

- **Who she seems to be:** a sea captain's widow of about eighty who swims every day of the year and breaks the ice with her elbow. Between rounds she knits on the deck in a towel and a fur hat. She's warm, nosy, funny and the best company on the pontoon. From the first hour she helps you investigate. She is our Miss Marple, and that's the trap.
- **The truth:** she runs a British-backed network that moves people the Nazis are hunting out of the city. German intelligence doesn't know who runs it. They call the unknown spymaster _der Eisvogel_ (the Kingfisher, literally the ice bird), because whoever it is keeps to cold water and is gone before anyone gets a proper look. Tonight is the last crossing before the bay freezes: a rowing boat carrying eleven Norwegians from Långholmen to a truck waiting at Liljeholmen, timed for the darkness of the drill.
- **Tommy was her decoy:**
  - Years ago she built her network's recognition sign on Tommy's habit. The sign is "Får jag kasta på?" and the countersign is "Tre skopor, inte fler."
  - Anyone watching the bathhouse would see the man who says it every week and decide he was the contact.
  - He never knew.
- **Tonight:**
  - She was at the far corner of the deck, guiding the boat with a shaded blue lamp.
  - She saw two figures go to the ladder.
  - She had three minutes and a boat in the water, and she chose the boat.
  - When Tommy shouted for you and you came to the door, she was the voice in the dark that sent you back.
- **Her tells:**
  - rope burns on her palms (she rows too)
  - her scarf, knitted in knit and purl that spell Morse code
  - she watches the ice all night
- **Her age:** she gives everyone a different one, so nobody can let slip a true detail about her. She tells you 81, Bullberg 68 and Kling 72. It looks suspicious at midnight and she explains it at 03:00, so at dawn you know she is lying to the police. Nobody, the narrator included, ever states her real age.
- **How she helps you:** her hints are always true. She just chooses which truths.

### Direktör Sten Kallfors, really Oberst von Kaltfuß

- **Who he seems to be:** chairman of Hornstulls Badsällskap (the bathing society), which pays your wages. He's a man of rules:
  - twelve-minute rounds by stopwatch
  - towels folded, voices low
  - always ask before throwing water
  - clogs on the deck, for hygiene
- **The ledger:** he records every member's habits in the society ledger "for the society". He counts everything out loud.
- **The truth:** he is Oberst von Kaltfuß of German military intelligence. He has spent eight years in Stockholm under a Swedish name that is his German one, translated and blurred (Kalt-fuß becomes Kall-fors). The ledger is his dossier. He's hunting Eisvogel.
- **The name joke:** Kaltfuß means cold foot. In Swedish he always has "kalla fötter", which is his excuse for the clogs, and Agda calls him "kalla fötter och varma regler". In Swedish, getting cold feet also means losing your nerve, which is what happens to him at dawn. The full name, Oberst von Kaltfuß, is only said out loud at the unmasking.
- **What he did:**
  - He bought a tip from Bullberg: "Eisvogel is a Thursday regular who answers with three ladles."
  - Tommy fits. In the dark of the drill, Kallfors walked him to the ladder for questioning, and Tommy kept saying he was a bookkeeper.
  - When Tommy said "I'm telling the keeper", Kallfors pushed him through the ice and held him under.
- **His tells:**
  - a clean diagonal scar on his left cheek, which he calls a sledding accident; it's a German student fencing scar
  - he never sits on the upper bench ("my heart, doctor's orders"); the truth is he can't take the heat
  - under heat his perfect Swedish slips into German word order, then into Germlish; he's the hidden exception to the rule that Nazis always speak Germlish, until the steam gets to him
  - he wears the only size-46 clogs on the rack
- **What he paid you for:** at six he gave you one krona to keep every lamp on the pontoon off until 21:50, five minutes after the drill ends. The main switch is in the woodshed. "Ordnung."

### Pertti Mäkelä, the Finn

- **Who he seems to be:** a sauna purist who says about four words a night, throws water like a religious act and counts his throws under his breath.
- **The truth:** a Finnish envoy secretly sounding out a way for Finland to leave the war. If the Germans find out, it's a disaster for him and for his country. His channel is Vivi. They talk in the dark sauna through water throws: short and long splashes, dots and dashes.
- **Tonight:** during the drill he was in the black sauna with Vivi, throwing in code. He's terrified of Kallfors, so he's the first to insist it was an accident.
- **Running gag:** a count of Pertti's words. "Pertti has said thirty words tonight. Something is very wrong." It only shows when he says more than four words in one go, so that it doesn't step on the lines where a single word is the point.

### Vivi Stern, the singer

- **Who she seems to be:** the star of a nightclub up the hill. Glamorous, quick and impatient. She has a "boring admirer" who leaves poems in her locker.
- **The truth:** she works for Moscow and is the channel for Pertti's Finnish feelers.
- **Why she looks guilty:** she read the poems as coded threats, because someone knows her locker, her schedule and her Thursdays. An hour before the drill she cornered Tommy in the changing room: "Stop following me." You overheard. She's the obvious suspect.

### Torsten Bullberg, the salesman

- **Who he seems to be:** sales director at Nordkula AB, a ball-bearing maker. Loud, sweaty, generous with jokes, and he tips the keeper too much.
- **The truth:** he sells ball bearings to Germany and information to anyone who pays. He picked up Eisvogel's countersign from a drunk courier at Vivi's club and sold Kallfors the "three ladles" tip for 500 kronor.
  - They met in a pitch-dark sauna, so he never saw the buyer's face.
  - He remembers the man counting the money twice, out loud, in German.
  - The script keeps it so: the rumour came from the courier at Vivi's club, never from the Berlin hotel, or nobody would have had to pay for it.
- **Tonight:** he paid you to leave the key board open during the drill. Then he went through the lockers and took Tommy's poem from Vivi's, thinking it was a dead drop.
- **His tells:**
  - a towel embroidered with the crest of a Berlin hotel
  - a November sunburn from the hotel's sun lamp
- **After the murder:** when he realises his tip killed Tommy, he hides. He's a coward, not a monster, and becomes a reluctant source.

### Else-Marie Bakke, under the deck

- 23, a Norwegian courier. She waits in the crawlspace under the woodshed and watches the bay for Agda's signal. She isn't a bather, and nobody is supposed to know she's there.
- **What she heard during the drill:**
  - clogs on the deck
  - the swan hissing
  - a man's voice: "Ruhig, Herr Empsson. Ganz ruhig." (Calm, Mr Empsson. Very calm.)
  - the ice breaking
- **Her problem:** she's the eyewitness, but she can't speak without sinking the boat.

### Gunde, the swan

- A Stockholm mute swan who lives under the pontoon and hates everyone, clogs most of all.
- In the finale he bites Kallfors.

### Konstapel Kling

- He is with the police in Liljeholmen, on the other side of the bridge, so he arrives at dawn, once it closes again. He's cold and sleepy and would very much like this to be an accident.

## What really happened

| Time       | Event                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16:00      | You light the stove.                                                                                                                                                                                                                                                                                                                     |
| 17:50      | Agda breaks the ice at the ladder and takes her dip.                                                                                                                                                                                                                                                                                     |
| 18:00      | The bathhouse opens.                                                                                                                                                                                                                                                                                                                     |
| 18:00      | Kallfors gives you a krona: every lamp on the pontoon off until 21:50, strictly.                                                                                                                                                                                                                                                         |
| 19:00      | Tommy arrives with your bun and says your name. Three ladles.                                                                                                                                                                                                                                                                            |
| 21:00      | You scrape the deck clean. Bullberg tips you to leave the key board open during the drill, Pertti tips you to keep everyone out of the sauna from 21:30, and Vivi says that there is a poem in her locker again and asks if she should be afraid. Agda knits on the deck, watching the bay.                                              |
| 21:28      | Kallfors writes in the ledger: "21:45 Övning genomförd. Allt i ordning." (Drill complete. All in order.)                                                                                                                                                                                                                                 |
| 21:30      | Sirens. Every light goes out. Pertti and Vivi are in the black sauna. Bullberg is at the lockers. Agda is at the far corner of the deck with her blue lamp. Else-Marie is under the deck. You are in the woodshed, stoking.                                                                                                              |
| 21:33      | Kallfors goes to the cooling room: "Herr Empsson. Society business. A word outside." Tommy follows. He always follows the rules, but Kallfors hurries him past the clog rack, so he goes barefoot.                                                                                                                                       |
| 21:36      | At the ladder: "Who do you report to?" "I'm a bookkeeper." Gunde hisses at the clogs.                                                                                                                                                                                                                                                    |
| 21:40      | "I'm telling the keeper about this." Kallfors pushes him through the thin ice and holds him under. Tommy gets out one word: your name. If you open the woodshed door, there's only darkness and Agda's voice: "Just someone taking a dip, dear. Back inside before you freeze." If you stay, you hear her pass the door saying the same. |
| 21:42      | Kallfors walks back to the changing room, dries his feet and sits by the ledger in the dark.                                                                                                                                                                                                                                             |
| 21:45      | The drill ends and the city lights come back. The pontoon stays dark, because you keep it dark.                                                                                                                                                                                                                                          |
| 21:50      | Lights on. Tommy is under the ice edge beside the ladder, out of sight.                                                                                                                                                                                                                                                                  |
| 22:00      | Closing. Tommy's clothes are still in locker 7. You go looking.                                                                                                                                                                                                                                                                          |
| 22:05      | He floats up beside the ladder, face down. You find him, alone, by the light of your lamp, and see the prints before anyone else tramples the deck.                                                                                                                                                                                      |
| 22:10      | Kallfors takes charge: "A terrible accident. He fainted after the sauna and fell in. Nobody leaves until the police arrive." The bridge is open for a ship stuck in the ice, and the police say they'll come at dawn.                                                                                                                    |
| 22:10–dawn | The pontoon is cut off for the night. The only warm room is the sauna.                                                                                                                                                                                                                                                                   |

## The dark fifteen minutes

This is the central puzzle. The player was there during the drill and heard everything without understanding any of it. Between rounds the game replays those fifteen minutes as a black timeline of sounds:

- someone throwing water in the sauna, and then someone else
- a locker door
- clogs on wood
- Gunde hissing
- ice cracking
- your name
- Agda's voice

Each time you place someone, their part of the dark lights up. The last part to light up is you: the woodshed door, the voice that sent you back, and the lamp you kept off for a krona.

## Clue map

| Clue                                                                  | Where you find it                                                                   | What it proves                                                                                                                    |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| "Tre skopor, inte fler"                                               | Prologue: you ask before you throw                                                  | Later: it's Eisvogel's countersign. Who built a code on his habit?                                                                |
| Tommy never swims                                                     | Prologue joke; Agda and Vivi in round 1                                             | He didn't go to the ladder on his own. Someone took him.                                                                          |
| Frozen footprints: two sets to the ladder, one back                   | You see them at 22:05, alone with your lamp; you work out what they mean in round 1 | The deck was scraped at 21:00, so two people went to the ladder after that, and only one came back.                               |
| A four-toed left foot                                                 | The prints, plus "nine toes" from the prologue                                      | One set is Tommy.                                                                                                                 |
| Clog prints, size 46                                                  | The prints and the clog rack, where sizes are painted on the soles                  | Kallfors wears 46, but Bullberg borrowed a pair that was far too big. The rack settles whose they are.                            |
| Gunde hisses only at clogs                                            | Prologue; the hiss in the dark at 21:36                                             | Someone in clogs was on the deck during the drill.                                                                                |
| Kallfors's alibi: he wrote the ledger in the changing room at 21:45   | His statement, round 2                                                              | Until 21:50 the changing room was pitch black, because you made it so. Nobody writes a neat line in the dark. He wrote it before. |
| Bullberg: "The changing room was empty. I'd know. I was robbing it."  | Round 4, once he's found                                                            | Kallfors wasn't where he said.                                                                                                    |
| The "sledding" scar                                                   | Observing Kallfors; Bullberg knows legation men with the same scar                  | A German student fencing scar. He lied.                                                                                           |
| Germlish under heat                                                   | Kallfors at high heat, from round 2 on                                              | He's German.                                                                                                                      |
| Kallfors counts out loud; the buyer counted the money twice in German | Prologue habit; Bullberg's story                                                    | Kallfors bought the tip.                                                                                                          |
| "Ruhig, Herr Empsson"                                                 | Else-Marie, round 4                                                                 | The killer spoke German to Tommy.                                                                                                 |
| The poems                                                             | Bullberg's towel, round 3                                                           | Tommy was in love, not passing codes. The handwriting matches the bun paper with your name.                                       |
| The Berlin hotel towel and the sunburn                                | Observing Bullberg                                                                  | He's been to Berlin. He sells to the Germans.                                                                                     |
| Who gave Tommy his rule                                               | Prologue: Tommy tells you it's "Agda's rule"                                        | The code was built on a phrase Agda taught him. Only she could have chosen it.                                                    |
| Agda's scarf                                                          | Read the knit and purl as Morse, round 5                                            | "11 ÖVER" (eleven across). She's moving people tonight.                                                                           |
| The blue light                                                        | Else-Marie saw it from the crawlspace                                               | Someone on the deck was signalling during the drill.                                                                              |
| Rope burns on Agda's palms                                            | Observing Agda                                                                      | She rows.                                                                                                                         |
| "Just someone taking a dip, dear"                                     | Prologue, in the dark                                                               | She was at the deck during the murder, and she sent you back.                                                                     |
| Your name in the dark                                                 | Prologue                                                                            | Tommy was calling for you.                                                                                                        |

## Red herrings, and what each one really hides

| Suspicious thing                                  | What it really is                       |
| ------------------------------------------------- | --------------------------------------- |
| Vivi threatened Tommy an hour before              | She thought his poems were threats.     |
| Pertti lies about being alone in the sauna        | He and Vivi were talking in code.       |
| Bullberg vanishes in the night                    | He's hiding under the deck, terrified.  |
| Water throws in a strange rhythm during the drill | Pertti and Vivi's code, not a struggle. |
| Tommy's weekly notes in a locker                  | Love poems.                             |
| Agda knows about the poems before you find them   | She reads everyone's lockers too.       |

## How the night plays

The whole story happens in one night. After the body is found, the pontoon is cut off: the bridge is open, the police are coming at dawn, and it's minus eight. The only warm room is the sauna, so every hour everyone goes back in, and you get them all on the benches together. Each hour is one chapter with one question and one revelation.

**The stakes:** at dawn Kallfors, the respected chairman, will tell the police it was an accident, and every spy on the pontoon will agree, because none of them want police attention. Unless you prove otherwise by sunrise, Tommy gets filed as a drunk who fell in. He didn't even drink.

### Cold open

- **What the player does:** gives the keeper a name ("Men i natt kommer någon att dö här, med ditt namn på läpparna"), and puts out the light at 21:30. The swan hisses, the ice cracks, and the name fills the dark. The player chooses to go out or stay, but is not told what comes of it.
- **What it shows:** the five suspects on the benches at 23:00, with nobody in Tommy's seat, and that one of them is a murderer. Then a title card: "Fem timmar tidigare. Torsdagen den 25 november 1943."
- **Why it works:** the first thing the player does is what makes the murder possible, and at 21:30 they have to do it again, knowing what follows. When Tommy says the name at 19:00, they can guess who will shout it. It works without sound.
- **What it must not do:** say who dies, or count the first choice as the real one.

### Prologue: Torsdag (about 6–9 minutes to the body)

- **An ordinary evening, but a short one.** It only goes forward in time. Agda breaks the ice at the ladder with her elbow, Gunde takes a clog off Kallfors, you pull it back and he pays you to keep it dark, Tommy brings your bun, says your name and takes his three ladles, and you scrape the deck at nine. The other three are introduced by what they want: Bullberg pays for an open key board, Pertti pays for an empty sauna, and Vivi asks if she should be afraid of the poems in her locker. You can say no to the money, and what you answer comes back at midnight, at one and at five. You see Kallfors shut the ledger, and Tommy says that he never takes his glasses off just before it gets dark. Players used to need 12 to 18 minutes to get to the body, and some left before it.
- **The drill:**
  - The lights go out and the player sits through the fifteen minutes as sound, with a few lit details.
  - Your name comes out of the dark, and you choose: go and see, or stay at your post.
  - If you go, Agda's voice sends you back. If you stay, you hear her pass the door saying the same thing.
- **The ending:**
  - At 22:00 locker 7 is still full. At 22:05 you find him, alone with your lamp, and you see the prints on the deck before anyone else arrives.
  - Kallfors takes charge.
  - Chapter I begins at once. There used to be memories of the afternoon here, but nobody saw why they were thrown back in time.
- **Nothing is asked before 23:00,** and nothing has to be remembered. The player is told so while they listen in the dark. Only what the keeper is given gets a notice, and nothing counts how much is in the apron.

### Round 1, 23:00: En olycklig händelse (An unfortunate event)

- **Everyone agrees it was an accident.**
- **What you find:**
  - The deck is trampled now, but you remember what you saw at 22:05: two sets of prints out to the ladder, one set back, one of them four-toed. You scraped the deck at 21:00, so they're new.
  - Agda tells you Tommy never swam.
- **The quarrel:** when you say that one of them did it, they all blame each other, and that is how the player learns what there is against each. Vivi threatened Tommy, Bullberg can't explain 500 kronor, Pertti went white when Tommy counted his throws, Agda broke the ice at the ladder, and Kallfors wanted it dark. The same words stand beside their names when the keeper is to say whom they suspect.
- **The hook:** you say it out loud on the bench: "Someone took him to the ladder." Silence. Then Kallfors: "That is a serious thing to say, keeper. Remember who pays you."

### Round 2, 00:00: Alla ljuger (Everyone lies)

- **Everyone gives an account of the drill, and sauna logic breaks each one:**
  - whose hair was wet
  - whose glasses didn't fog
  - two people throwing water in a room Pertti swears he was alone in
- **The first spy reveal:** Pertti and Vivi are both spies, talking to each other. "Are you a spy?" A very long pause. "…Ja."
- **Kallfors's alibi goes on record:** he was writing the ledger in the changing room at 21:45.

### Round 3, 01:00: Dikter (Poems)

- **The poems turn up in Bullberg's towel.**
- **You read one aloud in the sauna.** It's terrible, and it's lovely. Vivi, the only person who could have answered it, hears it properly for the first time.
- **The midpoint turn:** the handwriting matches your bun paper. Tommy wasn't a spy. Then why kill him?
- **The hook:** Bullberg goes grey and leaves the bench.

### Round 4, 02:00: Den försvunne (The vanished man)

- **Bullberg is gone.** His towel lies on the deck.
- **You search,** and find him in the crawlspace under the woodshed, hiding with a young Norwegian woman nobody knew was there.
- **What they give you:**
  - Else-Marie's testimony: clogs, the hiss, "Ruhig, Herr Empsson", the ice.
  - Bullberg confesses he sold a German the tip about "the Thursday regular who takes three ladles". He never saw the man's face, but the man counted the money twice, in German.
  - Bullberg also admits the changing room was empty during the drill, because he was robbing it.
- **The hook:** everyone looks at the bucket and ladle.

### Round 5, 03:00: Tre skopor (Three ladles)

- **The question:** who built a code on a harmless man's habit?
- **You turn the etiquette into a weapon.** You've learned the sign, so you ask "Får jag kasta på?" and listen to how each person answers.
  - Kallfors bought that answer, so Agda never gives it where he can hear. Asked while he sits there, she sends you to him first. He answers "Två skopor, inte fler" and leaves for the heat, and only then does she slip.
- **You remember whose rule it was.** Tommy told you in the prologue: "Agda's rule."
- **You read the scarf yourself.** You put the pattern together with Pertti's counting in longs and shorts, then throw its first figure on the stones: one short, four long. Pertti answers "One" in his sleep. Only then does Agda hand him the scarf, and he reads the rest: "11 ÖVER".
- **The reveal is a quiet scene on the ice, and you make it.** Agda asks what you think of her and says she won't deny it if you're right. You put the code together with who made it: she is Eisvogel. She confirms it: "I've moved forty-eight people this year. Tonight eleven more crossed the bay while that man was busy with poor Tommy. I'm sorry, dear. I'd do it again."
- **The second reveal is yours too.** She asks where she was in the dark, and you go back to the fifteen minutes and place her at the blue light and at the voice that sent you back inside. Her row for the voice doesn't carry her name.

### Round 6, 05:00: Ordnung

- **The timeline is almost complete.** Only one gap is left: who walked Tommy out.
- **The pieces:** the clogs, the size 46, the ledger written in darkness you created, the scar, the counting. The clogs and the counting are only shown. The player used to be asked whose they were, and had answered "Kallfors" to three questions before the one that counts.
- **Then you say it all, to the swan, and name him once.** Only then does the keeper put the pieces together. At the ladder you go through the dark one last time and place Kallfors, Tommy and yourself. Once there is someone behind every sound, the fifteen minutes play back from first to last, each sound from where it came.
- **Then you have to place yourself:** you put the krona together with your name in the dark, and say it in your own words. Whether you went towards the voice or stayed, you did not come, and the lines about it say so ("kom du inte") to be true on both paths.

### Dawn, 06:00: Kasta på

- **The final accusation happens in the sauna, before the police arrive.**
  - Kallfors defends himself with rules and rank: "You were paid, keeper. We are all neutral here."
  - One by one, the bathers you've uncovered have to choose whether to back you. Each of them now owes you a secret.
- **The climax:**
  - You ask the room "Får jag kasta på?" and the whole bench answers "Kasta på!" The room picks a side.
  - With every throw the heat climbs, and his Swedish cracks.
  - At the top of the heat the confession comes out in full Germlish: "Tre skopor ist keine Bastu, ihr Schwächlinge!"
  - He bolts for the deck. Gunde is waiting.

### Epilogue

- **You make three decisions:**
  1. **Kallfors:**
     - Hand him to Konstapel Kling: the law, but the German legation will have him on a train by Monday.
     - Hand him to Agda's people: he disappears.
     - Hand him to Vivi's.
  2. **Agda:** expose her, and the network ends, or keep her secret, and she keeps saving people while you keep looking away, for a different side this time.
  3. **Yourself:** tell Kling about the krona, or stay invisible.
- **The next Thursday shows what you chose**, before someone brings you a bun:
  - **Kallfors:** the legation sends for his bathrobe, a postcard comes from the other side, or a man in a grey coat asks if "three ladles" is a code.
  - **Agda:** she brings the bun, or sits on her crate without calling you "lilla vän", or the crate is empty. When she doesn't come in, Pertti brings the bun.
  - **Yourself:** Kling comes for your signature. If you kept quiet, you still have the krona to live with.
  - **If you forced Vivi and Pertti,** nobody comes, but the letters do.
  - **If Kallfors walked free,** he has read what you told the police, or he pays you another krona.

## Telling it well

### Principles

1. **Make the player love Tommy first.** The evening before the murder is short, and most of it is his. He's the warm constant, and he's the only one who sees you.
2. **Play fair.** Every clue appears before it's needed, and the player can always make the deduction a beat before the keeper says it. The game never hides anything the keeper knows.
3. **Let the player do the deducing.** Every reveal is something the player answers first. The game confirms; it doesn't tell.
4. **One thing at a time, and nothing to keep in your head.** Each hour has one question. What the player needs for it is on the screen while they answer, and everyone's place in the dark is on one picture.
5. **A laugh before the knife.** Every gut punch comes right after a joke.

- **Timed by hand.** The biggest lines have marks for a silence (‖) and for being said slowly (~), in both languages. See `src/delivery.ts`. Keep them few.

6. **Liars are loud and the truth is quiet.** Contradictions get the jarring cut-ins. The two biggest reveals, Tommy's poems and Agda on the ice, get silence.
7. **Leave the name alone.** It is there so that the player knows who shouts at 21:40, and for the handwriting on the bun paper. The owner cut everything that made it a matter of feeling, so no line or ending points out who says it.
8. **What is set up is used.** The last thing Tommy says to you is "Vi ses när det blir ljust igen", and you remember it when the night is over and it is still dark. Everyone who paid you is asked about it: Bullberg at 01:00, Pertti at 00:00 and Kallfors at dawn. "Det gäller sällskapet" in the dark is what Kallfors is caught with. Tommy's bicycle is a joke at 19:00, and stands in his bedroom at the end. "En badmästare ser allt men säger inget" comes back when you accuse Kallfors, and at dawn you throw with Tommy's own ladle, which you take down from its hook at 19:00 too. Tommy stays in the water because Kallfors says that nobody may touch him.
9. **Kallfors never learns who Eisvogel is unless you tell him.** He can sneer at Agda's ages, never at her lamp.
10. **Thoughts are the keeper's own, in "jag".** Narration and the notebook say "du".
11. **A line about the past is true on every path,** or it is only said on the path where it is true. End-card lines most of all.
12. **The scarf spells what it is read as.** "11" is one knit and four purl, twice.
13. **From midnight the keeper says "du"** and bare surnames to everyone but Kallfors, and the narration says so once. To Kallfors the others are still "herr Bullberg".
14. **The thermos comes back.** If Else-Marie was hidden, Kallfors brings it up at dawn and Agda claims it.

### Devices

- **Chapter cards** styled like a 1940s crime novel, with the hour and a title in Swedish.
- **Radiotjänst on the radio through the night.** It marks the time and brings in the world outside: the cold front, the bridge, a ship stuck in the ice.
- **The seating chart.** Everyone comes back to the benches every hour. Who sits next to whom, and who won't, shows alliances and fear without a word.
- **Heat is pressure:**
  - Throwing water raises everyone's stress, and tells come out: Kallfors's word order, Pertti actually talking.
- **Asking before you throw grows over the story:**
  - It starts as manners.
  - Around round 5 it becomes a code.
  - After that it's your tool: the answers to "Får jag kasta på?" show who is on which side.
  - At dawn it's the room's verdict.
- **Reading bodies the way Holmes reads people.** Tap a person to observe them. Each observation goes into the notebook, and some are asked about later. For example, the left cheek scar plus "a sledding accident" gives "a fencing scar: he lied".
- **Your pockets.** You're the only one who can carry evidence: the poems, the ledger page, the krona. Every tip you've ever taken is in there with them.
- **The dark fifteen minutes.** The black timeline that lights up as you solve it. It's both the evidence board and a picture of everything you didn't see.
- **Tommy, meanwhile.** He floats face down by the ladder when he is found. For every hour that nobody may touch him he sinks a little further and gets thinner, and at dawn he is a skeleton on the bottom of the bay, with his towel and his parting as they were (`src/drowned.ts`). It takes a night and not years, and nobody says a word about it. The view goes down to him at 05:00, and again before Kling comes. The animals have found him too: the fox has him by the foot at 22:10, a hawk tries to fly off with all of him at midnight, and once he is under the ice the perch nibble at him while the fox scratches at the ice above.
- **Pertti's word count,** shown on screen as a running gag. The keeper explains it when he arrives, and it is only shown while he speaks.
- **Agda as the hint giver.** Her hints are always true and never complete. Your notebook keeps them, so after the reveal you can reread what she left out.
- **The cut-in.** When a contradiction lands, the keeper shouts "NU LJUGER DU!" (now you're lying!) with the same jarring effect as the judges in the plunge prototype.

### Length

About 2–3 hours: the prologue about 15 minutes, each hour 15–20 minutes, dawn 15 minutes.

## The branches

Kallfors is the killer on every path, so the clues stay fair. What branches is who stands with the keeper at dawn. The rules live in `paths.ts`.

| Crossroads        | Choice                    | What it changes                                                                                                                                                                                 |
| ----------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 21:40, the voice  | Walk towards it           | You see a shadow fold the glasses. Kallfors heard the door: he puts you under suspicion at 23:00 (doubt +1), which also breaks his alibi, and he throws his clogs in the hole. Gunde keeps one. |
|                   | Stay at your post         | The clogs stay in the rack, ice and all.                                                                                                                                                        |
| 00:00, the code   | Forget the throws         | Vivi and Pertti decide for themselves at dawn.                                                                                                                                                  |
|                   | Hold the code over them   | Vivi tells you she heard clogs leave the changing room. They speak at dawn even if you name Agda, but only because they must, unless you release them at 05:00.                                 |
| 02:00, Else-Marie | Hide her                  | Agda stays your ally.                                                                                                                                                                           |
|                   | Bring her in as a witness | Vivi believes you (doubt −1), but Kallfors locks Else-Marie in. Agda will lie at dawn to get her out, unless you unlock the door at 05:00 (doubt +1).                                           |
| 03:00, Agda       | Keep her secret           | Nothing is lost.                                                                                                                                                                                |
|                   | Name her as Eisvogel      | Kallfors has what he came for. Agda, Pertti and Vivi stop trusting you.                                                                                                                         |

- **Doubt:** only what the keeper chooses to do adds doubt. At two doubt when the police come, Bullberg stays silent. What the keeper guesses at in private never changes anyone, since nobody can know of it.
- **Losing at dawn:** three of the five lies have to be proved. A lie stands if the keeper holds up two wrong things against it, or the right one when it is only a guess ("Och hur vet ni det, badmästarn?"). When three can no longer be reached nobody listens any more: nobody answers, and he walks free, whoever was willing before. Agda is gone before the police arrive. A row of five beside the question shows how it is going. At one ladle nobody can lose it by guessing.
- **Wrong guesses:** nobody should get to the truth by trying every answer, but an honest mistake should not hurt. So the first wrong guess on each question is free, and the keeper is told that there is one left. After a second one the keeper is told the answer and the story goes on, but it is only a guess: it says "Gissat" in the apron and on the card at dawn, and what it was to prove cannot be proved. `QUESTIONS` in `proofs.ts` has which of the five proofs each question belongs to. What Agda is up to proves nothing about Kallfors, so guessing at that costs nothing more. At one ladle guessing never costs anything. A place that someone has something to say about is never a wrong guess, and neither is the keeper's own place in the dark. Thinking it over never costs anything.
- **Settling on the wrong one:** at "Vem stod vid stegen med Tommy?" nobody tells the keeper the answer. Whoever is picked on the second wrong guess is who the keeper believes it was. The dark is played back with them at the ladder, and at dawn they are the one accused. They have an answer to it, Kallfors calls it an accident, and he walks free. The keeper understands on Thursday, when it is too late. The end card offers a way back to 05:00.
- **Kallfors is shown with them:** the faces in the apron are all five, since leaving him out would clear the other four from 23:00. Until the keeper names him just before six, he sides with whoever has the most people: he wavers when exactly three are left, and is lost when they are too few, so it never looks like enough when it is not. If Agda was given to him, he is pleased. Once named, he is not on the keeper's side.
- **Winning at dawn:** proving that Kallfors lied takes one doubt away. The end card lets a player who lost go back and try again, to dawn if three lies can still be proved, and otherwise to the hours before it.
- **Three voices:** dawn needs three people to say "kasta på", like the three ladles.
- **Who is on the keeper's side:** the player is told all of the above. At 23:00 the keeper thinks that the police won't listen to a keeper on their own, and that three of the others must say what they say. From then on the apron begins with "Vem står på min sida?": the five faces, how many of them the keeper has, and, when it is opened, what the keeper has seen of each. It says who would speak up if the dawn is won, so Bullberg is counted until three doubt. He is "not quite sure" at one, wavers at two and is lost at three. Vivi and Pertti under a threat are counted, with a mark that says they have to.
- **When someone changes their mind:** a notice comes up with their face and a few words, when the scene that changed it is over. It waits for a clue or a tip to be read first.
- **At 05:00** the keeper counts who they have before choosing where to go, while the door and Vivi can still change it. At the door the keeper thinks through what unlocking costs before choosing.

| Ending               | When                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alla kastar på       | Three or more voices, Agda and Bullberg among them. Bullberg only stands up if the doubt is low, so the detective work decides it.                    |
| Tom lave             | Three or more voices, with Vivi and Pertti forced. Kallfors falls, and nobody comes back.                                                             |
| Tre röster           | Three voices, but Agda has left with Else-Marie or Bullberg has stopped believing you                                                                 |
| En olycka            | Agda lied for Else-Marie and Bullberg stays silent, you accused the wrong one, or you couldn't prove at dawn that Kallfors lied. Kallfors walks free. |
| Kungsfiskaren flyger | You named Agda, and too few stand with you or you accused the wrong one or proved too little. Kallfors walks free, and Agda swims across the bay.     |

Short scenes show what the night led to, and time only ever goes forward: the police on Friday morning, scenes from the days after, a card that says "En vecka efter mordet", the next Thursday, scenes from later that evening, and the end card. Each scene says how long after the one before it is ("Samma kväll", "Tre dagar senare"), never only a weekday. A row of dots goes from "Mordet" to "En vecka senare", with the day it is now lit up, over the scenes and on the card (`src/days.ts`). What the player has already seen happen gets a line on the end card but no scene, and nobody tells of later days before the story has come to them. A tap goes on to the next scene, and "Hoppa över" goes past the rest of them.

The end card counts the endings seen and offers a way back to each crossroads.

## The playable night

The whole night is playable on the index page.

- **Files:**
  - `prologue.ts`: the evening, the dark and the discovery
  - `hours.ts`: chapters I–III
  - `late.ts`: chapters IV–VI
  - `dawn.ts`: dawn and the epilogue
  - `notebook.ts`: every entry the player can learn
  - `paths.ts`: the crossroads, who stands with you, and the endings
  - `proofs.ts`: what each question is there to prove, and what has only been guessed
  - `lineup.ts` and `timeline.ts`: who can be picked out, and what is played back of the dark, without the screen
  - `places.ts`: who was where in the dark, on one picture
  - `help.ts` and `level.ts`: how much help there is, and what the ladles change
  - `thursday.ts`: what the dawn choices led to, a week later
  - `unheard.ts`: dawn and epilogue when Kallfors walks free
  - `shots.ts`: the scenes before the end card, and what is seen in them
  - `story.ts`: the runtime, which shows all of it
  - `art.ts`: the closeups
  - `unveiled.ts`: Kallfors as large as the screen, for when he turns out to be von Kaltfuß
- **Listening in the dark.** During the drill the keeper listens by dragging through the dark. Every sound a puzzle needs comes through wherever they listen. Three times something faint sounds as well: whispers in the sauna, a sneeze under the floor or paper in a locker, oars far out or Tommy saying he is a bookkeeper. Of those that sound together, only one can be caught. They can contradict a testimony but are never needed.
- **The apron ("förklädet")** opens on the picture of who was where, and who is on the keeper's side. Under "Allt i förklädet" is the notebook, with every item, note and sound from the dark, sorted under open questions such as "Vad hände vid stegen?". It is there for those who want it, and nothing in the night needs it.
- **Planting:** every clue a later question needs is planted on the prologue's main path, not only behind optional taps. What there is against each of the others comes out in the quarrel at 23:00. In the prologue, facts from dialogue go into the notebook quietly; only things you're handed get a toast. If a clue is ever missing, the keeper remembers it ("Du minns: …") so the game can't get stuck.
- **Pacing:** no more than about eight lines, or 45 seconds of reading, in a row without something to do. Chapter VI is a hub of four places in any order, then the deck.
- **Who was where:** the picture is the one puzzle that runs through the whole night. It shows the pontoon, who says they were where (dashed), who the keeper knows was there (whole), who was lying (crossed out) and what was heard at each place. Each hour asks for one place on it, and the answer changes the picture: at 23:00 that someone stood at the ladder with Tommy, at midnight that two were in the sauna, at 01:00 where Bullberg really was, at 02:00 that Kallfors was not where he says, at 03:00 where Agda stood, and at 05:00 where the keeper was. `DISCOVERIES` in `places.ts` has what is known as each hour begins. At 23:00 the deck is as right as the ladder, since two people were heard walking past there. What the question is about is quoted above it (`said` in `where`), so nobody has to remember it. Each place is a piece of the pontoon with the faces of those who were there, a tap on it shows what was said and what is known, and the button names the place it answers with. `picture.ts` draws it. A wrong place gets an answer of its own. It costs nothing if someone there has something to say about it, and otherwise it is a wrong guess.
- **Small questions:** between them the keeper asks themselves something with two or three answers in plain words, or picks out a person. What the answer rests on has just been said and is still on the screen. A wrong answer says why it is wrong, and is gone after that. A right answer is not repeated by the keeper, unless they asked to be told it: the player has just said it, and what comes next should answer them. It is kept in the apron. "Tänk efter" gives a hint, and then takes away one wrong answer at a time.
- **Motives:** everyone but Agda has a reason to want Tommy gone, which comes out in the quarrel at 23:00: he counted Pertti's throws, asked Bullberg about 500 kronor and frightened Vivi. Agda broke the ice where he was found, and Kallfors wanted it dark. At 23:00 the keeper says whom they suspect.
- **Help:** first a hint, then the place itself. "Tänk efter" gives the next one at once, and never adds doubt.
- **Dawn:** Kallfors lies five times, and the keeper has five things from the night, one for each lie. The player picks what speaks against him. A hit gets the "NU LJUGER DU!" cut-in; what has nothing to do with it is laughed off, and what was only guessed does not hold.
- **Difficulty:** one, two or three ladles, chosen on the title screen or in the menu, also in the middle of a night. The story, the clues and the endings are the same.
  - **One:** the hint is there from the start, and the place itself after one wrong try. Wrong guesses cost nothing.
  - **Two**, unless the player says otherwise: a hint after one wrong try and the place itself after two. The first wrong guess on each question is free, and the second costs what it was to prove.
  - **Three:** as at two, but help only for those who ask.
- **Heat:** in chapter II, heat is what makes Pertti talk and drives Kallfors out. At dawn it cracks him.
- **Back in the dark:** before dawn, once the keeper knows where everyone was, the fifteen minutes are played back with all of them in it. The last thing heard is left without a name, since the keeper is asked about it next.
- **Music:** quiet at night, and tighter for each lie at dawn. The poem, the ice and what comes after have themes of their own. It can be turned off in the menu. Under it, and with the sound, the stove crackles and the wind blows.
  - **After the murder:** from the moment the city's lights come back at 21:45 the music is uneasy. Now and then the strings hold notes that do not go together, a double bass beats like a heart, and Tommy's tune has one note wrong and stops before its end. It goes on while Tommy is looked for and found, and the night's own music comes back with chapter I.
  - **The band:** the music is played from recordings of instruments, one note at a time (`src/audio/band`, made by `scripts/band.ts`). Tommy's tune is an upright piano. Each of the six has an instrument of their own: a glockenspiel for Agda, a fiddle for Else-Marie, a trombone for Kallfors, a bassoon for Bullberg, a psaltery for Pertti (the nearest there is to a kantele) and a muted trumpet for Vivi. Until the recordings have arrived, and where a browser cannot read them, a synth makes every note.
  - **The hall:** the band plays in a hall of its own, larger than anywhere in the story. Each of them has a seat, a little to one side and so far back: the piano and the bass in front, the strings and what is bowed furthest away. The strings come in at the end of a tune and are gone again, so that there is air around it, and no note is held all through a piece. They hold whole chords, and each of the three moves as little as it can from one bar to the next. Tunes are played a hair after the beat and never twice as loud, they let go in the last of their four bars, and that bar slows a little towards its end. A pulse is kept all but on the beat.
  - **The poem:** a harp, low and slow, and after four bars a clarinet that sings Tommy's tune, which is where Vivi's voice would be if she sang it.
  - **The wireless:** each bulletin opens with the station's signal, four notes on a zither through a small speaker, and on the hour with three pips and a long one.
  - **Wood:** a knock on the bench, a clog on the floor and a thud are recordings of wood being struck (`src/audio/takes`, made by `scripts/takes.ts`). A long knock rings after it and a short one does not. Water, steam and ice are still made by the synth, until someone records them in a sauna.
  - **Places:** what happens in the night is heard as the place gives it back, close in the sauna and thin out on the ice. In the dark, what is further off is fainter and duller.
  - **Listening to it:** under Tools on `/dev` every sound and all the music can be heard one at a time, with how loud and how long each is.
- **Saving:** the game saves at the start of every chapter. On a reload, a start menu offers to continue. After the first ending, the player can begin at any chapter.
- **URL parameters:**
  - `?from=ch1` … `ch6`, `dawn`, `epilogue`: jump to a chapter with the notebook seeded from earlier chapters
  - `?from=21:30`: jump to a beat of the prologue
  - `?flags=voice,hold,released,elseMarieIn,elseMarieFree,exposed,krona,proved,lost,doubt=2`: set what happened when jumping to a chapter
  - `?auto`: auto mode solves every puzzle, for testing
  - `?speed=N`: shortens the waits

## What carries over from the prototypes

- **Keep:**
  - the sauna, deck and bridge art, redrawn for night and the blackout
  - sprites reskinned as the cast (host → keeper with an apron, Birgitta → Agda, Pertti → Pertti, techbro → Bullberg, hipster → Vivi, a new sprite for Kallfors, the existing swan)
  - heat, steam haze, ask before throwing, one moment at a time, choice cards, bubbles, camera holds, cut-ins
  - Germlish for the Nazis, now German-Swedish (the game is Swedish first)
- **Drop:** tricks, dreams, the time crack, visitors, scores and the leaderboard.

## Open questions

1. Is the keeper's complicity (the krona, the closed door) the right amount of guilt, or too much?
2. One long night of 2–3 hours, or a tighter 60–90 minutes with fewer suspects?
3. Should the leaderboard go, or become something like "solved by dawn, with how many faints"?
