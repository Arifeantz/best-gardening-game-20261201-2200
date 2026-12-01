// seasons.js — the year of Moonpetal Hollow.
// Four seasons of ten days. Each season favours two crops: they grow a day
// faster and sell for half again — the choice is what to plant now versus
// what the season rewards.
import { SEASON_DAYS } from './config.js';

export const SEASONS = [
  {
    id: 'springbloom', name: 'Springbloom', short: 'Spring',
    favours: ['cloudpea', 'dewmelon'],
    sky: '#bfe6f2', grass: '#7cc46a', accent: '#ff9ecf',
    blurb: 'Soft rain, fat peas, melons waking up.',
  },
  {
    id: 'sunspire', name: 'Sunspire', short: 'Summer',
    favours: ['sunberry', 'emberroot'],
    sky: '#ffe9a8', grass: '#8fbf4d', accent: '#ff8c1a',
    blurb: 'Long hot days — berries rush, soil bakes dry.',
  },
  {
    id: 'emberfall', name: 'Emberfall', short: 'Autumn',
    favours: ['emberroot', 'starbean'],
    sky: '#f7c98b', grass: '#b59a4e', accent: '#d94f1e',
    blurb: 'Amber light; roots and vines at their best.',
  },
  {
    id: 'frosthollow', name: 'Frosthollow', short: 'Winter',
    favours: ['moonpetal', 'starbean'],
    sky: '#cdd9f2', grass: '#8fae8f', accent: '#7fa8e8',
    blurb: 'Cold clear nights — moonpetals glow.',
  },
];

export function seasonByIndex(i) {
  return SEASONS[((i % SEASONS.length) + SEASONS.length) % SEASONS.length];
}

// Absolute day number (0-based) -> { season, dayInSeason (1..10), year }.
export function calendarFor(absDay) {
  const seasonIndex = Math.floor(absDay / SEASON_DAYS);
  return {
    season: seasonByIndex(seasonIndex),
    seasonIndex,
    dayInSeason: (absDay % SEASON_DAYS) + 1,
    year: Math.floor(seasonIndex / SEASONS.length) + 1,
  };
}

export function seasonEndsToday(absDay) {
  return (absDay % SEASON_DAYS) === SEASON_DAYS - 1;
}

// Tomorrow's weather: rain waters every bed, sun bakes, breeze is gentle.
export function rollWeather(rand) {
  const r = rand();
  if (r < 0.22) return 'rain';
  if (r < 0.30) return 'breeze';
  return 'sun';
}

export const WEATHER_LABEL = { sun: 'Sunny', rain: 'Rain — beds watered!', breeze: 'Breezy' };
