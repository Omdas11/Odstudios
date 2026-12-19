# ODStudios style guide

Keep the experience of a sunny pixel-art arcade. A visitor should be able to spot a game, understand its main action and start playing without instructions from the developer. Let the illustration carry the personality. Keep labels, controls and navigation predictable.

## Start with the closest example

| If you are building… | Start here | Keep |
| --- | --- | --- |
| Studio landing page | [Home](public/index.html) and [shared CSS](public/main.css) | Cream canvas, valley scene, bold headline, two clear choices |
| Game discovery or instructions | [Games](public/games/index.html) | Whole-card links, compact descriptions and expandable help |
| A separate project | [Projects](public/projects/index.html) | A dedicated illustration and a clearly named destination |
| Studio story | [About](public/about/index.html) | Short paragraphs, generous margins and landscape art |
| A game title screen | [Orbitfall](public/orbitfall/index.html) and [launch styles](public/orbitfall/launch.css) | A distinct game world, one obvious Play or Continue button, optional exploration |
| Gameplay or overlays | [Orbitfall controls and panels](public/orbitfall/style.css) | Readable scores, stable controls, unobstructed play area |

The shared stylesheet and markup define the studio defaults. Inspect the final matching rules, especially the media queries at the end. The advice below for new components is a starting point. Preserve existing behavior unless the task calls for a change.

## Studio palette

Use the existing custom properties. The other colors below are literal values already used in the stylesheet.

| Role | Value | Use |
| --- | --- | --- |
| Ink | `--ink` · `#15243B` | Text, outlines, icon silhouettes and solid shadows |
| Cream | `--cream` · `#FFF9EB` | Page, header and secondary buttons |
| Coral | `--red` · `#FF7452` | Primary studio action, section icons, active navigation underline |
| Gold | `--yellow` · `#FFDA54` | Play, enabled tools and the highlighted headline phrase |
| Paper | `#FFFDF7` | Game card surfaces |
| Sky | `#77ECEC` | Hero fallback behind the landscape |
| Lavender | `#E3BCFF` / `#E1DBFF` | Genre label / account panel |
| Violet | `#704DED` | Keyboard focus on light surfaces |

Use ink lettering on bright fills. Give the strongest color to the action the player should take next. If two buttons compete, make the secondary one cream. Keep text over a quiet area of the artwork and check the actual mobile crop.

## Type and artwork

- The studio uses **Jersey 10** (CSS family `Jersey`, 400) for the wordmark and headings. The desktop hero uses `clamp(72px,7.45vw,112px)` with 0.85 line height. On phones it uses `clamp(46px,13vw,80px)`. Keep the hero short. Reserve the outlined gold treatment for a few words.
- Use **Space Grotesk** (`Space`) for reading and controls. Body copy is 500 at 17px with 1.5 line height. Buttons and navigation use 700. Keep card descriptions near 35 characters per line and story text near 50–57.
- Orbitfall pairs **Press Start 2P** (`Pixel`) with **Chakra Petch** (`UI`, 700). Use pixel type for short titles or scores. Use the readable face for rules and longer labels. Keep game font declarations scoped to the game.
- Use the bundled WOFF2 files. Run `node scripts/restore-assets.mjs` from the repository root before local previews. See [asset restoration](scripts/restore-assets.mjs) for how the build recreates files from `assets-b64/`. Persist new art in a tracked source file.
- Compose one scene with a clear subject. The valley leaves room for copy on desktop and moves below it on mobile. Preserve crisp sprite edges with nearest-neighbor scaling. Keep titles and actions as live text so they can wrap and remain accessible.
- Use compact SVG silhouettes with `currentColor`. Give meaningful images useful alt text. Hide decorative icons and duplicate labels from assistive technology.

## Choose the element by the player's intent

| Intent | Element | Example |
| --- | --- | --- |
| Go somewhere | An anchor with a real destination | Explore games, a game card, Back to ODStudios |
| Perform an action here | A button | Play, Pause, Resume, Surprise me |
| Switch a setting | A named button with `aria-pressed` | Music or fullscreen. Reflect the actual state, including external exits |
| Read optional instructions | Native `details` and `summary` | Rules on the Games page |
| Interrupt play for a decision | A modal dialog | Pause or confirm replacement of a saved run |
| Report a result | Inline status, optionally `role="status"` | Saved, offline, or a new best score |

