// crops.js — the six crops of Moonpetal Hollow.
// Each crop pays off on its own schedule: fast cheap berries against slow
// precious moonpetals, so every planting is a choice about the season ahead.
export const CROPS = [
  {
    id: 'sunberry', name: 'Sunberry', short: 'Sunberry',
    growDays: 2, seedCost: 3, sell: 8,
    colour: '#f5b81d', flower: '#ffcf3d', leaf: '#3f8f3a',
    blurb: 'Fast and sunny — ripe in 2 days.',
  },
  {
    id: 'cloudpea', name: 'Cloudpea', short: 'Cloudpea',
    growDays: 3, seedCost: 4, sell: 12,
    colour: '#8fce6e', flower: '#eaf7d8', leaf: '#4a9e4f',
    blurb: 'Cool-weather peas, steady and kind.',
  },
  {
    id: 'starbean', name: 'Starbean', short: 'Starbean',
    growDays: 3, seedCost: 5, sell: 14,
    colour: '#9b7ede', flower: '#c9b3f2', leaf: '#5d7a3a',
    blurb: 'A climbing vine that fruits like stars.',
  },
  {
    id: 'emberroot', name: 'Emberroot', short: 'Emberroot',
    growDays: 4, seedCost: 6, sell: 18,
    colour: '#e86a2c', flower: '#ffb347', leaf: '#7a5a2e',
    blurb: 'A hot root that loves dry summers.',
  },
  {
    id: 'dewmelon', name: 'Dewmelon', short: 'Dewmelon',
    growDays: 5, seedCost: 8, sell: 26,
    colour: '#3fae9c', flower: '#bff0e2', leaf: '#2f7d5b',
    blurb: 'Big thirsty melons, worth the wait.',
  },
  {
    id: 'moonpetal', name: 'Moonpetal', short: 'Moonpetal',
    growDays: 6, seedCost: 10, sell: 40,
    colour: '#dfe9ff', flower: '#ffffff', leaf: '#5a7fb0',
    blurb: 'The hollow’s prize — slow, pale, precious.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Stages: 0 seed, 1 sprout, 2 growing, 3 budding, 4 mature (ready to pick).
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Mature'];
export const MAX_STAGE = 4;

// How many dawns of watered soil a crop needs before it is ripe.
// A season-favoured crop hurries by one whole day.
export function daysToRipe(crop, season) {
  const favoured = season && season.favours.includes(crop.id);
  return Math.max(1, crop.growDays - (favoured ? 1 : 0));
}

// A planted crop: { cropId, stage, daysWatered, wilted }.
export function newPlanting(cropId) {
  return { cropId, stage: 0, daysWatered: 0, wilted: false };
}

// One dawn passes: a watered plant grows a stage; a thirsty one wilts
// instead of growing, and stays wilted until it is watered again.
export function growOneDawn(planting, crop, season, moisture) {
  if (planting.stage >= MAX_STAGE) return 'ripe';
  if (moisture >= 30) {
    planting.wilted = false;
    planting.daysWatered += 1;
    const need = daysToRipe(crop, season);
    // Spread the four growing stages evenly across the days it needs.
    const target = Math.min(MAX_STAGE, Math.ceil((planting.daysWatered / need) * MAX_STAGE));
    if (target > planting.stage) { planting.stage = target; return 'grew'; }
    return 'held';
  }
  planting.wilted = true;
  return 'thirsty';
}

export function isMature(planting) {
  return planting.stage >= MAX_STAGE;
}

// What a harvest is worth: favoured crops pay half again in their season.
export function harvestValue(crop, season) {
  const favoured = season && season.favours.includes(crop.id);
  return Math.round(crop.sell * (favoured ? 1.5 : 1));
}
