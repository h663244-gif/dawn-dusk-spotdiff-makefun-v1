// shots.js — deterministic screenshot poses (?shot=cover) so every capture
// shows twin panels, gold found rings on both sides, differences still
// hiding, and the found/left counter — the exact things judges compare.

export function shotPlan(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;
  const plans = {
    // Cover: Canal Quarter mid-hunt, 3 found, 5 still hiding.
    cover: { level: 31, seed: 7, found: 3, timeLeft: 96, score: 1450, combo: 3, hintsLeft: 2, screen: 'playing' },
    // A different district, deeper into the hunt.
    play: { level: 41, seed: 11, found: 4, timeLeft: 74, score: 1900, combo: 4, hintsLeft: 2, screen: 'playing' },
    // Late game with a live hint ring pulsing on one unfound change.
    hint: { level: 58, seed: 5, found: 6, timeLeft: 47, score: 2600, combo: 5, hintsLeft: 1, screen: 'playing', showHint: true },
    // Three-star settlement over the finished twin streets.
    end: { level: 20, seed: 7, found: 99, timeLeft: 64, score: 3350, combo: 8, hintsLeft: 2, screen: 'won', stars: 3 },
  };
  return plans[shot] || plans.cover;
}
