// Emberfall Vale — the world: a seeded vale of trees, rocks, berry bushes,
// glowcaps and a pond, plus the player, structures and pickups that live in it.
// World step moves the player and runs gathering; wolves live in threat.js.
import { DAY_LENGTH, GATHER, PLAYER, SCORE, WIN_DAY, WORLD } from './config.js';
import { randomInt } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';
export const NODE_GLOWCAP = 'glowcap';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_DAY = 8;

/** Grow one fresh vale from a seed: nodes, pond, weather and a campfire clearing. */
export function createWorld(rng) {
  const nodes = [];
  const placed = [];
  function farEnough(x, y, min) {
    return placed.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > min * min);
  }
  function scatter(kind, count, minGap) {
    let made = 0;
    let tries = 0;
    while (made < count && tries < count * 30) {
      tries += 1;
      const x = 90 + rng() * (WORLD.width - 180);
      const y = 90 + rng() * (WORLD.height - 180);
      if (!farEnough(x, y, minGap)) continue;
      // Keep the spawn clearing and the pond clear.
      if ((x - 1200) ** 2 + (y - 900) ** 2 < 170 * 170) continue;
      if ((x - 420) ** 2 + (y - 420) ** 2 < 200 * 200) continue;
      nodes.push({ kind, x, y, hp: kind === NODE_TREE ? 3 : kind === NODE_ROCK ? 2 : 1, maxHp: kind === NODE_TREE ? 3 : kind === NODE_ROCK ? 2 : 1, regrow: 0, sway: rng() * Math.PI * 2 });
      placed.push({ x, y });
      made += 1;
    }
  }
  scatter(NODE_TREE, 46, 110);
  scatter(NODE_ROCK, 22, 130);
  scatter(NODE_BUSH, 20, 120);
  scatter(NODE_GLOWCAP, 12, 140);

  const state = {
    time: 0,
    day: 1,
    score: 0,
    kills: 0,
    gathered: 0,
    built: 0,
    player: {
      x: 1200, y: 900, hp: PLAYER.maxHp, hunger: PLAYER.maxHunger,
      face: 1, swing: 0, swingCd: 0, invuln: 0, moving: false,
    },
    inv: { wood: 0, stone: 0, berry: 0, glowcap: 0, torch: 0 },
    nodes,
    structures: [],
    wolves: [],
    particles: [],
    floaters: [],
    rain: 0,
    rainTimer: 18 + rng() * 20,
    gatherTarget: null,
    gatherProgress: 0,
    buildOpen: false,
    buildSelected: 'campfire',
    message: '',
    messageTimer: 0,
    screen: 'title',
    won: false,
    pond: { x: 420, y: 420, r: 165 },
  };
  return state;
}

/** Reset a world in place to a fresh day one. */
export function resetWorld(state, rng) {
  const fresh = createWorld(rng);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Nearest living node of any kind within gather range of the player. */
export function nearestNode(state) {
  const p = state.player;
  let best = null;
  let bestD = GATHER.range;
  for (const node of state.nodes) {
    if (node.hp <= 0) continue;
    const d = dist(p.x, p.y, node.x, node.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#f4ecd8', life: 1.2 });
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 90;
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, color });
  }
}

/** Finish one gather: pay out the node's yield, score it, and start its regrow. */
export function finishGather(state, node) {
  const inv = state.inv;
  if (node.kind === NODE_TREE) {
    inv.wood += GATHER.treeWood;
    state.score += GATHER.treeWood * SCORE.perWood;
    addFloater(state, node.x, node.y - 30, `+${GATHER.treeWood} WOOD`, '#c9e39a');
    burst(state, node.x, node.y, '#7fb069', 10);
  } else if (node.kind === NODE_ROCK) {
    inv.stone += GATHER.rockStone;
    state.score += GATHER.rockStone * SCORE.perStone;
    addFloater(state, node.x, node.y - 26, `+${GATHER.rockStone} STONE`, '#d5d9de');
    burst(state, node.x, node.y, '#8d9299', 10);
  } else if (node.kind === NODE_BUSH) {
    inv.berry += GATHER.bushBerries;
    state.score += GATHER.bushBerries * SCORE.perBerry;
    addFloater(state, node.x, node.y - 24, `+${GATHER.bushBerries} BERRIES`, '#ff7d9c');
    burst(state, node.x, node.y, '#d64570', 8);
  } else {
    inv.glowcap += GATHER.glowcapYield;
    state.score += GATHER.glowcapYield * SCORE.perGlowcap;
    addFloater(state, node.x, node.y - 24, `+${GATHER.glowcapYield} GLOWCAP`, '#7ef0c1');
    burst(state, node.x, node.y, '#7ef0c1', 10);
  }
  state.gathered += 1;
  node.hp -= 1;
  if (node.hp <= 0) node.regrow = GATHER.regrowSeconds;
}

