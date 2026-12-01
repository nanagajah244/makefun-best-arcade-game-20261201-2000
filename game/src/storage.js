// VOID HARVEST — the top-8 hall of fame, kept in localStorage under one key.
// The game never depends on it: a missing or hostile storage just means an empty table.

const KEY = 'void-harvest-hiscores-v1';
export const MAX_ENTRIES = 8;

export function loadScores() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.score === 'number' && typeof e.wave === 'number')
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function qualifies(score, scores) {
  if (score <= 0) return false;
  return scores.length < MAX_ENTRIES || score > scores[scores.length - 1].score;
}

export function saveScore(name, score, wave) {
  const scores = loadScores();
  scores.push({ name: (name || 'ACE').toUpperCase().slice(0, 6), score, wave, date: Date.now() });
  scores.sort((a, b) => b.score - a.score);
  const kept = scores.slice(0, MAX_ENTRIES);
  try { window.localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* storage unavailable */ }
  return kept;
}
