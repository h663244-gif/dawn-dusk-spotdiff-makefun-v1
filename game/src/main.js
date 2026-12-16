// main.js — game state and screen flow for "Same Street at Dawn and Dusk".
// Left panel: the street at dawn. Right panel: the same street at dusk.
// Light changes for free; only planted prop changes count. Find them all
// before the clock runs out — dawn brightens and dusk deepens as it does.

import { LEVEL_COUNT, PANEL_W, PANEL_H, SCORE, levelPlan } from './config.js';
import { DISTRICTS } from './districts.js';
import { buildScene, cloneScene } from './world.js';
import { plantDifferences } from './mutations.js';
import { drawPanel, roundedRect } from './render.js';
import { audio } from './audio.js';
import { attachPointer, attachKeyboard } from './input.js';
import { shotPlan } from './shots.js';
import { makeRng, seedFor } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const LEFT = { x: 24, y: 138 };
const RIGHT = { x: 656, y: 138 };
const shot = shotPlan(location.search);

const state = {
  screen: 'playing', level: 1, attempt: 0, plan: null,
  dawn: null, dusk: null, differences: [],
  timeLeft: 0, totalTime: 1, score: 0, combo: 0, hintsLeft: 0,
  hintId: null, hintUntil: 0, wrongMarks: [], shakeUntil: 0,
  message: '', messageUntil: 0, stars: 0,
  cursor: { x: LEFT.x + 300, y: LEFT.y + 250, visible: false },
};
window.__game = state; // lets automated checks read the board

function startLevel(level, seed = state.attempt) {
  state.level = Math.max(1, Math.min(LEVEL_COUNT, level));
  state.plan = levelPlan(state.level);
  state.dawn = buildScene(state.plan.district, state.plan.layout);
  state.dusk = cloneScene(state.dawn);
  const rng = makeRng(seedFor(state.level, seed + 1, state.plan.district, state.plan.layout));
  state.differences = plantDifferences(state.dusk, state.plan.differences, state.plan.maxTier, rng);
  state.timeLeft = state.plan.seconds;
  state.totalTime = state.plan.seconds;
  state.hintsLeft = state.plan.hints;
  state.combo = 0;
  state.hintId = null;
  state.wrongMarks = [];
  state.screen = 'playing';
  state.message = `${DISTRICTS[state.plan.district].name} — ignore the light, spot what REALLY changed!`;
  state.messageUntil = performance.now() + 3600;
}

const foundCount = () => state.differences.filter((d) => d.found).length;
const leftCount = () => state.differences.length - foundCount();

function applyShotPose(plan) {
  startLevel(plan.level, plan.seed);
  const total = state.differences.length;
  const toFind = Math.min(plan.found, total);
  const spread = [...state.differences].sort((a, b) => (a.x + a.y * 0.6) - (b.x + b.y * 0.6));
  for (let i = 0; i < toFind; i++) {
    const diff = spread[Math.floor(i * total / Math.max(1, toFind))];
    diff.found = true; diff.foundAt = -10000;
  }
  state.timeLeft = plan.timeLeft;
  state.totalTime = Math.max(plan.timeLeft + 40, state.plan.seconds);
  state.score = plan.score;
  state.combo = plan.combo;
  state.hintsLeft = plan.hintsLeft;
  state.screen = plan.screen;
  state.stars = plan.stars || 0;
  state.message = '';
  if (plan.showHint) {
    const target = state.differences.find((d) => !d.found);
    if (target) { state.hintId = target.id; state.hintUntil = Infinity; }
  }
}

function winLevel() {
  const timeBonus = Math.round(state.timeLeft) * SCORE.timeBonusPerSecond;
  state.score += timeBonus;
  const frac = state.timeLeft / state.totalTime;
  state.stars = frac > 0.45 ? 3 : frac > 0.2 ? 2 : 1;
  state.screen = 'won';
  audio.win();
}

