// DOTS template: a population of hand-drawn dots for samples, filters and odds.
// A scene builds dots once, gives them layouts (grid, pile, …) and, per frame, decides each dot's position mix,
// colour, size and alpha. Usage:
//   const pop = dots(1000, { seed: 7 });
//   const A = dotGrid(pop.length, { cols: 40, x: 150, y: 620, w: 780 }), P = dotPile(pop.length, { x: 150, y: 1260, w: 780 });
//   drawDots(pop, (d, i) => ({ pos: mixPos(A[i], P[i], f), r: 6, color: C.pencil, alpha: 1 }));

// n dots, each with three seeded random numbers (r1 r2 r3) a scene can use for order, delay, jitter
function dots(n, { seed = 1 } = {}) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => ({ i, r1: r(), r2: r(), r3: r() }));
}

// row-major grid; spacing comes from width / cols, rows follow from n; returns [[x, y], ...] dot centres
function dotGrid(n, { cols, x, y, w }) {
  const s = w / cols;
  return Array.from({ length: n }, (_, i) => [x + s * (i % cols + 0.5), y + s * (Math.floor(i / cols) + 0.5)]);
}

// heap that grows upwards from baseline y, filled column by column so a dot lands near its own x.
// order: optional array of dot indices in landing order (earlier lands lower). Returns [[x, y], ...] by dot index.
function dotPile(n, { x, y, w, cols = 60, step = 6, jitter = 2.2, seed = 3, from = null, order = null }) {
  const r = rng(seed), colW = w / cols, height = new Array(cols).fill(0), out = new Array(n);
  const seq = order || Array.from({ length: n }, (_, i) => i);
  for (const i of seq) {
    // aim for the column under the dot's source x (if given), then settle into the lowest neighbour (heap shape)
    let c = from ? clamp(Math.floor((from[i][0] - x) / colW), 0, cols - 1) : Math.floor(r() * cols);
    for (const dc of [-1, 1, -2, 2]) { const k = c + dc; if (k >= 0 && k < cols && height[k] < height[c] - 1) c = k; }
    out[i] = [x + colW * (c + 0.5) + (r() - 0.5) * jitter * 2, y - step * (height[c] + 0.5) + (r() - 0.5) * jitter];
    height[c]++;
  }
  return out;
}

const mixPos = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

// draw every dot from a per-dot style function: { pos:[x,y], r, color, alpha, ring, glow }
function drawDots(pop, style) {
  for (let i = 0; i < pop.length; i++) {
    const s = style(pop[i], i); if (!s || s.alpha <= 0 || s.r <= 0) continue;
    const [x, y] = s.pos, rr = s.r * (1 + (pop[i].r3 - 0.5) * 0.12);   // slight size variation looks hand-made
    g.globalAlpha = s.alpha * FADE;
    if (s.glow) {
      const gr = g.createRadialGradient(x, y, 0, x, y, rr * 5);
      gr.addColorStop(0, s.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = s.alpha * 0.35 * s.glow * FADE; g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr * 5, 0, 7); g.fill();
      g.globalAlpha = s.alpha * FADE;
    }
    g.fillStyle = s.color; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    if (s.ring) { g.strokeStyle = s.ring; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rr + 4, 0, 7); g.stroke(); }
  }
  g.globalAlpha = 1;
}

// reveal order helper: 0..1 progress for dot i when a reveal sweeps outward from (cx, cy) between t0 and t1
function radialReveal(t, t0, t1, pos, cx, cy, maxD) {
  const d = Math.hypot(pos[0] - cx, pos[1] - cy) / maxD;
  return seg(t, t0 + (t1 - t0) * d * 0.85, t0 + (t1 - t0) * d * 0.85 + (t1 - t0) * 0.15);
}

// big tally number that counts with an ease, e.g. tally(t, 19, 26, 0, 997)
const tally = (t, t0, t1, a, b) => Math.round(a + (b - a) * eio(seg(t, t0, t1)));
