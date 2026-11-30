// Emberfall Vale — boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, game over and victory.
// ?seed=N fixes the vale. ?shot=day|night|build (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, stepWorld, feedFire, EVENT_DAY, EVENT_OVER, EVENT_WIN } from './world.js';
import { isNight } from './daynight.js';
import { eatBerry, stepHunger } from './hunger.js';
import { buildStructure, craftTorch, RECIPE_ORDER } from './crafting.js';
import { stepThreat, swingAxe } from './threat.js';
import {
  ACTION_ATTACK, ACTION_BUILD, ACTION_CONFIRM, ACTION_EAT,
  ACTION_PAUSE, ACTION_RESTART, ACTION_TORCH, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const state = createWorld(rng);
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    const mouse = { x: state.player.x - 140, y: state.player.y - 90 };
    renderer.draw(state, scene.screen, state.score, mouse);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasNight = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(state, createRandom(seed));
    accumulator = 0;
    wasNight = false;
    screen = SCREEN_PLAY;
    announce('Playing. Survive 5 days. Gather before dark.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${state.score}. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_WIN;
    sound.win();
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`You survived the Vale! Score ${state.score}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const num = input.takeNumberKey();
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_WIN || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_WIN) {
      if (actions & ACTION_CONFIRM) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_BUILD) {
      state.buildOpen = !state.buildOpen;
      return;
    }
    if (state.buildOpen) {
      if (num >= 1 && num <= RECIPE_ORDER.length) {
        state.buildSelected = RECIPE_ORDER[num - 1];
      }
      if (input.consumeClick()) {
        const m = input.mouse();
        const w = renderer.toWorld(m.x, m.y);
        const built = buildStructure(state, state.buildSelected, w.x, w.y);
        if (built) {
          sound.build();
          state.buildOpen = false;
        }
      }
      return;
    }
    if (actions & ACTION_EAT) {
      if (eatBerry(state)) sound.eat();
    }
    if (actions & ACTION_TORCH) {
      if (craftTorch(state)) sound.build();
    }
    if (actions & ACTION_ATTACK) {
      state._mouseWorld = renderer.toWorld(input.mouse().x, input.mouse().y);
      if (swingAxe(state) > 0) sound.hit();
      else if (feedFire(state)) sound.build();
    }
    if (input.consumeClick()) {
      // A click on open ground also swings toward it; handled by ACTION_ATTACK.
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(state, STEP, { x: 0, y: 0 }, false, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const night = isNight(state);
    if (night && !wasNight) {
      sound.night();
      announce('Night falls. The gloomwolves are hunting.');
    }
    wasNight = night;
    const events = stepWorld(state, STEP, input.direction(), input.gatherHeld(), false);
    stepHunger(state, STEP);
    stepThreat(state, STEP);
    if (events & EVENT_DAY) sound.pickup();
    if (events & EVENT_WIN) {
      winGame();
      return;
    }
    if (events & EVENT_OVER || state.player.hp <= 0) {
      sound.hurt();
      endGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const m = input.mouse();
    const mouseWorld = screen === SCREEN_PLAY ? renderer.toWorld(m.x, m.y) : null;
    state._mouseWorld = mouseWorld;
    renderer.draw(state, screen, best, mouseWorld);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      const muted = sound.toggleMute();
      state.message = muted ? 'Sound off.' : 'Sound on.';
      state.messageTimer = 1.5;
    }
  });

  announce('Emberfall Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
