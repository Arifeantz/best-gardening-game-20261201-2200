// save.js — the garden saves itself to localStorage after every action,
// so a gardener can leave and come back to the same beds.
const KEY = 'moonpetal-hollow-save-v1';

export function saveGame(state) {
  try {
    const data = {
      coins: state.coins,
      absDay: state.absDay,
      seasonEarned: state.seasonEarned,
      totalEarned: state.totalEarned,
      seeds: state.seeds,
      harvested: state.harvested,
      weather: state.weather,
      plots: state.plots.map((p) => ({ planting: p.planting, soil: p.soil })),
    };
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* a private window simply keeps no save */ }
}

export function loadGame() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots) || data.plots.length !== 12) return null;
    return data;
  } catch { return null; }
}

export function clearSave() {
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}
