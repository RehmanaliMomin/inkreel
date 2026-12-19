// FLOW template: people, places and arrows. Stick figures that walk, boxes/buildings, curved arrows.
// Usage:
//   person(x, y, { s: 1, color: C.ink, phase: t * 6, look: 'up' });       // feet at (x, y)
//   const [x, y] = along([[100, 1400], [400, 1100]], f);                   // walk a path
//   shop(220, 1100, 300, 380, 'NOODLES', p);  flowArrow([200, 900], [540, 700], p, C.ink, 0.3);

// stick figure standing at (x, y) = feet; phase animates the legs; look 'up' tilts the head back
function person(x, y, { s = 1, color = C.ink, alpha = 1, phase = null, look = null, w = 3.5 } = {}) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha * FADE; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = w * s; g.lineCap = 'round';
  const hip = [x, y - 46 * s], neck = [x, y - 92 * s], swing = phase == null ? 0 : Math.sin(phase) * 14 * s;
  const seg2 = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  seg2(hip, neck);
  seg2(hip, [x - 12 * s + swing, y]); seg2(hip, [x + 12 * s - swing, y]);
  seg2([x, y - 82 * s], [x - 18 * s - swing * 0.6, y - 56 * s]); seg2([x, y - 82 * s], [x + 18 * s + swing * 0.6, y - 56 * s]);
  const hx = x + (look === 'up' ? 3 * s : 0), hy = y - 108 * s - (look === 'up' ? 2 * s : 0);
  g.beginPath(); g.arc(hx, hy, 15 * s, 0, 7); g.stroke();
  if (look === 'up') { g.beginPath(); g.arc(hx + 5 * s, hy - 5 * s, 2.5 * s, 0, 7); g.fill(); }   // eye looking up
  g.restore();
}

// point at fraction f (0..1) along a polyline
function along(pts, f) {
  const L = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); total += d; }
  let d = clamp(f) * total;
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const r = d / (L[i] || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r]; } d -= L[i]; }
  return pts[pts.length - 1].slice();
}

// hand-drawn box with a centred label
function box(x, y, w, h, label, p, { color = C.ink, size = 40, k = 300 } = {}) {
  if (p <= 0) return;
  ink([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y + 2]], p, color, 4, k, 1.2);
  if (label) write([[label, color]], x + w / 2, y + h / 2 + size * 0.35, size, seg(p, 0.5, 1), 'center', 'bold');
}

// little shop front: walls, awning stripes, door, window, sign; (x, y) = bottom-left corner
function shop(x, y, w, h, sign, p, { color = C.ink, k = 320 } = {}) {
  if (p <= 0) return;
  ink([[x, y], [x, y - h], [x + w, y - h], [x + w, y]], seg(p, 0, 0.4), color, 4, k, 1);
  const ay = y - h + 70;                                       // awning
  ink([[x - 14, ay], [x + w + 14, ay]], seg(p, 0.3, 0.55), color, 4, k + 1, 1);
  for (let i = 0; i <= 6; i++) line(x - 14 + i * (w + 28) / 6, ay, x - 4 + i * (w + 8) / 6, ay - 40, seg(p, 0.35, 0.6), color, 3, k + 2 + i);
  box(x + w * 0.58, y - 150, w * 0.28, 150, '', seg(p, 0.5, 0.8), { color, k: k + 10 });            // door
  box(x + w * 0.1, y - 170, w * 0.38, 100, '', seg(p, 0.55, 0.85), { color, k: k + 11 });           // window
  write([[sign, color]], x + w / 2, y - h + 52, 34, seg(p, 0.7, 1), 'center', 'bold');
}

// curved arrow from a to b; bend = sideways bulge as a fraction of the length
function flowArrow(a, b, p, color = C.ink, bend = 0.2, w = 4, k = 340) {
  if (p <= 0) return;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const c = [mx - dy * bend, my + dx * bend], n = 24, pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]); }
  ink(pts, clamp(p / 0.85), color, w, k, 1);
  const hp = seg(p, 0.85, 1); if (!hp) return;
  const ang = Math.atan2(b[1] - pts[n - 2][1], b[0] - pts[n - 2][0]), s = 20;
  line(b[0], b[1], b[0] - Math.cos(ang - 0.45) * s, b[1] - Math.sin(ang - 0.45) * s, hp, color, w, k + 1);
  line(b[0], b[1], b[0] - Math.cos(ang + 0.45) * s, b[1] - Math.sin(ang + 0.45) * s, hp, color, w, k + 2);
}
