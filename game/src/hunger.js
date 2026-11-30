// Emberfall Vale — health and hunger. Hunger drains all day; eat berries to
// fill it, or starve and lose health. A lit campfire warms you back up at night,
// and rain chills you. Eating now versus saving berries for a hungry night is
// the vale's quietest choice.
import { PLAYER } from './config.js';
import { isNight } from './daynight.js';

/** Drain hunger, starve, warm by the fire, chill in the rain. */
export function stepHunger(state, dt) {
  const p = state.player;
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
  if (p.hunger <= 0) {
    p.hp -= PLAYER.starveDamage * dt;
  }
  let warm = false;
  for (const s of state.structures) {
    if (s.kind === 'campfire' && s.lit) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < 170) warm = true;
    }
  }
  if (warm && p.hp > 0) {
    p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.fireWarmth * dt);
  }
  if (state.rain > 0.3 && !warm) {
    p.hp = Math.max(0, p.hp - 0.8 * dt);
  }
  if (isNight(state)) {
    // Cold nights bite a little even in the open.
    if (!warm) p.hp = Math.max(0, p.hp - 0.4 * dt);
  }
}

/** Eat one berry: +28 hunger, +6 health. Returns false with an empty pouch. */
export function eatBerry(state) {
  const p = state.player;
  if (state.inv.berry < 1) {
    state.message = 'No berries — pick a berry bush first.';
    state.messageTimer = 2.5;
    return false;
  }
  if (p.hunger >= PLAYER.maxHunger && p.hp >= PLAYER.maxHp) {
    state.message = 'Already full and hale — save the berries for night.';
    state.messageTimer = 2.5;
    return false;
  }
  state.inv.berry -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 28);
  p.hp = Math.min(PLAYER.maxHp, p.hp + 6);
  state.message = 'Ate a berry. Sweet, and it keeps the cold off.';
  state.messageTimer = 2;
  return true;
}
