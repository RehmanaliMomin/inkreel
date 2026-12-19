// CLOCK template: time. An analog clock, a month calendar that crosses off or marks days, planned-vs-actual timelines.
// Usage:
//   clockFace(540, 760, 170, { h: 9, m: 30, p: 1 });                       // hands at 9:30 (h may be fractional, e.g. 21.5)
//   const cal = calendarCells({ x: 160, y: 620, w: 760, days: 30, startDow: 2 });
//   drawCalendar(cal, t, 10.0, { cross: d => d <= done, mark: d => d === 30 });
//   timeAxis(160, 920, 1000, ['mon', 'tue', 'wed'], p);  timeSpan(160, 420, 1000, 'planned', C.pencil, p);

function clockFace(cx, cy, r, { h = 0, m = null, p = 1, color = C.ink, ticks = true, k = 1000 } = {}) {
  if (p <= 0) return;
  ellipse(cx, cy, r, r, p, color, 4, k);
  const tp = seg(p, 0.4, 1);
  if (ticks && tp) for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2, r0 = r * (i % 3 ? 0.88 : 0.8);
    line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95, tp, C.pencil, i % 3 ? 2 : 3.5, k + 1 + i);
  }
  const mm = m == null ? (h % 1) * 60 : m, hh = Math.floor(h) % 12 + mm / 60;
  const ha = hh / 12 * Math.PI * 2 - Math.PI / 2, ma = mm / 60 * Math.PI * 2 - Math.PI / 2, hp = seg(p, 0.6, 1);
  if (hp) {
    line(cx, cy, cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5, hp, color, 7, k + 20);
    line(cx, cy, cx + Math.cos(ma) * r * 0.78, cy + Math.sin(ma) * r * 0.78, hp, color, 4, k + 21);
    g.globalAlpha = FADE; g.fillStyle = color; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.globalAlpha = 1;
  }
}

// day cells of one month laid out Monday-first; startDow 0 = Monday … 6 = Sunday
function calendarCells({ x, y, w, days = 30, startDow = 0, rowH = null }) {
  const cw = w / 7, ch = rowH || cw * 0.8;
  return Array.from({ length: days }, (_, i) => {
    const k = i + startDow; return { d: i + 1, x: x + (k % 7) * cw, y: y + Math.floor(k / 7) * ch + 50, w: cw, h: ch };
  });
}

// grid draws on from t0 (header, cells, numbers); cross(d) / mark(d) may return true or a 0..1 progress
function drawCalendar(cells, t, t0, { cross = null, mark = null, size = 32, header = true, markColor = C.red } = {}) {
  if (t < t0) return;
  const x0 = cells[0].x - cells[0].w * ((cells[0].x - cells[0].x) / cells[0].w), cw = cells[0].w;
  const left = Math.min(...cells.map(c => c.x)), top = cells[0].y - 50;
  if (header) ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((s, i) => write([[s, C.pencil]], left + cw * (i + 0.5), top + 30, 28, seg(t, t0 + i * 0.05, t0 + 0.4 + i * 0.05), 'center', 'normal'));
  cells.forEach((c, i) => {
    const a = seg(t, t0 + 0.2 + i * 0.02, t0 + 0.6 + i * 0.02); if (!a) return;
    ink([[c.x + 4, c.y + 4], [c.x + c.w - 4, c.y + 4], [c.x + c.w - 4, c.y + c.h - 4], [c.x + 4, c.y + c.h - 4], [c.x + 4, c.y + 6]], a, C.pencil, 2, 1100 + i, 0.6);
    write([[String(c.d), C.ink]], c.x + 14, c.y + 6 + size, size, a, 'left', 'normal');
    const xp = cross ? +cross(c.d) : 0;
    if (xp > 0) { line(c.x + 14, c.y + 14, c.x + c.w - 14, c.y + c.h - 14, clamp(xp * 2), C.pencil, 4, 1200 + i); line(c.x + c.w - 14, c.y + 14, c.x + 14, c.y + c.h - 14, clamp(xp * 2 - 1), C.pencil, 4, 1300 + i); }
    const mp = mark ? +mark(c.d) : 0;
    if (mp > 0) ellipse(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.42, c.h * 0.42, mp, markColor, 4, 1400 + i);
  });
}

// horizontal time axis with evenly spaced labels
function timeAxis(x0, x1, y, labels, p, { size = 28 } = {}) {
  if (p <= 0) return;
  line(x0, y, x1, y, p, C.ink, 4, 1500);
  labels.forEach((s, i) => {
    const x = x0 + (x1 - x0) * (labels.length === 1 ? 0.5 : i / (labels.length - 1)), a = seg(p, 0.3 + i * 0.05, 0.6 + i * 0.05);
    line(x, y - 10, x, y + 10, a, C.pencil, 2, 1510 + i);
    write([[s, C.pencil]], x, y + 44, size, a, 'center', 'normal');
  });
}

// a labelled bar from xa to xb at height y (planned vs actual); hatched when hatch = true
function timeSpan(xa, xb, y, label, color, p, { h = 46, hatch = false, size = 32, k = 1600 } = {}) {
  if (p <= 0) return;
  const xe = xa + (xb - xa) * eout(clamp(p));
  ink([[xa, y - h / 2], [xe, y - h / 2], [xe, y + h / 2], [xa, y + h / 2], [xa, y - h / 2 + 2]], 1, color, 4, k, 0.8);
  if (hatch) { g.save(); g.beginPath(); g.rect(xa, y - h / 2, xe - xa, h); g.clip(); g.strokeStyle = color; g.globalAlpha = 0.35 * FADE; g.lineWidth = 3; for (let s = xa - h; s < xe; s += 16) { g.beginPath(); g.moveTo(s, y + h / 2); g.lineTo(s + h, y - h / 2); g.stroke(); } g.restore(); }
  if (label) write([[label, color]], xa, y - h / 2 - 14, size, seg(p, 0.5, 1), 'left', 'bold');
}
