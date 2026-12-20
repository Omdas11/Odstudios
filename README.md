# ODStudios

Indie browser games from Haflong, Assam. Live at
https://odstudios.pages.dev/

Games: Orbitfall, Missile.io and Glowflight (internal game key `pocket`).

## Shared production database

ODStudios Pages (`SAVES`) and the missile-io and orbitfall Workers (`DB`) all use
the same D1 database, `missile-io-db`. Its historical name preserves the original
account and session store. The Missile.io Worker handles OAuth, sessions, runs
and its leaderboard. Orbitfall uses `scores` for both endpoints and
`orbitfall_saves` for saved runs. The visitor counter uses `site_stats`.

The studio schema in `migrations/0001_studio.sql` supplements the Missile.io
schema. Apply it once before deployment. For a fresh database, initialize the
Missile.io schema first. Keep migration filenames unique across projects.

Each game's active time and high scores use a separate table keyed by owner
and device. To add a game, create a migration with a new `<game>_players`
table using the existing layout, apply it to the shared D1, then register
the route and table in `PLAYER_TABLES` in the API. Add the game to the
profile and tracking scripts and extend `tests/studio-db.mjs`. Use dedicated
tables for game-specific saves or runs. Never derive SQL identifiers from
requests. Guest records stay in the browser.

Run `node tests/studio-db.mjs` under Node 24 to check the API with SQLite.

## Layout

- `public/` - static site (home, games, projects, about, Orbitfall)
- `functions/api/[[path]].js` - Pages Functions backend
  - `/api/auth/*` forwarded through the `LOGIN` service binding to the
    missile-io Worker, which owns Google OAuth and sessions
  - `/api/saves/orbitfall` stores cloud saves
  - `/api/player` synchronizes per-game, per-device records
- `assets-b64/` - images/fonts stored base64 (see
  `scripts/restore-assets.mjs`); run that script before deploying
- `wrangler.toml` - Pages project config and bindings

## Deploy

Pushes to `main` deploy automatically via Cloudflare Pages Git
integration (project `odstudios`, build command
`node scripts/restore-assets.mjs`, output directory `public`).
No GitHub Actions workflow or repository secrets are needed.

Manual deploy:

```sh
node scripts/restore-assets.mjs
npx wrangler pages deploy public --project-name=odstudios --branch=main
```

## History

Built with Astra and direct-uploaded on 2026-12-19; the original
source was not kept. This repo was reconstructed the same day from the
live site (static files mirrored, `/api` backend rewritten to the same
client contract and bindings). The Google Search Console verification
meta tag is in `public/index.html`.