/** Move the player, run the gather channel, weather and timers. Returns events. */
export function stepWorld(state, dt, move, gatherHeld, demo) {
  let events = EVENT_NONE;
  const p = state.player;
  state.time += dt;
  const newDay = Math.floor(state.time / DAY_LENGTH) + 1;
  if (newDay !== state.day) {
    state.day = newDay;
    state.score += SCORE.perDay;
    events |= EVENT_DAY;
    state.message = newDay > WIN_DAY ? '' : `Day ${newDay} — the vale wakes. Gather before dark.`;
    state.messageTimer = 4;
    if (newDay > WIN_DAY && !state.won) {
      state.won = true;
      events |= EVENT_WIN;
    }
  }

  // Weather: rain comes and goes; it thins campfire light and chills the player.
  state.rainTimer -= dt;
  if (state.rainTimer <= 0) {
    state.rain = state.rain > 0.3 ? 0 : 0.4 + Math.random() * 0.5;
    state.rainTimer = 14 + Math.random() * 26;
    if (state.rain > 0.3) {
      state.message = 'Rain sweeps in — fires burn low.';
      state.messageTimer = 3;
    }
  }

  // Movement, clamped inside the vale.
  p.moving = move.x !== 0 || move.y !== 0;
  if (p.moving) {
    const speed = PLAYER.speed * (state.rain > 0.3 ? 0.92 : 1);
    p.x = Math.min(WORLD.width - 30, Math.max(30, p.x + move.x * speed * dt));
    p.y = Math.min(WORLD.height - 30, Math.max(30, p.y + move.y * speed * dt));
    if (move.x !== 0) p.face = move.x > 0 ? 1 : -1;
  }
  if (p.swingCd > 0) p.swingCd -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  // Gathering: hold E (or the mouse) beside a node to fill the channel.
  const target = nearestNode(state);
  if (gatherHeld && target && !demo) {
    if (state.gatherTarget !== target) {
      state.gatherTarget = target;
      state.gatherProgress = 0;
    }
    state.gatherProgress += dt / GATHER.channelSeconds;
    if (state.gatherProgress >= 1) {
      finishGather(state, target);
      state.gatherProgress = 0;
      state.gatherTarget = null;
    }
  } else {
    state.gatherTarget = null;
    state.gatherProgress = 0;
  }

  // Nodes regrow after their timer.
  for (const node of state.nodes) {
    if (node.hp <= 0) {
      node.regrow -= dt;
      if (node.regrow <= 0) node.hp = node.maxHp;
    }
  }

  // Campfires burn fuel; rain eats it faster. An unlit fire is just cold stone.
  for (const s of state.structures) {
    if (s.kind === 'campfire' && s.lit) {
      s.fuel -= dt * (state.rain > 0.3 ? 1.8 : 1);
      if (Math.random() < dt * 6) {
        state.particles.push({ x: s.x + (Math.random() - 0.5) * 14, y: s.y - 6, vx: (Math.random() - 0.5) * 12, vy: -34 - Math.random() * 22, life: 0.7, color: Math.random() < 0.5 ? '#ffcf5c' : '#ff8c2e' });
      }
      if (s.fuel <= 0) {
        s.lit = false;
        state.message = 'Your campfire has gone out — feed it wood (stand close, press E).';
        state.messageTimer = 4;
      }
    }
  }

  // Particles and floating score text fade out.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 30 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.messageTimer > 0) state.messageTimer -= dt;

  if (p.hp <= 0) events |= EVENT_OVER;
  return events;
}

/** Feed a campfire beside the player: 1 wood keeps the light alive. */
export function feedFire(state) {
  const p = state.player;
  for (const s of state.structures) {
    if (s.kind === 'campfire' && dist(p.x, p.y, s.x, s.y) < 110) {
      if (state.inv.wood < 1) {
        state.message = 'No wood to feed the fire.';
        state.messageTimer = 2.5;
        return false;
      }
      state.inv.wood -= 1;
      s.fuel = Math.min(90, s.fuel + 30);
      s.lit = true;
      addFloater(state, s.x, s.y - 34, '+FIRE', '#ffcf5c');
      return true;
    }
  }
  return false;
}
