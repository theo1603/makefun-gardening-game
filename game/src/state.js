// Sunpetal Acres — game state and rules. Pure logic: planting, watering, growth,
// harvest, the seed shop, the daily market, weather, pests and the season calendar.

import { CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY,
  COMPOST_COST, cropById, seasonOfDay, dailyGrowth } from './config.js';
import { mulberry32, pick } from './rng.js';

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;

const WEATHERS = ['Sunny', 'Sunny', 'Sunny', 'Sunny', 'Cloudy', 'Rainy', 'Rainy'];

export function emptyPlot() {
  return { crop: null, progress: 0, watered: false, compost: false, pest: false };
}

// A fresh game. `seed` drives weather and market prices so screenshots repeat.
export function createGame(seed = 1) {
  const rng = mulberry32(seed);
  const game = {
    seed,
    day: 1,
    coins: 30,
    earned: 0,          // total coins earned from sales (the festival goal)
    harvested: 0,       // crops harvested in all
    water: CAN_CAPACITY,
    compost: 2,
    tool: 'can',        // 'can' | 'gloves' | 'compost'
    selectedCrop: 'sunpetal',
    seeds: {},          // crop id -> count
    harvest: {},        // crop id -> count in the basket
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: 'Sunny',
    market: {},         // crop id -> price multiplier for today
    message: 'Welcome to Sunpetal Acres! Pick a seed, then click a bed to plant it.',
    messageAge: 0,
    over: false,
    won: false,
    pestTimer: 5,
    rng,
  };
  for (const c of CROPS) { game.seeds[c.id] = 0; game.harvest[c.id] = 0; }
  game.seeds.sunpetal = 3; game.seeds.carrot = 3; game.seeds.melon = 2;
  game.seeds.berry = 2; game.seeds.bean = 1; game.seeds.pumpkin = 1;
  rollDay(game);
  return game;
}

// Roll today's weather and market prices from the game's RNG.
export function rollDay(game) {
  game.weather = pick(game.rng, WEATHERS);
  for (const c of CROPS) {
    // 0.8x .. 1.3x of the base sell price; shown on the market board.
    game.market[c.id] = 0.8 + Math.floor(game.rng() * 6) / 10;
  }
  if (game.weather === 'Rainy') {
    for (const p of game.plots) if (p.crop) p.watered = true;
    game.water = CAN_CAPACITY;
  }
}

export function plotAt(game, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return game.plots[row * COLS + col];
}

export function isMature(plot) {
  return plot.crop !== null && plot.progress >= cropById(plot.crop).days;
}

export function growthStage(plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  const frac = Math.min(1, plot.progress / crop.days);
  if (frac >= 1) return 3;
  if (frac >= 0.6) return 2;
  if (frac >= 0.25) return 1;
  return 0;
}

export function setMessage(game, text) {
  game.message = text;
  game.messageAge = 0;
}

// --- actions ---------------------------------------------------------------

// Click a plot with the current tool / selected seed. Returns true when the
// click did something (for the click sound / particles).
export function clickPlot(game, col, row) {
  if (game.over) return false;
  const plot = plotAt(game, col, row);
  if (!plot) return false;
  if (plot.pest) {
    plot.pest = false;
    setMessage(game, 'Shooed the aphid away! The bed can grow again.');
    return true;
  }
  if (isMature(plot)) return harvestPlot(game, plot);
  if (!plot.crop) {
    const crop = cropById(game.selectedCrop);
    if (game.seeds[crop.id] <= 0) {
      setMessage(game, `Out of ${crop.name} seeds — buy more in the seed shop below.`);
      return false;
    }
    game.seeds[crop.id]--;
    plot.crop = crop.id; plot.progress = 0; plot.watered = false; plot.compost = false;
    setMessage(game, `Planted ${crop.name}. Water it with the can so it grows!`);
    return true;
  }
  // A growing crop: water it, or feed it compost.
  if (game.tool === 'compost') {
    if (plot.compost) { setMessage(game, 'This bed already has compost.'); return false; }
    if (game.compost <= 0) { setMessage(game, 'Out of compost — buy more in the shop.'); return false; }
    game.compost--; plot.compost = true;
    setMessage(game, 'Compost fed! This bed will yield one extra crop.');
    return true;
  }
  if (game.water <= 0) {
    setMessage(game, 'The can is empty! Press R or click Refill at the pond.');
    return false;
  }
  if (plot.watered) { setMessage(game, 'Already watered today.'); return false; }
  game.water--;
  plot.watered = true;
  setMessage(game, `Watered the ${cropById(plot.crop).name}. It will grow overnight.`);
  return true;
}

