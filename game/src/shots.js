// Deterministic screenshot scenes for the entry's screenshots. Each scene builds
// a fixed garden with the seeded RNG, so the same ?shot= always renders the
// same frame. Every scene shows the full HUD: beds at several growth stages,
// the watering can in hand, the seed pouch, the harvest basket and the season
// calendar. The game itself never calls this during normal play.

import { createGame } from './state.js';

// Plant a bed directly (bypasses the seed pouch) for a staged scene.
function stagePlot(game, col, row, cropId, progress, watered = true, compost = false) {
  const plot = game.plots[row * 6 + col];
  plot.crop = cropId;
  plot.progress = progress;
  plot.watered = watered;
  plot.compost = compost;
  return plot;
}

function fillDemoGarden(game) {
  // A Summer garden with every crop at a different stage: seeds, sprouts,
  // growing bushes and glowing READY crops side by side.
  const layout = [
    ['sunpetal', 2], ['sunpetal', 2], ['carrot', 3], ['carrot', 1.2], ['melon', 4], ['melon', 0.4],
    ['berry', 3], ['berry', 0.6], ['bean', 5], ['bean', 2.2], ['pumpkin', 6], ['pumpkin', 1.5],
    ['sunpetal', 1.1], ['carrot', 3], ['berry', 1.8], ['melon', 2.6], ['bean', 3.4], ['pumpkin', 4.2],
    ['sunpetal', 0], ['carrot', 0], ['berry', 3], ['melon', 4], ['bean', 0.8], ['pumpkin', 6],
  ];
  layout.forEach(([crop, progress], i) => {
    const col = i % 6, row = Math.floor(i / 6);
    stagePlot(game, col, row, crop, progress, progress > 0, i % 5 === 0);
  });
  // A pest for life, on a growing bed.
  game.plots[1 * 6 + 4].pest = true;
  // A basket with something in it, and coins to show.
  game.harvest.sunpetal = 4; game.harvest.carrot = 3; game.harvest.berry = 2; game.harvest.melon = 1;
  game.coins = 86;
  game.earned = 142;
  game.harvested = 21;
  game.tool = 'can';
  game.selectedCrop = 'sunpetal';
  game.water = 7;
  return game;
}

export const SHOTS = {
  // Cover: Summer day 10, a full garden at every stage, can in hand.
  cover(game) {
    game.day = 10;
    game.weather = 'Sunny';
    return fillDemoGarden(game);
  },
  // Spring morning: fresh planting, rain on the way, pouch full of seeds.
  spring(game) {
    game.day = 2;
    game.weather = 'Rainy';
    stagePlot(game, 0, 0, 'sunpetal', 0.6, true);
    stagePlot(game, 1, 0, 'berry', 0.3, true);
    stagePlot(game, 2, 0, 'bean', 0.2, true);
    stagePlot(game, 0, 1, 'carrot', 0.8, true);
    stagePlot(game, 1, 1, 'sunpetal', 1.4, true);
    stagePlot(game, 3, 2, 'melon', 0.5, true);
    game.seeds.sunpetal = 5; game.seeds.carrot = 4; game.seeds.berry = 3;
    game.seeds.melon = 3; game.seeds.bean = 2; game.seeds.pumpkin = 2;
    game.coins = 44; game.earned = 18; game.tool = 'can'; game.selectedCrop = 'berry';
    return game;
  },
  // Autumn harvest: most beds READY, basket heavy, market prices high.
  harvest(game) {
    game.day = 18;
    game.weather = 'Sunny';
    const layout = [
      ['melon', 4], ['melon', 4], ['pumpkin', 6], ['pumpkin', 6], ['bean', 5], ['bean', 5],
      ['carrot', 3], ['carrot', 3], ['berry', 3], ['berry', 3], ['sunpetal', 2], ['sunpetal', 2],
      ['melon', 3.2], ['pumpkin', 4.8], ['bean', 2.5], ['carrot', 1.6], ['berry', 1.2], ['sunpetal', 0.9],
      ['sunpetal', 0], ['carrot', 0], ['melon', 0], ['berry', 0], ['bean', 0], ['pumpkin', 0],
    ];
    layout.forEach(([crop, progress], i) => {
      stagePlot(game, i % 6, Math.floor(i / 6), crop, progress, true, i % 6 === 0);
    });
    game.harvest.melon = 6; game.harvest.pumpkin = 3; game.harvest.bean = 4;
    game.harvest.carrot = 5; game.harvest.berry = 7; game.harvest.sunpetal = 9;
    game.coins = 173; game.earned = 268; game.harvested = 64;
    game.tool = 'gloves'; game.selectedCrop = 'pumpkin'; game.water = 10;
    return game;
  },
  // Festival eve: Winter day 27, the goal nearly met, garden still working.
  festival(game) {
    game.day = 27;
    game.weather = 'Cloudy';
    const layout = [
      ['carrot', 3], ['carrot', 3], ['sunpetal', 2], ['sunpetal', 1.5], ['berry', 3], ['berry', 2.1],
      ['pumpkin', 6], ['pumpkin', 3.6], ['melon', 4], ['melon', 2.8], ['bean', 5], ['bean', 4.1],
      ['carrot', 1.9], ['sunpetal', 0.7], ['berry', 0.4], ['melon', 1.3], ['bean', 2.9], ['pumpkin', 5.2],
      ['sunpetal', 2], ['carrot', 3], ['berry', 3], ['melon', 4], ['bean', 5], ['pumpkin', 6],
    ];
    layout.forEach(([crop, progress], i) => {
      stagePlot(game, i % 6, Math.floor(i / 6), crop, progress, progress > 0, false);
    });
    game.harvest.carrot = 8; game.harvest.berry = 4; game.harvest.sunpetal = 6;
    game.coins = 214; game.earned = 291; game.harvested = 88;
    game.tool = 'can'; game.selectedCrop = 'carrot'; game.water = 9;
    return game;
  },
};

// Build the scene for ?shot=<name>&seed=<n>. Returns the game, or null for an
// unknown shot name.
export function applyShot(name, seed = 1) {
  const build = SHOTS[name];
  if (!build) return null;
  const game = createGame(seed);
  return build(game);
}