function tapPanel(localX, localY, panel) {
  const now = performance.now();
  const hit = state.differences.find((d) => !d.found &&
    Math.hypot(d.x - localX, d.y - localY) <= Math.max(36, d.r + 14));
  if (hit) {
    hit.found = true; hit.foundAt = now;
    state.combo += 1;
    const gained = SCORE.find + Math.min(state.combo - 1, 8) * SCORE.comboBonus;
    state.score += gained;
    if (state.hintId === hit.id) state.hintId = null;
    state.message = `Found: ${hit.label}  (+${gained})`;
    state.messageUntil = now + 2800;
    audio.found(state.combo);
    if (leftCount() === 0) winLevel();
    return;
  }
  if (state.differences.some((d) => d.found && Math.hypot(d.x - localX, d.y - localY) <= Math.max(36, d.r + 14))) return;
  state.combo = 0;
  state.timeLeft = Math.max(0, state.timeLeft - SCORE.wrongTimePenalty);
  state.wrongMarks.push({ x: panel.x + localX, y: panel.y + localY, until: now + 900 });
  state.shakeUntil = now + 320;
  state.message = `That is just the light changing!  −${SCORE.wrongTimePenalty}s`;
  state.messageUntil = now + 2200;
  audio.wrong();
  if (state.timeLeft <= 0) { state.screen = 'lost'; audio.lose(); }
}

function useHint() {
  if (state.screen !== 'playing' || state.hintsLeft <= 0) return;
  const target = state.differences.find((d) => !d.found);
  if (!target) return;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - SCORE.hintCost);
  state.hintId = target.id;
  state.hintUntil = performance.now() + 3000;
  audio.hint();
}

// ---- Buttons (canvas regions, rebuilt each frame) ----
let buttons = [];
function button(id, x, y, w, h, label, fill = '#2b2752') {
  buttons.push({ id, x, y, w, h });
  ctx.fillStyle = fill; roundedRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff7e8'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function handleTap(x, y) {
  audio.unlock();
  const pressed = buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (pressed) {
    const id = pressed.id;
    if (id === 'hint') useHint();
    else if (id === 'pause') state.screen = state.screen === 'paused' ? 'playing' : 'paused';
    else if (id === 'sound') audio.toggleMute();
    else if (id === 'levels') state.screen = 'levels';
    else if (id === 'restart') { state.attempt += 1; startLevel(state.level); }
    else if (id === 'next') { state.attempt = 0; startLevel(state.level + 1); }
    else if (id === 'close') state.screen = 'playing';
    else if (id.startsWith('level-')) { state.attempt = 0; startLevel(Number(id.slice(6))); }
    return;
  }
  if (state.screen !== 'playing') return;
  for (const panel of [LEFT, RIGHT]) {
    if (x >= panel.x && x <= panel.x + PANEL_W && y >= panel.y && y <= panel.y + PANEL_H) {
      tapPanel(x - panel.x, y - panel.y, panel);
      return;
    }
  }
}

attachPointer(canvas, handleTap);
attachKeyboard((key) => {
  audio.unlock();
  const step = 20;
  if (key.startsWith('Arrow')) {
    state.cursor.visible = true;
    if (key === 'ArrowLeft') state.cursor.x -= step;
    if (key === 'ArrowRight') state.cursor.x += step;
    if (key === 'ArrowUp') state.cursor.y -= step;
    if (key === 'ArrowDown') state.cursor.y += step;
    state.cursor.x = Math.max(LEFT.x, Math.min(RIGHT.x + PANEL_W, state.cursor.x));
    state.cursor.y = Math.max(LEFT.y, Math.min(LEFT.y + PANEL_H, state.cursor.y));
  } else if (key === 'Enter' || key === ' ') handleTap(state.cursor.x, state.cursor.y);
  else if (key === 'h' || key === 'H') useHint();
  else if (key === 'p' || key === 'P') state.screen = state.screen === 'paused' ? 'playing' : 'paused';
  else if (key === 'm' || key === 'M') audio.toggleMute();
  else if (key === 'r' || key === 'R') { state.attempt += 1; startLevel(state.level); }
  else if ((key === 'n' || key === 'N') && state.screen === 'won') { state.attempt = 0; startLevel(state.level + 1); }
  else if (key === 'Escape' && (state.screen === 'levels' || state.screen === 'paused')) state.screen = 'playing';
});

