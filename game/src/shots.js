// Emberfall Vale — the screenshot scenes behind ?shot=day|night|build.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, so the frame is what a real game looks like and the same seed
// always gives the same frame. Day: gathering at noon with a campfire built
// and a full HUD. Night: wolves closing in on a lit campfire. Build: the
// build menu open beside a wall and a campfire.
import { STEP } from './config.js';
import { buildStructure } from './crafting.js';
import { finishGather } from './world.js';
import { stepThreat } from './threat.js';
import { SCREEN_PLAY } from './render.js';

const SAMPLE = STEP;

/** Steer the player to the nearest living node anywhere in the vale and gather it, for `seconds`. */
function gatherFor(state, seconds) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    let node = null;
    let bestD = Infinity;
    for (const n of state.nodes) {
      if (n.hp <= 0) continue;
      const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
      if (d < bestD) {
        bestD = d;
        node = n;
      }
    }
    if (!node) break;
    const dx = node.x - state.player.x;
    const dy = node.y - state.player.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 70) {
      state.player.x += (dx / d) * 230 * SAMPLE;
      state.player.y += (dy / d) * 230 * SAMPLE;
    } else {
      state.gatherProgress += SAMPLE / 0.55;
      if (state.gatherProgress >= 1) {
        finishGather(state, node);
        state.gatherProgress = 0;
      }
    }
    state.time += SAMPLE;
  }
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  const p = state.player;
  if (name === 'night') {
    // Daytime gathering first, so the pouch is full and a fire stands.
    gatherFor(state, 14);
    state.inv.wood += 3;
    state.inv.stone += 2;
    state.inv.berry += 2;
    state.inv.glowcap += 1;
    buildStructure(state, 'campfire', p.x + 90, p.y + 60);
    buildStructure(state, 'wall', p.x - 110, p.y - 40);
    // Jump to dusk so the pack spawns, then let night fall and the wolves close in.
    state.time = 50;
    stepThreat(state, 0.01);
    state.time = 62.5;
    for (let i = 0; i < 8 / SAMPLE; i += 1) {
      stepThreat(state, SAMPLE);
      state.time += SAMPLE;
    }
    state.message = 'Night falls — gloomwolves are hunting. Stay by the fire!';
    state.messageTimer = 4;
    state.floaters = [];
    state.particles = [];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'build') {
    gatherFor(state, 14);
    state.inv.wood += 4;
    state.inv.stone += 2;
    state.inv.berry += 1;
    state.inv.glowcap += 1;
    buildStructure(state, 'campfire', p.x + 80, p.y + 70);
    buildStructure(state, 'wall', p.x - 100, p.y + 30);
    state.buildOpen = true;
    state.buildSelected = 'spikes';
    state.message = 'Build menu — wood burns in the fire or becomes walls.';
    state.messageTimer = 4;
    state.floaters = [];
    state.particles = [];
    return { screen: SCREEN_PLAY };
  }
  // Day (default): a bright noon, mid-gather, campfire already standing.
  gatherFor(state, 12);
  // Guarantee the cover's campfire: the vale is generous, the build is not free.
  state.inv.wood = Math.max(state.inv.wood, 5);
  state.inv.stone = Math.max(state.inv.stone, 3);
  state.inv.berry = Math.max(state.inv.berry, 3);
  buildStructure(state, 'campfire', p.x + 90, p.y + 60);
  state.time = 22;
  state.message = 'Day 1 — gather wood, stone and berries before dark.';
  state.messageTimer = 4;
  // Staging leaves pickup popups behind; a clean frame shows the game, not its history.
  state.floaters = [];
  state.particles = [];
  return { screen: SCREEN_PLAY };
}
