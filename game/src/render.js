// render.js — paints one street at dawn or at dusk. The two paintings share
// every prop; only light changes for free (sky, sun/moon, lit windows, lamp
// glow, shadow direction). Real differences arrive as mutated props on the
// dusk scene. As the clock runs down, dawn brightens and dusk deepens.

import { PANEL_W, PANEL_H } from './config.js';

const TAU = Math.PI * 2;
export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}
const hash01 = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const visibleIn = (it, mode) => it.presence === 'both' || it.presence === `${mode}Only`;

export function drawPanel(ctx, ox, oy, scene, mode, elapsedFrac = 0) {
  const dusk = mode === 'dusk';
  const district = scene.district;
  ctx.save();
  ctx.translate(ox, oy);
  roundedRect(ctx, 0, 0, PANEL_W, PANEL_H, 18);
  ctx.clip();

  // Sky, sun/moon, stars, clouds, distant skyline.
  const sky = ctx.createLinearGradient(0, 0, 0, 380);
  const stops = dusk ? district.dusk : district.dawn;
  sky.addColorStop(0, stops[0]); sky.addColorStop(0.55, stops[1]); sky.addColorStop(1, stops[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  if (dusk) for (const star of scene.stars) circle(ctx, star.x, star.y, star.r, 'rgba(255,255,255,0.85)');
  if (dusk) {
    circle(ctx, 512, 58, 26, '#f5efdc'); circle(ctx, 500, 50, 22, stops[0]);
  } else {
    const glow = ctx.createRadialGradient(84, 96, 8, 84, 96, 110);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 240, 240);
    circle(ctx, 84, 96, 30, '#ffd166'); circle(ctx, 84, 96, 24, '#ffe29a');
  }
  ctx.fillStyle = dusk ? 'rgba(40,36,80,0.55)' : 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[210, 58, 1], [400, 42, 0.8], [540, 118, 0.7], [60, 168, 0.65]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 44 * s, 15 * s, 0, 0, TAU);
    ctx.ellipse(cx + 30 * s, cy + 4 * s, 34 * s, 12 * s, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = dusk ? 'rgba(24,22,54,0.65)' : 'rgba(150,130,160,0.35)';
  for (const block of scene.skyline) ctx.fillRect(block.x, 368 - block.h, block.w, block.h);

  // Buildings with roofs and windows (glass at dawn, lamplit at dusk).
  scene.buildings.forEach((b, bi) => {
    ctx.fillStyle = b.wall; ctx.fillRect(b.x, b.top, b.w, 368 - b.top);
    if (bi === 3 && scene.items.get('wallPaint').shift) {
      ctx.fillStyle = 'rgba(124,58,237,0.38)'; ctx.fillRect(b.x, b.top, b.w, 368 - b.top);
    }
    ctx.fillStyle = b.roof;
    if (b.roofStyle === 'gable') {
      ctx.beginPath(); ctx.moveTo(b.x - 4, b.top); ctx.lineTo(b.x + b.w / 2, b.top - 30);
      ctx.lineTo(b.x + b.w + 4, b.top); ctx.closePath(); ctx.fill();
    } else if (b.roofStyle === 'mansard') {
      ctx.beginPath(); ctx.moveTo(b.x - 3, b.top); ctx.lineTo(b.x + 14, b.top - 24);
      ctx.lineTo(b.x + b.w - 14, b.top - 24); ctx.lineTo(b.x + b.w + 3, b.top); ctx.closePath(); ctx.fill();
    } else ctx.fillRect(b.x - 3, b.top - 10, b.w + 6, 12);
    const rows = Math.max(2, Math.floor((300 - b.top) / 52));
    for (let row = 0; row < rows; row++) for (let col = 0; col < b.cols; col++) {
      const wx = b.x + 14 + col * ((b.w - 28) / b.cols);
      const wy = b.top + 18 + row * 52;
      const lit = hash01(b.litSeed + row * 17 + col * 31) < 0.58;
      ctx.fillStyle = dusk ? (lit ? '#ffd98a' : '#2c3350') : '#cfe9f5';
      roundedRect(ctx, wx, wy, 22, 30, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(60,45,40,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      line(ctx, wx + 11, wy, wx + 11, wy + 30, 'rgba(60,45,40,0.35)', 1.5);
      if (!dusk) line(ctx, wx + 4, wy + 24, wx + 16, wy + 6, 'rgba(255,255,255,0.65)', 3);
    }
    // Ground floor band + shop glass.
    ctx.fillStyle = 'rgba(70,50,45,0.16)'; ctx.fillRect(b.x, 306, b.w, 62);
    if (bi === 0 || bi === 4) {
      ctx.fillStyle = dusk ? '#ffdf9e' : '#bfe0ee';
      roundedRect(ctx, b.x + 10, 338, b.w - 20, 28, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(60,45,40,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    }
  });

  drawTower(ctx, scene, dusk);

  // Sidewalk and street; shadows flip with the sun.
  ctx.fillStyle = dusk ? '#5a5470' : '#cbb9a0'; ctx.fillRect(0, 368, PANEL_W, 88);
  ctx.fillStyle = dusk ? '#3d3a52' : '#8d8578'; ctx.fillRect(0, 456, PANEL_W, 44);
  ctx.strokeStyle = dusk ? 'rgba(255,255,255,0.10)' : 'rgba(90,70,50,0.18)'; ctx.lineWidth = 2;
  for (let x = 0; x <= PANEL_W; x += 60) line(ctx, x, 368, x - 14, 456, ctx.strokeStyle, 2);
  line(ctx, 0, 456, PANEL_W, 456, dusk ? '#ffd98a' : '#fff3d6', 3);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let x = 24; x < PANEL_W; x += 84) ctx.fillRect(x, 476, 38, 5);
  const shadowDir = dusk ? -1 : 1;
  ctx.fillStyle = dusk ? 'rgba(10,10,30,0.30)' : 'rgba(120,70,40,0.22)';
  for (const it of scene.items.values()) {
    if (it.y > 350 && visibleIn(it, mode)) {
      ctx.beginPath(); ctx.ellipse(it.x + shadowDir * 16, 452, it.r * 0.9, 6, 0, 0, TAU); ctx.fill();
    }
  }

  // Props in painter's order.
  const order = ['bunting', 'birds', 'kite', 'balloons', 'chimney', 'antenna', 'lamp', 'tree',
    'poster', 'curtain', 'windowShape', 'sign', 'awning', 'display', 'door', 'stall', 'streetSign',
    'puddle', 'manhole', 'crates', 'pot', 'bench', 'umbrella', 'bike', 'mailbox', 'hydrant', 'cat', 'dog'];
  const sorted = [...scene.items.values()].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  for (const it of sorted) if (visibleIn(it, mode)) drawItem(ctx, it, scene, dusk);

  // Light wash + time pressure: dawn brightens, dusk deepens.
  ctx.fillStyle = dusk
    ? `rgba(24,20,70,${0.10 + elapsedFrac * 0.16})`
    : `rgba(255,190,100,${0.05 + elapsedFrac * 0.05})`;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Panel label pill.
  ctx.fillStyle = dusk ? 'rgba(30,27,75,0.88)' : 'rgba(255,244,214,0.92)';
  roundedRect(ctx, 14, 14, 118, 34, 17); ctx.fill();
  ctx.fillStyle = dusk ? '#ffe9a8' : '#9a3412';
  ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(dusk ? 'DUSK' : 'DAWN', 73, 32);
  circle(ctx, 34, 31, 8, dusk ? '#f5efdc' : '#ffb703');

  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  roundedRect(ctx, ox, oy, PANEL_W, PANEL_H, 18); ctx.stroke();
}

function drawTower(ctx, scene, dusk) {
  const clock = scene.items.get('clock');
  const flag = scene.items.get('flag');
  ctx.fillStyle = dusk ? '#8a7f9e' : '#e8dcc4'; ctx.fillRect(272, 128, 56, 240);
  ctx.fillStyle = dusk ? '#6e6288' : '#cbb894'; ctx.fillRect(264, 118, 72, 14);
  ctx.fillStyle = '#5e4a6e';
  ctx.beginPath(); ctx.moveTo(264, 120); ctx.lineTo(300, 58); ctx.lineTo(336, 120); ctx.closePath(); ctx.fill();
  line(ctx, 300, 58, 300, 22, '#3a3348', 3);
  if (flag.presence === 'both') {
    ctx.fillStyle = flag.color;
    ctx.beginPath(); ctx.moveTo(300, 22); ctx.lineTo(332, 30); ctx.lineTo(300, 40); ctx.closePath(); ctx.fill();
  }
  // Clock face with hands.
  circle(ctx, clock.x, clock.y, 27, dusk ? '#ffe9a8' : '#fffaf0');
  ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(clock.x, clock.y, 27, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(ctx, clock.x + Math.sin(a) * 21, clock.y - Math.cos(a) * 21,
      clock.x + Math.sin(a) * 25, clock.y - Math.cos(a) * 25, '#4a3a30', 2);
  }
  const hourA = ((clock.hour % 12) + clock.minute / 60) / 12 * TAU;
  const minA = clock.minute / 60 * TAU;
  line(ctx, clock.x, clock.y, clock.x + Math.sin(hourA) * 14, clock.y - Math.cos(hourA) * 14, '#2b2118', 4);
  line(ctx, clock.x, clock.y, clock.x + Math.sin(minA) * 20, clock.y - Math.cos(minA) * 20, '#2b2118', 3);
  circle(ctx, clock.x, clock.y, 3.5, '#b5523c');
  // Arched tower window + door.
  ctx.fillStyle = dusk ? '#ffd98a' : '#cfe9f5';
  roundedRect(ctx, 288, 176, 24, 40, 12); ctx.fill();
  ctx.fillStyle = '#6e4630'; roundedRect(ctx, 286, 316, 28, 52, 12); ctx.fill();
}

function drawItem(ctx, it, scene, dusk) {
  const { x, y } = it;
  switch (it.type) {
    case 'bunting': {
      for (const [x2, sag] of [[300, 168], [592, 150]]) {
        const x1 = x2 === 300 ? 8 : 300; const y1 = x2 === 300 ? 138 : 128;
        ctx.beginPath(); ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, sag + 34, x2, x2 === 300 ? 128 : 138);
        ctx.strokeStyle = 'rgba(50,40,40,0.6)'; ctx.lineWidth = 2; ctx.stroke();
        for (let i = 1; i < 9; i++) {
          const t = i / 9;
          const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
          const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (sag + 34) + t * t * (x2 === 300 ? 128 : 138);
          ctx.fillStyle = i % 2 ? it.color : it.color2;
          ctx.beginPath(); ctx.moveTo(px - 9, py); ctx.lineTo(px + 9, py); ctx.lineTo(px, py + 20);
          ctx.closePath(); ctx.fill();
        }
      }
      break;
    }
    case 'birds': {
      ctx.strokeStyle = dusk ? '#1c1a38' : '#4a4a5e'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let i = 0; i < it.count; i++) {
        const bx = x + (i % 3) * 26 - 26, by = y + Math.floor(i / 3) * 18 + (i % 2) * 7;
        ctx.beginPath(); ctx.arc(bx - 8, by, 8, Math.PI * 1.15, Math.PI * 1.95); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx + 8, by, 8, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
      }
      break;
    }
    case 'kite': {
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 20, y); ctx.lineTo(x, y + 30); ctx.lineTo(x - 20, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e8';
      ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 20, y); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,50,50,0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x - 18, y + 62, x - 34, y + 96); ctx.stroke();
      break;
    }
    case 'balloons': {
      const cols = [it.color, '#f59e0b', '#06b6d4', '#ec4899', '#84cc16'];
      for (let i = 0; i < it.count; i++) {
        const bx = x + (i - (it.count - 1) / 2) * 24, by = y - (i % 2) * 22;
        line(ctx, bx, by + 20, x, y + 92, 'rgba(60,50,50,0.55)', 1.5);
        ctx.beginPath(); ctx.ellipse(bx, by, 16, 20, 0, 0, TAU);
        ctx.fillStyle = cols[i % cols.length]; ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx - 5, by - 7, 5, 8, -0.5, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
      }
      break;
    }
    case 'chimney': {
      ctx.fillStyle = '#9a5a48'; ctx.fillRect(x - 10, y - 6, 20, 26);
      ctx.fillStyle = '#7a4438'; ctx.fillRect(x - 13, y - 12, 26, 8);
      if (it.smoke) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.ellipse(x + 6 + i * 11, y - 26 - i * 15, 10 + i * 4, 8 + i * 3, 0, 0, TAU);
        ctx.fillStyle = dusk ? 'rgba(200,195,220,0.5)' : 'rgba(255,255,255,0.75)'; ctx.fill();
      }
      break;
    }
    case 'antenna': {
      line(ctx, x, y + 16, x, y - 34, '#2f3548', 3);
      for (let i = 0; i < 3; i++) line(ctx, x - 16 + i * 4, y - 30 + i * 10, x + 16 - i * 4, y - 30 + i * 10, '#2f3548', 2.5);
      circle(ctx, x, y - 38, 4, '#ef4444');
      break;
    }
    case 'poster': {
      ctx.fillStyle = '#fffaf0'; roundedRect(ctx, x - 19, y - 26, 38, 52, 3); ctx.fill();
      ctx.strokeStyle = '#8a7a68'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      if (it.art === 'sun') { circle(ctx, x, y - 6, 11, '#f59e0b'); }
      else if (it.art === 'moon') { circle(ctx, x, y - 6, 11, '#f5c542'); circle(ctx, x + 6, y - 10, 9, '#fffaf0'); }
      else if (it.art === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14;
          const px = x + Math.cos(a) * r, py = y - 6 + Math.sin(a) * r;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      } else if (it.art === 'heart') {
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.moveTo(x, y + 8);
        ctx.bezierCurveTo(x - 18, y - 6, x - 8, y - 20, x, y - 10);
        ctx.bezierCurveTo(x + 8, y - 20, x + 18, y - 6, x, y + 8); ctx.fill();
      } else {
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU;
          circle(ctx, x + Math.cos(a) * 9, y - 6 + Math.sin(a) * 9, 6, '#ec4899');
        }
        circle(ctx, x, y - 6, 5, '#f59e0b');
      }
      ctx.fillStyle = '#5a4a3a';
      ctx.fillRect(x - 12, y + 12, 24, 4); ctx.fillRect(x - 9, y + 19, 18, 4);
      break;
    }
    case 'curtain': {
      ctx.fillStyle = dusk ? '#ffd98a' : '#cfe9f5'; roundedRect(ctx, x - 17, y - 22, 34, 44, 4); ctx.fill();
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.moveTo(x - 17, y - 22); ctx.lineTo(x - 2, y - 22);
      ctx.quadraticCurveTo(x - 12, y, x - 4, y + 22); ctx.lineTo(x - 17, y + 22); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 17, y - 22); ctx.lineTo(x + 2, y - 22);
      ctx.quadraticCurveTo(x + 12, y, x + 4, y + 22); ctx.lineTo(x + 17, y + 22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,45,40,0.5)'; ctx.lineWidth = 2;
      roundedRect(ctx, x - 17, y - 22, 34, 44, 4); ctx.stroke();
      break;
    }
    case 'windowShape': {
      ctx.fillStyle = dusk ? '#ffd98a' : '#cfe9f5';
      if (it.shape === 'arch') { roundedRect(ctx, x - 15, y - 24, 30, 48, 15); }
      else { roundedRect(ctx, x - 15, y - 20, 30, 40, 3); }
      ctx.fill(); ctx.strokeStyle = '#6e4a34'; ctx.lineWidth = 3; ctx.stroke();
      line(ctx, x, y - 18, x, y + 20, 'rgba(110,74,52,0.7)', 2);
      break;
    }
    case 'sign': {
      ctx.fillStyle = it.color; roundedRect(ctx, x - it.w / 2, y - 15, it.w, 30, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = `800 ${it.text.length > 6 ? 14 : 17}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(it.text, x, y + 1);
      break;
    }
    case 'awning': {
      const w = it.w;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(x - w / 2, y - 12); ctx.lineTo(x + w / 2, y - 12);
      ctx.lineTo(x + w / 2 + 6, y + 10); ctx.lineTo(x - w / 2 - 6, y + 10); ctx.closePath(); ctx.clip();
      if (it.pattern === 'dots') {
        ctx.fillStyle = it.color; ctx.fillRect(x - w / 2 - 8, y - 14, w + 16, 28);
        ctx.fillStyle = it.color2;
        for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++)
          circle(ctx, x - w / 2 + 12 + i * 17 + k * 8, y - 5 + k * 11, 4.5, it.color2);
      } else {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? it.color2 : it.color;
          ctx.fillRect(x - w / 2 - 8 + i * ((w + 16) / 8), y - 14, (w + 16) / 8, 28);
        }
      }
      ctx.restore();
      ctx.fillStyle = it.color;
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + 8 + i * (w - 16) / 6, y + 10, 8, 0, Math.PI); ctx.fill(); }
      break;
    }
    case 'display': {
      const cols = { cakes: ['#ec4899', '#f59e0b', '#a855f7'], books: ['#2563eb', '#dc2626', '#059669'],
        vases: ['#0891b2', '#7c3aed', '#db2777'], hats: ['#f59e0b', '#dc2626', '#2563eb'] }[it.kind];
      cols.forEach((c, i) => {
        const px = x - 26 + i * 26;
        if (it.kind === 'books') { ctx.fillStyle = c; ctx.fillRect(px - 7, y - 12, 14, 24); }
        else if (it.kind === 'vases') {
          ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px - 5, y - 14); ctx.lineTo(px + 5, y - 14);
          ctx.lineTo(px + 8, y + 12); ctx.lineTo(px - 8, y + 12); ctx.closePath(); ctx.fill();
        } else if (it.kind === 'hats') {
          ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(px, y + 6, 13, 4, 0, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px, y, 8, 8, 0, Math.PI, TAU); ctx.fill();
        } else { ctx.fillStyle = c; roundedRect(ctx, px - 10, y - 4, 20, 14, 3); ctx.fill(); circle(ctx, px, y - 8, 4, '#fff'); }
      });
      break;
    }
    case 'door': {
      ctx.fillStyle = it.color; roundedRect(ctx, x - 17, y - 30, 34, 60, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = dusk ? '#ffd98a' : '#cfe9f5'; roundedRect(ctx, x - 9, y - 22, 18, 20, 8); ctx.fill();
      circle(ctx, x + 10, y + 4, 3.5, '#f5c542');
      break;
    }
    case 'lamp': {
      line(ctx, x, 448, x, y + 6, '#2f3548', 5);
      if (dusk) {
        const glow = ctx.createRadialGradient(x, y, 4, x, y, 62);
        glow.addColorStop(0, 'rgba(255,217,138,0.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = glow; ctx.fillRect(x - 64, y - 64, 128, 128);
      }
      ctx.fillStyle = it.shade;
      ctx.beginPath(); ctx.moveTo(x - 17, y + 4); ctx.lineTo(x + 17, y + 4); ctx.lineTo(x + 8, y - 16);
      ctx.lineTo(x - 8, y - 16); ctx.closePath(); ctx.fill();
      circle(ctx, x, y + 6, 8, dusk ? '#ffe9a8' : '#e8e4d8');
      break;
    }
    case 'tree': {
      ctx.fillStyle = '#6e4630'; ctx.fillRect(x - 6, y + 34, 12, 78);
      const leaf = scene.district.tree;
      circle(ctx, x, y - 18, 42, leaf); circle(ctx, x - 34, y + 8, 30, leaf); circle(ctx, x + 34, y + 8, 30, leaf);
      circle(ctx, x - 12, y - 34, 24, 'rgba(255,255,255,0.14)');
      for (let i = 0; i < it.fruitCount; i++) {
        const a = hash01(i * 7 + x) * TAU, r = 14 + hash01(i * 13 + y) * 34;
        circle(ctx, x + Math.cos(a) * r, y - 8 + Math.sin(a) * r * 0.8, 5, it.fruit);
      }
      break;
    }
    case 'stall': {
      ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 44, y + 18, 88, 40);
      ctx.fillStyle = '#96683e'; ctx.fillRect(x - 48, y + 10, 96, 12);
      line(ctx, x - 44, y + 58, x - 44, y - 34, '#5e4028', 5);
      line(ctx, x + 44, y + 58, x + 44, y - 34, '#5e4028', 5);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(x - 56, y - 30); ctx.lineTo(x, y - 58); ctx.lineTo(x + 56, y - 30);
      ctx.closePath(); ctx.clip();
      if (it.pattern === 'checks') {
        for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
          ctx.fillStyle = (i + k) % 2 ? '#fff7e8' : it.canopy;
          ctx.fillRect(x - 56 + i * 19, y - 58 + k * 12, 19, 12);
        }
      } else {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#fff7e8' : it.canopy;
          ctx.fillRect(x - 56 + i * 19, y - 58, 19, 30);
        }
      }
      ctx.restore();
      for (let i = 0; i < 8; i++) {
        circle(ctx, x - 34 + (i % 4) * 22, y + 2 - Math.floor(i / 4) * 12, 9, it.goods);
        circle(ctx, x - 37 + (i % 4) * 22, y - 2 - Math.floor(i / 4) * 12, 3, 'rgba(255,255,255,0.5)');
      }
      break;
    }
    case 'streetSign': {
      line(ctx, x, y + 56, x, y - 26, '#4a4a55', 5);
      ctx.fillStyle = '#0f766e';
      const dir = it.arrow;
      ctx.beginPath();
      ctx.moveTo(x - 26 * dir, y - 26); ctx.lineTo(x + 14 * dir, y - 26); ctx.lineTo(x + 30 * dir, y - 15);
      ctx.lineTo(x + 14 * dir, y - 4); ctx.lineTo(x - 26 * dir, y - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PIER', x - 4 * dir, y - 15);
      break;
    }
    case 'puddle': {
      ctx.beginPath(); ctx.ellipse(x, y, 40, 9, 0, 0, TAU);
      ctx.fillStyle = dusk ? 'rgba(140,150,220,0.55)' : 'rgba(150,205,235,0.7)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 12, y - 2, 16, 3.5, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
      break;
    }
    case 'manhole': {
      ctx.beginPath(); ctx.ellipse(x, y, 30, 10, 0, 0, TAU);
      ctx.fillStyle = '#4c4c58'; ctx.fill();
      ctx.strokeStyle = '#2e2e38'; ctx.lineWidth = 2;
      for (let i = 1; i <= it.rings; i++) {
        ctx.beginPath(); ctx.ellipse(x, y, 30 - i * 6, 10 - i * 2, 0, 0, TAU); ctx.stroke();
      }
      break;
    }
    case 'crates': {
      for (let i = 0; i < it.count; i++) {
        const cx = x + (i % 2) * 30 - 15, cy = y - Math.floor(i / 2) * 28;
        ctx.fillStyle = '#b07a45'; ctx.fillRect(cx - 15, cy - 14, 30, 28);
        ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 15, cy - 14, 30, 28);
        line(ctx, cx - 15, cy - 14, cx + 15, cy + 14, '#7a5230', 2);
        line(ctx, cx + 15, cy - 14, cx - 15, cy + 14, '#7a5230', 2);
      }
      break;
    }
    case 'pot': {
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(x - 15, y - 2); ctx.lineTo(x + 15, y - 2); ctx.lineTo(x + 11, y + 20);
      ctx.lineTo(x - 11, y + 20); ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 17, y - 8, 34, 8);
      circle(ctx, x, y - 18, 13, '#3e8e5a'); circle(ctx, x - 12, y - 12, 9, '#3e8e5a'); circle(ctx, x + 12, y - 12, 9, '#3e8e5a');
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU;
        circle(ctx, x + Math.cos(a) * 11, y - 16 + Math.sin(a) * 8, 4.5, it.flower);
      }
      break;
    }
    case 'bench': {
      for (let i = 0; i < it.slats; i++) {
        ctx.fillStyle = it.color; roundedRect(ctx, x - 36, y - 26 + i * 11, 72, 8, 3); ctx.fill();
      }
      ctx.fillStyle = '#96683e'; roundedRect(ctx, x - 38, y + 8, 76, 9, 3); ctx.fill();
      line(ctx, x - 30, y + 17, x - 30, y + 28, '#3a3a44', 5);
      line(ctx, x + 30, y + 17, x + 30, y + 28, '#3a3a44', 5);
      break;
    }
    case 'umbrella': {
      line(ctx, x, y + 52, x, y - 6, '#5e4a3a', 4);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#fff7e8' : it.color;
        ctx.beginPath(); ctx.moveTo(x, y - 34);
        ctx.arc(x, y - 6, 46, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#e8dcc4'; ctx.beginPath(); ctx.ellipse(x, y + 34, 26, 7, 0, 0, TAU); ctx.fill();
      line(ctx, x, y + 34, x, y + 52, '#5e4a3a', 4);
      break;
    }
    case 'bike': {
      ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 4;
      for (const wx of [x - 30, x + 30]) { ctx.beginPath(); ctx.arc(wx, y + 16, 17, 0, TAU); ctx.stroke(); }
      ctx.strokeStyle = it.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 16); ctx.lineTo(x - 8, y - 12); ctx.lineTo(x + 22, y - 12); ctx.lineTo(x + 30, y + 16);
      ctx.moveTo(x - 8, y - 12); ctx.lineTo(x + 2, y + 16); ctx.lineTo(x + 22, y - 12);
      ctx.stroke();
      line(ctx, x - 16, y - 16, x - 2, y - 16, '#2b2b33', 5);
      line(ctx, x + 22, y - 12, x + 28, y - 24, '#2b2b33', 4);
      line(ctx, x + 20, y - 26, x + 34, y - 22, '#2b2b33', 4);
      if (it.basket) {
        ctx.fillStyle = '#c49a5e';
        ctx.beginPath(); ctx.moveTo(x + 30, y - 18); ctx.lineTo(x + 50, y - 18); ctx.lineTo(x + 46, y - 2);
        ctx.lineTo(x + 33, y - 2); ctx.closePath(); ctx.fill();
        circle(ctx, x + 40, y - 20, 6, '#ec4899');
      }
      break;
    }
    case 'mailbox': {
      line(ctx, x, y + 32, x, y + 8, '#4a4a55', 6);
      ctx.fillStyle = it.color; roundedRect(ctx, x - 20, y - 18, 40, 28, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 12, y - 8, 24, 5);
      if (it.flagUp) { line(ctx, x + 20, y - 6, x + 20, y - 30, '#8a2a2a', 4); ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + 20, y - 32, 14, 9); }
      else { ctx.fillStyle = '#f59e0b'; ctx.fillRect(x + 18, y - 10, 14, 8); }
      break;
    }
    case 'hydrant': {
      ctx.fillStyle = it.color; roundedRect(ctx, x - 10, y - 16, 20, 34, 7); ctx.fill();
      circle(ctx, x, y - 18, 9, it.color);
      circle(ctx, x - 13, y - 4, 6, it.color); circle(ctx, x + 13, y - 4, 6, it.color);
      ctx.fillStyle = '#f5c542'; ctx.fillRect(x - 11, y - 2, 22, 5);
      break;
    }
    case 'cat': {
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.ellipse(x, y + 6, 17, 12, 0, 0, TAU); ctx.fill();
      circle(ctx, x + 14, y - 6, 10, it.color);
      ctx.beginPath(); ctx.moveTo(x + 7, y - 13); ctx.lineTo(x + 9, y - 22); ctx.lineTo(x + 14, y - 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 16, y - 14); ctx.lineTo(x + 21, y - 22); ctx.lineTo(x + 23, y - 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = it.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 16, y + 8); ctx.quadraticCurveTo(x - 30, y - 2, x - 26, y - 16); ctx.stroke();
      circle(ctx, x + 17, y - 7, 1.8, '#222'); circle(ctx, x + 22, y - 7, 1.8, '#222');
      break;
    }
    case 'dog': {
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.ellipse(x, y + 2, 21, 12, 0, 0, TAU); ctx.fill();
      circle(ctx, x + 22, y - 8, 11, it.color);
      ctx.beginPath(); ctx.ellipse(x + 16, y - 12, 5, 10, 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(x + 16, y - 12, 5, 10, 0.4, 0, TAU); ctx.fill();
      for (const lx of [-14, -6, 10, 17]) ctx.fillRect(x + lx, y + 10, 6, 13);
      ctx.strokeStyle = it.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 20, y - 2); ctx.quadraticCurveTo(x - 32, y - 10, x - 30, y - 20); ctx.stroke();
      circle(ctx, x + 26, y - 10, 2, '#222');
      ctx.fillStyle = '#e11d48'; ctx.fillRect(x + 13, y - 2, 14, 5);
      break;
    }
    default: break;
  }
}
