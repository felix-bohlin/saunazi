import { Hono } from "hono"
import type { MeResponse } from "../shared/api.ts"
import { auth, loadUser } from "./auth.ts"
import { fail, type AppEnv } from "./http.ts"
import { leaderboard } from "./leaderboard.ts"
import { runs } from "./runs.ts"
import { ensureSchema } from "./schema.ts"

const app = new Hono<AppEnv>().basePath("/api")

app.get("/health", (c) => c.json({ ok: true }))

app.use(async (c, next) => {
  if (
    c.req.method === "POST" &&
    !c.req.header("content-type")?.startsWith("application/json")
  )
    return fail(c, 415, "invalid")
  await ensureSchema(c.env.DB)
  c.set("user", await loadUser(c))
  await next()
})

app.get("/me", (c) => {
  const user = c.var.user
  const response: MeResponse = {
    user: user ? { username: user.username } : null,
  }
  c.header("Cache-Control", "private, no-store")
  return c.json(response)
})

app.route("/auth", auth)
app.route("/runs", runs)
app.route("/leaderboard", leaderboard)

app.notFound((c) => fail(c, 404, "notFound"))
app.onError((error, c) => {
  console.error(error)
  return fail(c, 500, "server")
})

export default app