Use one focusable anchor for a game card. The yellow Play label inside is visual. Copy the complete responsive image markup from the nearest card when adding a real game.

```html
<a class="card" href="/orbitfall/" aria-label="Play Orbitfall">
  <div class="art">
    <img src="/orbit.webp" alt="Smiling planets against a purple sky"
         width="1120" height="560" loading="lazy" decoding="async">
    <span>Puzzle</span>
  </div>
  <div class="details">
    <div>
      <h3>Orbitfall</h3>
      <p>Drop planets, merge pairs and create a black hole.</p>
    </div>
    <span class="play" aria-hidden="true">Play</span>
  </div>
</a>
```

[Studio behavior](public/studio.js) uses every `.card` as a Surprise me destination. Use a different class for announcements, accounts and projects. Keep unrelated projects on Projects. Sign-out belongs on the studio site. Games should remain playable as a guest.

## Layout and feedback

- Use `.wrap` at `min(84%,1180px)`, widening to 90% at 1000px and below. Cards use two columns with a 30px gap, then 20px. At 760px and below use one column with 26px gaps. At 980px and below navigation gets its own row.
- Keep the physical button shape. Studio buttons use a 3px ink border, 10px corners and a 5px hard shadow. Cards use 3px borders, 18px corners, a 6px shadow and a 2:1 art area. Use smaller shadows for small controls. Avoid stacking several framed panels inside one another.
- On desktop, lift buttons and cards 3px on hover. Pressing lowers them 3px and shortens the shadow to 1px. Keep transitions brief (150–200ms). Reserve the 1.035× image zoom for fine pointers with hover. Touch users should see every action before tapping.
- Preserve the studio's 4px violet focus outline with 5px offset. Check focus against dark game panels separately. Aim for 44px touch targets on new controls. Leave space between opposite actions. Pair color with text, icons or shape.
- Respect reduced motion. Disable decorative movement where requested. Prefer transform and opacity for animation. Keep scrolling responsive on modest phones by avoiding continuous redraws, large animated blurs and scroll listeners that recalculate layout.
- Studio music starts off. Follow [studio.js](public/studio.js) and [controls.js](public/controls.js) for user-initiated playback and fullscreen. Keep effects brief, honor mute, and avoid overlapping loops. A silent player must get the same feedback visually.

## Design a game entry screen

1. Link to a stable studio path such as `/orbitfall/` or `/missile-io/`. Missile.io is served through [the Pages route](functions/[[path]].js). Its game UI lives in [the separate repository](https://github.com/Omdas11/missile.io).
2. Pick one recognizable game object. Let players explore it if doing so teaches the game. Orbitfall's planet selector previews the merge sequence. An action game might show the ship and the hazard it needs to dodge.
3. Write one sentence with a verb and a goal. Use “Steer clear of homing missiles for two minutes.” Avoid vague labels like “Begin your journey.”
4. Give Play or Continue the strongest emphasis. Keep How to play, scores and a route back to the studio nearby. Never start the simulation, advance a timer or overwrite a save while someone is reading help.
5. Once play begins, move secondary tasks into Pause. Close dialogs back to the place they opened from. Preserve progress on interruptions. Confirm destructive choices and explain exactly what will be replaced.

## Before shipping

- Compare the changed screen with its nearest reference. Check 320px and 375px portrait, short landscape, tablet and desktop. Resize across 760px and 980px. Look for clipped text, competing actions, horizontal scrolling and obscured artwork.
- Navigate by keyboard and touch. Check focus order, visible focus, Escape, back navigation, hover, press, mute, fullscreen and reduced motion where applicable.
- For games, try a fresh guest session and a saved run. Open help before playing. Test pause, resume, reload and Continue. Check that a failed network request leaves local play usable.
- When adding a game, check the home and Games listings, Surprise me, help and [sitemap](public/sitemap.xml). Verify the public path loads its art and scripts.
- Report what changed, what was tested and what remains unverified. A visual task should preserve gameplay rules, storage keys, scoring and authentication unless explicitly requested.
