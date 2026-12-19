// inkreel drawing core (classic script: its globals are shared with templates and scenes).
// Every scene is deterministic: SCENE.draw(t) paints the whole 1080x1920 frame for time t, so any frame can be rendered alone.
const W = 1080, H = 1920;
// Brand settings come from engine/brand.js (window.BRAND); anything missing falls back to these defaults.
const BRAND = Object.assign({ handle: '@yourhandle', font: 'Noteworthy, "Comic Sans MS", cursive', theme: 'dark' }, window.BRAND || {});
// Themes: dark = night blueprint, light = cream graph paper, plus three louder looks. ?theme=<name> overrides BRAND.theme.
const THEMES = {
  dark: { paper: '#111A27', grid: 'rgba(120,170,230,0.07)', gridMajor: 'rgba(120,170,230,0.15)', ink: '#EEF2F7', pencil: '#7F93AA', red: '#FF6B57', vig: '0,0,0', vigA: 0.45, grainA: 10 },
  light: { paper: '#F4EEE1', grid: 'rgba(70,120,185,0.16)', gridMajor: 'rgba(70,120,185,0.30)', ink: '#1D3F94', pencil: '#7A7A78', red: '#D0302A', vig: '90,70,40', vigA: 0.16, grainA: 14 },
  flash: { paper: '#FFD400', grid: 'rgba(0,0,0,0.06)', gridMajor: 'rgba(0,0,0,0.13)', ink: '#111111', pencil: '#5C5200', red: '#E0245E', vig: '120,90,0', vigA: 0.14, grainA: 10 },
  neon: { paper: '#0A0A12', grid: 'rgba(0,255,220,0.06)', gridMajor: 'rgba(0,255,220,0.14)', ink: '#FFFFFF', pencil: '#6FE3FF', red: '#FFE600', vig: '0,0,0', vigA: 0.5, grainA: 10 },
  marker: { paper: '#FAFAF7', grid: 'rgba(0,0,0,0.05)', gridMajor: 'rgba(0,0,0,0.10)', ink: '#111111', pencil: '#6B6B6B', red: '#FF2D2D', vig: '60,60,60', vigA: 0.08, grainA: 8 },
};
const C = THEMES[new URLSearchParams(location.search).get('theme') || BRAND.theme] || THEMES.dark;
// HAND is the font for all text; index.html puts a bundled engine/fonts/hand.ttf in front of it when that file exists
let HAND = BRAND.font;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const HANDLE = BRAND.handle;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eout = x => 1 - Math.pow(1 - x, 3);
const ein = x => x * x;
// cheap deterministic wobble so strokes look hand-drawn
const wob = (s, k) => Math.sin(s * 0.051 + k * 1.7) * 0.9 + Math.sin(s * 0.137 + k * 4.1) * 0.5 + Math.sin(s * 0.311 + k * 0.3) * 0.25;
// per-frame activity (for the sound-effects track) and the optional pen tip that follows whatever is being drawn
const ACT = { write: 0, ink: 0 };
let PEN_ON = false, penAt = null;
// group fade: everything drawn inside fadeGroup(a, fn) is multiplied by a (ink, text, dots, people, bars)
let FADE = 1;
function fadeGroup(a, fn) { if (a <= 0) return; const prev = FADE; FADE = prev * a; try { fn(); } finally { FADE = prev; } }
// seeded random numbers (same sequence every render)
const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

// paper grain, built once
const grain = document.createElement('canvas'); grain.width = W; grain.height = H;
(() => {
  const gg = grain.getContext('2d'), im = gg.createImageData(W, H); let s = 2026;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < im.data.length; i += 4) { const v = rnd() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = C.grainA; }
  gg.putImageData(im, 0, 0);
})();

