// config.js — Moonpetal Hollow: every number the garden runs on.
// One place for layout, economy and tuning so the other files stay small.
export const VIEW = { w: 1280, h: 720 };

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 62 },
  calendar: { x: 0, y: 62, w: 1280, h: 44 },
  garden: { x: 60, y: 118, w: 1160, h: 420 },
  bottomBar: { x: 0, y: 548, w: 1280, h: 172 },
};

export const SEASON_DAYS = 10;
export const START_COINS = 40;
export const SEASON_GOAL = 150; // coins to earn in a season for the bonus

// Moisture: a plot waters to 100, dries 25 a day (35 in Sunspire), and a
// crop only grows at dawn when its soil holds at least this much water.
export const MOISTURE = { waterAdd: 60, dryPerDay: 25, drySunspire: 35, growNeeds: 30, rainAdd: 45 };
export const WATER_MAX = 100;

// A plot is 4 across, 3 beds down — 12 plots in the hollow.
export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_GAP = 14;

export const TOOLS = { SEED: 'seed', CAN: 'can' };
