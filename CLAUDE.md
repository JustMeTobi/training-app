# QuestFit — notes for Claude

QuestFit is a gamified workout and daily-task app in the style of *Solo Leveling*. It's a static PWA: plain HTML, CSS and vanilla JS, with no build step and no framework.

- **Live app:** https://justmetobi.github.io/training-app/ (GitHub Pages from `main`)
- **Repo:** `JustMeTobi/training-app`

## How the owner likes to work

- **Show a preview first.** For new features or visual redesigns, build a preview the owner can try (a claude.ai artifact, or a copy of the app with demo data) and wait for approval before changing the live app. Clear bug fixes can go live directly.
- **Push live** by pushing to `main`. Also keep the branch `claude/gamified-workout-task-app-94v3rp` in sync. Don't open pull requests.
- **Supabase:** never delete user accounts or saves.
- **Commits:** no AI model names in commits or code comments.
- **Game balance:** don't change game logic during art or UI work unless asked.
- **Answers:** plain language, short, in English. The owner isn't a programmer.

## Structure

`index.html` loads the scripts in this order:

`data.js, game.js, sprites.js, pixelhero.js, pixelfoes.js, pets.js, shopart.js, art.js, icons.js, sound.js, taunts.js, anime.js, arena.js, cloud-config.js, cloud.js, jarvis.js, training.js, ui.js`

| File | What it does |
|---|---|
| `js/data.js` | All constants: workouts, enemies, gear, pets, shop, gear sets, and System data (`BOX_GRADES`, `PENALTY_QUESTS`, `GATE_RANKS`, `SHADOWS`, `JOBS`, `HIDDEN_QUESTS`). |
| `js/game.js` | All rules and state. No DOM access. Save key: `localStorage['questfit.save.v1']`. `migrate()` upgrades old saves, so always add defaults there. The System lives under `state.sys`. |
| `js/ui.js` | All rendering and modals. `renderAll()`, `handleEvents(events)`, `modal()` / `enqueueModal()`, `sysWindow()` for blue System windows. Section menus use `sectionize(root, key, def, groups)`: a tile grid where related folds share one box. |
| `js/pixelhero.js` | `PH`, the pixel hero rig. `PH.strip(spec, anim)` draws the hero from look + gear (frames 64x96). `PH.icon(slot, piece)` draws item pictures. |
| `js/pixelfoes.js` | `PF`, the 11 enemies (tier 0–10 = `ENEMIES` order) plus an owl. |
| `js/pets.js` | `PP` draws 10 pets × 3 forms. `PetArt` is the API the app uses. |
| `js/shopart.js` | `ShopArt`, the pixel pictures for shop items. |
| `js/art.js` | Turns game state into pixel-art SVGs: `Art.hero`, `Art.enemy`, `Art.item`, `Art.playHero` / `playFoe`. |
| `js/arena.js` | The battle scene and its animations. |
| `js/training.js` | Training mode: a full-screen run through workouts, set by set. Used for daily workouts, gates and the Endless Tower (`TOWER` in `data.js`, state in `state.sys.tower`). |
| `js/icons.js` | Swaps common emojis in the UI for pixel icons automatically. |
| `js/cloud*.js`, `supabase/` | Optional cloud sync and push reminders through Supabase. The edge function `send-reminders` loads `taunts.js` from Pages. Guild raids: `supabase/raids.sql` (tables reachable only through `qf_raid_*` functions), `RAID` in `data.js`. |

## Security rules

- Logins are handled by Supabase only. Never store, log or show passwords, and never put an email address in the friends' hero card.
- Leaked passwords: `leaked()` in `cloud.js` asks Have I Been Pwned, sending only 5 characters of the fingerprint. Sign-up refuses a listed password, login only warns, and no answer lets people through. (Supabase's own check needs a paid plan.)
- The repo is public: only the anon key may be in it. Never the service role key, the push private key or the cron token.
- Every table needs row-level security with "own rows only" rules, and no access for `anon`.
- Text from players goes through `esc()`, and friends' cards through `cleanCard()`.
- `index.html` has a Content-Security-Policy. No inline scripts or `onclick=`. A new outside address, a new Supabase project or a new library version (also `LIB_HASH` in `cloud.js`) must be updated there.

## Pixel art rules

- Every animation frame is its own `<image>`, and SVG `<animate>` shows one at a time (`pxFrames()` in `pixelhero.js`). **Don't** slide a strip behind a crop window (nested `<svg>`, clip or CSS transform). Some phone browsers resize or ignore the window, so you see extra or shrunken characters.
- Everything uses the same pixel size, a 1px dark outline (`#1a1028`) and light from the top-left.

## Shipping a change

1. Run `node --check` on each changed JS file.
2. Test in Chromium with Playwright (it's preinstalled): serve the repo with `python3 -m http.server` and go through onboarding.
3. Bump `VERSION` in `sw.js` (e.g. `questfit-v46` → `v47`). Otherwise phones keep the old cached files.
4. If players should know about the change (new features, changed rules, a new look; not small fixes), add a short entry at the top of `UPDATES` in `js/data.js` with a new `id`. It pops up once for everyone as "What's new". Unsure? Ask the owner.
5. Commit, then push to the claude branch and to `main`.
