// Sunpetal Acres — canvas renderer. Draws the header, the season calendar, the
// garden beds, the sidebar (tools, seeds, harvest, market, goal) and the
// title / festival overlays. Everything is drawn with canvas shapes — the art
// is original to this game.

import { CROPS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY,
  cropById, seasonOfDay } from './config.js';
import { COLS, ROWS, isMature, growthStage } from './state.js';

export const W = 1280;
export const H = 720;

// Layout (shared with input.js for hit-testing).
export const PLOT = { x0: 24, y0: 116, w: 116, h: 128, gapX: 12, gapY: 14 };
export const SIDE = { x: 816, w: 448 };
export const BTN = { endDay: { x: 1064, y: 10, w: 192, h: 36 } };
export const SEED_ROW = { x: 828, y0: 236, h: 26 };
export const TOOL = {
  can: { x: 828, y: 140, w: 138, h: 40 },
  gloves: { x: 974, y: 140, w: 138, h: 40 },
  compost: { x: 1120, y: 140, w: 132, h: 40 },
  refill: { x: 828, y: 140, w: 0, h: 0 }, // refill lives on the can's water bar
};
export const SELL_BTN = { x: 828, y: 548, w: 424, h: 28 };
export const SHOP = { x: 828, y: 0, w: 0, h: 0 }; // buy buttons sit on seed rows

export function plotRect(col, row) {
  return {
    x: PLOT.x0 + col * (PLOT.w + PLOT.gapX),
    y: PLOT.y0 + row * (PLOT.h + PLOT.gapY),
    w: PLOT.w, h: PLOT.h,
  };
}

export function plotAtPoint(px, py) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const rc = plotRect(c, r);
      if (px >= rc.x && px < rc.x + rc.w && py >= rc.y && py < rc.y + rc.h) return { col: c, row: r };
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, colour, align = 'left', baseline = 'alphabetic', maxWidth) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (maxWidth !== undefined) ctx.fillText(s, x, y, maxWidth);
  else ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,253,240,0.94)') {
  ctx.save();
  ctx.shadowColor = 'rgba(30,50,20,0.25)';
  ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,110,60,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
}

// --- plants ----------------------------------------------------------------

function drawLeaves(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(x - s * 0.35, y, s * 0.45, s * 0.22, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.35, y, s * 0.45, s * 0.22, 0.5, 0, Math.PI * 2); ctx.fill();
}

