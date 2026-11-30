# Emberfall Vale — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Tenguu0/survival-game-best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Tenguu0/survival-game-best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Vale** is a complete, original 2D survival game that plays offline in a desktop browser from its own static files. You are Wren, a forager alone in the vale. Gather by day, keep a fire burning at night, and survive 5 days against the gloomwolves.

- [Play the bounty](https://make.fun/bounty/best-survival-game-20261130-2200) · [Leaderboard](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)

## How to play

Open `game/index.html` from any static server (for example `python3 -m http.server 8080 --directory game`, then visit http://localhost:8080). No network, no build step, keyboard + mouse.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E (hold) | Gather wood, stone, berries, glowcaps |
| SPACE / click | Swing the axe (attack wolves, feed a campfire) |
| F | Eat a berry (+28 hunger, +6 health) |
| B | Build menu (1/2/3 pick, click to place) |
| T | Craft a torch (1 wood + 1 glowcap) |
| P | Pause · R restart · M mute |

## Systems

- **Day/night cycle** — 90-second days: dawn, day, burning dusk, then night. At night the gloomwolves hunt; at dawn they flee. Rain sweeps in, thins firelight and chills you.
- **Health + hunger** — hunger drains all day; starve and your health drains with it. Berries feed you. A lit campfire warms you back up.
- **Inventory** — five visible slots: wood, stone, berry, glowcap, torch, with counts.
- **Gathering** — chop trees for wood, mine rocks for stone, pick berry bushes, gather glowcaps that shine at night. Nodes regrow.
- **Building & crafting** — campfire (3 wood + 2 stone: light and warmth wolves will not cross), wooden wall (2 wood: blocks wolves), spike trap (2 wood + 1 stone: wounds wolves), torch (1 wood + 1 glowcap: carried light). Wood is the choice that matters: burn it in the fire, or build with it — not both.
- **Threat** — gloomwolf packs grow each night, and from day 3 the horned Mirefang alpha joins them. Firelight holds them back, walls stop them, spikes bite them, your axe ends them.
- **Win / lose / score** — survive to the end of Day 5 to win; fall to 0 health and the vale claims you. Score counts gathers, days survived, wolves beaten and structures built. Best score is kept in your browser.

## Originality

Everything in Emberfall Vale — the vale, Wren, the gloomwolves, the Mirefang, the art, the synthesized sounds and the names — is original work made for this bounty. It copies no commercial game.

## Structure

The source is split into one file per system under `game/src/`: `config.js` (tuning + palette), `random.js` (seeded vale), `input.js` (keyboard + mouse), `world.js` (vale, nodes, gathering), `daynight.js` (day/night cycle), `hunger.js` (health + hunger), `inventory.js` (five slots), `crafting.js` (recipes + building), `threat.js` (gloomwolf AI + axe), `render.js` (canvas world + HUD), `sound.js` (synthesized audio), `shots.js` (staged screenshot scenes), `main.js` (boot + game loop).

## License

MIT — see [LICENSE](LICENSE).
