-- ODStudios shares the D1 database already holding users, sessions,
-- Missile.io runs and leaderboard. Keep scores compatible with Orbitfall's standalone Worker.
CREATE TABLE IF NOT EXISTS scores (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, score INTEGER NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS top_runs ON scores(score DESC, created ASC);
CREATE TABLE IF NOT EXISTS site_stats (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orbitfall_saves (
  owner TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orbitfall_players (
  owner TEXT NOT NULL, device TEXT NOT NULL,
  ms INTEGER NOT NULL CHECK (ms >= 0), best INTEGER NOT NULL CHECK (best >= 0),
  updated INTEGER NOT NULL, PRIMARY KEY (owner, device)
);
CREATE TABLE IF NOT EXISTS missile_io_players (
  owner TEXT NOT NULL, device TEXT NOT NULL,
  ms INTEGER NOT NULL CHECK (ms >= 0), best INTEGER NOT NULL CHECK (best >= 0),
  updated INTEGER NOT NULL, PRIMARY KEY (owner, device)
);
CREATE TABLE IF NOT EXISTS pocket_players (
  owner TEXT NOT NULL, device TEXT NOT NULL,
  ms INTEGER NOT NULL CHECK (ms >= 0), best INTEGER NOT NULL CHECK (best >= 0),
  updated INTEGER NOT NULL, PRIMARY KEY (owner, device)
);
