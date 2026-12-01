// shots.js — deterministic staging for the screenshots: the same query
// always grows the same garden, so the cover shows the game at its best —
// beds at several stages, the can in hand, both inventories, the calendar.
import { CROPS, newPlanting } from './crops.js';
import { newSoil } from './soil.js';

function setPlot(state, i, cropId, stage, moisture) {
  state.plots[i] = {
    soil: { moisture },
    planting: cropId ? { ...newPlanting(cropId), stage, daysWatered: stage } : null,
  };
}

function freshPlots() {
  return Array.from({ length: 12 }, () => ({ soil: newSoil(), planting: null }));
}

// A rich mid-season garden: sprouts, growers, buds and ripe crops side by
// side, with damp and dry soil both visible.
export function stageCover(state, ui) {
  state.absDay = 13; // Springbloom is over; Sunspire day 4
  state.coins = 86;
  state.seasonEarned = 74;
  state.weather = 'sun';
  state.plots = freshPlots();
  setPlot(state, 0, 'sunberry', 4, 62);
  setPlot(state, 1, 'sunberry', 2, 80);
  setPlot(state, 2, 'cloudpea', 1, 45);
  setPlot(state, 3, null, 0, 20);
  setPlot(state, 4, 'emberroot', 3, 70);
  setPlot(state, 5, 'emberroot', 4, 55);
  setPlot(state, 6, 'starbean', 2, 90);
  setPlot(state, 7, 'dewmelon', 3, 40);
  setPlot(state, 8, 'moonpetal', 1, 65);
  setPlot(state, 9, 'moonpetal', 4, 50);
  setPlot(state, 10, 'cloudpea', 4, 75);
  setPlot(state, 11, 'starbean', 0, 30);
  state.seeds = { sunberry: 4, cloudpea: 3, starbean: 2, emberroot: 3, dewmelon: 1, moonpetal: 2 };
  state.harvested = { sunberry: 5, cloudpea: 2, emberroot: 1 };
  state.totalEarned = 74;
  ui.phase = 'day';
  ui.tool = 'can';
  ui.mouse = { x: 690, y: 300 };
  ui.mouseInside = true;
  ui.hoverPlot = 4;
}

export function stageMorning(state, ui) {
  state.absDay = 0;
  state.coins = 40;
  state.seasonEarned = 0;
  state.weather = 'sun';
  state.plots = freshPlots();
  setPlot(state, 0, 'sunberry', 1, 80);
  setPlot(state, 1, 'cloudpea', 1, 80);
  setPlot(state, 4, 'starbean', 0, 60);
  setPlot(state, 5, 'sunberry', 0, 60);
  state.seeds = { sunberry: 3, cloudpea: 2, starbean: 3, emberroot: 2, dewmelon: 2, moonpetal: 1 };
  state.harvested = {};
  ui.phase = 'day';
  ui.tool = 'seed';
  ui.selectedCrop = 'cloudpea';
  ui.mouse = { x: 330, y: 470 };
  ui.mouseInside = true;
  ui.hoverPlot = 1;
}

export function stageHarvest(state, ui) {
  state.absDay = 8;
  state.coins = 132;
  state.seasonEarned = 121;
  state.weather = 'breeze';
  state.plots = freshPlots();
  setPlot(state, 0, 'sunberry', 4, 70);
  setPlot(state, 1, 'sunberry', 4, 70);
  setPlot(state, 2, 'dewmelon', 4, 60);
  setPlot(state, 3, 'cloudpea', 4, 65);
  setPlot(state, 4, 'moonpetal', 4, 55);
  setPlot(state, 5, 'emberroot', 4, 60);
  setPlot(state, 6, 'starbean', 4, 70);
  setPlot(state, 7, 'cloudpea', 3, 50);
  setPlot(state, 8, 'dewmelon', 2, 80);
  setPlot(state, 9, 'emberroot', 2, 45);
  setPlot(state, 10, null, 0, 25);
  setPlot(state, 11, 'moonpetal', 1, 75);
  state.seeds = { sunberry: 2, cloudpea: 1, starbean: 2, emberroot: 1, dewmelon: 1, moonpetal: 1 };
  state.harvested = { sunberry: 9, cloudpea: 6, starbean: 4, emberroot: 3, dewmelon: 2, moonpetal: 1 };
  state.totalEarned = 121;
  ui.phase = 'day';
  ui.tool = 'seed';
  ui.selectedCrop = 'sunberry';
  ui.mouse = { x: 220, y: 220 };
  ui.mouseInside = true;
  ui.hoverPlot = 0;
}

export function stageNight(state, ui) {
  stageCover(state, ui);
  ui.phase = 'night';
  ui.nightReport = {
    title: 'Day 4 of Sunspire ends',
    lines: [
      '☀️ 3 crops grew a stage · 1 went thirsty',
      '💧 Rain is coming tomorrow — beds will drink free',
      '🪙 12 coins harvested today · 74 this season',
      '🌻 Sunberry loves Sunspire: plant more of it!',
    ],
  };
}

export function applyShot(name, state, ui) {
  if (name === 'cover') stageCover(state, ui);
  else if (name === 'morning') stageMorning(state, ui);
  else if (name === 'harvest') stageHarvest(state, ui);
  else if (name === 'night') stageNight(state, ui);
  else ui.phase = 'title';
}
