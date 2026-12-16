// mutations.js — the 40 sneaky change kinds. Each one rewrites exactly one
// prop on the dusk copy of the street; the dawn copy is never touched, and
// pure lighting (sky, lit windows, lamp glow, flipped shadows) is painted
// by render.js and never counts as a difference.

import { pick, shuffled } from './random.js';
import { SIGN_WORDS } from './world.js';

const BRIGHT = ['#e11d48', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777'];
const other = (rng, list, current) => pick(rng, list.filter((c) => c !== current));
const vanish = (it) => { it.presence = 'dawnOnly'; };
const appear = (it) => { it.presence = 'duskOnly'; };

export const MUTATIONS = [
  // Tier 1 — obvious once you look at the right prop.
  { id: 'sign-text', label: 'the shop sign was repainted with a new name', tier: 1, item: 'signA',
    apply(it, rng) { const pair = SIGN_WORDS.find(([a, b]) => a === it.text || b === it.text); it.text = pair ? (pair[0] === it.text ? pair[1] : pair[0]) : other(rng, ['TEA', 'PIES', 'MAPS', 'JAM'], it.text); } },
  { id: 'sign-colour', label: 'a shop sign changed colour', tier: 1, item: 'signB',
    apply(it, rng) { it.color = other(rng, BRIGHT, it.color); } },
  { id: 'cat-vanish', label: 'the cat slipped away', tier: 1, item: 'cat', apply: vanish },
  { id: 'dog-vanish', label: 'the dog wandered off', tier: 1, item: 'dog', apply: vanish },
  { id: 'balloon-extra', label: 'extra balloons floated in', tier: 1, item: 'balloons',
    apply(it) { it.count += 2; } },
  { id: 'bike-colour', label: 'the bicycle was repainted', tier: 1, item: 'bike',
    apply(it, rng) { it.color = other(rng, BRIGHT, it.color); } },
  { id: 'clock-time', label: 'the tower clock tells a different time', tier: 1, item: 'clock',
    apply(it) { it.hour = (it.hour + 3) % 12; it.minute = (it.minute + 30) % 60; } },
  { id: 'poster-art', label: 'the poster shows different art', tier: 1, item: 'poster',
    apply(it, rng) { it.art = other(rng, ['sun', 'moon', 'star', 'heart', 'flower'], it.art); } },
  { id: 'pot-vanish', label: 'a flower pot is missing', tier: 1, item: 'potA', apply: vanish },
  { id: 'kite-appear', label: 'a kite appeared in the sky', tier: 1, item: 'kite', apply: appear },
  { id: 'umbrella-colour', label: 'the cafe umbrella changed colour', tier: 1, item: 'umbrella',
    apply(it, rng) { it.color = other(rng, BRIGHT, it.color); } },
  { id: 'door-colour', label: 'a front door was repainted', tier: 1, item: 'doorA',
    apply(it, rng) { it.color = other(rng, ['#b91c1c', '#1d4ed8', '#047857', '#b45309', '#6d28d9'], it.color); } },
  { id: 'flag-colour', label: 'the tower flag changed colour', tier: 1, item: 'flag',
    apply(it, rng) { it.color = other(rng, BRIGHT, it.color); } },
  { id: 'hydrant-colour', label: 'the hydrant was repainted', tier: 1, item: 'hydrant',
    apply(it, rng) { it.color = other(rng, ['#2563eb', '#f59e0b', '#059669', '#7c3aed'], it.color); } },

  // Tier 2 — patterns, counts and swaps you must compare side by side.
  { id: 'awning-stripes-swap', label: 'the awning stripes swapped colours', tier: 2, item: 'awningA',
    apply(it) { [it.color, it.color2] = [it.color2, it.color]; } },
  { id: 'awning-pattern', label: 'an awning traded stripes for dots', tier: 2, item: 'awningB',
    apply(it) { it.pattern = 'dots'; } },
  { id: 'curtain-colour', label: 'the curtains changed colour', tier: 2, item: 'curtain',
    apply(it, rng) { it.color = other(rng, ['#f2b8c6', '#a8d8ea', '#f9e08a', '#b8e0b8', '#d8b8f2'], it.color); } },
  { id: 'window-shape', label: 'a window grew an arch', tier: 2, item: 'windowShape',
    apply(it) { it.shape = 'arch'; } },
  { id: 'bunting-swap', label: 'the bunting colours swapped', tier: 2, item: 'bunting',
    apply(it) { [it.color, it.color2] = [it.color2, it.color]; } },
  { id: 'bike-basket-vanish', label: 'the bicycle lost its basket', tier: 2, item: 'bike',
    apply(it) { it.basket = false; } },
  { id: 'mailbox-flag', label: 'the mailbox flag went up', tier: 2, item: 'mailbox',
    apply(it) { it.flagUp = true; } },
  { id: 'crate-extra', label: 'an extra crate was stacked', tier: 2, item: 'crates',
    apply(it) { it.count += 1; } },
  { id: 'bird-extra', label: 'more birds joined the flock', tier: 2, item: 'birds',
    apply(it) { it.count += 3; } },
  { id: 'fruit-colour', label: 'the tree fruit changed colour', tier: 2, item: 'treeA',
    apply(it, rng) { it.fruit = other(rng, ['#e11d48', '#f59e0b', '#ec4899', '#84cc16'], it.fruit); } },
  { id: 'stall-pattern', label: 'the stall canopy changed pattern', tier: 2, item: 'stall',
    apply(it) { it.pattern = 'checks'; } },
  { id: 'stall-goods', label: 'the market stall sells something else', tier: 2, item: 'stall',
    apply(it, rng) { it.goods = other(rng, ['#f97316', '#a855f7', '#16a34a', '#e11d48'], it.goods); } },
  { id: 'display-swap', label: 'the shop window display changed', tier: 2, item: 'display',
    apply(it, rng) { it.kind = other(rng, ['cakes', 'books', 'vases', 'hats'], it.kind); } },
  { id: 'street-sign-flip', label: 'the street sign points the other way', tier: 2, item: 'streetSign',
    apply(it) { it.arrow = -it.arrow; } },
  { id: 'antenna-appear', label: 'an antenna appeared on the roof', tier: 2, item: 'antenna', apply: appear },
  { id: 'flag-vanish', label: 'the tower flag is gone', tier: 2, item: 'flag', apply: vanish },
  { id: 'balloon-colour', label: 'the balloons changed colour', tier: 2, item: 'balloons',
    apply(it, rng) { it.color = other(rng, BRIGHT, it.color); } },
  { id: 'cat-colour', label: 'a different cat is sitting there', tier: 2, item: 'cat',
    apply(it, rng) { it.color = other(rng, ['#f59e0b', '#4a4a55', '#e8e0d0', '#b07a45'], it.color); } },

  // Tier 3 — subtle: small counts, pale shifts, easy to walk past.
  { id: 'wall-paint-shift', label: 'one facade was repainted a shade over', tier: 3, item: 'wallPaint',
    apply(it) { it.shift = 1; } },
  { id: 'bench-slats', label: 'the bench lost a slat', tier: 3, item: 'bench',
    apply(it) { it.slats = 2; } },
  { id: 'manhole-rings', label: 'the manhole cover has extra rings', tier: 3, item: 'manhole',
    apply(it) { it.rings = 4; } },
  { id: 'fruit-count', label: 'some fruit was picked from the tree', tier: 3, item: 'treeB',
    apply(it) { it.fruitCount = 4; } },
  { id: 'lamp-shade', label: 'a lamp shade changed colour', tier: 3, item: 'lampA',
    apply(it) { it.shade = '#7c3aed'; } },
  { id: 'chimney-smoke', label: 'the chimney stopped smoking', tier: 3, item: 'chimney',
    apply(it) { it.smoke = false; } },
  { id: 'puddle-vanish', label: 'the puddle dried up', tier: 3, item: 'puddle', apply: vanish },
  { id: 'pot-flower-colour', label: 'the pot flowers changed colour', tier: 3, item: 'potB',
    apply(it, rng) { it.flower = other(rng, ['#ef4444', '#3b82f6', '#f97316', '#ec4899'], it.flower); } },
];

/**
 * Choose `count` distinct changes for a level (never two on the same prop,
 * so every click has one right answer) and apply them to the dusk scene.
 * Returns the chosen changes with their anchor geometry for hit-testing.
 */
export function plantDifferences(duskScene, count, maxTier, rng) {
  const eligible = MUTATIONS.filter((m) => m.tier <= maxTier);
  const chosen = [];
  const usedItems = new Set();
  // Prefer a spread of tiers: shuffle within each tier, then round-robin.
  const byTier = [1, 2, 3].map((tier) => shuffled(rng, eligible.filter((m) => m.tier === tier)));
  let progressed = true;
  while (chosen.length < count && progressed) {
    progressed = false;
    for (const queue of byTier) {
      while (queue.length && usedItems.has(queue[0].item)) queue.shift();
      if (!queue.length || chosen.length >= count) continue;
      const mutation = queue.shift();
      usedItems.add(mutation.item);
      chosen.push(mutation);
      progressed = true;
    }
  }
  return chosen.map((mutation) => {
    const target = duskScene.items.get(mutation.item);
    mutation.apply(target, rng);
    return { ...mutation, x: target.x, y: target.y, r: target.r, found: false };
  });
}
