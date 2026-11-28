// Gentle, slow snowfall on a canvas that sits *behind* the page content,
// so it never covers the title, calendar or waveforms.

const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
const flakes = [];
let W = 0;
let H = 0;
let rafId = null;
let last = 0;

function flakeCount() {
  // Density scales with screen area; capped so it stays light.
  return Math.min(140, Math.round((W * H) / 3000));
}

// Fraction of the screen height over which a flake fades out before melting.
const FADE_ZONE = 0.12;

function makeFlake(randomY) {
  const r = Math.random() * 2.2 + 0.8; // 0.8–3px
  // Each flake melts away at a random depth. Squaring the random number makes
  // shallow depths more likely, so the snow is densest at the top and thins
  // out toward the bottom (a few still make it all the way down).
  const endY = H * (0.55 + 0.95 * Math.random() ** 2);
  return {
    x: Math.random() * W,
    y: randomY ? Math.random() * endY : -r * 2,
    endY,
    r,
    vy: 0.25 + r * 0.16,              // bigger flakes fall a bit faster (still slow)
    swayAmp: Math.random() * 0.5 + 0.2,
    swaySpeed: Math.random() * 0.012 + 0.006,
    phase: Math.random() * Math.PI * 2,
    alpha: Math.random() * 0.45 + 0.4,
  };
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const target = flakeCount();
  while (flakes.length < target) flakes.push(makeFlake(true));
  flakes.length = target;
}

function frame(now) {
  const dt = Math.min((now - last) / 16.67, 3);
  last = now;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fff";
  for (const f of flakes) {
    f.phase += f.swaySpeed * dt;
    f.x += Math.sin(f.phase) * f.swayAmp * dt;
    f.y += f.vy * dt;
    if (f.y > f.endY) Object.assign(f, makeFlake(false));
    if (f.x < -10) f.x = W + 10;
    else if (f.x > W + 10) f.x = -10;

    // Fade out smoothly over the last stretch before the flake's end depth.
    const fade = Math.min(1, (f.endY - f.y) / (H * FADE_ZONE));
    ctx.globalAlpha = f.alpha * Math.max(0, fade);
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  rafId = requestAnimationFrame(frame);
}

export function initSnow() {
  resize();
  window.addEventListener("resize", resize);
  resumeSnow();
}

export function pauseSnow() {
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = null;
  canvas.classList.add("is-paused");
}

export function resumeSnow() {
  canvas.classList.remove("is-paused");
  if (rafId !== null) return;
  last = performance.now();
  rafId = requestAnimationFrame(frame);
}
