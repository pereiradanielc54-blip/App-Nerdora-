CREATE TABLE IF NOT EXISTS game_arena_profiles (
  user_id TEXT PRIMARY KEY NOT NULL,
  season_id TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 1200,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  defense_wins INTEGER NOT NULL DEFAULT 0,
  defense_losses INTEGER NOT NULL DEFAULT 0,
  defense_json TEXT,
  defense_power INTEGER NOT NULL DEFAULT 0,
  daily_key TEXT NOT NULL DEFAULT '',
  daily_attacks INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS game_arena_profiles_season_rating ON game_arena_profiles(season_id,rating DESC);
CREATE TABLE IF NOT EXISTS game_arena_battles (
  id TEXT PRIMARY KEY NOT NULL,
  season_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  attacker_id TEXT NOT NULL,
  defender_id TEXT NOT NULL,
  attacker_rating_before INTEGER NOT NULL,
  defender_rating_before INTEGER NOT NULL,
  attacker_won INTEGER,
  attacker_delta INTEGER NOT NULL DEFAULT 0,
  defender_delta INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT
);
CREATE INDEX IF NOT EXISTS game_arena_battles_attacker ON game_arena_battles(attacker_id,created_at DESC);
CREATE INDEX IF NOT EXISTS game_arena_battles_defender ON game_arena_battles(defender_id,created_at DESC);