export function harvestPlot(game, plot) {
  const crop = cropById(plot.crop);
  let count = 1 + (plot.compost ? 1 : 0);
  game.harvest[crop.id] += count;
  game.harvested += count;
  const was = plot.crop;
  plot.crop = null; plot.progress = 0; plot.watered = false; plot.compost = false;
  setMessage(game, `Harvested ${count} ${crop.name}${count > 1 ? 's' : ''}! Sell them in the harvest basket.`);
  return was;
}

export function buySeed(game, cropId, n = 1) {
  if (game.over) return false;
  const crop = cropById(cropId);
  const cost = crop.seedCost * n;
  if (game.coins < cost) { setMessage(game, `Need ${cost} coins for ${n} ${crop.name} seed${n > 1 ? 's' : ''}.`); return false; }
  game.coins -= cost;
  game.seeds[cropId] += n;
  setMessage(game, `Bought ${n} ${crop.name} seed${n > 1 ? 's' : ''} for ${cost} coins.`);
  return true;
}

export function buyCompost(game) {
  if (game.over) return false;
  if (game.coins < COMPOST_COST) { setMessage(game, `Compost costs ${COMPOST_COST} coins.`); return false; }
  game.coins -= COMPOST_COST;
  game.compost++;
  setMessage(game, 'Bought a bag of compost.');
  return true;
}

export function refillCan(game) {
  if (game.over) return false;
  if (game.water >= CAN_CAPACITY) { setMessage(game, 'The can is already full.'); return false; }
  game.water = CAN_CAPACITY;
  setMessage(game, 'Refilled the watering can at the pond.');
  return true;
}

// Sell everything in the harvest basket at today's market prices.
export function sellAll(game) {
  if (game.over) return 0;
  let total = 0;
  let items = 0;
  for (const c of CROPS) {
    const n = game.harvest[c.id];
    if (n > 0) {
      const price = Math.max(1, Math.round(c.sell * game.market[c.id]));
      total += price * n;
      items += n;
      game.harvest[c.id] = 0;
    }
  }
  if (items === 0) { setMessage(game, 'The basket is empty — harvest something first.'); return 0; }
  game.coins += total;
  game.earned += total;
  setMessage(game, `Sold ${items} crop${items > 1 ? 's' : ''} at the market for ${total} coins!`);
  return total;
}

// --- the day cycle ---------------------------------------------------------

export function endDay(game) {
  if (game.over) return;
  const { season } = seasonOfDay(game.day);
  for (const plot of game.plots) {
    if (!plot.crop || plot.pest) continue;
    const crop = cropById(plot.crop);
    plot.progress = Math.min(crop.days, plot.progress + dailyGrowth(crop, season.id, plot.watered));
    plot.watered = false;
  }
  // A pest may move in overnight.
  game.pestTimer--;
  if (game.pestTimer <= 0) {
    const grown = game.plots.filter((p) => p.crop && !isMature(p) && !p.pest);
    if (grown.length > 0) {
      const target = grown[Math.floor(game.rng() * grown.length)];
      target.pest = true;
      setMessage(game, 'An aphid moved onto a bed overnight — click it to shoo it away!');
    }
    game.pestTimer = 4 + Math.floor(game.rng() * 4);
  }
  game.day++;
  if (game.day > TOTAL_DAYS) {
    game.over = true;
    game.won = game.earned >= GOAL_COINS;
    return;
  }
  rollDay(game);
  const { season: next, dayInSeason } = seasonOfDay(game.day);
  setMessage(game, game.weather === 'Rainy'
    ? `Day ${game.day} — ${next.id} ${dayInSeason}. Rain watered every bed!`
    : `Day ${game.day} — ${next.id} ${dayInSeason}. ${game.weather} skies over the acres.`);
}

export function seasonSummary(game) {
  return SEASONS.map((s, i) => ({
    ...s,
    startDay: i * DAYS_PER_SEASON + 1,
    current: seasonOfDay(game.day).index === i && !game.over,
    past: game.day > (i + 1) * DAYS_PER_SEASON || game.over,
  }));
}

export { CROPS, SEASONS, TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY, COMPOST_COST };