// ---- Drawing ----
function drawBanner() {
  const grad = ctx.createLinearGradient(0, 0, 1280, 0);
  grad.addColorStop(0, '#f59e0b'); grad.addColorStop(0.42, '#e85d75');
  grad.addColorStop(0.72, '#6d4a9e'); grad.addColorStop(1, '#23204d');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 88);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 37px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillText('SAME STREET AT DAWN AND DUSK', 640, 30);
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('Ignore the light — spot what REALLY changed!', 640, 64);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('576 scenes · 40 changes · 72 levels', 1262, 30);
  ctx.textAlign = 'left';
  ctx.fillText('DAWN → DUSK', 18, 30);
}

function chip(x, w, label, value, accent = '#ffd166') {
  ctx.fillStyle = '#241f47'; roundedRect(ctx, x, 96, w, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b9b3e0'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 16, 114);
  ctx.fillStyle = accent; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 16, 114);
}

function drawHud(now) {
  chip(24, 300, `LEVEL ${state.level}/${LEVEL_COUNT}`, DISTRICTS[state.plan.district].name, '#ffb7c5');
  // Timer chip with bar.
  ctx.fillStyle = '#241f47'; roundedRect(ctx, 336, 96, 300, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
  const frac = Math.max(0, state.timeLeft / state.totalTime);
  ctx.fillStyle = frac < 0.22 ? '#ef4444' : '#38bdf8';
  roundedRect(ctx, 352, 107, 190 * frac, 12, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; roundedRect(ctx, 352, 107, 190, 12, 6); ctx.stroke();
  ctx.fillStyle = frac < 0.22 ? '#fca5a5' : '#e0f2fe';
  ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.ceil(state.timeLeft)}s`, 620, 114);
  chip(648, 300, 'DIFFERENCES', `${foundCount()} found · ${leftCount()} left`, '#ffd166');
  chip(960, 296, state.combo > 1 ? `SCORE  COMBO x${state.combo}` : 'SCORE', String(state.score), '#a7f3d0');
  if (now < state.messageUntil && state.message) {
    ctx.font = '800 19px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = 'rgba(23,20,43,0.92)';
    roundedRect(ctx, 640 - w / 2, 146, w, 38, 19); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff7e8'; ctx.textAlign = 'center';
    ctx.fillText(state.message, 640, 166);
  }
}

function drawMarkers(now) {
  for (const panel of [LEFT, RIGHT]) {
    for (const diff of state.differences) {
      if (!diff.found) continue;
      const age = Math.min(1, (now - (diff.foundAt || 0)) / 350);
      const pop = 1 + Math.sin(age * Math.PI) * 0.35;
      const r = Math.max(30, diff.r + 8) * pop;
      const cx = panel.x + diff.x, cy = panel.y + diff.y;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.stroke();
      // Check badge.
      const bx = cx + r * 0.72, by = cy - r * 0.72;
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 2, by + 5); ctx.lineTo(bx + 7, by - 5); ctx.stroke();
    }
    if (state.hintId && now < state.hintUntil) {
      const diff = state.differences.find((d) => d.id === state.hintId && !d.found);
      if (diff) {
        const pulse = 1 + Math.sin(now / 160) * 0.18;
        const r = Math.max(34, diff.r + 12) * pulse;
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.arc(panel.x + diff.x, panel.y + diff.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  state.wrongMarks = state.wrongMarks.filter((m) => now < m.until);
  for (const mark of state.wrongMarks) {
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mark.x - 14, mark.y - 14); ctx.lineTo(mark.x + 14, mark.y + 14);
    ctx.moveTo(mark.x + 14, mark.y - 14); ctx.lineTo(mark.x - 14, mark.y + 14);
    ctx.stroke();
  }
  if (state.cursor.visible && state.screen === 'playing') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(state.cursor.x, state.cursor.y, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBottom() {
  ctx.fillStyle = '#b9b3e0'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Still hiding:', 24, 662);
  state.differences.forEach((diff, i) => {
    const cx = 140 + i * 40, cy = 662;
    ctx.fillStyle = diff.found ? '#f59e0b' : '#332d5e';
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = diff.found ? '#ffd166' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(diff.found ? '✓' : '?', cx, cy + 1);
  });
  ctx.fillStyle = '#8f88c4'; ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Click either street · Arrows + Enter · H hint · P pause · M mute · Wrong click −5s', 24, 700);
  button('hint', 648, 646, 128, 40, `HINT (${state.hintsLeft})`, state.hintsLeft > 0 ? '#0e7490' : '#3a3663');
  button('pause', 788, 646, 104, 40, state.screen === 'paused' ? 'RESUME' : 'PAUSE');
  button('sound', 904, 646, 104, 40, audio.muted ? 'UNMUTE' : 'SOUND');
  button('levels', 1020, 646, 104, 40, 'LEVELS');
  button('restart', 1136, 646, 120, 40, 'RESTART');
}

function drawOverlay(now) {
  if (state.screen === 'playing') return;
  ctx.fillStyle = 'rgba(15,12,34,0.26)'; ctx.fillRect(0, 88, 1280, 632);
  if (state.screen === 'levels') {
    ctx.fillStyle = '#241f47'; roundedRect(ctx, 290, 150, 700, 470, 24); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff7e8'; ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Choose a level — 72 streets of dawn & dusk', 640, 192);
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const col = i % 12, row = Math.floor(i / 12);
      const x = 330 + col * 53, y = 228 + row * 56;
      const district = DISTRICTS[i % 12];
      button(`level-${i + 1}`, x, y, 46, 46, String(i + 1),
        i + 1 === state.level ? '#b45309' : district.accent);
    }
    button('close', 560, 578, 160, 40, 'BACK', '#0e7490');
    return;
  }
  const won = state.screen === 'won';
  const lost = state.screen === 'lost';
  ctx.fillStyle = 'rgba(36,31,71,0.96)'; roundedRect(ctx, 390, 240, 500, 320, 26); ctx.fill();
  ctx.strokeStyle = won ? '#ffd166' : '#8f88c4'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff7e8'; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(won ? 'Street solved!' : lost ? 'Night fell…' : 'Paused', 640, 292);
  if (won) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < state.stars ? '#ffd166' : '#4a4478';
      ctx.font = '64px system-ui, sans-serif';
      ctx.fillText('★', 640 + (i - 1) * 84, 356);
    }
  }
  ctx.fillStyle = '#d9d4ff'; ctx.font = '700 21px system-ui, sans-serif';
  const line1 = won
    ? `All ${state.differences.length} real changes found · ${Math.ceil(state.timeLeft)}s to spare`
    : lost ? `${foundCount()} found · ${leftCount()} still hiding in the dusk`
      : 'The street waits for you.';
  ctx.fillText(line1, 640, won ? 414 : 356);
  ctx.font = '900 26px system-ui, sans-serif'; ctx.fillStyle = '#a7f3d0';
  ctx.fillText(`Score ${state.score}`, 640, won ? 452 : 398);
  if (won && state.level < LEVEL_COUNT) button('next', 470, 486, 160, 48, 'NEXT LEVEL', '#b45309');
  else if (won) button('levels', 470, 486, 160, 48, 'LEVELS', '#b45309');
  button('restart', won ? 650 : 470, 486, 160, 48, 'PLAY AGAIN', '#0e7490');
  if (!won) button('levels', 650, 486, 160, 48, 'LEVELS');
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.screen === 'playing' && !shot) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0; state.screen = 'lost'; audio.lose();
    }
  }
  buttons = [];
  ctx.fillStyle = '#17142b'; ctx.fillRect(0, 0, 1280, 720);
  drawBanner();
  drawHud(now);
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 5 : 0;
  const elapsedFrac = 1 - Math.max(0, state.timeLeft) / state.totalTime;
  drawPanel(ctx, LEFT.x + shake, LEFT.y, state.dawn, 'dawn', elapsedFrac);
  drawPanel(ctx, RIGHT.x - shake, RIGHT.y, state.dusk, 'dusk', elapsedFrac);
  drawMarkers(now);
  drawBottom();
  drawOverlay(now);
  requestAnimationFrame(frame);
}

if (shot) applyShotPose(shot);
else startLevel(1);
requestAnimationFrame(frame);
