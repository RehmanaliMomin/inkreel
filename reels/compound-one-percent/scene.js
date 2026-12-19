// Example reel "1% better every day" (storyboard.md in this folder). LINES template: one chart, two curves.
// Shape of every voice-led reel: hook pops over the first visual, captions timed by the voice (voiceCaps), visual beats
// keyed to caption starts, a shaken twist, one practical tip, an end card with a payoff, a send line and the handle.
// Facts: 1.01^365 = 37.78, 0.99^365 = 0.0255, 1.01^180 = 5.99.

const CP_NAME = '1% better';
// ---- hook ----
const CP_HOOK_END = VOICE.hook + 0.9;                         // the hook holds until here, then fades over 0.3 s
const CP_H1 = '1% better every day.', CP_H2 = [['for a ', C.ink], ['year.', C.red]];
const CP_EX = 0.3 + 0.6 * VOICE.hook;                         // the pencil "example" label

// ---- captions, timed by the voice (keys match voice.json) ----
const CP_CAPS = voiceCaps(CP_HOOK_END + 0.2, [
  { key: 'c1', parts: [['day 1: you × 1.01.', C.ink]] },
  { key: 'c2', parts: [['do it ', C.ink], ['365 days in a row.', C.pencil]] },
  { key: 'c3', parts: [['for months, it ', C.ink], ['barely moves.', C.pencil]], extra: 0.4 },
  { key: 'twist', parts: [['then: ', C.ink], ['37×', C.red], [' better.', C.ink]], extra: 0.6 },
  { key: 'c4', parts: [['1% worse every day: ', C.ink], ['almost zero.', C.pencil]], extra: 0.4 },
  { key: 'tip', parts: [['pick a tiny habit. ', C.ink], ['keep the streak.', C.pencil]], extra: 0.6 },
], 0.15);
const cpK = k => CP_CAPS.findIndex(c => c[3] === k), CPT = CP_CAPS.map(c => c[0]), CP_TWI = cpK('twist');
const CP_C1 = CPT[cpK('c1')], CP_C2 = CPT[cpK('c2')], CP_C3 = CPT[cpK('c3')], CP_C4 = CPT[cpK('c4')], CP_TIP = CPT[cpK('tip')];
const CP_TW = CPT[CP_TWI] + 0.05;
// ---- end card ----
const CP_W0 = CP_CAPS.end, CP_WD = 0.4, CP_TEND = CP_W0 + CP_WD + 0.3, CP_TCMP = CP_TEND + 0.45 * VOICE.end;
const CP_TSEND = CP_TEND + VOICE.end + 0.4;
const CP_DUR = Math.ceil((CP_TSEND + VOICE.send + 1.6) * 10) / 10;

// ---- the chart and its two curves ----
const CP_CH = chart({ L: 200, R: 900, T: 600, B: 1240, xMax: 365, yMax: 40, xTicks: [90, 180, 270, 365], yTicks: [10, 20, 30, 40], xLabel: 'day', fmtY: v => v + '×' });
const cp_up = x => Math.pow(1.01, x), cp_down = x => Math.pow(0.99, x);
// how far the "better" curve has drawn: crawls to day 180 through c2–c3, then shoots to 365 on the twist
const cp_xNow = t => t < CP_TW
  ? 180 * eio(seg(t, CP_C2 + 0.2, CP_C3 + VOICE.c3))
  : 180 + 185 * eout(seg(t, CP_TW + 0.1, CP_TW + 0.9));
function cp_chart(t) {
  CP_CH.axes(t, 0.6);
  // c1: a single dot at day 1 with its "× 1.01" tag; the curve takes over when c2 starts
  const da = eout(seg(t, CP_C1 + 0.2, CP_C1 + 0.5)) * (1 - seg(t, CP_C2, CP_C2 + 0.3));
  if (da > 0) {
    g.save(); g.globalAlpha = da; g.fillStyle = C.ink; g.beginPath(); g.arc(CP_CH.xd(1), CP_CH.yv(1.01), 10, 0, 7); g.fill(); g.restore();
    fadeGroup(da, () => priceTag(250, 1150, '× 1.01', { p: seg(t, CP_C1 + 0.5, CP_C1 + 1.3), size: 44, color: C.pencil }));
  }
  const x = cp_xNow(t);
  if (x > 0) CP_CH.plot(cp_up, x, C.ink, 6, 60, { tip: x < 365 ? 9 : 0 });
  // c3: where the curve is after half a year (the tag points at the pen tip)
  const t180 = CP_C3 + 0.25, a180 = 1 - seg(t, CP_TW, CP_TW + 0.3);
  if (a180 > 0) fadeGroup(a180, () => priceTag(568, 1144, 'day 180: 6×', { p: seg(t, t180, t180 + 0.9), size: 44, color: C.pencil }));
  // twist: the red 37× at the top of the curve, ringed
  const tl = CP_TW + 0.7;
  write([['37×', C.red]], 830, 668, 76, seg(t, tl, tl + 0.4), 'right');
  if (t > tl + 0.3) ellipse(765, 642, 100, 60, eout(seg(t, tl + 0.3, tl + 1.0)), C.red, 5, 900);
  // c4: the "worse" curve slides along the floor, ending at 0.03
  const xd = 365 * eio(seg(t, CP_C4 + 0.2, CP_C4 + 0.2 + 0.8 * VOICE.c4));
  if (xd > 0) CP_CH.plot(cp_down, xd, C.pencil, 5, 61, { tip: xd < 365 ? 8 : 0 });
  write([['0.03', C.pencil]], 900, 1206, 48, seg(t, CP_C4 + 0.8 * VOICE.c4, CP_C4 + 0.8 * VOICE.c4 + 0.6), 'right');
  // tip: a streak of ten boxes under the chart, ticked one by one
  for (let i = 0; i < 10; i++) {
    const bx = 200 + i * 71.6, by = 1344, t0 = CP_TIP + 0.3 + i * 0.18;
    box(bx, by, 56, 56, '', eout(seg(t, CP_TIP, CP_TIP + 0.5)), { color: C.pencil, k: 1000 + i });
    const tp = eout(seg(t, t0, t0 + 0.25));
    if (tp > 0) ink([[bx + 12, by + 30], [bx + 24, by + 44], [bx + 46, by + 12]], tp, C.ink, 5, 1100 + i, 0.6);
  }
}

