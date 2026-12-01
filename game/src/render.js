// render.js — draws the whole hollow on one canvas: sky, beds, plants at
// every stage of growth, the watering can in the gardener's hand, and the
// tidy interface that leaves the beds as the hero.
import { VIEW, LAYOUT, BEDS, PLOTS_PER_BED, PLOT_GAP, SEASON_DAYS } from './config.js';
import { CROPS, STAGE_NAMES, isMature, daysToRipe } from './crops.js';
import { moistureFrac, moistureLabel } from './soil.js';
import { WEATHER_LABEL } from './seasons.js';

// Plot rectangles, computed once from the layout.
export function plotRects() {
  const g = LAYOUT.garden;
  const bedW = g.w;
  const bedH = (g.h - (BEDS - 1) * 18) / BEDS;
  const plotW = (bedW - (PLOTS_PER_BED - 1) * PLOT_GAP) / PLOTS_PER_BED;
  const rects = [];
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      rects.push({
        bed: b, plot: p,
        x: g.x + p * (plotW + PLOT_GAP),
        y: g.y + b * (bedH + 18),
        w: plotW, h: bedH,
      });
    }
  }
  return rects;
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

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// One plant, drawn for its stage: seed dots, a sprout, a leafy stem, buds,
// then the crop itself, big and unmistakable.
function drawPlant(ctx, crop, stage, cx, baseY, size, wilted, t) {
  const sway = Math.sin(t / 700 + cx) * (stage >= 2 ? 2 : 0);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#5a3a22';
    circle(ctx, -8, -4, 3); circle(ctx, 6, -6, 3); circle(ctx, 0, -2, 3);
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(-14, -1, 28, 3);
  } else {
    const h = [0, 16, 30, 44, 52][stage] * (size / 52);
    const stemCol = wilted ? '#8a7a4a' : crop.leaf;
    ctx.strokeStyle = stemCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -h * 0.5, 0, -h);
    ctx.stroke();
    // Leaves at every stage past sprout.
    if (stage >= 1) {
      ctx.fillStyle = stemCol;
      ellipse(ctx, -10, -h * 0.45, 11, 5);
      ellipse(ctx, 10, -h * 0.6, 11, 5);
    }
    if (stage >= 2) {
      ellipse(ctx, -12, -h * 0.8, 12, 5);
      ellipse(ctx, 12, -h * 0.85, 12, 5);
    }
    if (stage === 3) {
      // Buds: the crop's flower colour, closed tight.
      ctx.fillStyle = crop.flower;
      circle(ctx, -6, -h - 4, 5); circle(ctx, 6, -h - 4, 5); circle(ctx, 0, -h - 9, 6);
    }
    if (stage >= 4) {
      // The ripe crop itself, drawn big so it reads at a glance.
      ctx.fillStyle = crop.colour;
      if (crop.id === 'dewmelon') {
        ellipse(ctx, 0, -h - 12, 20, 15);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ellipse(ctx, -6, -h - 17, 8, 4);
      } else if (crop.id === 'emberroot') {
        ellipse(ctx, 0, -h - 10, 13, 16);
        ctx.fillStyle = crop.flower;
        circle(ctx, 0, -h - 30, 7);
      } else if (crop.id === 'moonpetal') {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ellipse(ctx, Math.cos(a) * 11, -h - 12 + Math.sin(a) * 11, 8, 5);
        }
        ctx.fillStyle = '#ffe27a';
        circle(ctx, 0, -h - 12, 6);
      } else {
        circle(ctx, -11, -h - 8, 8); circle(ctx, 11, -h - 8, 8); circle(ctx, 0, -h - 16, 9);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        circle(ctx, -13, -h - 11, 3); circle(ctx, -2, -h - 19, 3);
      }
      // A soft glow says "ready to pick".
      ctx.strokeStyle = 'rgba(255, 235, 120, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -h - 10, 30 + Math.sin(t / 300) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The watering can, drawn at the mouse: tilted, spout down, ready to pour.
