// LINES template: a hand-drawn chart over time (growth, decay, regression, correlation).
// Usage:
//   const ch = chart({ L: 160, R: 900, T: 560, B: 1240, xMax: 1000, yMax: 100, xTicks: [250, 500, 750, 1000], yTicks: [], xLabel: 'days' });
//   ch.axes(t, 6.0);                                  // axes, ticks, labels draw on from t0
//   ch.plot(x => f(x), xNow, C.ink, 6, 60);           // curve up to xNow with a pen tip
//   ch.scatter(pts, t, t0, 2.0, { r: 9, color: C.ink });

function chart({ L, R, T, B, xMax, yMax, xMin = 0, yMin = 0, xTicks = [], yTicks = [], xLabel = '', yLabel = '', fmtX = v => String(v), fmtY = v => String(v) }) {
  const xd = x => L + (x - xMin) / (xMax - xMin) * (R - L), yv = y => B - (y - yMin) / (yMax - yMin) * (B - T);
  return {
    xd, yv, L, R, T, B,
    // axes draw on over 1.6 s from t0, then ticks and labels over the next 1.2 s
    axes(t, t0, alpha = 1) {
      if (t < t0) return;
      g.save(); g.globalAlpha = alpha;
      const ax = eout(seg(t, t0, t0 + 1.6));
      line(L, B, L, T - 20, ax, C.ink, 4, 1);
      line(L, B, R + 20, B, ax, C.ink, 4, 2);
      const tl = seg(t, t0 + 1.2, t0 + 2.4);
      const fs = Math.max(28, MIN_TEXT);   // tick numbers and axis labels follow the 36px minimum
      g.font = `${fs}px ${HAND}`; g.fillStyle = C.pencil;
      const sy = Math.min(0.12, 0.6 / Math.max(1, yTicks.length)), sx = Math.min(0.12, 0.6 / Math.max(1, xTicks.length));   // every tick finishes inside the 1.2 s
      yTicks.forEach((v, i) => {
        const a = seg(tl, i * sy, i * sy + 0.4) * alpha; if (!a) return;
        g.globalAlpha = a; line(L - 10, yv(v), L + 10, yv(v), 1, C.pencil, 2, 20 + i);
        g.globalAlpha = a; g.textAlign = 'right'; g.fillText(fmtY(v), L - 20, yv(v) + fs * 0.32);
      });
      xTicks.forEach((v, i) => {
        const a = seg(tl, i * sx, i * sx + 0.4) * alpha; if (!a) return;
        g.globalAlpha = a; line(xd(v), B - 10, xd(v), B + 10, 1, C.pencil, 2, 30 + i);
        g.globalAlpha = a; g.textAlign = 'center'; g.fillText(fmtX(v), xd(v), B + 16 + fs);
      });
      g.globalAlpha = tl * alpha; g.textAlign = 'left';
      if (xLabel) g.fillText(xLabel, L, B + 16 + fs);
      if (yLabel) { g.save(); g.translate(L - 44 - fs, (T + B) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(yLabel, 0, 0); g.restore(); }
      g.restore(); g.textAlign = 'left';
    },
    // curve of f from xMin to xNow (one sample per `step`), ink texture, optional pen tip
    plot(f, xNow, color, w = 6, k = 60, { step = (xMax - xMin) / 400, tip = 8, from = xMin, alpha = 1 } = {}) {
      if (xNow <= from) return;
      const pts = []; for (let x = from; x < xNow; x += step) pts.push([xd(x), yv(f(x))]);
      pts.push([xd(xNow), yv(f(xNow))]);
      g.save(); g.globalAlpha = alpha; ink(pts, 1, color, w, k, 0.8); g.restore();
      if (tip) { g.save(); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.arc(xd(xNow), yv(f(xNow)), tip, 0, 7); g.fill(); g.restore(); }
    },
    // points pop in one by one between t0 and t0 + span; pts = [[x, y], ...] in data units
    scatter(pts, t, t0, span, { r = 9, color = C.ink, alpha = 1 } = {}) {
      pts.forEach(([x, y], i) => {
        const a = eout(seg(t, t0 + span * i / pts.length, t0 + span * i / pts.length + 0.4)); if (!a) return;
        g.globalAlpha = a * alpha; g.fillStyle = color; g.beginPath(); g.arc(xd(x), yv(y), r * a, 0, 7); g.fill();
      });
      g.globalAlpha = 1;
    },
    // straight line between two data points, drawn on with p
    segment(x0, y0, x1, y1, p, color, w = 4, k = 70) { line(xd(x0), yv(y0), xd(x1), yv(y1), p, color, w, k); },
  };
}
