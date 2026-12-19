// TREE template: branching choices, alternative outcomes, subsets.
// Usage:
//   const T = treeLayout({ label: 'coffee?', children: [{ label: 'healthy' }, { label: 'harmful', hi: true }] }, { x: 140, y: 600, w: 800, levelH: 220 });
//   drawTree(T, t, 12.0, { per: 0.8, size: 34 });          // edges + labelled boxes grow level by level from t0
//   const ends = fanEnds(10, 900, 560, 1240), paths = fanPaths([180, 900], ends, 7);
//   drawFan(paths, t, 20.0, 3.0, i => ({ color: i === 3 ? C.ink : C.pencil, w: i === 3 ? 6 : 3 }));
//   venn([{ cx: 540, cy: 860, r: 330, label: 'teachers' }, { cx: 600, cy: 950, r: 120, label: '+ does accounts' }], p);

// lay a nested { label, children, hi, tag } spec out top-down; leaves spread evenly across w
function treeLayout(spec, { x, y, w, levelH = 220 }) {
  const nodes = [];
  const leaves = s => (s.children && s.children.length ? s.children.reduce((n, c) => n + leaves(c), 0) : 1);
  const total = leaves(spec);
  let cursor = 0;
  const place = (s, depth, parent) => {
    const id = nodes.length, node = { ...s, id, depth, parent, y: y + depth * levelH };
    nodes.push(node);
    if (s.children && s.children.length) {
      const kids = s.children.map(c => place(c, depth + 1, id));
      node.x = (nodes[kids[0]].x + nodes[kids[kids.length - 1]].x) / 2;
      node.kids = kids;
    } else { node.x = x + w * (cursor + 0.5) / total; cursor++; node.kids = []; }
    return id;
  };
  place(spec, 0, -1);
  // a node is on the highlighted path if it, or any descendant, has hi: true
  const onPath = n => n.hi || n.kids.some(k => onPath(nodes[k]));
  nodes.forEach(n => { n.lit = onPath(n); });
  return nodes;
}

// edges and labelled boxes appear level by level (per seconds each) from t0.
// opts.lit (t) => true once the highlighted path should turn red; opts.dim (node) => alpha for faded branches
function drawTree(nodes, t, t0, { per = 0.8, size = 34, lit = null, dim = null, hiColor = C.red } = {}) {
  const showLit = typeof lit === 'function' ? lit(t) : !!lit;
  size = Math.max(size, MIN_TEXT);
  g.font = `bold ${size}px ${HAND}`;
  const boxW = n => g.measureText(n.label || '').width + 36, boxH = size * 1.55;
  nodes.forEach(n => {
    const a = dim ? dim(n) : 1; if (a <= 0) return;
    fadeGroup(a, () => {
      const t1 = t0 + n.depth * per;
      if (n.parent >= 0) {
        const p = nodes[n.parent], col = showLit && n.lit ? hiColor : C.pencil;
        line(p.x, p.y + boxH / 2, n.x, n.y - boxH / 2, eout(seg(t, t1 - per * 0.6, t1)), col, showLit && n.lit ? 5 : 3, 900 + n.id);
      }
      if (n.label) {
        const bw = boxW(n), col = showLit && n.lit ? hiColor : (n.color || C.ink);
        box(n.x - bw / 2, n.y - boxH / 2, bw, boxH, n.label, seg(t, t1, t1 + 0.6), { color: col, size, k: 950 + n.id });
      }
    });
  });
}

// n end points stacked at x between yTop and yBottom
const fanEnds = (n, x, yTop, yBottom) => Array.from({ length: n }, (_, i) => [x, n === 1 ? (yTop + yBottom) / 2 : yTop + (yBottom - yTop) * i / (n - 1)]);

// wiggly paths from one start to each end (seeded, so the same every frame)
function fanPaths(start, ends, seed = 1) {
  const r = rng(seed);
  return ends.map(end => {
    const pts = [], n = 28, a = r() * 6, b = r() * 6, amp = 18 + r() * 22;
    for (let i = 0; i <= n; i++) {
      const u = i / n, e = u * u * (3 - 2 * u);
      const x = start[0] + (end[0] - start[0]) * u, y = start[1] + (end[1] - start[1]) * e;
      const wob2 = Math.sin(u * 9 + a) * Math.sin(u * Math.PI) * amp + Math.sin(u * 23 + b) * 4 * Math.sin(u * Math.PI);
      pts.push([x, y + wob2]);
    }
    return pts;
  });
}

// draw paths one after another across span seconds; style(i) => { color, w, alpha, p } (p overrides the draw progress)
function drawFan(paths, t, t0, span, style = () => ({})) {
  paths.forEach((pts, i) => {
    const s = style(i) || {}, t1 = t0 + span * i / Math.max(1, paths.length);
    const p = s.p != null ? s.p : eout(seg(t, t1, t1 + Math.min(1.2, span)));
    fadeGroup(s.alpha == null ? 1 : s.alpha, () => {
      ink(pts, p, s.color || C.pencil, s.w || 3, 960 + i, 0.6);
      if (p >= 1 && s.endDot !== false) { g.globalAlpha = FADE; g.fillStyle = s.color || C.pencil; g.beginPath(); g.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], (s.w || 3) + 3, 0, 7); g.fill(); g.globalAlpha = 1; }
    });
  });
}

// nested circles: [{ cx, cy, r, label, color, labelAt: [dx, dy], p }] drawn in order
function venn(circles, p) {
  circles.forEach((c, i) => {
    const pp = c.p != null ? c.p : seg(p, i * 0.3, i * 0.3 + 0.7); if (pp <= 0) return;
    ellipse(c.cx, c.cy, c.r, c.r, pp, c.color || C.ink, 4, 980 + i);
    if (c.label) { const [dx, dy] = c.labelAt || [0, -c.r + 50]; write([[c.label, c.color || C.ink]], c.cx + dx, c.cy + dy, c.size || 36, seg(pp, 0.6, 1), 'center', 'bold'); }
  });
}