export function drawWateringCan(ctx, x, y, pouring, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.35 : -0.12);
  ctx.fillStyle = '#3f7fbf';
  rr(ctx, -26, -16, 44, 32, 8); ctx.fill();
  ctx.fillStyle = '#2f6399';
  ctx.fillRect(-26, -16, 44, 8);
  ctx.strokeStyle = '#2f6399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(18, -8); ctx.lineTo(38, 6); ctx.stroke();
  ctx.fillStyle = '#7fb3e0';
  circle(ctx, 40, 8, 6);
  ctx.strokeStyle = '#2f6399';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-28, 0, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  if (pouring) {
    ctx.fillStyle = 'rgba(120, 190, 255, 0.85)';
    for (let i = 0; i < 5; i++) {
      const dy = ((t / 12 + i * 13) % 46);
      circle(ctx, 38 + (i % 2) * 8 - 4, 16 + dy, 2.5);
    }
  }
  ctx.restore();
}

function drawSeedPouch(ctx, x, y, crop, count, selected, afford) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = selected ? '#fff6d8' : '#fdfbf3';
  ctx.strokeStyle = selected ? '#e8a100' : '#cbb98f';
  ctx.lineWidth = selected ? 3 : 1.5;
  rr(ctx, 0, 0, 96, 96, 10); ctx.fill(); ctx.stroke();
  // Seed packet art: the crop's colour as a little sprout badge.
  ctx.fillStyle = crop.colour;
  circle(ctx, 48, 30, 14);
  ctx.fillStyle = crop.leaf;
  ellipse(ctx, 38, 44, 9, 4); ellipse(ctx, 58, 44, 9, 4);
  ctx.fillStyle = '#4a3b28';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(crop.short, 48, 66);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = afford ? '#4a3b28' : '#b03a2a';
  ctx.fillText(`x${count}  ·  ${crop.seedCost}c`, 48, 82);
  ctx.fillStyle = '#7a6a4a';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('[Buy +]', 48, 90);
  ctx.restore();
}

