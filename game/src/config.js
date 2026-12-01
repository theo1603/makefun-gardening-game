// Sunpetal Acres — crop and season definitions. All names, art and numbers are
// original to this game.

// One crop: how long it takes, what it sells for, which season it loves, and the
// colours the renderer uses to draw it at every growth stage.
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', days: 2, sell: 6, seedCost: 2, favourite: 'Summer',
    leaf: '#3f9e4d', bloom: '#ffd23e', heart: '#e07b39', desc: 'Quick golden blooms. Loves Summer.' },
  { id: 'carrot', name: 'Ember Carrot', days: 3, sell: 10, seedCost: 3, favourite: 'Winter',
    leaf: '#4caf6d', bloom: '#ff7a2f', heart: '#ffb347', desc: 'Sweet roots. Loves Winter frost.' },
  { id: 'berry', name: 'Starberry', days: 3, sell: 12, seedCost: 4, favourite: 'Spring',
    leaf: '#2f8f4e', bloom: '#e63956', heart: '#ff8fa3', desc: 'Star-shaped berries. Loves Spring.' },
  { id: 'melon', name: 'Moonmelon', days: 4, sell: 16, seedCost: 5, favourite: 'Autumn',
    leaf: '#3d9950', bloom: '#b8e6a0', heart: '#eaf7d8', desc: 'Pale striped melons. Loves Autumn.' },
  { id: 'bean', name: 'Cloudbean', days: 5, sell: 24, seedCost: 8, favourite: 'Spring',
    leaf: '#57a773', bloom: '#f4f1de', heart: '#ffffff', desc: 'Tall vines, fluffy pods. Loves Spring.' },
  { id: 'pumpkin', name: 'Golden Pumpkin', days: 6, sell: 40, seedCost: 12, favourite: 'Summer',
    leaf: '#2e7d43', bloom: '#ff9f1c', heart: '#ffc15e', desc: 'Slow, heavy and golden. Loves Summer.' },
];

export const SEASONS = [
  { id: 'Spring', days: 7, colour: '#7ec850', sky: '#aee3f5', bonus: 'Rain waters beds free' },
  { id: 'Summer', days: 7, colour: '#f2b705', sky: '#ffe9a8', bonus: 'Sunpetals & pumpkins grow fast' },
  { id: 'Autumn', days: 7, colour: '#e07b39', sky: '#ffd9b0', bonus: 'Moonmelons grow fast' },
  { id: 'Winter', days: 7, colour: '#7fb3d5', sky: '#dfeef7', bonus: 'Ember carrots grow fast' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 28
export const GOAL_COINS = 300; // total earned by the end of day 28 wins the festival
export const CAN_CAPACITY = 10;
export const COMPOST_COST = 2;

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  // day is 1-based across the year.
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[idx], index: idx, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

// Growth points a watered bed gains in a day; dry beds gain less, a favourite
// season adds a bonus. Rain counts as watered.
export function dailyGrowth(crop, seasonId, watered) {
  let g = watered ? 1.0 : 0.4;
  if (crop.favourite === seasonId) g += 0.5;
  return g;
}
