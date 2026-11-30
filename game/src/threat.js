// Emberfall Vale — the threat. Gloomwolves sleep by day and hunt by night:
// each night more of them slip out of the dark, circling the player, and on
// day three the horned Mirefang alpha joins them. Firelight holds them back;
// walls stop them; spikes hurt them; an axe ends them. At dawn they flee.
import { PLAYER, SCORE, WOLF } from './config.js';
import { dayPhase, isNight } from './daynight.js';

function spawnWolf(state, alpha) {
  const p = state.player;
  const angle = Math.random() * Math.PI * 2;
  const r = 520 + Math.random() * 160;
  const x = Math.min(2360, Math.max(40, p.x + Math.cos(angle) * r));
  const y = Math.min(1760, Math.max(40, p.y + Math.sin(angle) * r));
  state.wolves.push({
    x, y,
    hp: alpha ? WOLF.hpAlpha : WOLF.hp,
    maxHp: alpha ? WOLF.hpAlpha : WOLF.hp,
    alpha,
    attackCd: 0,
    hitFlash: 0,
    wander: Math.random() * Math.PI * 2,
  });
}

/** How many wolves tonight should hold, growing with each day survived. */
export function wolvesTonight(state) {
  return Math.min(2 + state.day, 7);
}

/** Spawn the night's pack when dusk falls; the alpha arrives from day 3. */
export function stepThreat(state, dt) {
  const p = state.player;
  const phase = dayPhase(state);

  if (phase === 'dusk' && state.wolves.length === 0 && !state._packSpawned) {
    state._packSpawned = true;
    const count = wolvesTonight(state);
    for (let i = 0; i < count; i += 1) spawnWolf(state, false);
    if (state.day >= 3) spawnWolf(state, true);
    state.message = `Night falls — ${count} gloomwolves are hunting. Stay by the fire!`;
    state.messageTimer = 4;
  }
  if (phase === 'dawn' || phase === 'day') state._packSpawned = false;

  for (const wolf of state.wolves) {
    if (wolf.attackCd > 0) wolf.attackCd -= dt;
    if (wolf.hitFlash > 0) wolf.hitFlash -= dt;
    const dx = p.x - wolf.x;
    const dy = p.y - wolf.y;
    const d = Math.hypot(dx, dy) || 1;

    if (!isNight(state)) {
      // Dawn: the pack flees into the treeline and is gone.
      wolf.x -= (dx / d) * WOLF.dawnFleeSpeed * dt;
      wolf.y -= (dy / d) * WOLF.dawnFleeSpeed * dt;
      continue;
    }

    // A lit campfire's glow is a wall the wolves will not cross.
    let blocked = false;
    for (const s of state.structures) {
      if (s.kind === 'campfire' && s.lit && Math.hypot(wolf.x - s.x, wolf.y - s.y) < WOLF.fireKeepOut) {
        blocked = true;
        break;
      }
    }
    // Walls stop them too; spikes wound them.
    for (const s of state.structures) {
      if (s.kind === 'wall' && Math.hypot(wolf.x - s.x, wolf.y - s.y) < 46) {
        blocked = true;
      }
      if (s.kind === 'spikes' && Math.hypot(wolf.x - s.x, wolf.y - s.y) < 34 && wolf.attackCd <= 0) {
        wolf.hp -= 20;
        wolf.attackCd = 0.6;
        wolf.x -= (dx / d) * 40;
        wolf.y -= (dy / d) * 40;
      }
    }

    const speed = wolf.alpha ? WOLF.speedAlpha : WOLF.speedNight;
    if (blocked) {
      // Circle the firelight, looking for a gap — never step inside the glow.
      wolf.wander += dt * 1.4;
      wolf.x += Math.cos(wolf.wander) * speed * 0.55 * dt;
      wolf.y += Math.sin(wolf.wander) * speed * 0.55 * dt;
      for (const s of state.structures) {
        if (s.kind === 'campfire' && s.lit) {
          const fd = Math.hypot(wolf.x - s.x, wolf.y - s.y);
          if (fd < WOLF.fireKeepOut && fd > 0.01) {
            wolf.x = s.x + ((wolf.x - s.x) / fd) * WOLF.fireKeepOut;
            wolf.y = s.y + ((wolf.y - s.y) / fd) * WOLF.fireKeepOut;
          }
        }
      }
    } else if (d > 34) {
      wolf.x += (dx / d) * speed * dt;
      wolf.y += (dy / d) * speed * dt;
    } else if (wolf.attackCd <= 0 && p.invuln <= 0) {
      p.hp -= wolf.alpha ? WOLF.damageAlpha : WOLF.damage;
      p.invuln = PLAYER.invulnerable;
      wolf.attackCd = WOLF.attackCooldown;
      state.message = wolf.alpha ? 'The Mirefang alpha bites hard!' : 'A gloomwolf bites you!';
      state.messageTimer = 2;
    }
  }

  // The dead fall and pay score; the fled vanish past the vale's edge.
  const before = state.wolves.length;
  state.wolves = state.wolves.filter((wolf) => {
    if (wolf.hp <= 0) {
      state.kills += 1;
      state.score += SCORE.perWolf;
      return false;
    }
    if (!isNight(state) && (wolf.x < 20 || wolf.x > 2380 || wolf.y < 20 || wolf.y > 1780)) return false;
    return true;
  });
  return before - state.wolves.length;
}

/** Swing the axe: hurt every wolf in the arc in front of the player. */
export function swingAxe(state) {
  const p = state.player;
  if (p.swingCd > 0) return 0;
  p.swingCd = PLAYER.attackCooldown;
  p.swing = 0.22;
  let hits = 0;
  const mx = state._mouseWorld ? state._mouseWorld.x : p.x + p.face * 60;
  const my = state._mouseWorld ? state._mouseWorld.y : p.y;
  const aim = Math.atan2(my - p.y, mx - p.x);
  for (const wolf of state.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > PLAYER.attackRange + WOLF.radius) continue;
    let diff = Math.atan2(wolf.y - p.y, wolf.x - p.x) - aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > PLAYER.attackArc / 2) continue;
    wolf.hp -= PLAYER.attackDamage;
    wolf.hitFlash = 0.25;
    hits += 1;
    state.particles.push({ x: wolf.x, y: wolf.y, vx: (Math.random() - 0.5) * 120, vy: -40, life: 0.4, color: '#ff5340' });
  }
  return hits;
}
