// SCALE template: comparisons. Hatched bars, a balance beam that tips, price tags with a strike-through.
// Usage:
//   bars([{ label: 'saw 10', value: 25, color: C.pencil }, { label: 'saw 65', value: 45, color: C.ink }],
//        { x: 260, baseY: 1180, w: 180, gap: 200, maxV: 60, maxH: 520, fmt: v => v + '%' }, t, 30.0);
//   balance(t, { cx: 540, cy: 760, tilt: 0.18, left: ['+$500'], right: ['−$500'], p: 1 });
//   priceTag(380, 760, '$49.99', { p: 1, strike: seg(t, 12, 12.6) });

// vertical bars that grow from baseY, one after another from t0 (0.9 s each, 0.5 s apart)
function bars(list, { x, baseY, w = 160, gap = 220, maxV, maxH = 500, fmt = v => String(v), labelSize = 34, valueSize = 56 }, t, t0) {
  list.forEach((b, i) => {
    const t1 = t0 + i * 0.5 + (b.delay || 0), f = eout(seg(t, t1, t1 + 0.9)); if (!f) return;
    const h = b.value / maxV * maxH * f, x0 = x + i * gap, col = b.color || C.ink;
    // outline + hatch fill, hand-drawn
    ink([[x0, baseY], [x0, baseY - h], [x0 + w, baseY - h], [x0 + w, baseY]], 1, col, 4, 200 + i, 1.0);
    g.save(); g.beginPath(); g.rect(x0, baseY - h, w, h); g.clip();
    g.strokeStyle = col; g.globalAlpha = 0.35 * FADE; g.lineWidth = 3;
    for (let s = -w; s < h + w; s += 18) { g.beginPath(); g.moveTo(x0, baseY - s); g.lineTo(x0 + w, baseY - s - w * 0.6); g.stroke(); }
    g.restore();
    write([[b.label, C.pencil]], x0 + w / 2, baseY + 50, labelSize, seg(t, t1, t1 + 0.6), 'center', 'normal');
    if (f > 0.6) write([[fmt(Math.round(b.value * Math.min(1, f / 0.95))), col]], x0 + w / 2, baseY - h - 22, valueSize, seg(t, t1 + 0.5, t1 + 1.0), 'center', 'bold');
  });
  line(x - 30, baseY, x + (list.length - 1) * gap + w + 30, baseY, seg(t, t0 - 0.4, t0), C.ink, 4, 199);
}

// balance beam: pivot at (cx, cy); tilt in radians (+ = right side down); pans hold text tokens
function balance(t, { cx, cy, tilt = 0, half = 300, left = [], right = [], leftColor = C.ink, rightColor = C.ink, p = 1, tokenSize = 44 }) {
  if (p <= 0) return;
  // stand
  line(cx, cy, cx - 70, cy + 260, p, C.pencil, 4, 210); line(cx, cy, cx + 70, cy + 260, p, C.pencil, 4, 211);
  line(cx - 110, cy + 260, cx + 110, cy + 260, p, C.pencil, 4, 212);
  const ca = Math.cos(tilt), sa = Math.sin(tilt);
  const lx = cx - half * ca, ly = cy - half * sa, rx = cx + half * ca, ry = cy + half * sa;
  line(lx, ly, rx, ry, seg(p, 0.2, 0.7), C.ink, 6, 213);
  g.fillStyle = C.ink; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
  // pans hang straight down from the beam ends
  const pan = (px, py, tokens, col, k) => {
    const pp = seg(p, 0.5, 1); if (!pp) return;
    line(px, py, px - 80, py + 120, pp, C.pencil, 2.5, k); line(px, py, px + 80, py + 120, pp, C.pencil, 2.5, k + 1);
    ink(Array.from({ length: 13 }, (_, i) => [px - 100 + i * 200 / 12, py + 120 + Math.sin(i / 12 * Math.PI) * 26]), pp, col, 5, k + 2, 1);
    tokens.forEach((s, i) => write([[s, col]], px, py + 100 - i * (tokenSize + 6), tokenSize, pp, 'center', 'bold'));
  };
  pan(lx, ly, left, leftColor, 220); pan(rx, ry, right, rightColor, 230);
}

// price tag (string hole on the left); strike = 0..1 draws a red line through the price
function priceTag(x, y, text, { p = 1, strike = 0, size = 64, color = C.ink, w = null } = {}) {
  if (p <= 0) return;
  size = Math.max(size, MIN_TEXT);
  g.font = `bold ${size}px ${HAND}`; const tw = Math.max(w || 0, g.measureText(text).width + 70), h = size * 1.5;
  const pts = [[x, y], [x + 34, y - h / 2], [x + tw, y - h / 2], [x + tw, y + h / 2], [x + 34, y + h / 2], [x, y]];
  ink(pts, p, color, 4, 240, 1.0);
  ellipse(x + 28, y, 7, 7, p, color, 3, 241);
  write([[text, color]], x + 34 + (tw - 34) / 2, y + size * 0.33, size, seg(p, 0.4, 1), 'center', 'bold');
  if (strike > 0) line(x + 44, y + 8, x + tw - 10, y - 10, eout(strike), C.red, 6, 242);
}
