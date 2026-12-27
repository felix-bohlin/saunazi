import { describe, expect, it } from "vitest"
import {
  introduced,
  mistakable,
  namesake,
  remark,
  welcome,
} from "../../src/namesake.ts"

describe("namesake", () => {
  it("knows a name however it is typed", () => {
    expect(namesake("Tommy")).toBe("tommy")
    expect(namesake(" TOMMY ")).toBe("tommy")
    expect(namesake("Tommy Berg")).toBe("tommy")
    expect(namesake("Bullberg")).toBe("kullberg")
    expect(namesake("Mäkelä")).toBe("pertti")
    expect(namesake("Else-Marie")).toBe("elseMarie")
    expect(namesake("else marie")).toBe("elseMarie")
    expect(namesake("von Kaltfuß")).toBe("kaltfuss")
  })

  it("leaves everyone else alone", () => {
    for (const name of ["Saga", "Else", "Marie", "Vivianne", "Agdas", "", "李"])
      expect(namesake(name), name).toBeUndefined()
  })
})

describe("remark", () => {
  it("is only for those who share the name", () => {
    expect(remark("greeting", "Tommy")).toContain("Tommy och Tommy")
    expect(remark("greeting", "Saga")).toBeUndefined()
  })

  it("gives nothing away before the name has come up", () => {
    for (const name of ["Eisvogel", "Kaltfuß", "Kling", "Else-Marie"]) {
      expect(remark("greeting", name), name).toBeUndefined()
      expect(remark("shout", name), name).toBeUndefined()
    }
    expect(introduced("eisvogel", "Eisvogel")).toContain("letar efter")
    expect(introduced("eisvogel", "Kling")).toBeUndefined()
  })
})

describe("mistakable", () => {
  it("is a name that is also in the lists", () => {
    expect(mistakable("Vivi")).toBe(true)
    expect(mistakable("Eisvogel")).toBe(false)
    expect(mistakable("Saga")).toBe(false)
  })
})

const first = (name: string) => welcome(name)[0]?.text

describe("welcome", () => {
  it("greets the regulars", () => {
    expect(first("andreas")).toContain("Tesla")
    expect(first("Ida Berg")).toContain("stilig")
    expect(first("JULIA")).toContain("hund")
    expect(first("Ulf")).toContain("gnissliga leksaker")
    expect(first("Amar")).toContain("trettio")
    expect(first("Kris")).toContain("ringt")
    expect(first("Filip")).toContain("fallskärmsjägare")
    expect(first("Jokke")).toContain("Skuggorna")
    for (const name of ["Zvjezda", "Zvjezdana", "Zvezdana"])
      expect(first(name), name).toContain("Dobro veče")
  })

  it("leaves everyone else alone", () => {
    for (const name of [
      "Saga",
      "Tommy",
      "Andrea",
      "Juliana",
      "Ida-Li",
      "Ulfva",
      "Amara",
      "Kristin",
      "Filippa",
      "",
    ])
      expect(welcome(name), name).toEqual([])
  })

  it("has only Tommy say the name", () => {
    for (const name of [
      "Andreas",
      "Ida",
      "Julia",
      "Ulf",
      "Amar",
      "Kris",
      "Filip",
      "Jokke",
      "Zvjezda",
    ])
      for (const { text } of welcome(name)) expect(text).not.toContain(name)
  })
})
