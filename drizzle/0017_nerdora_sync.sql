CREATE TABLE IF NOT EXISTS nerdora_sync_settings (
  user_id TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nerdora_sync_progress (
  user_id TEXT NOT NULL,
  anime_title TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT '',
  media_id TEXT NOT NULL DEFAULT '',
  episode INTEGER NOT NULL DEFAULT 0,
  total_episodes INTEGER NOT NULL DEFAULT 0,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'started',
  source TEXT NOT NULL DEFAULT 'nerdora-sync',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, anime_title)
);

CREATE INDEX IF NOT EXISTS idx_nerdora_sync_progress_user_updated
  ON nerdora_sync_progress(user_id, updated_at);