export function drawGame(ctx, state, ui, t) {
  const cal = state.calendar;
  const season = cal.season;
  const night = ui.phase === 'night';

  // --- sky and grass, tinted by the season ---
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, night ? '#1d2440' : season.sky);
  sky.addColorStop(0.45, night ? '#2c3355' : '#eef7e0');
  sky.addColorStop(0.45, night ? '#26303f' : season.grass);
  sky.addColorStop(1, night ? '#1c2418' : '#5da24a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Sun or moon, clouds, and a few butterflies in daylight.
  if (!night) {
    ctx.fillStyle = '#ffdf5e';
    circle(ctx, 1150, 46, 26);
    ctx.fillStyle = 'rgba(255, 223, 94, 0.35)';
    circle(ctx, 1150, 46, 36);
  } else {
    ctx.fillStyle = '#f2f0d8';
    circle(ctx, 1150, 46, 22);
    ctx.fillStyle = '#d8d4ae';
    circle(ctx, 1142, 40, 5); circle(ctx, 1158, 52, 4);
  }
  ctx.fillStyle = night ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t / 90 + i * 430) % 1400) - 100;
    ellipse(ctx, cx, 34 + i * 14, 34, 12);
    ellipse(ctx, cx + 24, 38 + i * 14, 26, 10);
  }
  if (!night && state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(140, 190, 255, 0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 67 + (t / 8) % 60) % 1280;
      const ry = (i * 131 + t / 4) % 720;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }
  if (!night) {
    for (const b of state.butterflies) {
      const bx = (b.x + t * b.speed / 100) % 1280;
      const by = b.y + Math.sin(t / 500 + b.phase) * 12;
      ctx.fillStyle = b.colour;
      ellipse(ctx, bx - 5, by, 6, 4);
      ellipse(ctx, bx + 5, by, 6, 4);
    }
  }

  // --- top bar: name, coins, day, goal ---
  ctx.fillStyle = 'rgba(40, 32, 18, 0.88)';
  rr(ctx, 0, 0, VIEW.w, 62, 0); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌙 Moonpetal Hollow', 18, 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`🪙 ${state.coins} coins`, 330, 39);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Day ${cal.dayInSeason} of ${SEASON_DAYS} · ${season.name} · Year ${cal.year}`, 520, 39);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.seasonEarned >= 150 ? '#9fe870' : '#ffe9a8';
  ctx.fillText(`Season goal: ${state.seasonEarned}/150c ${state.seasonEarned >= 150 ? '★' : ''}`, 1262, 39);
  ctx.textAlign = 'left';

  // --- season calendar strip: ten days, today lit, favoured crops named ---
  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  ctx.fillRect(0, 62, VIEW.w, 44);
  ctx.fillStyle = '#5a4a2a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${season.name} calendar:`, 18, 90);
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = 190 + (d - 1) * 34;
    const isToday = d === cal.dayInSeason;
    const isPast = d < cal.dayInSeason;
    ctx.fillStyle = isToday ? '#e8a100' : isPast ? '#c9bfa5' : '#fff';
    ctx.strokeStyle = '#a08c5a';
    rr(ctx, x, 72, 28, 24, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isToday ? '#fff' : '#4a3b28';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + 14, 89);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a5a1a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Favoured this season: ${season.favours.map((id) => CROPS.find((c) => c.id === id).name).join(' + ')} — grow 1 day faster, sell +50%`, 560, 90);
  ctx.fillStyle = '#5a4a2a';
  ctx.textAlign = 'right';
  ctx.fillText(`Weather: ${WEATHER_LABEL[state.weather]}`, 1262, 90);
  ctx.textAlign = 'left';

  // --- garden beds ---
  const rects = plotRects();
  ctx.fillStyle = 'rgba(255, 251, 235, 0.55)';
  rr(ctx, LAYOUT.garden.x - 16, LAYOUT.garden.y - 12, LAYOUT.garden.w + 32, LAYOUT.garden.h + 24, 18);
  ctx.fill();
  rects.forEach((r, i) => {
    const plot = state.plots[i];
    // Bed soil: darker when damp, pale when parched.
    const damp = moistureFrac(plot.soil);
    ctx.fillStyle = damp >= 0.3 ? '#6b4a2a' : '#8a6a44';
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let s = 0; s < 3; s++) {
      ctx.fillRect(r.x + 12, r.y + 22 + s * 34, r.w - 24, 3);
    }
    // Moisture bar + label.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, r.x + 10, r.y + r.h - 22, r.w - 20, 8, 4); ctx.fill();
    ctx.fillStyle = damp >= 0.7 ? '#4fa8e8' : damp >= 0.3 ? '#7fc4e8' : '#d8a05a';
    rr(ctx, r.x + 10, r.y + r.h - 22, (r.w - 20) * damp, 8, 4); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(moistureLabel(plot.soil.moisture), r.x + r.w - 10, r.y + r.h - 26);
    ctx.textAlign = 'left';

    if (plot.planting) {
      const crop = CROPS.find((c) => c.id === plot.planting.cropId);
      drawPlant(ctx, crop, plot.planting.stage, r.x + r.w / 2, r.y + r.h - 30, 52, plot.planting.wilted, t);
      // Stage name + days left, small, above the soil line.
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const ripe = isMature(plot.planting);
      ctx.fillText(ripe ? 'READY! Click to pick' : `${crop.name} · ${STAGE_NAMES[plot.planting.stage]}`, r.x + r.w / 2, r.y + 16);
      ctx.textAlign = 'left';
      if (plot.planting.wilted) {
        ctx.fillStyle = '#ffb347';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText('💧 thirsty!', r.x + 10, r.y + 16);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed — plant a seed', r.x + r.w / 2, r.y + r.h / 2);
      ctx.textAlign = 'left';
    }
    // Hover highlight.
    if (ui.hoverPlot === i) {
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14); ctx.stroke();
    }
  });

  // --- bottom bar: seed inventory, harvest inventory, tools, End Day ---
  ctx.fillStyle = 'rgba(40, 32, 18, 0.92)';
  ctx.fillRect(0, LAYOUT.bottomBar.y, VIEW.w, LAYOUT.bottomBar.h);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SEEDS — click to pick, [Buy +] to buy more', 18, 574);
  CROPS.forEach((crop, i) => {
    const x = 18 + i * 108;
    drawSeedPouch(ctx, x, 582, crop, state.seeds[crop.id] || 0, ui.selectedCrop === crop.id && ui.tool === 'seed', state.coins >= crop.seedCost);
  });
  // Harvest inventory.
  const hx = 700;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('HARVEST — this season', hx, 574);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  let hy = 596;
  const harvested = CROPS.filter((c) => (state.harvested[c.id] || 0) > 0);
  if (harvested.length === 0) {
    ctx.fillStyle = '#cbb98f';
    ctx.fillText('Nothing picked yet — ripe crops glow.', hx, hy + 6);
  } else {
    for (const c of harvested.slice(0, 2)) {
      ctx.fillStyle = c.colour;
      circle(ctx, hx + 8, hy, 6);
      ctx.fillStyle = '#fff';
      ctx.fillText(`${c.name} x${state.harvested[c.id]}`, hx + 20, hy + 5);
      hy += 22;
    }
    if (harvested.length > 2) {
      ctx.fillStyle = '#cbb98f';
      ctx.fillText(`+ ${harvested.length - 2} more kinds`, hx, hy + 5);
    }
  }
  ctx.fillStyle = '#9fe870';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Earned this season: ${state.seasonEarned}c`, hx, 668);

  // Tool indicator + End Day button.
  const bx = 1000;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('IN HAND', bx, 574);
  drawWateringCan(ctx, bx + 28, 612, false, t);
  ctx.fillStyle = '#fff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.tool === 'can' ? 'Watering can [C]' : `${(CROPS.find((c) => c.id === ui.selectedCrop) || {}).name || ''} seeds [1–6]`, bx + 28, 650);
  ctx.fillStyle = '#cbb98f';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click a bed to use it.', bx + 28, 668);
  ctx.textAlign = 'left';

  // End Day button.
  ctx.fillStyle = ui.hoverEndDay ? '#ffb347' : '#e8a100';
  rr(ctx, 1120, 596, 142, 52, 10); ctx.fill();
  ctx.fillStyle = '#3a2a10';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day', 1191, 621);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('[Space]', 1191, 639);
  ctx.textAlign = 'left';

  // Help line.
  ctx.fillStyle = '#cbb98f';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Keys: 1–6 seeds · C watering can · Space end day · B buy a seed · M mute · H help', 18, 706);

  // --- watering can cursor ---
  if (ui.mouseInside && ui.phase === 'day') {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y, ui.pouring, t);
  }

  // --- toasts ---
  ui.toasts.forEach((toast, i) => {
    const alpha = Math.max(0, Math.min(1, toast.life / 40));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(40, 32, 18, 0.9)';
    const w = ctx.measureText(toast.text).width + 28;
    rr(ctx, (VIEW.w - w) / 2, 120 + i * 34, w, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, VIEW.w / 2, 139 + i * 34);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  });

  // --- night summary overlay ---
  if (night && ui.nightReport) {
    ctx.fillStyle = 'rgba(20, 18, 40, 0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fdfbf3';
    rr(ctx, 340, 150, 600, 380, 16); ctx.fill();
    ctx.fillStyle = '#4a3b28';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ui.nightReport.title, 640, 200);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#5a4a2a';
    ui.nightReport.lines.forEach((line, i) => {
      ctx.fillText(line, 640, 244 + i * 32);
    });
    ctx.fillStyle = '#e8a100';
    rr(ctx, 520, 440, 240, 48, 10); ctx.fill();
    ctx.fillStyle = '#3a2a10';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Start the new day [Space]', 640, 470);
    ctx.textAlign = 'left';
  }

  // --- help overlay ---
  if (ui.showHelp) {
    ctx.fillStyle = 'rgba(20, 18, 40, 0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fdfbf3';
    rr(ctx, 340, 120, 600, 440, 16); ctx.fill();
    ctx.fillStyle = '#4a3b28';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('How to garden', 640, 170);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#5a4a2a';
    const lines = [
      'Pick a seed (1–6), click an empty bed to plant it.',
      'Take the watering can (C) and click a bed to water it.',
      'Crops only grow on watered soil — moisture lasts',
      'across days, so water ahead of a dry spell.',
      'Ripe crops glow gold: click them to harvest for coins.',
      'Each season favours two crops: they grow faster',
      'and sell for half again. Plant for the season!',
      'Rain waters every bed for free. End the day',
      'with Space when you are done. Earn 150 coins',
      'in a season to win the season bonus.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 212 + i * 28));
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Press H to close', 640, 530);
    ctx.textAlign = 'left';
  }

  // --- title card at the very start ---
  if (ui.phase === 'title') {
    ctx.fillStyle = 'rgba(20, 18, 40, 0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fdfbf3';
    rr(ctx, 290, 170, 700, 330, 18); ctx.fill();
    ctx.fillStyle = '#4a3b28';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙 Moonpetal Hollow', 640, 240);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#5a4a2a';
    ctx.fillText('A little garden game about water, patience and seasons.', 640, 280);
    ctx.fillText('Plant six crops, mind the soil, and chase the season’s favourites.', 640, 308);
    ctx.fillStyle = '#e8a100';
    rr(ctx, 520, 340, 240, 52, 10); ctx.fill();
    ctx.fillStyle = '#3a2a10';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Start gardening [Enter]', 640, 373);
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Mouse + keyboard · sound on · progress saves itself', 640, 430);
    ctx.textAlign = 'left';
  }
}
