// soil.js — soil moisture that remembers.
// Water does not vanish at bedtime: a plot watered today is still damp
// tomorrow, and a dry plot stays dry until somebody waters it.
import { MOISTURE, WATER_MAX } from './config.js';

export function newSoil() {
  return { moisture: 35 };
}

export function waterSoil(soil) {
  soil.moisture = Math.min(WATER_MAX, soil.moisture + MOISTURE.waterAdd);
  return soil.moisture;
}

export function rainOn(soil) {
  soil.moisture = Math.min(WATER_MAX, soil.moisture + MOISTURE.rainAdd);
}

// Overnight the soil dries; Sunspire days bake it faster.
export function dryOvernight(soil, seasonId) {
  const loss = seasonId === 'sunspire' ? MOISTURE.drySunspire : MOISTURE.dryPerDay;
  soil.moisture = Math.max(0, soil.moisture - loss);
  return soil.moisture;
}

export function moistureLabel(m) {
  if (m >= 70) return 'Soaked';
  if (m >= 30) return 'Damp';
  if (m > 0) return 'Dry';
  return 'Parched';
}

// 0..1 fraction for the little moisture bar under each plot.
export function moistureFrac(soil) {
  return Math.max(0, Math.min(1, soil.moisture / WATER_MAX));
}
