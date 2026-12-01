// input.js — mouse and keyboard: pick seeds, take the can, click a bed to
// plant or water, click a ripe crop to pick it, Space to end the day.
import { CROPS } from './crops.js';
import { plotRects } from './render.js';
import { LAYOUT } from './config.js';
import { sfx, ensureAudio, setMuted, isMuted, startMusic } from './audio.js';

export function plotAt(x, y) {
  const rects = plotRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function seedCardAt(x, y) {
  if (y < 582 || y > 678) return -1;
  const i = Math.floor((x - 18) / 108);
  if (i < 0 || i >= CROPS.length) return -1;
  if (x < 18 + i * 108 || x > 18 + i * 108 + 96) return -1;
  return i;
}

export function endDayButtonAt(x, y) {
  return x >= 1120 && x <= 1262 && y >= 596 && y <= 648;
}

// The [Buy +] strip at the bottom of a seed card.
function buyStripAt(x, y, cardIndex) {
  const cx = 18 + cardIndex * 108;
  return x >= cx && x <= cx + 96 && y >= 660 && y <= 678;
}

export function bindInput(canvas, game) {
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    game.ui.mouse = p;
    game.ui.mouseInside = true;
    game.ui.hoverPlot = game.ui.phase === 'day' ? plotAt(p.x, p.y) : -1;
    game.ui.hoverEndDay = game.ui.phase === 'day' && endDayButtonAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => { game.ui.mouseInside = false; game.ui.hoverPlot = -1; });

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    startMusic();
    const p = toLocal(e);
    if (game.ui.phase === 'title') { game.startDay(); return; }
    if (game.ui.phase === 'night') { game.beginNextDay(); return; }
    if (endDayButtonAt(p.x, p.y)) { game.endDay(); return; }
    const card = seedCardAt(p.x, p.y);
    if (card >= 0) {
      const crop = CROPS[card];
      if (buyStripAt(p.x, p.y, card)) { game.buySeed(crop.id); return; }
      game.selectSeed(crop.id);
      return;
    }
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) {
      game.useToolOnPlot(plot);
      game.ui.pouring = game.ui.tool === 'can';
      setTimeout(() => { game.ui.pouring = false; }, 350);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    ensureAudio();
    startMusic();
    const k = e.key.toLowerCase();
    if (k === 'm') {
      const m = setMuted(!isMuted());
      game.say(m ? 'Sound off' : 'Sound on');
      return;
    }
    if (k === 'h') { game.ui.showHelp = !game.ui.showHelp; return; }
    if (game.ui.showHelp) { if (k === 'escape') game.ui.showHelp = false; return; }
    if (game.ui.phase === 'title') {
      if (k === 'enter' || k === ' ') { e.preventDefault(); game.startDay(); }
      return;
    }
    if (game.ui.phase === 'night') {
      if (k === ' ' || k === 'enter') { e.preventDefault(); game.beginNextDay(); }
      return;
    }
    if (k >= '1' && k <= '6') { game.selectSeed(CROPS[Number(k) - 1].id); return; }
    if (k === 'c') { game.selectCan(); return; }
    if (k === 'b') { game.buySeed(game.ui.selectedCrop); return; }
    if (k === ' ' || k === 'enter') { e.preventDefault(); game.endDay(); return; }
    if (k === 'r') { game.resetGarden(); return; }
  });
}
