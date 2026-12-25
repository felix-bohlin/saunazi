import { describe, expect, it } from "vitest"
import { introduced, mistakable, namesake, remark } from "../../src/namesake.ts"

describe("namesake", () => {
  it("knows a name however it is typed", () => {
    expect(namesake("Attila")).toBe("attila")
    expect(namesake(" ATTILA ")).toBe("attila")
    expect(namesake("Attila Berg")).toBe("attila")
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
    expect(remark("greeting", "Attila")).toContain("Attila och Attila")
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
