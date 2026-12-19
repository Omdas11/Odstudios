# ODStudios

Indie browser games from Haflong, Assam. Live at
https://odstudios.pages.dev/

Games: Orbitfall (in this repo, `public/orbitfall/`) and Missile.io
(separate Worker, linked from the site).

## Layout

- `public/` - static site (home, games, projects, about, Orbitfall)
- `functions/api/[[path]].js` - Pages Functions backend
  - `/api/auth/*` forwarded through the `LOGIN` service binding to the
    missile-io Worker, which owns Google OAuth and sessions
  - `/api/saves/orbitfall` cloud saves in D1 (`SAVES` binding,
    database `orbitfall-scores`, table `game_saves`)
- `assets-b64/` - images/fonts stored base64 (see
  `scripts/restore-assets.mjs`); run that script before deploying
- `wrangler.toml` - Pages project config and bindings

## Deploy

Pushes to `main` deploy automatically via GitHub Actions
(`.github/workflows/deploy.yml`) once the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` repository secrets are set. The Pages project
was originally a direct upload, which Cloudflare cannot convert to a
Git-connected project, so Actions deploys to the same project instead.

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
