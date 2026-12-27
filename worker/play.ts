import {
  KEPT_DAYS,
  LIMITS,
  LOGGED,
  type PlayBatch,
  type PlayEvent,
} from "../src/play-log.ts"

const DAY = 86_400_000

const TABLES = [
  `CREATE TABLE IF NOT EXISTS play_visits (
    id TEXT PRIMARY KEY,
    started_at INTEGER NOT NULL,
    last_at INTEGER NOT NULL,
    build TEXT NOT NULL,
    device TEXT NOT NULL,
    language TEXT NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS play_visits_started ON play_visits (started_at)",
  `CREATE TABLE IF NOT EXISTS play_events (
    visit TEXT NOT NULL,
    seq INTEGER NOT NULL,
    at INTEGER NOT NULL,
    seconds REAL NOT NULL,
    chapter TEXT NOT NULL,
    level INTEGER,
    kind TEXT NOT NULL,
    prompt TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (visit, seq)
  ) WITHOUT ROWID`,
  // Visits that the maker of the game has said were their own.
  "CREATE TABLE IF NOT EXISTS play_mine (visit TEXT PRIMARY KEY)",
]

let made = false

/**
 * Makes the tables the first time they are needed. Requests must not wait for
 * each other here: if the one that began is called off, it is never done.
 */
export const tables = async (db: D1Database) => {
  if (made) return
  await db.batch(TABLES.map((sql) => db.prepare(sql)))
  made = true
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const isText = (value: unknown, longest: number): value is string =>
  typeof value === "string" && value.length <= longest

const isCount = (value: unknown, most: number): value is number =>
  typeof value === "number" && value >= 0 && value <= most

const isEvent = (value: unknown): value is PlayEvent =>
  isRecord(value) &&
  isCount(value.at, 1e7) &&
  isText(value.chapter, 20) &&
  LOGGED.includes(value.kind as PlayEvent["kind"]) &&
  (value.level === null || isCount(value.level, 9)) &&
  isText(value.prompt, LIMITS.text) &&
  isCount(value.seconds, 1e7) &&
  Number.isInteger(value.seq) &&
  isCount(value.seq, LIMITS.visit) &&
  isText(value.value, LIMITS.text)

const isBatch = (value: unknown): value is PlayBatch =>
  isRecord(value) &&
  isText(value.build, 60) &&
  ["computer", "phone", "tablet"].includes(value.device as string) &&
  ["en", "sv"].includes(value.language as string) &&
  typeof value.visit === "string" &&
  /^[0-9a-f]{24}$/.test(value.visit) &&
  Array.isArray(value.events) &&
  value.events.length > 0 &&
  value.events.length <= LIMITS.batch &&
  value.events.every(isEvent)

const read = async (request: Request): Promise<unknown> => {
  if (Number(request.headers.get("content-length")) > LIMITS.body) return null
  const text = await request.text()
  if (text.length > LIMITS.body) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** Keeps a batch of what a player did. Sending it twice changes nothing. */
export const keep = async (request: Request, db: D1Database) => {
  const batch = await read(request)
  if (!isBatch(batch)) return Response.json({ error: "bad" }, { status: 400 })
  await tables(db)
  const { build, device, events, language, visit } = batch
  const now = Date.now()
  const old = now - KEPT_DAYS * DAY
  await db.batch([
    db
      .prepare(
        `INSERT INTO play_visits (id, started_at, last_at, build, device, language)
         VALUES (?1, ?2, ?2, ?3, ?4, ?5)
         ON CONFLICT (id) DO UPDATE SET last_at = excluded.last_at,
           language = excluded.language`,
      )
      .bind(visit, now, build, device, language),
    db
      .prepare(
        `INSERT OR IGNORE INTO play_events
           (visit, seq, at, seconds, chapter, level, kind, prompt, value)
         SELECT ?1, value ->> 'seq', value ->> 'at', value ->> 'seconds',
           value ->> 'chapter', value ->> 'level', value ->> 'kind',
           value ->> 'prompt', value ->> 'value'
         FROM json_each(?2)`,
      )
      .bind(visit, JSON.stringify(events)),
    // A new visit is a good time to throw away the oldest ones.
    ...(events[0]?.seq === 0
      ? [
          db
            .prepare(
              "DELETE FROM play_events WHERE visit IN (SELECT id FROM play_visits WHERE last_at < ?)",
            )
            .bind(old),
          db.prepare("DELETE FROM play_visits WHERE last_at < ?").bind(old),
          db.prepare(
            "DELETE FROM play_mine WHERE visit NOT IN (SELECT id FROM play_visits)",
          ),
        ]
      : []),
  ])
  return new Response(null, { status: 204 })
}