// Reels/Shorts safe area: the app's name/audio bar covers the top ~230 px and the caption overlay the bottom ~320 px.
// Content is drawn at 91.8% scale so layout y 130 lands at 250 while y 1600 stays at 1600. Scenes lay out in the full
// 1080x1920 design space and never think about this.
const SAFE = { s: 0.918, tx: 540 * (1 - 0.918), ty: 250 - 0.918 * 130 };
const contentTransform = () => g.setTransform(SAFE.s, 0, 0, SAFE.s, SAFE.tx, SAFE.ty);
function paper(a) {
  ACT.write = 0; ACT.ink = 0; penAt = null;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  grid(a);
  texture();
  contentTransform();
}
function texture() {
  g.drawImage(grain, 0, 0);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, `rgba(${C.vig},0)`); v.addColorStop(1, `rgba(${C.vig},${C.vigA})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
function grid(a) {
  g.globalAlpha = a;
  const cell = 36;
  for (let x = 0, i = 0; x <= W; x += cell, i++) { g.strokeStyle = i % 5 ? C.grid : C.gridMajor; g.lineWidth = i % 5 ? 1 : 1.6; g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, H); g.stroke(); }
  for (let y = 0, i = 0; y <= H; y += cell, i++) { g.strokeStyle = i % 5 ? C.grid : C.gridMajor; g.lineWidth = i % 5 ? 1 : 1.6; g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
  g.globalAlpha = 1;
}
// end-card wash: fade everything back to clean paper (a = 0..1), then re-lay the grid and texture on top
// a fully landed wash is opaque, so nothing drawn earlier in the frame shows through
let WASH_MAX = 1;
function wash(a) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);                      // the paper always covers the full frame
  g.globalAlpha = a >= 1 ? WASH_MAX : 0.95 * a; g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
  g.globalAlpha = a; grid(1); texture(); g.globalAlpha = 1;
  g.restore();
}

// polyline with ink texture; pts in screen space, p = fraction of the path drawn
function ink(pts, p, color, w, k = 0, amp = 1.2) {
  if (p <= 0 || pts.length < 2) return;
  let total = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(total); }
  const end = total * clamp(p);
  for (const [dx, a, lw] of [[0, 1, w], [0.9, 0.35, w * 0.7]]) {
    g.strokeStyle = color; g.globalAlpha = a * FADE; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      let [x, y] = pts[i];
      if (acc[i] > end) { const [x0, y0] = pts[i - 1], f = (end - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); x = x0 + (x - x0) * f; y = y0 + (y - y0) * f; }
      const s = Math.min(acc[i], end);
      x += wob(s, k) * amp + dx; y += wob(s, k + 9) * amp + dx * 0.4;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
      if (dx === 0 && p < 1) penAt = [x, y];
      if (acc[i] > end) break;
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  if (p < 1) ACT.ink++;
}
const line = (x0, y0, x1, y1, p, c, w, k) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 12)); ink(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]), p, c, w, k); };
// line with a two-stroke arrow head at (x1, y1); the head draws during the last part of p
function arrow(x0, y0, x1, y1, p, c, w, k) {
  line(x0, y0, x1, y1, clamp(p / 0.8), c, w, k);
  const ah = seg(p, 0.8, 1); if (!ah) return;
  const a = Math.atan2(y1 - y0, x1 - x0), s = 18;
  line(x1, y1, x1 - Math.cos(a - 0.45) * s, y1 - Math.sin(a - 0.45) * s, ah, c, w, k + 1);
  line(x1, y1, x1 - Math.cos(a + 0.45) * s, y1 - Math.sin(a + 0.45) * s, ah, c, w, k + 2);
}

// text that "writes on" left to right; parts = [[text, color], ...] laid out on one line
// smallest text size on screen (design px): smaller labels are hard to read on a phone. The engine enforces it.
let MIN_TEXT = 36;
function write(parts, x, y, size, p, align = 'center', weight = 'bold', alpha = 1) {
  if (p <= 0 || alpha <= 0) return;
  size = Math.max(size, MIN_TEXT);
  if (weight === 'normal' && size < 46) weight = 'bold';      // thin small labels were hard to read on a phone: draw them bold
  if (typeof parts === 'string') parts = [[parts, C.ink]];
  g.font = `${weight} ${size}px ${HAND}`; g.textBaseline = 'alphabetic';
  const widths = parts.map(([s]) => g.measureText(s).width), w = widths.reduce((a, b) => a + b, 0);
  const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.save(); g.globalAlpha = alpha * FADE;
  g.beginPath(); g.rect(x0 - 10, y - size * 1.3, (w + 20) * eio(clamp(p)) + 1, size * 1.8); g.clip();
  let cx = x0;
  parts.forEach(([s, col], i) => { g.fillStyle = col; g.fillText(s, cx, y); cx += widths[i]; });
  g.restore();
  if (p < 1) { ACT.write++; penAt = [x0 - 10 + (w + 20) * eio(clamp(p)), y - size * 0.2]; }
  return { x0, w };
}
const fadeWin = (t, a, b, fi = 0.4, fo = 0.4) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));

// base with a raised exponent, centred on x
function pow(base, exp, x, y, col, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.fillStyle = col; g.textAlign = 'left';
  g.font = `bold 36px ${HAND}`; const bw = g.measureText(base).width;
  g.font = `bold 24px ${HAND}`; const ew = g.measureText(exp).width;
  const x0 = x - (bw + ew + 4) / 2;
  g.font = `bold 36px ${HAND}`; g.fillText(base, x0, y);
  g.font = `bold 24px ${HAND}`; g.fillText(exp, x0 + bw + 4, y - 16);
  g.restore();
}

function ellipse(cx, cy, rx, ry, p, col, w, k) {
  const n = 64, pts = []; for (let i = 0; i <= n * 1.12; i++) { const a = -2.2 + i / n * Math.PI * 2, r = 1 + 0.06 * Math.sin(i * 0.3 + k); pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  ink(pts, p, col, w, k, 1.5);
}

// caption track: caps = [[start, end, parts], ...], one at a time near the bottom of the safe zone
function captionTrack(t, caps, y = 1572, size = 50) {
  for (const [a, b, parts] of caps) { const al = 1 - seg(t, b - 0.4, b); if (t >= a && t < b) write(parts, W / 2, y, fitSize(parts, size), seg(t, a, a + 0.9), 'center', 'bold', al); }
}

// largest font size <= size at which the text fits maxW (keeps long lines inside the safe zone)
function fitSize(parts, size, maxW = 840, weight = 'bold') {
  const s = typeof parts === 'string' ? parts : parts.map(p => p[0]).join('');
  for (; size > 20; size -= 2) { g.font = `${weight} ${size}px ${HAND}`; if (g.measureText(s).width <= maxW) break; }
  return size;
}

// standard title: writes on from t0, red underline sized to the text
function titleCard(t, text, size = 112, y = 228, t0 = 0.6) {
  const r = write(text, W / 2, y, size, seg(t, t0, t0 + 1.8));
  if (r && t > t0 + 1.7) line(r.x0 - 6, y + 34, r.x0 + r.w + 4, y + 26, eout(seg(t, t0 + 1.7, t0 + 2.5)), C.red, 6, 5);
}

// ---- pacing without a voice: time on screen follows the amount of text ----
// words in a caption: parts = [[text, colour], ...] or a plain string
const words = parts => (typeof parts === 'string' ? parts : parts.map(p => p[0]).join('')).trim().split(/\s+/).filter(Boolean).length;
// seconds to write a caption on, and to read it once written (~3 words/s plus a beat to absorb)
const writeTime = parts => clamp(0.5 + words(parts) * 0.08, 0.7, 1.3);
const readTime = parts => clamp(0.9 + words(parts) / 3, 2.0, 5.0);
// lay captions end to end from t0: list = [parts | { parts, extra }], extra adds seconds for a visual to land.
// Returns [[start, end, parts], ...] for captionTrack, plus .end = when the last one is gone.
function paceCaps(t0, list, gap = 0.4) {
  let t = t0; const out = [];
  for (const item of list) {
    const parts = item.parts || item, end = t + writeTime(parts) + readTime(parts) + (item.extra || 0);
    out.push([t, end, parts]); t = end + gap;
  }
  out.end = t;
  return out;
}

// ---- optional extras (opt-in per scene) ----
// pen tip: call drawPen() at the end of draw(t) with PEN_ON = true; it sits on the stroke or text being drawn this frame
function drawPen() {
  if (!PEN_ON || !penAt) return;
  const [x, y] = penAt, a = -0.95, L = 150, wd = 20, ca = Math.cos(a), sa = Math.sin(a);
  const P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];   // u along the pencil, v across
  g.save(); g.lineJoin = 'round';
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); [P(6, 8), P(30, wd / 2 + 8), P(L + 6, wd / 2 + 8), P(L + 6, -wd / 2 + 8), P(30, -wd / 2 + 8)].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill();
  g.fillStyle = 'rgba(238,242,247,0.10)'; g.strokeStyle = C.ink; g.lineWidth = 3;
  g.beginPath(); [P(0, 0), P(30, wd / 2), P(L, wd / 2), P(L, -wd / 2), P(30, -wd / 2)].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(...P(30, wd / 2)); g.lineTo(...P(30, -wd / 2)); g.stroke();
  g.beginPath(); g.moveTo(...P(L - 22, wd / 2)); g.lineTo(...P(L - 22, -wd / 2)); g.stroke();
  g.fillStyle = C.ink; g.beginPath(); [P(0, 0), P(9, 3), P(9, -3)].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill();
  g.restore();
}

// pause-and-guess countdown: ring that empties over n seconds with the number inside, label above
function countdown(t, t0, { n = 3, x = W / 2, y = 1340, r = 62, label = 'pause & guess' } = {}) {
  const f = (t - t0) / n; if (f < 0 || f > 1) return;
  const a = Math.min(seg(t, t0, t0 + 0.3), 1 - seg(t, t0 + n - 0.3, t0 + n));
  g.save(); g.globalAlpha = a * FADE;
  g.strokeStyle = C.pencil; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.strokeStyle = C.red; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)); g.stroke();
  g.restore();
  write(String(n - Math.floor(f * n)), x, y + 26, 76, 1, 'center', 'bold', a);
  write([[label, C.red]], x, y - r - 30, 40, seg(t, t0, t0 + 0.6), 'center', 'bold', a);
}
// ---- voice-led reels: pop-in text, a twist shake, captions timed by the spoken lines ----
const backOut = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// text that pops in (scale-up with a slight overshoot) instead of writing on; p runs 0..1 over about 0.25 s
function pop(parts, x, y, size, p, align = 'center', weight = 'bold', alpha = 1) {
  if (p <= 0 || alpha <= 0) return;
  const sc = 0.6 + 0.4 * backOut(clamp(p)), cy = y - size * 0.35;
  g.save(); g.translate(x, cy); g.scale(sc, sc); g.translate(-x, -cy);
  const r = write(parts, x, y, size, 1, align, weight, alpha * clamp(p * 2));
  g.restore(); return r;
}
// a short shake for the twist: [dx, dy] to translate the content by; zero outside [t0, t0 + dur]
function shake(t, t0, dur = 0.35, amp = 14) {
  const f = seg(t, t0, t0 + dur); if (f <= 0 || f >= 1) return [0, 0];
  const d = amp * (1 - f); return [Math.sin(t * 90) * d, Math.cos(t * 70) * d * 0.5];
}
// captions timed by the voice: list = [{ key, parts, extra }]. VOICE (build/<reel>/voice.js, written by audio/tts.py) holds the
// spoken length per key; a caption stays up for that plus a beat (at least 1.6 s). Keys without a voice line fall back to paceCaps timing.
function voiceCaps(t0, list, gap = 0.25) {
  let t = t0; const out = [];
  for (const item of list) {
    const parts = item.parts || item, v = (typeof VOICE !== 'undefined' && item.key && VOICE[item.key]) || 0;
    const hold = v ? Math.max(1.6, v + 0.35) : writeTime(parts) + readTime(parts);
    const end = t + hold + (item.extra || 0);
    out.push([t, end, parts, item.key]); t = end + gap;
  }
  out.end = t; return out;
}
// caption track with pop-in captions; caps as from voiceCaps / paceCaps
function popTrack(t, caps, y = 1572, size = 52) {
  for (const [a, b, parts] of caps) { const al = 1 - seg(t, b - 0.25, b); if (t >= a && t < b) pop(parts, W / 2, y, fitSize(parts, size), seg(t, a, a + 0.25), 'center', 'bold', al); }
}
// { key: start time } for the mixer, from caps built by voiceCaps (4th element) plus extra [key, t] pairs
const voiceTimes = (caps, extra = []) => { const o = {}; for (const c of caps) if (c[3]) o[c[3]] = +c[0].toFixed(3); for (const [k, t] of extra) o[k] = +t.toFixed(3); return o; };
window.__act = () => ({ write: ACT.write, ink: ACT.ink });
