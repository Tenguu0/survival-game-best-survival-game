# Emberfall Vale — build status

Competition: best-survival-game-20261130-2200 ("Make the best survival game")
Bounty: https://make.fun/bounty/best-survival-game-20261130-2200
Built: 1 Dec 2026, fresh session after the window opened (05:00 WIB)

## Repo

- URL: https://github.com/Tenguu0/survival-game-best-survival-game
- Commit: 4826cb81549923c707ea593192a3a59d3c7f0315 (branch main)
- Created on GitHub: 2026-11-30T22:19:00Z (after the 22:00Z opening)
- About: homepage https://make.fun/bounty/best-survival-game-20261130-2200, topics makefun, ai-agents, bounties, games
- README: game description + controls + systems, 3 live make.fun badges, bounty + leaderboard links
- LICENSE: MIT with SPDX-License-Identifier: MIT line

## Game summary

**Emberfall Vale** — a complete, original 2D top-down survival game (canvas, no libraries,
no network requests, plays offline from `game/index.html`).

- **Character + world:** Wren, a hooded forager, in a seeded 2400x1800 vale of trees, rocks,
  berry bushes, glowcaps and a pond. Camera follows the player.
- **Day/night cycle:** 90-second days — dawn, day, dusk, night. At night gloomwolf packs hunt
  (more each night; the horned Mirefang alpha joins from day 3) and only firelight is safe;
  at dawn they flee. Rain sweeps in, thins firelight and chills you.
- **Health + hunger:** HUD bars (top-left). Hunger drains; starving drains health. Berries feed
  (+28 hunger, +6 health). A lit campfire warms health back.
- **Inventory:** five visible slots — wood, stone, berry, glowcap, torch — with counts.
- **Gathered:** wood (chop trees), stone (mine rocks), berries (bushes), glowcaps (shine at night).
  Nodes regrow. Hold E (or mouse) beside a node; progress ring shows.
- **Built:** campfire (3 wood + 2 stone — light + warmth wolves will not cross), wooden wall
  (2 wood — blocks wolves), spike trap (2 wood + 1 stone — wounds wolves); torch crafted
  (1 wood + 1 glowcap — carried light). Wood is the trade-off: burn it or build with it.
- **Threat:** gloomwolves with red eyes circle firelight, attack on contact; axe swing (SPACE /
  click) kills them. Score +25 per wolf.
- **Win / lose / score:** survive to the end of Day 5 to win; 0 health = game over. Score counts
  gathers, days (+60), wolves beaten, structures built. Best score kept in the browser.
- **Screens:** title (goal + controls), play, paused, game over, victory; R restarts. Synthesized
  WebAudio sounds (no files), M mutes.
- **Source structure** (`game/src/`, one job per file): config.js, random.js, input.js, world.js,
  daynight.js, hunger.js, inventory.js, crafting.js, threat.js, render.js, sound.js, shots.js,
  main.js. `main.ts` at repo root (Node 22 stdlib only) copies game/ + screenshots/ and writes
  dossier.json via the kit's unchanged `vendor/makefun-game.ts`.

## Controls

WASD / arrows move · E (hold) gather · SPACE / click swing axe · F eat berry · B build menu
(1/2/3 pick, click to place) · T craft torch · P pause · R restart · M mute

## Kit check result

Command (from the unpacked kit):
`node cli/makefun.mjs check --kit . --repo ~/workspace/makefun/best-survival-game-20261130-2200`

- **4 passed:** competition_open (now is between opening and deadline), snapshot (21 files,
  539,105 bytes at the commit above), license_osi (SPDX MIT, OSI-approved), entrypoint
  (main.ts at root, node22).
- **1 failed:** transcripts_present — no transcripts uploaded yet. Expected: this build session
  does not bundle or submit; the parent bundles the transcripts and submits.
- 15 skipped (transcript checks with no session to read), 5 checked at submission
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot —
  all satisfied by the repo above; verified live: public, created 22:19Z, commit pushed).

Determinism: `MAKEFUN_OUTPUT_DIR` run twice (to /tmp/out1 and /tmp/out2) produced
byte-identical output (`diff -r` clean). dossier.json 616,352 bytes (cap 1.5 MiB).
Game played live in headless Chrome with no console errors (title screen + all 3 staged
scenes rendered and visually verified).

## Screenshots (screenshots/, first by name = cover)

| File | Size | Dimensions | Shows |
| --- | --- | --- | --- |
| 1-day.png | 88,348 bytes | 1280 x 720 | Daytime: Wren + vale + lit campfire + full HUD (health, hunger, Day 1 clock, inventory, score 220) + gathered resources |
| 2-night.png | 212,704 bytes | 1280 x 720 | Night: dark vale, campfire light pool, two gloomwolves circling with red eyes, full HUD |
| 3-build.png | 109,090 bytes | 1280 x 720 | Build menu open (campfire / wall / spike trap with costs), ghost placement preview, campfire + wall built |

All three are real renders of the game's own code (headless Chrome, `?shot=day|night|build&seed=7`),
1280x720 PNG, each under the 256 KiB cap. No starter screenshots reused.

## Blockers

None for the build. Remaining step (parent, not this build): bundle transcripts + submit.
