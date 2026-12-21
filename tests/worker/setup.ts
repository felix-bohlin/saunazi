import { env } from "cloudflare:workers"
import { ensureSchema } from "../../worker/schema.ts"

await ensureSchema(env.DB)
