import { describe, expect, it } from "vitest"
import { NIGHTS } from "../../shared/nights.ts"
import { en } from "../../src/i18n/en.ts"
import { GERMLISH } from "../../src/i18n/germlish.ts"
import { detectLanguage, translate, variants } from "../../src/i18n/index.ts"
import { sv } from "../../src/i18n/sv.ts"
import type { SpeechKey } from "../../src/sim/types.ts"

const SPEECH: SpeechKey[] = [
  "guest.aj",
  "guest.ahh",
  "guest.bye",
  "guest.cold",
  "guest.frog",
  "guest.hot",
  "guest.loyly",
  "guest.lucia",
  "guest.noSeat",
  "guest.skal",
  "guest.spring",
  "guest.thanks",
  "guest.ugh",
  "guest.wet",
  "host.basketEmpty",
  "host.blocked",
  "host.bucketEmpty",
  "host.noBeer",
  "host.noWood",
  "host.schhh",
  "host.woozy",
  "nazi.achtung",
  "nazi.arrive",
  "nazi.beer",
  "nazi.cannonball",
  "nazi.coal",
  "nazi.door",
  "nazi.embarrassed",
  "nazi.flee",
  "nazi.frog",
  "nazi.gramophone",
  "nazi.ordnung",
  "nazi.pushups",
  "nazi.snap",
  "nazi.wurst",
  "tomte.gift",
  "tomte.knock",
  "tomte.sauna",
  "tomte.small",
]

describe("i18n", () => {
  it("has the same keys in Swedish and English", () => {
    expect(Object.keys(sv).toSorted()).toEqual(Object.keys(en).toSorted())
  })

  it("has a line for every speech key in both languages", () => {
    for (const key of SPEECH)
      for (const lang of ["en", "sv"] as const) {
        const lines = variants(lang, key)
        expect(lines.length, `${lang} ${key}`).toBeGreaterThan(0)
        for (const line of lines)
          expect(line.trim().length, `${lang} ${key}`).toBeGreaterThan(0)
      }
  })

  it("speaks the same Germlish whatever the language", () => {
    for (const key of SPEECH.filter((candidate) =>
      candidate.startsWith("nazi."),
    ))
      expect(variants("sv", key)).toEqual(variants("en", key))
    expect(Object.keys(GERMLISH).length).toBe(
      SPEECH.filter((key) => key.startsWith("nazi.")).length,
    )
  })

  it("has every tip and night name used by the campaign", () => {
    for (const night of NIGHTS) {
      expect(en).toHaveProperty(`night.name.${night.id}`)
      for (const tip of night.tips) expect(en).toHaveProperty(tip)
    }
  })

  it("fills in variables", () => {
    expect(translate("sv", "night.label", { night: 7 })).toBe("Pass 7")
    expect(translate("en", "menu.play", { night: 3 })).toBe("Play shift 3")
  })

  it("detects the language from storage first, then the browser", () => {
    expect(detectLanguage("en", ["sv-SE"])).toBe("en")
    expect(detectLanguage(null, ["sv-SE", "en"])).toBe("sv")
    expect(detectLanguage(null, ["nb-NO"])).toBe("sv")
    expect(detectLanguage(null, ["de-DE"])).toBe("en")
    expect(detectLanguage("klingon", [])).toBe("en")
  })
})
