export type Kind = "dark" | "deduction" | "item" | "note"

export const CHAPTERS = [
  "prologue",
  "ch1",
  "ch2",
  "ch3",
  "ch4",
  "ch5",
  "ch6",
  "dawn",
  "epilogue",
] as const

export type Chapter = (typeof CHAPTERS)[number]

type Spec = { branch?: true; chapter: Chapter; kind: Kind; text: string }

export const KINDS: Record<Kind, string> = {
  dark: "I mörkret, 21:30–21:45",
  deduction: "Slutsatser",
  item: "I förklädet",
  note: "Det du vet",
}

export const ENTRIES = {
  agdaAge: {
    chapter: "ch2",
    kind: "note",
    text: "Agda har sagt till dig att hon är åttioett år. Kullberg tror att hon är sextioåtta.",
  },
  agdaAnswers: {
    chapter: "ch5",
    kind: "note",
    text: "Du frågade Agda ”Får jag kasta på?” och hon svarade ”Tre skopor, inte fler”, precis som Andreas brukade.",
  },
  agdaCode: {
    chapter: "ch5",
    kind: "deduction",
    text: "Koden bygger på Agdas regel, så det måste vara hon som har hittat på den.",
  },
  agdaIce: {
    chapter: "prologue",
    kind: "note",
    text: "Agda tittar inte på stickningen utan på isen, mot Långholmen.",
  },
  agdaRope: {
    chapter: "prologue",
    kind: "note",
    text: "Agda har färska brännsår efter ett rep i båda handflatorna.",
  },
  agdaRule: {
    chapter: "prologue",
    kind: "note",
    text: "Det var Agda som lärde Andreas regeln om tre skopor, redan hans första vinter.",
  },
  agdaSaw: {
    chapter: "ch5",
    kind: "note",
    text: "Agda såg två personer gå mot stegen när det var mörkt. Den ena hade träskor.",
  },
  agdaScarf: {
    chapter: "prologue",
    kind: "note",
    text: "Agdas halsduk har ett mönster som aldrig upprepar sig: en rät, två aviga, en rät.",
  },
  agdaStill: {
    chapter: "ch1",
    kind: "note",
    text: "Agda stickar inte längre. Hon sitter med händerna i knät.",
  },
  agdaVoice: {
    chapter: "ch5",
    kind: "deduction",
    text: "Det var Agda som fick dig att gå in igen när Andreas ropade.",
  },
  andreasGlasses: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas glasögon immar igen hela tiden. Han torkar av dem var fjärde minut.",
  },
  andreasSatra: {
    chapter: "ch3",
    kind: "deduction",
    text: "Det fanns ingen svåger. Det var Andreas själv som bodde i Sätra, och han skämdes för bastun där. Det var det enda han dolde.",
  },
  andreasToes: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas har fyra tår på vänsterfoten. Den femte blev han av med i en skridskoolycka 1909.",
  },
  bareAndreas: {
    chapter: "ch1",
    kind: "deduction",
    text: "Det var Andreas som gick barfota till stegen, och någon i träskor gick med honom.",
  },
  bun: {
    chapter: "prologue",
    kind: "item",
    text: "En kanelbulle i papper från bryggeriet. Andreas har skrivit ditt namn på den med sin fina handstil.",
  },
  buyer: {
    chapter: "ch6",
    kind: "deduction",
    text: "Det var Kallfors som köpte tipset av Kullberg. Mannen i den mörka bastun räknade högt, och på tyska.",
  },
  cameBack: {
    chapter: "ch1",
    kind: "deduction",
    text: "Den som gick tillbaka från stegen är kvar på pontonen, för grinden är låst.",
  },
  clogs46: {
    chapter: "ch6",
    kind: "deduction",
    text: "Den som gick på däcket hade träskor i storlek 46. Det var Kallfors som gick med Andreas till stegen.",
  },
  coolsInside: {
    chapter: "prologue",
    kind: "note",
    text: "Efter sina tre skopor sätter sig Andreas alltid i omklädningsrummet och blundar medan han svalkar sig.",
  },
  countedGerman: {
    chapter: "ch4",
    kind: "note",
    text: "Köparen räknade pengarna två gånger, högt och på tyska.",
  },
  countersign: {
    chapter: "ch5",
    kind: "deduction",
    text: "”Får jag kasta på?” och ”Tre skopor, inte fler” är en kod. Den som hörde Andreas svara trodde att han var Schwalbe.",
  },
  d2131: {
    chapter: "prologue",
    kind: "dark",
    text: "21:31 · Någon kastar på i bastun: kort, kort, långt.",
  },
  d2132: {
    chapter: "prologue",
    kind: "dark",
    text: "21:32 · En skåpdörr öppnas långsamt.",
  },
  d2133: {
    chapter: "prologue",
    kind: "dark",
    text: "21:33 · En man säger lågt: ”…det gäller sällskapet… kan ni följa med ut ett tag…”",
  },
  d2134: {
    chapter: "prologue",
    kind: "dark",
    text: "21:34 · Någon i träskor går över däcket, och någon går barfota bredvid.",
  },
  d2135: {
    chapter: "prologue",
    kind: "dark",
    text: "21:35 · Gustav väser.",
  },
  d2136: {
    chapter: "prologue",
    kind: "dark",
    text: "21:36 · Någon kastar på i bastun: långt, kort, långt, långt.",
  },
  d2137: {
    chapter: "prologue",
    kind: "dark",
    text: "21:37 · Några pratar vid stegen, men det går inte att höra vad de säger.",
  },
  d2138: {
    chapter: "prologue",
    kind: "dark",
    text: "21:38 · Det lyser blått långt ut på däcket.",
  },
  d2139: {
    chapter: "prologue",
    kind: "dark",
    text: "21:39 · Isen spricker.",
  },
  d2140: {
    chapter: "prologue",
    kind: "dark",
    text: "21:40 · Någon ropar ditt namn.",
  },
  d2141: {
    chapter: "prologue",
    kind: "dark",
    text: "21:40 · Agda säger: ”Det är bara någon som tar sig ett dopp, lilla vän.”",
  },
  d2142: {
    chapter: "prologue",
    kind: "dark",
    text: "21:41 · Någon i träskor går lugnt därifrån.",
  },
  d2143: {
    chapter: "prologue",
    kind: "dark",
    text: "21:43 · Någon kastar på i bastun: kort, kort.",
  },
  fencingScar: {
    chapter: "ch6",
    kind: "deduction",
    text: "Kallfors fick ärret när han fäktades på ett tyskt universitet, inte i en kälkolycka.",
  },
  floatingClog: {
    branch: true,
    chapter: "ch6",
    kind: "item",
    text: "En träsko i storlek 46. Någon har slängt den i vaken, och Gustav låg på den.",
  },
  frozenClogs: {
    chapter: "ch6",
    kind: "item",
    text: "Ett par träskor i storlek 46 med is under sulorna. De stod längst in i träskostället.",
  },
  gate: {
    chapter: "ch1",
    kind: "note",
    text: "Kallfors har låst grinden till landgången och lagt nyckeln i loggboken.",
  },
  germanKiller: {
    chapter: "ch4",
    kind: "deduction",
    text: "Mannen som gick med Andreas till stegen talade tyska.",
  },
  glasses: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas glasögon låg hopfällda på isen vid stegen.",
  },
  gustavClogs: {
    chapter: "prologue",
    kind: "note",
    text: "Gustav avskyr alla, men allra mest avskyr han träskor.",
  },
  heardDoor: {
    branch: true,
    chapter: "ch1",
    kind: "note",
    text: "Kallfors säger att han hörde dörren till vedboden under larmet. Den hörs bara om man är ute på däcket.",
  },
  kallfors46: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors har störst träskor av alla, storlek 46.",
  },
  kallforsAlibi: {
    chapter: "ch2",
    kind: "note",
    text: "Kallfors säger att han satt i omklädningsrummet och skrev i loggboken klockan 21:45: ”Övning genomförd. Allt i ordning.”",
  },
  kallforsAsks: {
    chapter: "prologue",
    kind: "note",
    text: "Varje torsdag frågar Kallfors ”Får jag kasta på?” och Andreas svarar ”Tre skopor, inte fler”.",
  },
  kallforsCold: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors fryser alltid om fötterna. Han säger att det är därför han går i träskor.",
  },
  kallforsCounts: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors räknar allting högt: steg, mynt och medlemmar.",
  },
  kallforsHeat: {
    chapter: "ch2",
    kind: "note",
    text: "Kallfors gick ut ur bastun vid tredje skopan och skyllde på hjärtat.",
  },
  kallforsLower: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors sitter aldrig på den övre laven. Han säger att det är för hjärtats skull.",
  },
  kallforsScar: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors har ett långt, snett ärr på vänster kind. Han säger att det var en kälkolycka.",
  },
  kallforsWords: {
    chapter: "ch2",
    kind: "note",
    text: "När det blir varmt börjar Kallfors kasta om orden: ”Varmt det är i kväll.”",
  },
  kariRuhig: {
    chapter: "ch4",
    kind: "note",
    text: "Kari hörde en man säga vid stegen: ”Ruhig, Herr Empsson. Ganz ruhig.”",
  },
  krona: {
    chapter: "prologue",
    kind: "item",
    text: "En krona från direktör Kallfors. Du fick den för att hålla pontonen mörk till 21:50.",
  },
  kronor: {
    chapter: "prologue",
    kind: "item",
    text: "Två kronor från herr Kullberg. Du fick dem för att inte låsa nyckelskåpet under övningen.",
  },
  kullbergLockers: {
    chapter: "ch3",
    kind: "note",
    text: "Kullberg hade dikten i handduken. Han letade igenom skåpen under övningen.",
  },
  kullbergRustle: {
    chapter: "ch1",
    kind: "note",
    text: "Det prasslar i Kullbergs handduk när han rör sig, som om det låg ett papper i den.",
  },
  kullbergSun: {
    chapter: "prologue",
    kind: "note",
    text: "Kullberg är solbränd, trots att det är november.",
  },
  kullbergTip: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg sålde ett tips för 500 kronor: att Schwalbe går hit på torsdagarna och svarar något om tre skopor.",
  },
  kullbergTowel: {
    chapter: "prologue",
    kind: "note",
    text: "På Kullbergs handduk finns en guldbjörn med en nyckel och texten HOTEL LINDEN · BERLIN.",
  },
  ledgerEarly: {
    chapter: "ch6",
    kind: "deduction",
    text: "Ingen kan skriva så prydligt när det är kolmörkt. Kallfors skrev ”allt i ordning” redan klockan 21:28.",
  },
  ledgerTime: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors skrev en rad i loggboken och slog igen den klockan 21:28. ”Allt är i sin ordning”, sa han.",
  },
  legationScar: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg säger att herrarna på tyska legationen har likadana ärr. De fick dem när de fäktades på universitetet.",
  },
  mark: {
    chapter: "prologue",
    kind: "item",
    text: "Ett finskt femmarksmynt från Pertti. Du fick det för att ingen skulle gå in i bastun efter halv tio.",
  },
  neverFaints: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas har inte svimmat en enda gång på elva år, inte sedan han lärde sig Agdas regel.",
  },
  neverSwims: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas doppar sig aldrig. ”Jag är ingen säl”, brukar han säga.",
  },
  nineToes: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas brukar säga: ”Elva år, nio tår och tre skopor.”",
  },
  notInRoom: {
    chapter: "ch4",
    kind: "deduction",
    text: "Kallfors var inte i omklädningsrummet under övningen. Han ljög.",
  },
  perfectSchwalbe: {
    branch: true,
    chapter: "ch5",
    kind: "note",
    text: "Kallfors sa ”Schwalbe” med perfekt tyskt uttal, som om han hade sagt det många gånger förut.",
  },
  perttiCounts: {
    chapter: "prologue",
    kind: "note",
    text: "Pertti räknar tyst när han kastar på. Han räknar långa och korta, inte ett, två, tre.",
  },
  perttiVivi: {
    chapter: "ch2",
    kind: "note",
    text: "Pertti och Vivi satt i bastun under övningen och skickade morse genom att kasta på. Det gällde Finland och Moskva.",
  },
  poem: {
    chapter: "ch3",
    kind: "item",
    text: "En dikt till ”fröken S.” med prydlig handstil, om hundrafyrtiotre torsdagar.",
  },
  poemsAndreas: {
    chapter: "ch3",
    kind: "deduction",
    text: "Det var Andreas som skrev dikterna. Det är samma handstil som på bullpappret. Han var ingen spion, han var kär.",
  },
  poemsVivi: {
    chapter: "prologue",
    kind: "note",
    text: "Varje torsdag ligger det en dikt i Vivis skåp. Hon vet inte vem den är från.",
  },
  printsBare: {
    chapter: "prologue",
    kind: "note",
    text: "Den ena gick barfota till stegen och hade fyra tår på vänsterfoten.",
  },
  printsClogs: {
    chapter: "prologue",
    kind: "note",
    text: "Den andra hade stora träskor och gick både till stegen och tillbaka.",
  },
  printsTwo: {
    chapter: "prologue",
    kind: "note",
    text: "Två personer gick till stegen efter klockan nio, när du hade skrapat däcket. Bara en kom tillbaka.",
  },
  roomEmpty: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg letade igenom skåpen under hela övningen. Det var ingen annan i omklädningsrummet.",
  },
  satraTicket: {
    chapter: "prologue",
    kind: "item",
    text: "En returbiljett från Andreas rockficka, Hornstull–Sätra, stämplad i kväll.",
  },
  sawFolding: {
    branch: true,
    chapter: "prologue",
    kind: "dark",
    text: "21:41 · Någon står vid stegen och fäller lugnt ihop ett par glasögon.",
  },
  scarfMorse: {
    chapter: "ch5",
    kind: "deduction",
    text: "Agdas halsduk är skriven i morse: ”11 ÖVER”. Elva människor tog sig över fjärden i natt.",
  },
  stopFollowing: {
    chapter: "prologue",
    kind: "note",
    text: "Klockan 20:30 sa Vivi till Andreas att han skulle sluta förfölja henne.",
  },
  svager: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas säger att hans svåger badar i Sätra, tar sju skopor och ändå måste ha kofta på sig.",
  },
  towelFound: {
    chapter: "ch4",
    kind: "item",
    text: "Kullbergs handduk låg på däcket vid stegen. Därifrån gick färska spår av bara fötter mot vedboden.",
  },
  viviEyes: {
    chapter: "ch1",
    kind: "note",
    text: "Vivi är röd om ögonen. Hon säger att det är ångan.",
  },
  viviExits: {
    chapter: "prologue",
    kind: "note",
    text: "Vivi ser hastigt på var och en i rummet, som om hon letade efter nödutgångar.",
  },
  viviHeard: {
    branch: true,
    chapter: "ch2",
    kind: "note",
    text: "Vivi hörde någon i träskor klockan 21:33. Stegen kom från omklädningsrummet och gick ut, inte in.",
  },
  yourPart: {
    chapter: "ch6",
    kind: "note",
    text: "Du höll pontonen mörk för en krona, och när Andreas ropade på dig gick du in igen.",
  },
} satisfies Record<string, Spec>

export type EntryId = keyof typeof ENTRIES

export const entry = (id: EntryId): Spec => ENTRIES[id]

export const seedBefore = (chapter: Chapter) => {
  const limit = CHAPTERS.indexOf(chapter)
  return (Object.keys(ENTRIES) as EntryId[]).filter(
    (id) => !entry(id).branch && CHAPTERS.indexOf(entry(id).chapter) < limit,
  )
}
