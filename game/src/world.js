// world.js — builds one street scene from (district, layout). The same scene
// object is painted twice: once at dawn, once at dusk. Every prop a mutation
// can touch exists in every scene, so all 40 change kinds are always in play;
// the seed only moves, recolours and reshapes them.

import { DISTRICTS } from './districts.js';
import { makeRng, pick, randInt, jitter, seedFor } from './random.js';

const SIGN_PAIRS = [['CAFÉ', 'TEA'], ['BAKERY', 'PIES'], ['BOOKS', 'MAPS'], ['FLORIST', 'HERBS'],
  ['RAMEN', 'SUSHI'], ['ARCADE', 'GAMES'], ['HONEY', 'JAM'], ['LAMPS', 'RUGS']];
export const SIGN_WORDS = SIGN_PAIRS;

function item(id, type, x, y, r, extra = {}) {
  return { id, type, x, y, r, presence: 'both', flip: false, ...extra };
}

/**
 * One of the 576 scenes. Deterministic in (districtIndex, layoutIndex).
 * Returns { district, buildings, items: Map<id,item>, skyline, stars }.
 */
export function buildScene(districtIndex, layoutIndex) {
  const district = DISTRICTS[districtIndex];
  const rng = makeRng(seedFor(districtIndex + 1, layoutIndex + 1, 0xDA11));
  const j = (amount) => jitter(rng, amount);

  // Five frontages; the middle one sits behind the clock tower.
  const slots = [
    { x: 6, w: 104 }, { x: 114, w: 104 }, { x: 222, w: 156 },
    { x: 382, w: 104 }, { x: 490, w: 104 },
  ];
  const buildings = slots.map((slot, i) => ({
    x: slot.x, w: slot.w,
    top: (i === 2 ? 205 : 128) + randInt(rng, -16, 22),
    wall: district.walls[(i + randInt(rng, 0, 2)) % district.walls.length],
    roof: pick(rng, district.roofs),
    roofStyle: pick(rng, ['gable', 'flat', 'mansard']),
    litSeed: randInt(rng, 1, 9999),
    cols: i === 2 ? 4 : 3,
  }));

  const shopA = pick(rng, district.shops);
  let shopB = pick(rng, district.shops);
  if (shopB === shopA) shopB = district.shops[(district.shops.indexOf(shopA) + 1) % district.shops.length];

  const items = new Map();
  const add = (it) => items.set(it.id, it);

  // Shopfronts (buildings 0 and 4) and their signs / awnings / display.
  add(item('signA', 'sign', 58, 292, 34, { text: shopA, color: district.accent, w: 96 }));
  add(item('signB', 'sign', 542, 292, 34, { text: shopB, color: pick(rng, ['#b5523c', '#2e6e8e', '#7c3aed', '#0f766e']), w: 96 }));
  add(item('awningA', 'awning', 58, 326, 32, { color: district.accent, color2: '#fff7e8', pattern: 'stripes', w: 100 }));
  add(item('awningB', 'awning', 542, 326, 32, { color: pick(rng, ['#e11d48', '#2563eb', '#059669', '#d97706']), color2: '#fff7e8', pattern: 'stripes', w: 100 }));
  add(item('display', 'display', 542, 352, 26, { kind: pick(rng, ['cakes', 'books', 'vases', 'hats']) }));
  add(item('doorA', 'door', 166, 338, 26, { color: pick(rng, ['#8c4a2e', '#2e5e6e', '#6e3a5e', '#3a6e4a']) }));
  add(item('doorB', 'door', 434, 338, 26, { color: pick(rng, ['#a33e2e', '#2e4a7a', '#7a5a1e', '#4a3a6e']) }));
  add(item('poster', 'poster', 196, 268, 24, { art: pick(rng, ['sun', 'moon', 'star', 'heart', 'flower']) }));
  add(item('curtain', 'curtain', 434, 196, 24, { color: pick(rng, ['#f2b8c6', '#a8d8ea', '#f9e08a', '#b8e0b8']) }));
  add(item('windowShape', 'windowShape', 166, 196, 24, { shape: 'square' }));
  add(item('wallPaint', 'wallPaint', 434, 262, 30, { building: 3, shift: 0 }));

  // Clock tower, flag, bunting, chimney, antenna.
  add(item('clock', 'clock', 300, 96, 30, { hour: randInt(rng, 5, 8), minute: pick(rng, [0, 10, 20, 30, 40, 50]) }));
  add(item('flag', 'flag', 300, 34, 22, { color: district.accent }));
  add(item('bunting', 'bunting', 150, 148, 30, { color: district.accent, color2: '#f59e0b' }));
  add(item('chimney', 'chimney', 140 + j(8), buildings[1].top - 8, 24, { smoke: true }));
  add(item('antenna', 'antenna', 462, buildings[3].top - 6, 22, { presence: 'hidden' }));

  // Sky life.
  add(item('birds', 'birds', 118 + j(14), 66 + j(10), 28, { count: randInt(rng, 3, 5) }));
  add(item('kite', 'kite', 478 + j(12), 84 + j(10), 26, { color: pick(rng, ['#e11d48', '#f59e0b', '#2563eb']), presence: 'hidden' }));
  add(item('balloons', 'balloons', 556, 196, 30, { count: 3, color: pick(rng, ['#e11d48', '#7c3aed', '#0891b2']) }));

  // Street furniture and greenery.
  add(item('lampA', 'lamp', 66, 252, 26, { shade: '#2f3a4a' }));
  add(item('lampB', 'lamp', 534, 252, 26, { shade: '#2f3a4a' }));
  add(item('treeA', 'tree', 152 + j(6), 282, 40, { fruit: pick(rng, ['#e11d48', '#f59e0b', '#ec4899']), fruitCount: 9 }));
  add(item('treeB', 'tree', 448 + j(6), 282, 40, { fruit: pick(rng, ['#f97316', '#dc2626', '#a855f7']), fruitCount: 9 }));
  add(item('stall', 'stall', 222, 372, 42, { canopy: pick(rng, ['#dc2626', '#0891b2', '#65a30d']), pattern: 'stripes', goods: pick(rng, ['#f97316', '#a855f7', '#16a34a']) }));
  add(item('bench', 'bench', 362, 428, 34, { color: '#8c5a34', slats: 3 }));
  add(item('umbrella', 'umbrella', 428, 396, 34, { color: pick(rng, ['#e11d48', '#0891b2', '#f59e0b']) }));
  add(item('bike', 'bike', 492, 432, 36, { color: pick(rng, ['#dc2626', '#2563eb', '#059669', '#7c3aed']), basket: true }));
  add(item('mailbox', 'mailbox', 552, 424, 24, { color: '#b91c1c', flagUp: false }));
  add(item('hydrant', 'hydrant', 274, 440, 20, { color: '#dc2626' }));
  add(item('crates', 'crates', 88, 430, 28, { count: 2 }));
  add(item('potA', 'pot', 34, 436, 22, { flower: pick(rng, ['#ec4899', '#f59e0b', '#a855f7']) }));
  add(item('potB', 'pot', 578, 436, 22, { flower: pick(rng, ['#ef4444', '#3b82f6', '#f97316']) }));
  add(item('streetSign', 'streetSign', 316, 392, 24, { arrow: 1 }));
  add(item('puddle', 'puddle', 176, 476, 28, {}));
  add(item('manhole', 'manhole', 420, 480, 24, { rings: 2 }));

  // Animals.
  add(item('cat', 'cat', 302 + j(10), 442, 24, { color: pick(rng, ['#f59e0b', '#4a4a55', '#e8e0d0']) }));
  add(item('dog', 'dog', 132 + j(8), 444, 26, { color: pick(rng, ['#b07a45', '#e8e0d0', '#5a4632']) }));

  const skyline = Array.from({ length: 14 }, (_, i) => ({
    x: i * 46 + j(8), w: randInt(rng, 26, 44), h: randInt(rng, 60, 150),
  }));
  const stars = Array.from({ length: 46 }, () => ({ x: rng() * 600, y: rng() * 210, r: 0.8 + rng() * 1.6 }));

  return { district, districtIndex, layoutIndex, buildings, items, skyline, stars };
}

/** Deep-copy a scene so dusk mutations never touch the dawn original. */
export function cloneScene(scene) {
  const items = new Map();
  for (const [id, it] of scene.items) items.set(id, { ...it });
  return { ...scene, buildings: scene.buildings.map((b) => ({ ...b })), items };
}
