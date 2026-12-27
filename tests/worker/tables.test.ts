import { env } from "cloudflare:workers"
import { expect, it } from "vitest"
import { tables } from "../../worker/play.ts"

// In a file of its own, since the tables are only made once.
it("makes the tables even if the first to ask was called off", async () => {
  const calledOff = {
    batch: () => new Promise(() => {}),
    prepare: (sql: string) => env.DB.prepare(sql),
  } as unknown as D1Database
  void tables(calledOff)
  await tables(env.DB)
  const { results } = await env.DB.prepare("SELECT id FROM play_visits").all()
  expect(results).toEqual([])
})
