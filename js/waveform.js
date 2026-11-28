// Gold/white frequency bars on both sides of the calendar.
import { audio, readFrequencies } from "./audio.js";

const BAR_COUNT = 22;
const levels = new Array(BAR_COUNT).fill(0);
const frameListeners = [];
let canvases = [];
let running = false;

// Subscribe to every animation frame: fn(active, freqData).
// Used by the win message to pulse on the beat.
export function onFrame(fn) {
  frameListeners.push(fn);
}

export function initWaveform() {
  canvases = [document.getElementById("waveLeft"), document.getElementById("waveRight")];
  sizeCanvases();
  window.addEventListener("resize", sizeCanvases);
  audio.addEventListener("play", startLoop);
}

function sizeCanvases() {
  const dpr = window.devicePixelRatio || 1;
  canvases.forEach((c) => {
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * dpr);
    c.height = Math.round(r.height * dpr);
  });
  draw();
}

// Map the spectrum onto the bars and ease each bar toward its target.
function updateLevels(freqData) {
  // Use the lower ~70% of the spectrum (the top bins are mostly silent),
  // spread on a slightly logarithmic scale so bass doesn't dominate.
  const usable = freqData ? Math.floor(freqData.length * 0.7) : 0;
  for (let i = 0; i < BAR_COUNT; i++) {
    let target = 0;
    if (freqData) {
      const from = Math.floor(Math.pow(i / BAR_COUNT, 1.6) * usable);
      const to = Math.max(from + 1, Math.floor(Math.pow((i + 1) / BAR_COUNT, 1.6) * usable));
      let sum = 0;
      for (let b = from; b < to; b++) sum += freqData[b];
      target = sum / (to - from) / 255;
    }
    levels[i] += (target - levels[i]) * (target > levels[i] ? 0.55 : 0.18);
  }
}

function draw() {
  canvases.forEach((c, side) => {
    const ctx = c.getContext("2d");
    const W = c.width;
    const H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (!W || !H) return;

    const slot = W / BAR_COUNT;
    const barW = Math.max(2, slot * 0.55);
    const minH = Math.max(3, H * 0.025);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#f2c14e");
    grad.addColorStop(0.5, "#ffffff");
    grad.addColorStop(1, "#f2c14e");
    ctx.fillStyle = grad;
    ctx.shadowColor = "rgba(242, 193, 78, 0.7)";
    ctx.shadowBlur = barW * 1.2;

    for (let i = 0; i < BAR_COUNT; i++) {
      // Bass sits next to the calendar on both sides (mirror image).
      const col = side === 0 ? BAR_COUNT - 1 - i : i;
      const h = Math.max(minH, levels[i] * H * 0.96);
      const x = col * slot + (slot - barW) / 2;
      const y = (H - h) / 2;
      const r = Math.min(barW / 2, h / 2);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, barW, h, r);
      else ctx.rect(x, y, barW, h);
      ctx.fill();
    }
  });
}

// Runs while audio plays, then until the bars have settled back to rest.
function startLoop() {
  if (running) return;
  running = true;
  const tick = () => {
    const freqData = readFrequencies();
    const active = freqData !== null;
    updateLevels(freqData);
    draw();
    frameListeners.forEach((fn) => fn(active, freqData));
    const settled = levels.every((l) => l < 0.002);
    if (active || !settled) {
      requestAnimationFrame(tick);
    } else {
      running = false;
    }
  };
  requestAnimationFrame(tick);
}
