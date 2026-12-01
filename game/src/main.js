// main.js — Moonpetal Hollow: the game loop and the day flow.
// Plant, water, harvest; end the day and the garden grows overnight on the
// water its soil still holds. A season lasts ten days; earn 150 coins in a
// season to win its bonus.
import { VIEW, START_COINS, SEASON_GOAL, BEDS, PLOTS_PER_BED } from './config.js';
import { CROPS, cropById, newPlanting, growOneDawn, isMature, harvestValue } from './crops.js';
import { newSoil, waterSoil, rainOn, dryOvernight, moistureLabel } from './soil.js';
import { calendarFor, seasonEndsToday, rollWeather } from './seasons.js';
import { drawGame } from './render.js';
import { newUi, toast, tickToasts } from './ui.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx, ensureAudio, startMusic } from './audio.js';
import { saveGame, loadGame, clearSave } from './save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

function freshState() {
  const seeds = {};
  CROPS.forEach((c) => { seeds[c.id] = 0; });
  seeds.sunberry = 4; seeds.cloudpea = 3; seeds.starbean = 3;
  seeds.emberroot = 2; seeds.dewmelon = 2; seeds.moonpetal = 1;
  return {
    coins: START_COINS,
    absDay: 0,
    seasonEarned: 0,
    totalEarned: 0,
    seeds,
    harvested: {},
    weather: 'sun',
    plots: Array.from({ length: BEDS * PLOTS_PER_BED }, () => ({ soil: newSoil(), planting: null })),
    butterflies: [
      { x: 200, y: 180, speed: 22, phase: 0, colour: '#ff9ecf' },
      { x: 700, y: 150, speed: 17, phase: 2, colour: '#ffd23d' },
      { x: 1050, y: 210, speed: 25, phase: 4, colour: '#9ecfff' },
    ],
    get calendar() { return calendarFor(this.absDay); },
  };
}

