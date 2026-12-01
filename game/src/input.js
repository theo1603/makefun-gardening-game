// Sunpetal Acres — keyboard and mouse input. Clicks hit plots, tool buttons, seed
// rows (select + buy), the sell button and End Day; keys mirror the same actions.

import { CROPS } from './config.js';
import { plotAtPoint, TOOL, SELL_BTN, SEED_ROW, BTN, SIDE } from './render.js';
import { clickPlot, buySeed, buyCompost, refillCan, sellAll, endDay } from './state.js';

function inside(px, py, rc) {
  return px >= rc.x && px < rc.x + rc.w && py >= rc.y && py < rc.y + rc.h;
}

export function attachInput(canvas, game, ui, sfx, onRestart) {
  function posOf(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1280, y: ((e.clientY - r.top) / r.height) * 720 };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = posOf(e);
    ui.mouse = p;
    ui.hover = plotAtPoint(p.x, p.y);
    ui.hoverTool = inside(p.x, p.y, TOOL.can) ? 'can'
      : inside(p.x, p.y, TOOL.gloves) ? 'gloves'
      : inside(p.x, p.y, TOOL.compost) ? 'compost' : null;
  });

  canvas.addEventListener('mouseleave', () => { ui.mouse = null; ui.hover = null; });

  canvas.addEventListener('click', (e) => {
    const p = posOf(e);
    sfx.ensure();
    if (ui.screen === 'title') {
      if (p.x >= 490 && p.x <= 790 && p.y >= 486 && p.y <= 534) {
        ui.screen = 'play';
        sfx.day();
      }
      return;
    }
    if (game.over) {
      if (p.x >= 490 && p.x <= 790 && p.y >= 430 && p.y <= 478) onRestart();
      return;
    }
    if (handleClick(game, ui, sfx, p)) return;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (ui.screen === 'title' && (k === 'enter' || k === ' ')) { ui.screen = 'play'; sfx.ensure(); sfx.day(); return; }
    if (game.over && k === 'enter') { onRestart(); return; }
    if (ui.screen !== 'play' || game.over) return;
    if (k >= '1' && k <= '6') {
      game.selectedCrop = CROPS[Number(k) - 1].id;
      ui.toast = `Selected ${CROPS[Number(k) - 1].name} seeds`;
      ui.toastAt = performance.now();
      sfx.plant();
    } else if (k === 'w') { game.tool = 'can'; }
    else if (k === 'g') { game.tool = 'gloves'; }
    else if (k === 'c') { game.tool = 'compost'; }
    else if (k === 'r') { if (refillCan(game)) sfx.water(); else sfx.error(); }
    else if (k === 'm') { sfx.muted = !sfx.muted; ui.toast = sfx.muted ? 'Sound off' : 'Sound on'; ui.toastAt = performance.now(); }
    else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      endDay(game);
      if (game.over) sfx.win(); else sfx.day();
    }
  });
}

// One click while playing. Returns true when the click was consumed.
export function handleClick(game, ui, sfx, p) {
  // End Day.
  if (inside(p.x, p.y, BTN.endDay)) {
    endDay(game);
    if (game.over) sfx.win(); else sfx.day();
    return true;
  }
  // Tool buttons.
  if (inside(p.x, p.y, TOOL.can)) { game.tool = 'can'; sfx.water(); return true; }
  if (inside(p.x, p.y, TOOL.gloves)) { game.tool = 'gloves'; sfx.harvest(); return true; }
  if (inside(p.x, p.y, TOOL.compost)) { game.tool = 'compost'; sfx.plant(); return true; }
  // Seed rows: left part selects, the Buy button buys.
  for (let i = 0; i < CROPS.length; i++) {
    const y = SEED_ROW.y0 + i * SEED_ROW.h;
    const row = { x: SEED_ROW.x, y: y - 2, w: SIDE.w - 16, h: SEED_ROW.h };
    if (!inside(p.x, p.y, row)) continue;
    const buy = { x: SEED_ROW.x + 318, y: y + 1, w: 104, h: 22 };
    if (inside(p.x, p.y, buy)) {
      if (buySeed(game, CROPS[i].id)) sfx.coin(); else sfx.error();
    } else {
      game.selectedCrop = CROPS[i].id;
      ui.toast = `Selected ${CROPS[i].name} seeds — click a bed to plant`;
      ui.toastAt = performance.now();
      sfx.plant();
    }
    return true;
  }
  // Sell all.
  if (inside(p.x, p.y, SELL_BTN)) {
    if (sellAll(game) > 0) sfx.coin(); else sfx.error();
    return true;
  }
  // A garden bed.
  const plot = plotAtPoint(p.x, p.y);
  if (plot) {
    const cell = game.plots[plot.row * 6 + plot.col];
    const wasEmpty = cell.crop === null;
    const wasWatered = cell.watered;
    const did = clickPlot(game, plot.col, plot.row);
    if (did) {
      if (wasEmpty) sfx.plant();
      else if (!wasWatered && cell.watered) { sfx.water(); ui.watering = true; setTimeout(() => { ui.watering = false; }, 450); }
      else sfx.harvest();
    } else sfx.error();
    return true;
  }
  return false;
}
