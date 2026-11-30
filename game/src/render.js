// Emberfall Vale — the renderer: one canvas, one art style for world and HUD.
// The camera follows the player and shows danger before it arrives; night is a
// dark overlay with real pools of firelight; the HUD is big, labelled and readable
// at a glance, in the same wood-and-ember palette as the world.
import { FIELD, PALETTE, FONT, WORLD } from './config.js';
import { clockLabel, darkness, isNight, secondsToDawn, timeOfDay } from './daynight.js';
import { inventoryCounts } from './inventory.js';
import { RECIPES, RECIPE_ORDER, buildSpotOk, costLabel } from './crafting.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return (((h ^ (h >> 16)) >>> 0) % 1000) / 1000;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camera = { x: 0, y: 0 };
  let scale = 1;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function updateCamera(state) {
    const p = state.player;
    camera.x = Math.min(WORLD.width - FIELD.width, Math.max(0, p.x - FIELD.width / 2));
    camera.y = Math.min(WORLD.height - FIELD.height, Math.max(0, p.y - FIELD.height / 2));
  }

  function toWorld(sx, sy) {
    const rect = canvas.getBoundingClientRect();
    const lx = ((sx - rect.left) / rect.width) * FIELD.width;
    const ly = ((sy - rect.top) / rect.height) * FIELD.height;
    return { x: lx + camera.x, y: ly + camera.y };
  }

  function drawGround(state) {
    const dark = darkness(state);
    const tile = 80;
    const x0 = Math.floor(camera.x / tile) * tile;
    const y0 = Math.floor(camera.y / tile) * tile;
    for (let x = x0; x < camera.x + FIELD.width + tile; x += tile) {
      for (let y = y0; y < camera.y + FIELD.height + tile; y += tile) {
        const h = hash(x / tile, y / tile);
        ctx.fillStyle = h < 0.55 ? PALETTE.grassLight : h < 0.85 ? PALETTE.grassDark : PALETTE.grassDry;
        ctx.fillRect(x, y, tile, tile);
        if (h > 0.92) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.beginPath();
          ctx.arc(x + 20 + h * 40, y + 20 + h * 30, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // The pond, south-west, with a pale shore.
    const pond = state.pond;
    ctx.fillStyle = '#c9b183';
    ctx.beginPath();
    ctx.arc(pond.x, pond.y, pond.r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(pond.x, pond.y, pond.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(pond.x - 40, pond.y - 50, 70, 18, -0.4, 0, Math.PI * 2);
    ctx.fill();
    void dark;
  }

  function drawNode(state, node) {
    const t = state.time + node.sway;
    if (node.kind === 'tree') {
      const sway = Math.sin(t * 0.8) * 3;
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(node.x - 5, node.y - 6, 10, 26);
      ctx.fillStyle = PALETTE.treeCanopy;
      ctx.beginPath();
      ctx.arc(node.x + sway, node.y - 26, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.treeCanopy2;
      ctx.beginPath();
      ctx.arc(node.x - 10 + sway, node.y - 34, 18, 0, Math.PI * 2);
      ctx.arc(node.x + 12 + sway, node.y - 36, 16, 0, Math.PI * 2);
      ctx.fill();
      if (node.hp < node.maxHp) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('chop ' + node.hp + '/' + node.maxHp, node.x, node.y + 34);
      }
    } else if (node.kind === 'rock') {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.moveTo(node.x - 26, node.y + 12);
      ctx.lineTo(node.x - 16, node.y - 18);
      ctx.lineTo(node.x + 10, node.y - 24);
      ctx.lineTo(node.x + 26, node.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.moveTo(node.x - 18, node.y + 8);
      ctx.lineTo(node.x - 10, node.y - 14);
      ctx.lineTo(node.x + 8, node.y - 18);
      ctx.lineTo(node.x + 18, node.y + 8);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'bush') {
      ctx.fillStyle = '#2f6b34';
      ctx.beginPath();
      ctx.arc(node.x - 12, node.y, 14, 0, Math.PI * 2);
      ctx.arc(node.x + 12, node.y, 14, 0, Math.PI * 2);
      ctx.arc(node.x, node.y - 10, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + node.sway;
        ctx.beginPath();
        ctx.arc(node.x + Math.cos(a) * 11, node.y - 4 + Math.sin(a) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Glowcap: pale stem, glowing teal cap — brightest after dark.
      const glow = isNight(state) ? 0.9 : 0.25;
      ctx.fillStyle = 'rgba(126,240,193,' + glow + ')';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 8, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8f5e9';
      ctx.fillRect(node.x - 3, node.y - 8, 6, 14);
      ctx.fillStyle = '#3fae8a';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 10, 11, Math.PI, 0);
      ctx.fill();
    }
  }

  function drawStructure(state, s) {
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#5d5a52';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8d9299';
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (s.lit) {
        const flick = 1 + Math.sin(state.time * 9 + s.x) * 0.12;
        ctx.fillStyle = PALETTE.fireOuter;
        ctx.beginPath();
        ctx.moveTo(s.x - 12, s.y);
        ctx.quadraticCurveTo(s.x - 8, s.y - 26 * flick, s.x, s.y - 34 * flick);
        ctx.quadraticCurveTo(s.x + 8, s.y - 26 * flick, s.x + 12, s.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireMid;
        ctx.beginPath();
        ctx.moveTo(s.x - 7, s.y);
        ctx.quadraticCurveTo(s.x - 4, s.y - 18 * flick, s.x, s.y - 24 * flick);
        ctx.quadraticCurveTo(s.x + 4, s.y - 18 * flick, s.x + 7, s.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireCore;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#3a3a34';
        ctx.beginPath();
        ctx.arc(s.x, s.y - 4, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(s.x - 26, s.y - 12, 52, 24);
      ctx.fillStyle = '#9c7444';
      ctx.fillRect(s.x - 26, s.y - 12, 52, 6);
      ctx.fillStyle = '#5d4526';
      ctx.fillRect(s.x - 2, s.y - 12, 4, 24);
    } else {
      ctx.fillStyle = '#6e737a';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(s.x + i * 14 - 8, s.y + 10);
        ctx.lineTo(s.x + i * 14, s.y - 16);
        ctx.lineTo(s.x + i * 14 + 8, s.y + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawWolf(state, wolf) {
    const flash = wolf.hitFlash > 0;
    ctx.save();
    ctx.translate(wolf.x, wolf.y);
    ctx.fillStyle = flash ? '#ff8a7a' : wolf.alpha ? PALETTE.wolfAlpha : PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    const dir = state.player.x >= wolf.x ? 1 : -1;
    ctx.beginPath();
    ctx.arc(dir * 20, -6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dir * 14, -14);
    ctx.lineTo(dir * 18, -26);
    ctx.lineTo(dir * 24, -14);
    ctx.closePath();
    ctx.fill();
    if (wolf.alpha) {
      ctx.strokeStyle = '#e8d8a0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dir * 14, -16);
      ctx.quadraticCurveTo(dir * 4, -30, dir * -2, -24);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath();
    ctx.arc(dir * 24, -8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (wolf.hp < wolf.maxHp) {
      ctx.fillStyle = '#222';
      ctx.fillRect(wolf.x - 20, wolf.y - 30, 40, 5);
      ctx.fillStyle = '#e5492e';
      ctx.fillRect(wolf.x - 20, wolf.y - 30, 40 * (wolf.hp / wolf.maxHp), 5);
    }
    if (wolf.alpha) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('MIREFANG ALPHA', wolf.x, wolf.y - 36);
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (blink) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak and hood.
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(-13, 14);
    ctx.quadraticCurveTo(-15, -6, 0, -10);
    ctx.quadraticCurveTo(15, -6, 13, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerHood;
    ctx.beginPath();
    ctx.arc(0, -12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(p.face * 3, -11, 6, 0, Math.PI * 2);
    ctx.fill();
    // Axe, raised while swinging.
    const swing = p.swing > 0 ? -1.2 + (0.22 - p.swing) * 8 : 0.5;
    ctx.save();
    ctx.translate(p.face * 12, 0);
    ctx.rotate(p.face * swing);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p.face * 14, -14);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.moveTo(p.face * 14, -18);
    ctx.lineTo(p.face * 24, -10);
    ctx.lineTo(p.face * 14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawNight(state) {
    const dark = darkness(state);
    if (dark <= 0.02) return;
    ctx.save();
    ctx.fillStyle = `rgba(8, 12, 34, ${dark * 0.82})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Pools of light: player, torch, fires, glowcaps (world -> screen coords).
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    const p = state.player;
    lights.push({ x: p.x - camera.x, y: p.y - camera.y, r: state.inv.torch > 0 ? 190 : 110, a: 0.55 });
    for (const s of state.structures) {
      if (s.kind === 'campfire' && s.lit) {
        lights.push({ x: s.x - camera.x, y: s.y - camera.y, r: state.rain > 0.3 ? 170 : 230, a: 0.7 });
      }
    }
    for (const node of state.nodes) {
      if (node.kind === 'glowcap' && node.hp > 0) lights.push({ x: node.x - camera.x, y: node.y - camera.y, r: 60, a: 0.3 });
    }
    for (const l of lights) {
      const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      g.addColorStop(0, `rgba(255, 190, 90, ${l.a})`);
      g.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRain(state) {
    if (state.rain <= 0.05) return;
    ctx.save();
    ctx.strokeStyle = `rgba(180, 200, 230, ${0.35 * state.rain})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 173 + state.time * 420) % (FIELD.width + 40)) - 20;
      const y = ((i * 97 + state.time * 640) % (FIELD.height + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
    ctx.restore();
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = PALETTE.barBack;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label + ' ' + value, x + 8, y + h / 2 + 0.5);
  }

  function drawHUD(state, screen, best) {
    const p = state.player;
    ctx.save();
    // Top-left panel: health + hunger.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(14, 12, 268, 74, 10);
    ctx.fill();
    bar(24, 22, 248, 20, p.hp / 100, PALETTE.barHp, 'HEALTH', Math.ceil(p.hp));
    bar(24, 52, 248, 20, p.hunger / 100, PALETTE.barHunger, 'HUNGER', Math.ceil(p.hunger));
    // Top-centre: day clock + weather.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 130, 12, 260, 56, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clockLabel(state), FIELD.width / 2, 30);
    const t = timeOfDay(state);
    ctx.fillStyle = '#3a3f2a';
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - 108, 52, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight(state) ? '#ffd76a' : '#ffcf5c';
    const sunA = t * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - 108 + Math.cos(sunA) * 9, 52 + Math.sin(sunA) * 9, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.rain > 0.3 ? 'Rain' : isNight(state) ? 'Night — wolves hunt · dawn in ' + secondsToDawn(state) + 's' : 'Gather before dark', FIELD.width / 2 + 12, 52);
    ctx.textAlign = 'left';
    // Top-right: score + day goal.
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(FIELD.width - 232, 12, 218, 74, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('SCORE ' + state.score, FIELD.width - 26, 32);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText('Best ' + best + '  ·  Day ' + state.day + ' / 5', FIELD.width - 26, 58);
    ctx.fillText('Wolves beaten ' + state.kills + '  ·  Built ' + state.built, FIELD.width - 26, 76);
    ctx.textAlign = 'left';
    // Bottom-centre: inventory slots.
    const slots = inventoryCounts(state);
    const slotW = 98;
    const totalW = slots.length * slotW + (slots.length - 1) * 8;
    let sx = (FIELD.width - totalW) / 2;
    const sy = FIELD.height - 66;
    for (const slot of slots) {
      ctx.fillStyle = PALETTE.hudPanel;
      ctx.beginPath();
      ctx.roundRect(sx, sy, slotW, 54, 8);
      ctx.fill();
      ctx.fillStyle = slot.color;
      ctx.beginPath();
      ctx.arc(sx + 20, sy + 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d241d';
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(slot.icon, sx + 20, sy + 19);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(slot.name, sx + 38, sy + 15);
      ctx.font = 'bold 17px ' + FONT;
      ctx.fillText('×' + slot.count, sx + 38, sy + 36);
      sx += slotW + 8;
    }
    // Bottom-left: controls.
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '13px ' + FONT;
    ctx.fillText('WASD move · E gather · SPACE / click attack · F eat berry · B build · T torch · P pause', 16, FIELD.height - 12);
    // Objective line.
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.day <= 5 ? 'GOAL: survive to the end of Day 5 — gather by day, keep a fire burning at night' : 'You survived the Vale — keep going as long as you can!', FIELD.width / 2, FIELD.height - 78);
    ctx.textAlign = 'left';
    // Message.
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(20,26,20,0.85)';
      const mw = ctx.measureText(state.message).width + 28;
      ctx.beginPath();
      ctx.roundRect((FIELD.width - mw) / 2, 84, mw, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 100);
      ctx.textAlign = 'left';
    }
    // Gather progress ring over the target node.
    if (state.gatherTarget && state.gatherProgress > 0) {
      const n = state.gatherTarget;
      ctx.save();
      ctx.translate(n.x - camera.x, n.y - camera.y);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -34, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(0, -34, 16, -Math.PI / 2, -Math.PI / 2 + state.gatherProgress * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    void screen;
    ctx.restore();
  }

  function drawBuildMenu(state, mouseWorld) {
    if (!state.buildOpen) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const pw = 560;
    const ph = 300;
    const px = (FIELD.width - pw) / 2;
    const py = (FIELD.height - ph) / 2;
    ctx.fillStyle = '#20261f';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('BUILD  —  click the vale to place', FIELD.width / 2, py + 34);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText('Wood burns in the fire or becomes walls — choose what the night needs most.', FIELD.width / 2, py + 58);
    let y = py + 92;
    for (let i = 0; i < RECIPE_ORDER.length; i += 1) {
      const key = RECIPE_ORDER[i];
      const r = RECIPES[key];
      const afford = state.inv.wood >= (r.cost.wood ?? 0) && state.inv.stone >= (r.cost.stone ?? 0);
      const sel = state.buildSelected === key;
      ctx.fillStyle = sel ? 'rgba(255,207,92,0.18)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(px + 18, y, pw - 36, 56, 8);
      ctx.fill();
      if (sel) {
        ctx.strokeStyle = '#ffcf5c';
        ctx.stroke();
      }
      ctx.fillStyle = afford ? PALETTE.hudText : '#8a7f68';
      ctx.font = 'bold 17px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText((i + 1) + '. ' + r.name + '  —  ' + costLabel(key), px + 34, y + 22);
      ctx.font = '13px ' + FONT;
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.fillText(r.desc, px + 34, y + 42);
      y += 66;
    }
    ctx.restore();
    // Ghost preview at the mouse.
    if (mouseWorld) {
      const ok = buildSpotOk(state, mouseWorld.x, mouseWorld.y);
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.translate(mouseWorld.x - camera.x, mouseWorld.y - camera.y);
      ctx.strokeStyle = ok ? '#7ef0c1' : '#ff5340';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = ok ? '#7ef0c1' : '#ff5340';
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(ok ? 'click to build' : 'too far / blocked', 0, -32);
      ctx.restore();
    }
  }

  function drawScreenOverlay(state, screen, best) {
    if (screen === SCREEN_PLAY) return;
    ctx.save();
    ctx.fillStyle = screen === SCREEN_TITLE ? 'rgba(8, 14, 20, 0.72)' : 'rgba(8, 14, 20, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = '#ffcf5c';
      ctx.font = 'bold 64px ' + FONT;
      ctx.fillText('EMBERFALL VALE', FIELD.width / 2, 150);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = '22px ' + FONT;
      ctx.fillText('A survival game — gather by day, keep the fire burning at night', FIELD.width / 2, 190);
      ctx.font = '17px ' + FONT;
      ctx.fillStyle = PALETTE.hudMuted;
      const lines = [
        'You are Wren, a forager alone in the vale. Survive 5 days.',
        'Chop trees, mine stone, pick berries and glowcaps — then build.',
        'A campfire keeps the gloomwolves out. Walls block them. Spikes bite them.',
        'Eat berries before hunger eats your health. Burn wood for light, or build with it — not both.',
        '',
        'WASD / arrows — move      E — gather      SPACE / click — swing axe',
        'F — eat a berry      B — build menu      T — craft a torch      P — pause',
      ];
      lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 240 + i * 28));
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText('Press SPACE or click to begin', FIELD.width / 2, 480);
      ctx.font = '15px ' + FONT;
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.fillText('Best score ' + best + '  ·  Survive to the end of Day 5 to win', FIELD.width / 2, 512);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = 'bold 48px ' + FONT;
      ctx.fillText('PAUSED', FIELD.width / 2, 300);
      ctx.font = '18px ' + FONT;
      ctx.fillText('Press P or SPACE to keep surviving', FIELD.width / 2, 340);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = '#ff6a55';
      ctx.font = 'bold 56px ' + FONT;
      ctx.fillText('THE VALE CLAIMS YOU', FIELD.width / 2, 260);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = '20px ' + FONT;
      ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} · Score ${state.score} · Best ${best}`, FIELD.width / 2, 310);
      ctx.fillText(`${state.gathered} gathers · ${state.kills} wolves beaten · ${state.built} structures built`, FIELD.width / 2, 344);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText('Press R or SPACE to try again', FIELD.width / 2, 400);
    } else if (screen === SCREEN_WIN) {
      ctx.fillStyle = '#7ef0c1';
      ctx.font = 'bold 56px ' + FONT;
      ctx.fillText('YOU SURVIVED THE VALE!', FIELD.width / 2, 260);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = '20px ' + FONT;
      ctx.fillText(`Five days, five nights — Score ${state.score} · Best ${best}`, FIELD.width / 2, 310);
      ctx.fillText('The vale is yours now. Keep playing as long as you like.', FIELD.width / 2, 344);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText('Press SPACE to keep playing, or R to start again', FIELD.width / 2, 400);
    }
    ctx.restore();
  }

  function draw(state, screen, best, mouseWorld) {
    updateCamera(state);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    drawGround(state);
    for (const node of state.nodes) if (node.hp > 0) drawNode(state, node);
    for (const s of state.structures) drawStructure(state, s);
    for (const wolf of state.wolves) drawWolf(state, wolf);
    drawPlayer(state);
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    drawNight(state);
    drawRain(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(state, screen, best);
    if (screen === SCREEN_PLAY) drawBuildMenu(state, mouseWorld);
    drawScreenOverlay(state, screen, best);
  }

  return { draw, toWorld, get camera() { return camera; } };
}
