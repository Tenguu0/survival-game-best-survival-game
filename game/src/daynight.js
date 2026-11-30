// Emberfall Vale — the day/night cycle. The vale runs on a 90-second day:
// dawn, a bright day for gathering, a burning dusk, then a night when the
// gloomwolves hunt and only firelight is safe. Night changes what is safe.
import { DAY_LENGTH } from './config.js';

export const PHASE_DAWN = 'dawn';
export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';

/** Fraction of the current day that has passed, 0 at dawn. */
export function timeOfDay(state) {
  return (state.time % DAY_LENGTH) / DAY_LENGTH;
}

/** Which part of the day the vale is in right now. */
export function dayPhase(state) {
  const t = timeOfDay(state);
  if (t < 0.08) return PHASE_DAWN;
  if (t < 0.52) return PHASE_DAY;
  if (t < 0.62) return PHASE_DUSK;
  if (t < 0.96) return PHASE_NIGHT;
  return PHASE_DAWN;
}

export function isNight(state) {
  return dayPhase(state) === PHASE_NIGHT;
}

export function isDay(state) {
  const phase = dayPhase(state);
  return phase === PHASE_DAY || phase === PHASE_DAWN;
}

/** 0 in full daylight, 1 in the dead of night — drives sky, light and danger. */
export function darkness(state) {
  const t = timeOfDay(state);
  if (t < 0.08) return 0.25 - (t / 0.08) * 0.25;
  if (t < 0.52) return 0;
  if (t < 0.62) return ((t - 0.52) / 0.1) * 0.95;
  if (t < 0.96) return 0.95;
  return 0.95 - ((t - 0.96) / 0.04) * 0.7;
}

/** Seconds until the next sunrise, for the HUD clock. */
export function secondsToDawn(state) {
  const t = timeOfDay(state);
  if (t < 0.08) return 0;
  return Math.ceil((1 - t) * DAY_LENGTH);
}

/** A short, readable clock label: "Day 2 · Night" and the like. */
export function clockLabel(state) {
  const phase = dayPhase(state);
  const name = phase === PHASE_DAWN ? 'Dawn' : phase === PHASE_DAY ? 'Day' : phase === PHASE_DUSK ? 'Dusk' : 'Night';
  return `Day ${state.day} · ${name}`;
}
