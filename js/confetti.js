// One-shot confetti burst + rain on a temporary full-screen canvas.

const COLORS = ["#e63946", "#f2c14e", "#2a9d8f", "#ffffff", "#3fa34d", "#4ea8de", "#ff8fab"];
const SPAWN_MS = 3500;
const TOTAL_MS = 8000;

export function launchConfetti() {
  const canvas = document.createElement("canvas");
  canvas.className = "confetti-canvas";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;

  function resize() {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  const W = () => window.innerWidth;
  const H = () => window.innerHeight;
  const pieces = [];
  const start = performance.now();

  function spawn(n, burst) {
    for (let i = 0; i < n; i++) {
      pieces.push({
        x: burst ? W() / 2 + (Math.random() - 0.5) * 120 : Math.random() * W(),
        y: burst ? H() * 0.45 : -20,
        vx: burst ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * 2,
        vy: burst ? -Math.random() * 14 - 4 : Math.random() * 2 + 2,
        w: Math.random() * 8 + 6,
        h: Math.random() * 6 + 4,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        wobble: Math.random() * Math.PI * 2,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.25,
      });
    }
  }

  spawn(180, true);

  let last = start;
  function frame(now) {
    const elapsed = now - start;
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    if (elapsed < SPAWN_MS) spawn(4, false);

    ctx.clearRect(0, 0, W(), H());
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.vy = Math.min(p.vy + 0.25 * dt, 6);
      p.vx *= 0.985;
      p.wobble += 0.1 * dt;
      p.x += (p.vx + Math.sin(p.wobble) * 0.8) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > H() + 30) {
        pieces.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.h / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, (-p.h / 2) * Math.cos(p.wobble), p.w, p.h * Math.cos(p.wobble));
      }
      ctx.restore();
    }

    if (elapsed < TOTAL_MS || pieces.length) {
      requestAnimationFrame(frame);
    } else {
      window.removeEventListener("resize", resize);
      canvas.remove();
    }
  }
  requestAnimationFrame(frame);
}
