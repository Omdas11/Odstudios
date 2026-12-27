# ODStudios

Web design, hosting and graphic design in Haflong, Assam.
https://odstudios.pages.dev/ is the services site in studio/.
https://odstudios-games.pages.dev/ is the arcade in public/.

Games: Orbitfall, Missile.io and Glowflight (internal game key `pocket`).

## Shared production database

ODStudios Pages (`SAVES`) and the missile-io and orbitfall Workers (`DB`) all use
the same D1 database, `odstudios-db`. It holds the shared account and session store. The Missile.io Worker handles OAuth, sessions, runs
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

Both Pages projects deploy from main, output public. Both run node scripts/restore-assets.mjs first.
The games build then runs node scripts/arcade.mjs to set arcade URLs and add guest import.
The services build then runs node scripts/services.mjs in an ephemeral Pages checkout.
That step replaces public and functions in the build copy. Do not run it in a working tree.
Keep the studio callback redirect for Google and the transfer page on the original origin.
The games API uses the registered studio callback URI and validates state on the games host through LOGIN.
The transfer window copies allowlisted guest data with explicit consent via postMessage.

## History

Built with Astra and direct-uploaded on 2026-12-19; the original
source was not kept. This repo was reconstructed the same day from the
live site (static files mirrored, `/api` backend rewritten to the same
client contract and bindings). The Google Search Console verification
meta tag is in `public/index.html`.

