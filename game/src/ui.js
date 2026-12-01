// ui.js — the interface state: which tool is in hand, what the mouse is
// over, toasts, and the day/night/title phases. Rendering reads this;
// input writes it.
export function newUi() {
  return {
    phase: 'title', // 'title' | 'day' | 'night'
    tool: 'seed', // 'seed' | 'can'
    selectedCrop: 'sunberry',
    hoverPlot: -1,
    hoverEndDay: false,
    mouse: { x: 640, y: 360 },
    mouseInside: false,
    pouring: false,
    toasts: [], // { text, life }
    nightReport: null,
    showHelp: false,
  };
}

export function toast(ui, text) {
  ui.toasts.push({ text, life: 150 });
  if (ui.toasts.length > 3) ui.toasts.shift();
}

export function tickToasts(ui) {
  for (const t of ui.toasts) t.life -= 1;
  ui.toasts = ui.toasts.filter((t) => t.life > 0);
}
