const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      pin_hash TEXT NOT NULL,
      pin_salt TEXT NOT NULL,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      lockouts INTEGER NOT NULL DEFAULT 0,
      locked_until INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)",
    `CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
      mode TEXT NOT NULL,
      night INTEGER NOT NULL,
      seed INTEGER NOT NULL,
      client_version TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      finished_at INTEGER,
      score INTEGER,
      stars INTEGER
    )`,
    "CREATE INDEX IF NOT EXISTS runs_user ON runs (user_id)",
    "CREATE INDEX IF NOT EXISTS runs_started ON runs (started_at)",
    `CREATE TABLE IF NOT EXISTS best_scores (
      user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      board TEXT NOT NULL,
      score INTEGER NOT NULL,
      run_id TEXT,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, board)
    )`,
    "CREATE INDEX IF NOT EXISTS best_scores_board ON best_scores (board, score DESC, updated_at ASC)",
  ],
]

export const SCHEMA_VERSION = MIGRATIONS.length

let ready: Promise<void> | null = null

const migrate = async (db: D1Database) => {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS schema_version (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL)",
    )
    .run()
  const row = await db
    .prepare("SELECT version FROM schema_version WHERE id = 1")
    .first<{ version: number }>()
  for (let version = row?.version ?? 0; version < MIGRATIONS.length; version++)
    await db.batch([
      ...(MIGRATIONS[version] ?? []).map((sql) => db.prepare(sql)),
      db
        .prepare(
          "INSERT INTO schema_version (id, version) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET version = excluded.version",
        )
        .bind(version + 1),
    ])
}

export const ensureSchema = (db: D1Database) => {
  ready ??= migrate(db).catch((error: unknown) => {
    ready = null
    throw error
  })
  return ready
}