export function drawPlant(ctx, crop, stage, cx, baseY, s, t, mature) {
  const sway = Math.sin(t / 700 + cx * 0.13) * (stage >= 2 ? 2 : 0);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    // Seeds: three pale dots in the soil.
    ctx.fillStyle = '#d9b380';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(dx, -4, 3.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.stroke();
    drawLeaves(ctx, 0, -15, 14, crop.leaf);
  } else if (stage === 2) {
    // Growing: a bushy plant, crop-coloured buds.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
    drawLeaves(ctx, 0, -22, 26, crop.leaf);
    drawLeaves(ctx, 0, -12, 20, crop.leaf);
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.arc(-9, -30, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -30, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    drawMatureCrop(ctx, crop, s, t, mature);
  }
  ctx.restore();
}

function drawMatureCrop(ctx, crop, s, t, mature) {
  const pulse = mature ? 1 + Math.sin(t / 300) * 0.04 : 1;
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
  if (crop.id === 'sunpetal') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    drawLeaves(ctx, 0, -16, 24, crop.leaf);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.bloom;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 13, -38 + Math.sin(a) * 13, 8, 5, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.heart;
    ctx.beginPath(); ctx.arc(0, -38, 8, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'carrot') {
    drawLeaves(ctx, 0, -34, 30, crop.leaf);
    drawLeaves(ctx, 0, -26, 24, '#6fbf7f');
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.heart;
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(5, -12); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
  } else if (crop.id === 'berry') {
    drawLeaves(ctx, 0, -20, 30, crop.leaf);
    drawLeaves(ctx, 0, -10, 24, crop.leaf);
    for (const [dx, dy] of [[-12, -26], [10, -30], [0, -18], [-4, -34]]) {
      ctx.fillStyle = crop.bloom;
      ctx.beginPath(); ctx.arc(dx, dy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.heart;
      ctx.beginPath(); ctx.arc(dx - 2, dy - 2, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'melon') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    drawLeaves(ctx, 0, -14, 26, crop.leaf);
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.ellipse(0, -8, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.heart; ctx.lineWidth = 2;
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(dx, -19); ctx.lineTo(dx, 3); ctx.stroke(); }
  } else if (crop.id === 'bean') {
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-14, -24, -6, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(14, -24, 6, -44); ctx.stroke();
    drawLeaves(ctx, -6, -30, 20, crop.leaf);
    drawLeaves(ctx, 6, -22, 18, crop.leaf);
    ctx.fillStyle = crop.bloom;
    for (const [dx, dy] of [[-10, -40], [8, -44], [0, -34]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 6, 9, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke();
    drawLeaves(ctx, 0, -12, 24, crop.leaf);
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.ellipse(0, -4, 21, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.heart; ctx.lineWidth = 2;
    for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(dx, -18); ctx.quadraticCurveTo(dx + 3, -4, dx, 10); ctx.stroke(); }
    ctx.fillStyle = '#7a4a1f';
    ctx.fillRect(-2, -24, 4, 8);
  }
}

// --- the whole frame ---------------------------------------------------------

export function render(ctx, game, ui, t) {
  const { season, dayInSeason } = seasonOfDay(Math.min(game.day, TOTAL_DAYS));
  drawSky(ctx, season, game.weather, t);
  drawHeader(ctx, game, season, dayInSeason);
  drawCalendar(ctx, game);
  drawGarden(ctx, game, ui, t);
  drawSidebar(ctx, game, ui);
  drawHint(ctx, game, ui);
  if (game.weather === 'Rainy' && !game.over) drawRain(ctx, t);
  drawCursorTool(ctx, game, ui, t);
  if (ui.screen === 'title') drawTitle(ctx, game);
  if (game.over) drawFestival(ctx, game);
  if (ui.toast) drawToast(ctx, ui, t);
}

function drawSky(ctx, season, weather, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.55, '#cfe8b0');
  g.addColorStop(1, '#8ec97a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Distant hills.
  ctx.fillStyle = 'rgba(90,150,80,0.35)';
  ctx.beginPath(); ctx.moveTo(0, 130); ctx.quadraticCurveTo(320, 70, 640, 120);
  ctx.quadraticCurveTo(960, 165, 1280, 100); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  // Sun or clouds.
  if (weather !== 'Rainy') {
    const sx = 1180, sy = 34;
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(sx, sy, 20 + Math.sin(t / 900) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,74,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t / 4000;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26);
      ctx.lineTo(sx + Math.cos(a) * 34, sy + Math.sin(a) * 34); ctx.stroke();
    }
  }
}

function drawHeader(ctx, game, season, dayInSeason) {
  ctx.fillStyle = 'rgba(28,48,24,0.82)';
  ctx.fillRect(0, 0, W, 56);
  text(ctx, '☀ Sunpetal Acres', 20, 36, '700 26px "Trebuchet MS", Verdana, sans-serif', '#ffe9a8');
  text(ctx, `Day ${Math.min(game.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  ·  ${season.id} ${dayInSeason}/7  ·  ${game.weather}`,
    300, 35, '600 17px "Trebuchet MS", Verdana, sans-serif', '#eaf7d8');
  // Coins.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(700, 28, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '¢', 700, 33, '700 16px "Trebuchet MS", Verdana, sans-serif', '#7a4a1f', 'center');
  text(ctx, `${game.coins}`, 720, 35, '700 22px "Trebuchet MS", Verdana, sans-serif', '#ffffff');
  text(ctx, `earned ${game.earned} / ${GOAL_COINS}`, 780, 35, '600 14px "Trebuchet MS", Verdana, sans-serif', '#cfe8b0');
  // End Day button.
  const b = BTN.endDay;
  const hov = false;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fillStyle = hov ? '#ff9f1c' : '#e07b39';
  ctx.fill(); ctx.restore();
  text(ctx, 'End Day  ⏎', b.x + b.w / 2, b.y + 25, '700 17px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');
  text(ctx, 'M: sound', 1000, 35, '600 13px "Trebuchet MS", Verdana, sans-serif', '#9db98a');
}

function drawCalendar(ctx, game) {
  const x0 = 20, y = 62, cellW = 26, cellH = 30, gap = 4;
  text(ctx, 'SEASON CALENDAR', x0, y + 21, '700 13px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  let x = 168;
  for (let s = 0; s < SEASONS.length; s++) {
    const season = SEASONS[s];
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const isToday = day === Math.min(game.day, TOTAL_DAYS) && !game.over;
      const isPast = day < game.day || game.over;
      rr(ctx, x, y + 2, cellW, 24, 5);
      ctx.fillStyle = isToday ? '#ffffff' : season.colour;
      ctx.globalAlpha = isPast && !isToday ? 0.45 : 0.95;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isToday ? '#e07b39' : 'rgba(60,80,40,0.5)';
      ctx.lineWidth = isToday ? 3 : 1;
      ctx.stroke();
      text(ctx, `${d + 1}`, x + cellW / 2, y + 19, '700 13px "Trebuchet MS", Verdana, sans-serif',
        isToday ? '#c2571a' : '#243d1e', 'center');
      x += cellW + gap;
    }
    x += 14;
  }
  const { season } = seasonOfDay(Math.min(game.day, TOTAL_DAYS));
  text(ctx, `✦ ${season.id}: ${season.bonus}`, 20, y + 38, '600 13px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  text(ctx, `Goal: earn ${GOAL_COINS} coins by the end of Winter`, 700, y + 38, '600 13px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
}

function drawGarden(ctx, game, ui, t) {
  // Garden bed backdrop.
  panel(ctx, 12, 106, 788, 576, 'rgba(46,90,40,0.28)');
  text(ctx, '🌱  YOUR GARDEN', 28, 130, '700 15px "Trebuchet MS", Verdana, sans-serif', '#f4f1de');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const plot = game.plots[r * COLS + c];
      const rc = plotRect(c, r);
      const hov = ui.hover && ui.hover.col === c && ui.hover.row === r;
      // Soil.
      ctx.save();
      ctx.shadowColor = 'rgba(20,40,15,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
      rr(ctx, rc.x, rc.y, rc.w, rc.h, 12);
      ctx.fillStyle = plot.watered ? '#5d3d24' : '#7a5233';
      ctx.fill(); ctx.restore();
      ctx.strokeStyle = hov ? '#ffd23e' : 'rgba(60,35,15,0.6)';
      ctx.lineWidth = hov ? 3 : 1.5;
      rr(ctx, rc.x, rc.y, rc.w, rc.h, 12); ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(50,28,12,0.35)'; ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        const fy = rc.y + (rc.h / 4) * i;
        ctx.beginPath(); ctx.moveTo(rc.x + 10, fy); ctx.lineTo(rc.x + rc.w - 10, fy); ctx.stroke();
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = growthStage(plot);
        drawPlant(ctx, crop, stage, rc.x + rc.w / 2, rc.y + rc.h - 22, 1, t, isMature(plot));
        // Crop name on the top line; when mature, a gold READY pill sits just
        // below it (clear of the plant, which starts lower in the bed).
        const mature = isMature(plot);
        text(ctx, crop.name, rc.x + 8, rc.y + 16, '700 11px "Trebuchet MS", Verdana, sans-serif', 'rgba(255,255,255,0.92)', 'left', 'alphabetic', rc.w - 16);
        if (mature) {
          ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
          const label = '★ READY!';
          const tw = ctx.measureText(label).width + 12;
          rr(ctx, rc.x + 8, rc.y + 22, tw, 16, 8);
          ctx.fillStyle = '#ffd23e';
          ctx.fill();
          text(ctx, label, rc.x + 8 + tw / 2, rc.y + 34, '700 11px "Trebuchet MS", Verdana, sans-serif', '#7a4a1f', 'center');
        }
        // Growth progress bar along the bottom of the bed.
        const frac = Math.min(1, plot.progress / crop.days);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        rr(ctx, rc.x + 8, rc.y + rc.h - 14, rc.w - 16, 6, 3); ctx.fill();
        ctx.fillStyle = mature ? '#ffd23e' : '#7ec850';
        rr(ctx, rc.x + 8, rc.y + rc.h - 14, (rc.w - 16) * frac, 6, 3); ctx.fill();
        if (plot.watered) text(ctx, '💧', rc.x + rc.w - 10, rc.y + rc.h - 22, '13px sans-serif', '#fff', 'right');
        if (plot.compost) text(ctx, '✦', rc.x + 10, rc.y + rc.h - 22, '13px sans-serif', '#ffd23e');
        if (plot.pest) {
          // Aphid badge in the top-right corner, clear of the name and READY pill.
          text(ctx, '🐛', rc.x + rc.w - 10, rc.y + 34, '700 18px sans-serif', '#ff5a5a', 'right');
          text(ctx, 'click to shoo', rc.x + rc.w / 2, rc.y + 52, '700 10px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');
        }
      } else {
        text(ctx, 'empty bed', rc.x + rc.w / 2, rc.y + rc.h / 2 - 4, '600 12px "Trebuchet MS", Verdana, sans-serif', 'rgba(255,255,255,0.55)', 'center');
        text(ctx, 'click to plant', rc.x + rc.w / 2, rc.y + rc.h / 2 + 14, '600 11px "Trebuchet MS", Verdana, sans-serif', 'rgba(255,255,255,0.4)', 'center');
      }
    }
  }
}

function drawSidebar(ctx, game, ui) {
  const x = SIDE.x, w = SIDE.w;
  // --- Tools ---
  panel(ctx, x, 112, w, 88);
  text(ctx, '🛠  TOOLS — click a tool, then a bed', x + 12, 132, '700 14px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  drawToolButton(ctx, TOOL.can, '🚿 Watering Can', game.tool === 'can', ui.hoverTool === 'can');
  drawToolButton(ctx, TOOL.gloves, '🧤 Harvest Gloves', game.tool === 'gloves', ui.hoverTool === 'gloves');
  drawToolButton(ctx, TOOL.compost, '🌿 Compost ×' + game.compost, game.tool === 'compost', ui.hoverTool === 'compost');
  // Water level bar under the can.
  const bx = TOOL.can.x, by = TOOL.can.y + TOOL.can.h + 6;
  text(ctx, `Water ${game.water}/${CAN_CAPACITY}`, bx, by + 11, '600 12px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  ctx.fillStyle = '#cfe3f2'; rr(ctx, bx + 86, by + 1, 120, 10, 5); ctx.fill();
  ctx.fillStyle = '#3a9bdc'; rr(ctx, bx + 86, by + 1, 120 * (game.water / CAN_CAPACITY), 10, 5); ctx.fill();
  text(ctx, 'R = refill at the pond', bx + 214, by + 11, '600 12px "Trebuchet MS", Verdana, sans-serif', '#5a7a45');

  // --- Seeds ---
  panel(ctx, x, 208, w, 184);
  text(ctx, '🌰  SEED POUCH — click a seed, then a bed (keys 1–6)', x + 12, 228, '700 14px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  CROPS.forEach((crop, i) => {
    const y = SEED_ROW.y0 + i * SEED_ROW.h;
    const selected = game.selectedCrop === crop.id;
    if (selected) {
      rr(ctx, x + 8, y - 2, w - 16, SEED_ROW.h, 6);
      ctx.fillStyle = '#fff3c4'; ctx.fill();
      ctx.strokeStyle = '#e07b39'; ctx.lineWidth = 2; ctx.stroke();
    }
    // Small seed icon: two leaves and a bloom, sized to fit the row.
    drawSeedIcon(ctx, crop, x + 26, y + 13);
    text(ctx, `${i + 1} · ${crop.name}`, x + 48, y + 17, '600 14px "Trebuchet MS", Verdana, sans-serif', '#243d1e');
    text(ctx, crop.favourite === seasonOfDay(game.day).season.id ? `★ ${crop.favourite}` : crop.favourite,
      x + 200, y + 17, '600 12px "Trebuchet MS", Verdana, sans-serif', '#b06a00');
    text(ctx, `×${game.seeds[crop.id]}`, x + 300, y + 17, '700 14px "Trebuchet MS", Verdana, sans-serif', '#243d1e');
    // Buy button.
    const buyX = x + 330;
    rr(ctx, buyX, y + 1, 104, 22, 6);
    ctx.fillStyle = game.coins >= crop.seedCost ? '#57a773' : '#b9c4ae';
    ctx.fill();
    text(ctx, `Buy ${crop.seedCost}¢`, buyX + 52, y + 17, '700 12px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');
  });

  // --- Harvest basket ---
  panel(ctx, x, 400, w, 176);
  text(ctx, '🧺  HARVEST BASKET — sell at today’s market', x + 12, 420, '700 14px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  CROPS.forEach((crop, i) => {
    const y = 428 + i * 19;
    const n = game.harvest[crop.id];
    const price = Math.max(1, Math.round(crop.sell * game.market[crop.id]));
    text(ctx, crop.name, x + 16, y + 14, '600 13px "Trebuchet MS", Verdana, sans-serif', n > 0 ? '#243d1e' : '#8a9a80');
    text(ctx, `×${n}`, x + 180, y + 14, '700 13px "Trebuchet MS", Verdana, sans-serif', n > 0 ? '#243d1e' : '#8a9a80');
    text(ctx, n > 0 ? `${price}¢ each → ${price * n}¢` : `${price}¢ each`, x + 240, y + 14, '600 13px "Trebuchet MS", Verdana, sans-serif', '#5a7a45');
  });
  const b = SELL_BTN;
  const totalItems = CROPS.reduce((s, c) => s + game.harvest[c.id], 0);
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fillStyle = totalItems > 0 ? '#e07b39' : '#b9c4ae';
  ctx.fill();
  text(ctx, totalItems > 0 ? `SELL ALL  (${totalItems} crops)` : 'SELL ALL — basket is empty',
    b.x + b.w / 2, b.y + 19, '700 15px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');

  // --- Market + goal ---
  panel(ctx, x, 584, w, 122);
  text(ctx, '📈  MARKET TODAY', x + 12, 602, '700 14px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  CROPS.forEach((crop, i) => {
    const m = game.market[crop.id];
    const arrow = m > 1 ? '▲' : m < 1 ? '▼' : '•';
    const col = m > 1 ? '#2e7d43' : m < 1 ? '#c0392b' : '#5a7a45';
    text(ctx, `${crop.name} ${arrow} ${Math.round(m * 100)}%`, x + 16 + (i % 3) * 142, 620 + Math.floor(i / 3) * 20,
      '600 11px "Trebuchet MS", Verdana, sans-serif', col);
  });
  text(ctx, `Festival goal: earn ${GOAL_COINS}¢ by Winter’s end — you have ${game.earned}¢`,
    x + 12, 666, '600 13px "Trebuchet MS", Verdana, sans-serif', '#2c4a22');
  ctx.fillStyle = '#e8e2c8'; rr(ctx, x + 12, 676, w - 24, 12, 6); ctx.fill();
  ctx.fillStyle = '#f2b705';
  rr(ctx, x + 12, 676, (w - 24) * Math.min(1, game.earned / GOAL_COINS), 12, 6); ctx.fill();
  text(ctx, `${Math.min(100, Math.round((game.earned / GOAL_COINS) * 100))}%`, x + w - 16, 700, '700 12px "Trebuchet MS", Verdana, sans-serif', '#2c4a22', 'right');
}

function drawSeedIcon(ctx, crop, cx, cy) {
  // A small icon for the seed pouch: two leaves and a bloom, sized to fit a row.
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(cx - 6, cy + 4, 6, 3.5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 6, cy + 4, 6, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crop.bloom;
  ctx.beginPath(); ctx.arc(cx, cy - 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crop.heart;
  ctx.beginPath(); ctx.arc(cx, cy - 3, 2.5, 0, Math.PI * 2); ctx.fill();
}

function drawToolButton(ctx, rc, label, active, hover) {
  rr(ctx, rc.x, rc.y, rc.w, rc.h, 8);
  ctx.fillStyle = active ? '#ffd23e' : hover ? '#eef3d8' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = active ? '#e07b39' : 'rgba(90,110,60,0.5)';
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();
  text(ctx, label, rc.x + rc.w / 2, rc.y + 28, '700 14px "Trebuchet MS", Verdana, sans-serif', '#243d1e', 'center');
}

function drawHint(ctx, game, ui) {
  ctx.fillStyle = 'rgba(28,48,24,0.75)';
  rr(ctx, 12, 688, 788, 24, 8); ctx.fill();
  text(ctx, game.message, 24, 705, '600 14px "Trebuchet MS", Verdana, sans-serif', '#f4f1de');
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(180,210,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173 + t * 0.35) % 1320) - 20;
    const y = ((i * 97 + t * 0.9) % 760) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke();
  }
}

function drawCursorTool(ctx, game, ui, t) {
  if (!ui.mouse || ui.screen !== 'play' || game.over) return;
  const { x, y } = ui.mouse;
  const plot = plotAtPoint(x, y);
  if (game.tool === 'can' && plot) {
    // The watering can in hand, tilted over the bed.
    ctx.save();
    ctx.translate(x + 14, y - 8);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#3a9bdc';
    rr(ctx, -16, -12, 32, 22, 6); ctx.fill();
    ctx.fillStyle = '#2b7cb8';
    ctx.fillRect(14, -6, 16, 5);
    ctx.beginPath(); ctx.arc(-18, -2, 7, 0, Math.PI * 2); ctx.strokeStyle = '#2b7cb8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    if (ui.watering) {
      ctx.fillStyle = '#7ec8f2';
      for (let i = 0; i < 5; i++) {
        const dy = ((t / 12 + i * 9) % 40);
        ctx.beginPath(); ctx.arc(x + 26 + i * 3, y + 8 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawToast(ctx, ui, t) {
  const age = t - ui.toastAt;
  if (age > 2600) return;
  const alpha = age < 200 ? age / 200 : age > 2100 ? Math.max(0, (2600 - age) / 500) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = ctx.measureText(ui.toast).width + 40;
  ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  const tw = ctx.measureText(ui.toast).width + 44;
  rr(ctx, W / 2 - tw / 2, 120, tw, 38, 10);
  ctx.fillStyle = 'rgba(28,48,24,0.92)'; ctx.fill();
  text(ctx, ui.toast, W / 2, 145, '700 16px "Trebuchet MS", Verdana, sans-serif', '#ffe9a8', 'center');
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(20,35,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 130, 700, 420, 'rgba(255,253,240,0.97)');
  text(ctx, '☀ Sunpetal Acres', 640, 200, '700 44px "Trebuchet MS", Verdana, sans-serif', '#2c4a22', 'center');
  text(ctx, 'A gardening game — plant, water, harvest, sell, and throw', 640, 240, '600 18px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
  text(ctx, 'the best Harvest Festival your acres have ever seen.', 640, 264, '600 18px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
  const lines = [
    '🌱  Click a seed in your pouch, then click a bed to plant it.',
    '🚿  Pick the watering can and water each bed — dry soil grows slowly.',
    '🧤  Click a glowing READY crop to harvest it into your basket.',
    '🧺  Sell the basket at the market. Prices move every day — sell high!',
    '🌦  Rain waters every bed for free. Aphids slow growth — click them away.',
    '🏆  Earn 300 coins by the end of Winter (Day 28) to win the festival.',
  ];
  lines.forEach((line, i) => text(ctx, line, 340, 310 + i * 28, '600 16px "Trebuchet MS", Verdana, sans-serif', '#243d1e'));
  rr(ctx, 490, 486, 300, 48, 10);
  ctx.fillStyle = '#e07b39'; ctx.fill();
  text(ctx, '▶  Start Gardening', 640, 517, '700 20px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');
  text(ctx, 'Keys: 1–6 seeds · W can · G gloves · C compost · R refill · Space end day', 640, 580, '600 13px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
}

function drawFestival(ctx, game) {
  ctx.fillStyle = 'rgba(20,35,18,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 150, 620, 380, 'rgba(255,253,240,0.97)');
  if (game.won) {
    text(ctx, '🎉  HARVEST FESTIVAL!  🎉', 640, 220, '700 36px "Trebuchet MS", Verdana, sans-serif', '#c2571a', 'center');
    text(ctx, 'Your acres bloomed and the town feasted!', 640, 258, '600 18px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
  } else {
    text(ctx, '🍂  The Season Ends', 640, 220, '700 36px "Trebuchet MS", Verdana, sans-serif', '#2c4a22', 'center');
    text(ctx, 'A quiet winter. The soil rests — next year will be better.', 640, 258, '600 18px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
  }
  text(ctx, `Coins earned: ${game.earned} / ${GOAL_COINS}`, 640, 310, '700 20px "Trebuchet MS", Verdana, sans-serif', '#243d1e', 'center');
  text(ctx, `Crops harvested: ${game.harvested}   ·   Coins in pocket: ${game.coins}`, 640, 344, '600 16px "Trebuchet MS", Verdana, sans-serif', '#243d1e', 'center');
  text(ctx, game.won ? 'You won the festival! Press Enter to play again.' : 'Press Enter to plant a new year.',
    640, 390, '600 16px "Trebuchet MS", Verdana, sans-serif', '#5a7a45', 'center');
  rr(ctx, 490, 430, 300, 48, 10);
  ctx.fillStyle = '#57a773'; ctx.fill();
  text(ctx, '↻  Play Again', 640, 461, '700 20px "Trebuchet MS", Verdana, sans-serif', '#ffffff', 'center');
}