// ---- end card ----
const CP_S1 = 'send this to a friend', CP_S2 = 'starting something.';
const cp_tw = (s, size) => { g.font = `bold ${Math.max(size, MIN_TEXT)}px ${HAND}`; return g.measureText(s).width; };
function cp_ending(t) {
  const a = seg(t, CP_W0, CP_W0 + CP_WD); if (!a) return;
  wash(a);
  titleCard(t, CP_NAME, 96, 560, CP_W0);
  pop('small wins', W / 2, 800, 84, seg(t, CP_TEND, CP_TEND + 0.25));
  const r = pop([['compound.', C.red]], W / 2, 960, 104, seg(t, CP_TCMP, CP_TCMP + 0.25));
  if (r && t > CP_TCMP + 0.3) line(r.x0, 990, r.x0 + cp_tw('compound', 104), 984, eout(seg(t, CP_TCMP + 0.3, CP_TCMP + 0.8)), C.red, 6, 80);
  const sp = seg(t, CP_TSEND, CP_TSEND + 0.25);
  pop([[CP_S1, C.pencil]], W / 2, 1180, 40, sp);
  pop([[CP_S2, C.pencil]], W / 2, 1232, 40, sp);
  write([[HANDLE, C.pencil]], W / 2, 1330, 40, seg(t, CP_TSEND + 0.4, CP_TSEND + 1.0), 'center', 'normal');
  write([['example · ×1.01 a day for 365 days ≈ 37.8', C.pencil]], W / 2, 1400, 36, seg(t, CP_TSEND + 0.8, CP_TSEND + 1.4), 'center', 'normal');
}

window.SCENE = {
  name: CP_NAME, duration: CP_DUR,
  // music cue times (audio/compose.py) and where each voice line starts (audio/mix.py)
  cues: { dur: CP_DUR, arp: 0.6, melody: CPT[0], build: CPT[CP_TWI - 1], twist: CP_TW, twist_end: CPT[CP_TWI + 1], resolve: CP_TEND, mid_arp: true,
          pings: [[CP_TW, ['D6', 'G6']], [CP_TEND, ['C6', 'E6', 'G6']]],
          voice: voiceTimes(CP_CAPS, [['hook', 0.3], ['end', CP_TEND], ['send', CP_TSEND]]) },
  sfx: [...CP_CAPS.map(c => ({ t: c[0], type: 'pop' })), { t: 0.3, type: 'pop' }, { t: 0.9, type: 'pop' },
        { t: CP_TW - 0.8, type: 'whoosh', dur: 0.8 }, { t: CP_TW, type: 'thud' },
        ...Array.from({ length: 10 }, (_, i) => ({ t: CP_TIP + 0.3 + i * 0.18, type: 'tick' })),
        { t: CP_TEND, type: 'pop' }, { t: CP_TSEND, type: 'pop' }],
  draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left';
    paper(eout(seg(t, 0, 0.4)));
    const [sx, sy] = shake(t, CP_TW); g.translate(sx, sy);
    const ha = 1 - seg(t, CP_HOOK_END, CP_HOOK_END + 0.3);
    pop(CP_H1, W / 2, 336, fitSize(CP_H1, 54), seg(t, 0.3, 0.55), 'center', 'bold', ha);
    pop(CP_H2, W / 2, 396, fitSize(CP_H2, 54), seg(t, 0.9, 1.15), 'center', 'bold', ha);
    if (t < CP_W0 + CP_WD + 0.1) {
      write([['example · 1.01 × 1.01 × … 365 times', C.pencil]], W / 2, 462, 40, seg(t, CP_EX, CP_EX + 0.9), 'center', 'normal');
      cp_chart(t);
    }
    popTrack(t, CP_CAPS);
    cp_ending(t);
  },
};
