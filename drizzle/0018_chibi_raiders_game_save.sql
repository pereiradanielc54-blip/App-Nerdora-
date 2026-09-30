CREATE TABLE IF NOT EXISTS game_saves (
  user_id TEXT NOT NULL,
  game_key TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  save_json TEXT NOT NULL,
  summary_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS game_saves_user_game ON game_saves(user_id, game_key);
CREATE INDEX IF NOT EXISTS game_saves_game_updated ON game_saves(game_key, updated_at);
