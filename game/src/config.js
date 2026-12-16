// config.js — the numbers the title advertises, and the difficulty curve.
// 12 districts x 48 seeded layouts = 576 scenes; 40 change kinds live in
// mutations.js; 72 levels climb from 5 obvious changes to 12 subtle ones.

export const DISTRICT_COUNT = 12;
export const LAYOUTS_PER_DISTRICT = 48;
export const SCENE_COUNT = DISTRICT_COUNT * LAYOUTS_PER_DISTRICT; // 576
export const LEVEL_COUNT = 72;

export const PANEL_W = 600;
export const PANEL_H = 500;

/** Difficulty for a 1-based level: more changes, subtler tiers, less time. */
export function levelPlan(level) {
  const t = (level - 1) / (LEVEL_COUNT - 1); // 0..1 across the campaign
  return {
    level,
    district: (level - 1) % DISTRICT_COUNT,
    layout: Math.floor((level - 1) / DISTRICT_COUNT) * 8 + ((level * 7) % 8),
    differences: 5 + Math.round(t * 7), // 5 -> 12
    maxTier: level <= 24 ? 1 : level <= 48 ? 2 : 3,
    seconds: Math.round(170 - t * 85), // 170s -> 85s
    hints: level <= 24 ? 3 : level <= 52 ? 2 : 1,
  };
}

export const SCORE = {
  find: 150,
  comboBonus: 40, // per combo step, capped in main.js
  wrongTimePenalty: 5, // seconds
  hintCost: 75,
  timeBonusPerSecond: 6,
};
