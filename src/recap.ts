import { accused, elseMarieLocked, type Flags, type Spot } from "./paths.ts"

/**
 * What to remember when coming back to a chapter: only what the player knew
 * as it began, in three lines at the most.
 */
export const recap = (at: Spot, flags: Flags): string[] =>
  ({
    // Nothing has happened yet that the player could have forgotten.
    prologue: [],
    dark: [
      "Klockan halv tio är det mörkläggningsövning i hela stan.",
      "Direktör Kallfors har gett dig en krona för att hålla pontonen mörk till tio i tio.",
      "Alla har kommit, och du står vid huvudströmbrytaren i vedboden.",
    ],
    ch1: [
      "Tommy Empsson är död. Hans glasögon låg hopfällda på isen vid stegen.",
      "Direktör Kallfors säger att det var en olycka, och polisen kommer inte förrän i gryningen.",
      "Men Tommy doppade sig aldrig, och någon gick med honom till stegen.",
    ],
    ch2: [
      "Tommy gick barfota till stegen, och någon i träskor gick med honom.",
      "Den personen är kvar på pontonen, för grinden är låst.",
      "Nu vill du veta vad alla gjorde när det var mörkt.",
    ],
    ch3: [
      "Pertti och Vivi satt i bastun när det var mörkt och skickade morse genom att kasta på.",
      flags.hold
        ? "Du har hotat att berätta vad de sa om de inte vittnar."
        : "Du har sagt till Vivi att du inte minns vad de sa.",
      "Det prasslar i Bullbergs handduk när han rör sig.",
    ],
    ch4: [
      "Tommy var ingen spion. Han skrev dikter till Vivi varje torsdag.",
      "Bullberg tog en av dikterna när han letade igenom skåpen i mörkret.",
      "När han förstod att det bara var en dikt gick han rakt ut i kylan.",
    ],
    ch5: [
      "Else-Marie låg gömd under däcket och hörde en man säga: ”Ruhig, Herr Empsson.”",
      "Bullberg har sålt ett tips om att någon som kallas Eisvogel svarar något om tre skopor.",
      flags.elseMarieIn
        ? "Du tog in Else-Marie som vittne, och nu sitter hon inlåst i omklädningsrummet."
        : "Du gömde Else-Marie, så de andra vet inte att hon är här.",
    ],
    ch6: [
      "Det är Agda som är Eisvogel. Hon har hjälpt femtionio människor över fjärden.",
      "Mannen vid stegen trodde att det var Tommy, för han svarade alltid rätt på hennes kod.",
      flags.exposed
        ? "Du har berättat för Kallfors vem hon är."
        : "Du har inte berättat för Kallfors vem hon är.",
    ],
    dawn: [
      accused(flags)
        ? "Du har bestämt dig för vem det var som gick med Tommy till stegen."
        : "Det var Kallfors som gick med Tommy till stegen, och du höll pontonen mörk åt honom för en krona.",
      elseMarieLocked(flags)
        ? "Else-Marie sitter fortfarande inlåst i omklädningsrummet."
        : "Kallfors skrev ”allt i ordning” i loggboken innan det ens hade blivit mörkt.",
      "Nu är klockan sex, och polisen är på väg.",
    ],
    epilogue: ["Natten är över, och polisen är här."],
  })[at]
