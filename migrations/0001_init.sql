CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  lockouts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE runs (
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
);

CREATE INDEX runs_user ON runs (user_id);

CREATE TABLE best_scores (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  board TEXT NOT NULL,
  score INTEGER NOT NULL,
  run_id TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, board)
);

CREATE INDEX best_scores_board ON best_scores (board, score DESC, updated_at ASC);