function restoreState(saved) {
  const state = freshState();
  state.coins = saved.coins;
  state.absDay = saved.absDay;
  state.seasonEarned = saved.seasonEarned;
  state.totalEarned = saved.totalEarned || 0;
  state.seeds = saved.seeds;
  state.harvested = saved.harvested;
  state.weather = saved.weather || 'sun';
  state.plots = saved.plots;
  return state;
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const game = {
  ui: newUi(),
  state: null,
  t0: performance.now(),

  say(text) { toast(this.ui, text); },

  startDay() {
    this.ui.phase = 'day';
    sfx.dawn();
    this.say(`Day ${this.state.calendar.dayInSeason} — ${this.state.calendar.season.name}. ${this.state.weather === 'rain' ? 'Rain waters the beds!' : 'Water, plant, harvest!'}`);
    saveGame(this.state);
  },

  selectSeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return;
    this.ui.tool = 'seed';
    this.ui.selectedCrop = cropId;
    sfx.click();
    this.say(`${crop.name} seeds — ${crop.blurb}`);
  },

  selectCan() {
    this.ui.tool = 'can';
    sfx.click();
    this.say('Watering can in hand — click a bed to water it.');
  },

  buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return;
    if (this.state.coins < crop.seedCost) {
      sfx.error();
      this.say(`Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`);
      return;
    }
    this.state.coins -= crop.seedCost;
    this.state.seeds[cropId] = (this.state.seeds[cropId] || 0) + 1;
    sfx.coin();
    this.say(`Bought 1 ${crop.name} seed for ${crop.seedCost}c.`);
    saveGame(this.state);
  },

  // One click on a bed: pick a ripe crop, plant a seed, or water the soil.
  useToolOnPlot(i) {
    const plot = this.state.plots[i];
    if (!plot) return;
    if (plot.planting && isMature(plot.planting)) {
      this.harvestPlot(i);
      return;
    }
    if (this.ui.tool === 'can') {
      if (!plot.planting && plot.soil.moisture >= 95) {
        sfx.error();
        this.say('This bed is already soaked.');
        return;
      }
      waterSoil(plot.soil);
      sfx.water();
      if (plot.planting && plot.planting.wilted) {
        plot.planting.wilted = false;
        this.say('💧 Revived! The plant perks up.');
      } else {
        this.say(`💧 Watered — soil ${moistureLabel(plot.soil.moisture)} (${Math.round(plot.soil.moisture)}%).`);
      }
      saveGame(this.state);
      return;
    }
    // Seed tool.
    if (plot.planting) {
      this.say('Something already grows here — water it with the can [C].');
      sfx.error();
      return;
    }
    const cropId = this.ui.selectedCrop;
    const have = this.state.seeds[cropId] || 0;
    if (have <= 0) {
      sfx.error();
      this.say(`No ${cropById(cropId).name} seeds left — buy more below [B].`);
      return;
    }
    this.state.seeds[cropId] = have - 1;
    plot.planting = newPlanting(cropId);
    sfx.plant();
    const season = this.state.calendar.season;
    const favoured = season.favours.includes(cropId);
    this.say(`🌱 Planted ${cropById(cropId).name}${favoured ? ' — the season loves it!' : ''} Water it!`);
    saveGame(this.state);
  },

  harvestPlot(i) {
    const plot = this.state.plots[i];
    const crop = cropById(plot.planting.cropId);
    const value = harvestValue(crop, this.state.calendar.season);
    this.state.coins += value;
    this.state.seasonEarned += value;
    this.state.totalEarned += value;
    this.state.harvested[crop.id] = (this.state.harvested[crop.id] || 0) + 1;
    plot.planting = null;
    sfx.harvest();
    setTimeout(() => sfx.coin(), 120);
    const favoured = this.state.calendar.season.favours.includes(crop.id);
    this.say(`🧺 Harvested ${crop.name} for ${value}c${favoured ? ' (season bonus!)' : ''}.`);
    saveGame(this.state);
  },

  // Night falls: every bed dries a little, watered crops grow, rain falls
  // free, and the season turns when its tenth day ends.
  endDay() {
    if (this.ui.phase !== 'day') return;
    const state = this.state;
    const season = state.calendar.season;
    const endingSeason = seasonEndsToday(state.absDay);
    let grew = 0;
    let thirsty = 0;
    let ripe = 0;
    state.plots.forEach((plot) => {
      if (!plot.planting) { dryOvernight(plot.soil, season.id); return; }
      const crop = cropById(plot.planting.cropId);
      const result = growOneDawn(plot.planting, crop, season, plot.soil.moisture);
      if (result === 'grew') grew += 1;
      if (result === 'thirsty') thirsty += 1;
      if (isMature(plot.planting)) ripe += 1;
      dryOvernight(plot.soil, season.id);
    });
    const nextWeather = rollWeather(Math.random);
    if (nextWeather === 'rain') state.plots.forEach((plot) => rainOn(plot.soil));
    state.weather = nextWeather;
    state.absDay += 1;
    const lines = [];
    let title = `Day ${state.calendar.dayInSeason} of ${season.name} ends`;
    if (grew > 0) lines.push(`🌱 ${grew} crop${grew > 1 ? 's' : ''} grew a stage overnight`);
    if (thirsty > 0) lines.push(`🥀 ${thirsty} crop${thirsty > 1 ? 's' : ''} went thirsty — water them!`);
    if (ripe > 0) lines.push(`✨ ${ripe} crop${ripe > 1 ? 's' : ''} ripe and ready to pick`);
    if (lines.length === 0) lines.push('🌙 A quiet night in the hollow.');
    lines.push(nextWeather === 'rain' ? '🌧️ Rain tomorrow — the beds drink free!' : `Tomorrow: ${nextWeather === 'breeze' ? 'a soft breeze' : 'sunshine'}.`);
    if (endingSeason) {
      const won = state.seasonEarned >= SEASON_GOAL;
      if (won) {
        state.coins += 30;
        lines.push(`🏆 Season goal met! +30c bonus.`);
      } else {
        lines.push(`Season goal was ${SEASON_GOAL}c — you earned ${state.seasonEarned}c.`);
      }
      title = `${season.name} ends — ${won ? 'goal met!' : 'a new season dawns'}`;
      state.seasonEarned = 0;
    }
    lines.push(`🪙 ${state.coins} coins in the purse.`);
    this.ui.nightReport = { title, lines };
    this.ui.phase = 'night';
    sfx.night();
    saveGame(state);
  },

  beginNextDay() {
    this.ui.phase = 'day';
    this.ui.nightReport = null;
    sfx.dawn();
    this.say(`Day ${this.state.calendar.dayInSeason} — ${this.state.calendar.season.name}.`);
    saveGame(this.state);
  },

  resetGarden() {
    clearSave();
    this.state = freshState();
    this.ui = newUi();
    this.say('A fresh garden — new beds, new chances.');
  },
};

// --- boot ---
const saved = shotName ? null : loadGame();
game.state = saved ? restoreState(saved) : freshState();
if (shotName) {
  applyShot(shotName, game.state, game.ui);
  // Staged shots never touch the player's real save.
} else if (saved) {
  game.ui.phase = 'day';
}
bindInput(canvas, game);

function frame(now) {
  const t = now - game.t0;
  tickToasts(game.ui);
  drawGame(ctx, game.state, game.ui, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug hooks for the headless play-test and screenshots.
window.__debugState = () => ({
  coins: game.state.coins,
  absDay: game.state.absDay,
  phase: game.ui.phase,
  tool: game.ui.tool,
  selectedCrop: game.ui.selectedCrop,
  seeds: game.state.seeds,
  harvested: game.state.harvested,
  plots: game.state.plots.map((p) => ({
    crop: p.planting ? p.planting.cropId : null,
    stage: p.planting ? p.planting.stage : -1,
    moisture: Math.round(p.soil.moisture),
  })),
});
window.__shotReady = false;
window.__shotDebug = () => window.__debugState();
requestAnimationFrame(() => { window.__shotReady = true; });
