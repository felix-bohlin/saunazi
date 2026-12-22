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
  agdaAnswers: {
    chapter: "ch5",
    kind: "note",
    text: "”Får jag kasta på?” Agda svarar: ”Tre skopor, inte fler.” Precis som Andreas.",
  },
  agdaCode: {
    chapter: "ch5",
    kind: "deduction",
    text: "Koden byggdes på Agdas regel. Bara hon kunde ha valt den.",
  },
  agdaIce: {
    chapter: "prologue",
    kind: "note",
    text: "Agda tittar inte på stickorna. Hon tittar på isen, mot Långholmen.",
  },
  agdaRope: {
    chapter: "prologue",
    kind: "note",
    text: "Agda: färska repbrännskador i båda handflatorna.",
  },
  agdaRule: {
    chapter: "prologue",
    kind: "note",
    text: "”Tre skopor, inte fler” är Agdas regel. Hon gav den till Andreas hans första vinter.",
  },
  agdaSaw: {
    chapter: "ch5",
    kind: "note",
    text: "Agda såg två gestalter gå mot stegen i mörkret. En i träskor.",
  },
  agdaScarf: {
    chapter: "prologue",
    kind: "note",
    text: "Agdas halsduk: rät, avig, avig, rät. Ett mönster som aldrig upprepar sig.",
  },
  agdaStill: {
    chapter: "ch1",
    kind: "note",
    text: "Agda stickar inte i natt. Händerna ligger stilla i knät.",
  },
  agdaVoice: {
    chapter: "ch5",
    kind: "deduction",
    text: "Det var Agda som skickade tillbaka dig in i mörkret.",
  },
  andreasGlasses: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas glasögon är alltid immiga. Han putsar dem var fjärde minut.",
  },
  andreasSatra: {
    chapter: "ch3",
    kind: "deduction",
    text: "Det fanns ingen svåger. Andreas bodde i Sätra och skämdes för deras bastu. Han dolde var han bodde, inte vem han var.",
  },
  andreasToes: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas har fyra tår på vänsterfoten. En skridsko tog den femte 1909.",
  },
  bareAndreas: {
    chapter: "ch1",
    kind: "deduction",
    text: "Det barfota spåret var Andreas. Han gick till stegen, och någon i träskor gick med honom.",
  },
  bun: {
    chapter: "prologue",
    kind: "item",
    text: "Kanelbulle i bryggeripapper, med ditt namn i Andreas prydliga handstil.",
  },
  buyer: {
    chapter: "ch6",
    kind: "deduction",
    text: "Kallfors köpte tipset av Kullberg. Mannen i mörkret räknade högt, på tyska.",
  },
  cameBack: {
    chapter: "ch1",
    kind: "deduction",
    text: "Den som kom tillbaka från stegen är kvar på pontonen. Grinden är låst.",
  },
  clogs46: {
    chapter: "ch6",
    kind: "deduction",
    text: "Träskorna på däcket var storlek 46. Det var Kallfors som gick med Andreas till stegen.",
  },
  coolsInside: {
    chapter: "prologue",
    kind: "note",
    text: "Efter sina tre skopor svalkar sig Andreas alltid i omklädningsrummet, med slutna ögon.",
  },
  countedGerman: {
    chapter: "ch4",
    kind: "note",
    text: "Köparen räknade pengarna två gånger. Högt. På tyska.",
  },
  countersign: {
    chapter: "ch5",
    kind: "deduction",
    text: "”Får jag kasta på?” är tecknet och ”Tre skopor, inte fler” är svaret. Den som lyssnade trodde att Andreas var Schwalbe.",
  },
  d2131: {
    chapter: "prologue",
    kind: "dark",
    text: "21:31 · Vatten på stenarna i bastun: kort, kort, långt.",
  },
  d2132: {
    chapter: "prologue",
    kind: "dark",
    text: "21:32 · En skåpdörr, långsamt.",
  },
  d2133: {
    chapter: "prologue",
    kind: "dark",
    text: "21:33 · En mansröst, lågt: ”…sällskapsärende… ett ord utanför…”",
  },
  d2134: {
    chapter: "prologue",
    kind: "dark",
    text: "21:34 · Träskor på däcket. Och bara fötter.",
  },
  d2135: {
    chapter: "prologue",
    kind: "dark",
    text: "21:35 · Gustav väser.",
  },
  d2136: {
    chapter: "prologue",
    kind: "dark",
    text: "21:36 · Vatten på stenarna: långt, kort, långt, långt.",
  },
  d2137: {
    chapter: "prologue",
    kind: "dark",
    text: "21:37 · Röster vid stegen, för lågt för att höra.",
  },
  d2138: {
    chapter: "prologue",
    kind: "dark",
    text: "21:38 · Ett blått ljus långt ute på däcket.",
  },
  d2139: {
    chapter: "prologue",
    kind: "dark",
    text: "21:39 · Is som brister.",
  },
  d2140: {
    chapter: "prologue",
    kind: "dark",
    text: "21:40 · Någon ropar ditt namn.",
  },
  d2141: {
    chapter: "prologue",
    kind: "dark",
    text: "21:40 · Agdas röst: ”Det är bara nån som tar sig ett dopp, lilla vän.”",
  },
  d2142: {
    chapter: "prologue",
    kind: "dark",
    text: "21:41 · Träskor på väg bort. Ingen brådska.",
  },
  d2143: {
    chapter: "prologue",
    kind: "dark",
    text: "21:43 · Vatten på stenarna: kort, kort.",
  },
  fencingScar: {
    chapter: "ch6",
    kind: "deduction",
    text: "Kallfors ärr kommer från fäktning på ett tyskt universitet. Ingen kälkolycka.",
  },
  floatingClog: {
    branch: true,
    chapter: "ch6",
    kind: "item",
    text: "En träsko i storlek 46. Någon kastade den i vaken. Gustav låg på den.",
  },
  frozenClogs: {
    chapter: "ch6",
    kind: "item",
    text: "Ett par träskor med is i sulorna, längst in i stället. Storlek 46.",
  },
  gate: {
    chapter: "ch1",
    kind: "note",
    text: "Kallfors har låst grinden till landgången. Nyckeln ligger i liggaren.",
  },
  germanKiller: {
    chapter: "ch4",
    kind: "deduction",
    text: "Den som gick med Andreas till stegen talade tyska.",
  },
  glasses: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas glasögon låg hopvikta på isen vid stegen.",
  },
  gustavClogs: {
    chapter: "prologue",
    kind: "note",
    text: "Gustav hatar alla, och träskor mest av allt.",
  },
  heardDoor: {
    branch: true,
    chapter: "ch1",
    kind: "note",
    text: "Kallfors hörde dörren till vedboden under larmet. Det gör man från däcket.",
  },
  kallfors46: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors har de största träskorna i stället: storlek 46.",
  },
  kallforsAlibi: {
    chapter: "ch2",
    kind: "note",
    text: "Kallfors: ”Jag satt i omklädningsrummet och förde liggaren. 21:45: Övning genomförd. Allt i ordning.”",
  },
  kallforsAsks: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors frågar Andreas ”Får jag kasta på?” varje torsdag. Andreas: ”Tre skopor, inte fler.” Kallfors: ”Tre.”",
  },
  kallforsCold: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors har alltid kalla fötter. Därav träskorna, säger han.",
  },
  kallforsCounts: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors räknar allt högt. Steg, mynt, medlemmar.",
  },
  kallforsHeat: {
    chapter: "ch2",
    kind: "note",
    text: "Kallfors lämnade bastun vid tredje skopan. ”Mitt hjärta.”",
  },
  kallforsLower: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors sitter aldrig på överlaven. ”Hjärtat. Läkarordination.”",
  },
  kallforsScar: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors: ett rent, snett ärr över vänster kind. ”Kälkolycka.”",
  },
  kallforsWords: {
    chapter: "ch2",
    kind: "note",
    text: "I värmen hamnar Kallfors verb på fel ställe: ”Varmt det är i kväll.”",
  },
  kariRuhig: {
    chapter: "ch4",
    kind: "note",
    text: "Kari hörde en man vid stegen säga: ”Ruhig, Herr Empsson. Ganz ruhig.”",
  },
  krona: {
    chapter: "prologue",
    kind: "item",
    text: "En krona från direktör Kallfors, för att hålla pontonen mörk till 21:50.",
  },
  kronor: {
    chapter: "prologue",
    kind: "item",
    text: "Två kronor från herr Kullberg, för att lämna nyckeltavlan olåst under övningen.",
  },
  kullbergLockers: {
    chapter: "ch3",
    kind: "note",
    text: "Kullberg hade dikten i handduken. Han gick igenom skåpen under övningen.",
  },
  kullbergRustle: {
    chapter: "ch1",
    kind: "note",
    text: "Kullbergs handduk prasslar när han rör sig. Det är papper i den.",
  },
  kullbergSun: {
    chapter: "prologue",
    kind: "note",
    text: "Kullberg är solbränd. I november. I Stockholm.",
  },
  kullbergTip: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg sålde ett tips för 500 kronor: ”Schwalbe är en torsdagsstammis som svarar med tre skopor.”",
  },
  kullbergTowel: {
    chapter: "prologue",
    kind: "note",
    text: "Kullbergs handduk: en guldbjörn med nyckel, HOTEL LINDEN · BERLIN.",
  },
  ledgerEarly: {
    chapter: "ch6",
    kind: "deduction",
    text: "Ingen skriver en prydlig rad i kolmörker. Kallfors skrev ”allt i ordning” i förväg, klockan 21:28.",
  },
  ledgerTime: {
    chapter: "prologue",
    kind: "note",
    text: "Kallfors skrev en rad i liggaren och stängde den klockan 21:28. ”Allt är i ordning.”",
  },
  legationScar: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg: ”Folket på tyska legationen har samma ärr. Från fäktningen på universitetet.”",
  },
  mark: {
    chapter: "prologue",
    kind: "item",
    text: "Ett finskt femmarksmynt från Pertti, för en tom bastu från halv tio.",
  },
  neverFaints: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas har aldrig svimmat sedan Agda gav honom regeln. ”På elva år.”",
  },
  neverSwims: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas badar aldrig. ”Jag är bastukarl, inte säl.”",
  },
  nineToes: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas: ”Elva år, nio tår, tre skopor.”",
  },
  notInRoom: {
    chapter: "ch4",
    kind: "deduction",
    text: "Kallfors satt inte i omklädningsrummet under övningen. Hans alibi är falskt.",
  },
  perfectSchwalbe: {
    branch: true,
    chapter: "ch5",
    kind: "note",
    text: "Kallfors sa ”Schwalbe” med perfekt uttal. Mjukt, som ett namn han har letat efter länge.",
  },
  perttiCounts: {
    chapter: "prologue",
    kind: "note",
    text: "Pertti räknar sina kast tyst. Inte ett, två, tre. Långa och korta.",
  },
  perttiVivi: {
    chapter: "ch2",
    kind: "note",
    text: "Pertti och Vivi satt i bastun under övningen och talade med vattenkast. Finland, Moskva.",
  },
  poem: {
    chapter: "ch3",
    kind: "item",
    text: "En dikt till ”fröken S.”, i prydlig handstil: ”Hundrafyrtiotre torsdagar.”",
  },
  poemsAndreas: {
    chapter: "ch3",
    kind: "deduction",
    text: "Andreas skrev dikterna. Samma handstil som på bullpappret. Han var kär, inte spion.",
  },
  poemsVivi: {
    chapter: "prologue",
    kind: "note",
    text: "Vivi får en osignerad dikt i sitt skåp varje torsdag.",
  },
  printsBare: {
    chapter: "prologue",
    kind: "note",
    text: "Det ena spåret: barfota. Vänsterfoten har fyra tår.",
  },
  printsClogs: {
    chapter: "prologue",
    kind: "note",
    text: "Det andra spåret: stora träskor, både dit och tillbaka.",
  },
  printsTwo: {
    chapter: "prologue",
    kind: "note",
    text: "Frusna spår: efter skrapningen klockan nio gick två till stegen. En kom tillbaka.",
  },
  roomEmpty: {
    chapter: "ch4",
    kind: "note",
    text: "Kullberg: omklädningsrummet var tomt under hela övningen. Han var där och gick igenom skåpen.",
  },
  satraTicket: {
    chapter: "prologue",
    kind: "item",
    text: "En returbiljett i Andreas rockficka: Hornstull–Sätra, stämplad i kväll.",
  },
  sawFolding: {
    branch: true,
    chapter: "prologue",
    kind: "dark",
    text: "21:41 · En skugga vid stegen viker ihop ett par glasögon. Utan brådska.",
  },
  scarfMorse: {
    chapter: "ch5",
    kind: "deduction",
    text: "Agdas halsduk är morse: ”11 ÖVER”. Elva människor över fjärden i natt.",
  },
  stopFollowing: {
    chapter: "prologue",
    kind: "note",
    text: "Vivi till Andreas klockan 20:30: ”Sluta förfölja mig.”",
  },
  svager: {
    chapter: "prologue",
    kind: "note",
    text: "Andreas svåger badar i Sätra. ”Sju skopor tar han, och ändå sitter han i kofta.”",
  },
  towelFound: {
    chapter: "ch4",
    kind: "item",
    text: "Kullbergs handduk, hittad på däcket vid stegen. Färska barfotaspår leder mot vedboden.",
  },
  viviEyes: {
    chapter: "ch1",
    kind: "note",
    text: "Vivis ögon är röda. ”Ångan”, säger hon.",
  },
  viviExits: {
    chapter: "prologue",
    kind: "note",
    text: "Vivi tittar på varje ansikte en gång, snabbt, som andra räknar nödutgångar.",
  },
  viviHeard: {
    branch: true,
    chapter: "ch2",
    kind: "note",
    text: "Vivi hörde träskor klockan 21:33. De kom från omklädningsrummet, och de gick ut.",
  },
  yourPart: {
    chapter: "ch6",
    kind: "note",
    text: "Du höll pontonen mörk för en krona. När han ropade ditt namn gick du tillbaka in.",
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
