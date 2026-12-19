// Example reel "birthday paradox" (storyboard.md in this folder). FLOW template: 23 stick figures in a ring, the pairs as chords.
// Facts: 23 × 22 / 2 = 253 pairs; P(shared birthday) = 50.73% at 23 people, 99.92% at 70 (365 days, no leap years).

const BP_NAME = 'birthday paradox';
const BP_N = 23, BP_CX = 540, BP_CY = 920, BP_R = 340;
// ---- hook: figures pop into the ring while the hook is spoken ----
const BP_HOOK_END = VOICE.hook + 0.9;
const BP_H1 = '23 people in a room.', BP_H2 = [['do two share a ', C.ink], ['birthday?', C.red]];
const BP_EX = 0.3 + 0.6 * VOICE.hook;
const bpPopT = i => 0.6 + i * (VOICE.hook / BP_N);              // figure i appears at this time

// ---- captions, timed by the voice ----
const BP_CAPS = voiceCaps(BP_HOOK_END + 0.2, [
  { key: 'c1', parts: [['365 days, 23 people. ', C.ink], ['feels unlikely.', C.pencil]] },
  { key: 'c2', parts: [["but don't count people. ", C.ink], ['count pairs.', C.pencil]] },
  { key: 'c3', parts: [['23 people make ', C.ink], ['253 pairs.', C.pencil]], extra: 0.8 },
  { key: 'twist', parts: [['odds of a shared birthday: ', C.ink], ['50.7%', C.red], ['.', C.ink]], extra: 0.4 },
  { key: 'c4', parts: [['at 70 people: ', C.ink], ['99.9%.', C.pencil]] },
  { key: 'tip', parts: [['when odds feel tiny, ', C.ink], ['count the pairs.', C.pencil]], extra: 0.5 },
], 0.15);
const bpK = k => BP_CAPS.findIndex(c => c[3] === k), BPT = BP_CAPS.map(c => c[0]), BP_TWI = bpK('twist');
const BP_C1 = BPT[bpK('c1')], BP_C2 = BPT[bpK('c2')], BP_C3 = BPT[bpK('c3')], BP_C4 = BPT[bpK('c4')], BP_TIP = BPT[bpK('tip')];
const BP_TW = BPT[BP_TWI] + 0.05;
// ---- end card ----
const BP_W0 = BP_CAPS.end, BP_WD = 0.4, BP_TEND = BP_W0 + BP_WD + 0.3, BP_TFAST = BP_TEND + 0.4 * VOICE.end;
const BP_TSEND = BP_TEND + VOICE.end + 0.4;
const BP_DUR = Math.ceil((BP_TSEND + VOICE.send + 1.6) * 10) / 10;

// ---- the ring: figure i stands at angle a_i; chords join points just inside the ring ----
const bpAng = i => -Math.PI / 2 + i * 2 * Math.PI / BP_N;
const bpFeet = i => [BP_CX + Math.cos(bpAng(i)) * BP_R, BP_CY + Math.sin(bpAng(i)) * BP_R + 40];
const bpEnd = i => [BP_CX + Math.cos(bpAng(i)) * BP_R * 0.8, BP_CY + Math.sin(bpAng(i)) * BP_R * 0.8];
const BP_PAIRS = []; for (let i = 0; i < BP_N; i++) for (let j = i + 1; j < BP_N; j++) BP_PAIRS.push([i, j]);
// the pair shown in c2 (a bottom chord) and the matching pair at the twist (upper left); neither crosses the centre number
const BP_SHOW = [9, 14], BP_MATCH = [19, 22];
const bp_isPair = ([i, j], [a, b]) => (i === a && j === b) || (i === b && j === a);

function bp_ring(t) {
  // chords: c2 draws one in ink; c3 draws all 253 in pencil; at the twist the matching pair turns red; tip sweeps them brighter
  const sp = seg(t, BP_C2 + 0.4, BP_C2 + 1.0);
  const D = VOICE.c3 + 0.6;
  BP_PAIRS.forEach(([i, j], k) => {
    const isShow = bp_isPair([i, j], BP_SHOW), isMatch = bp_isPair([i, j], BP_MATCH);
    if (isShow || isMatch) return;
    const p = seg(t, BP_C3 + 0.2 + (k / BP_PAIRS.length) * D * 0.8, BP_C3 + 0.2 + (k / BP_PAIRS.length) * D * 0.8 + 0.3); if (p <= 0) return;
    const sweep = seg(t, BP_TIP + 0.2 + (i / BP_N) * 1.2, BP_TIP + 0.5 + (i / BP_N) * 1.2);
    g.save(); g.globalAlpha = 0.28 + 0.32 * sweep;
    line(...bpEnd(i), ...bpEnd(j), p, C.pencil, 1.6, 2000 + k);
    g.restore();
  });
  const sa = 1 - seg(t, BP_C3 + 0.3, BP_C3 + 0.8);                 // the c2 chord joins the web once all pairs arrive
  if (sa > 0) { g.save(); g.globalAlpha = sa; line(...bpEnd(BP_SHOW[0]), ...bpEnd(BP_SHOW[1]), sp, C.ink, 4, 1900); g.restore(); }
  if (sa < 1) { g.save(); g.globalAlpha = 0.28 * (1 - sa); line(...bpEnd(BP_SHOW[0]), ...bpEnd(BP_SHOW[1]), 1, C.pencil, 1.6, 1900); g.restore(); }
  const mp = Math.max(seg(t, BP_C3 + 0.2 + D * 0.8, BP_C3 + 0.6 + D * 0.8), 0);
  const red = seg(t, BP_TW + 0.1, BP_TW + 0.4);
  if (mp > 0) { g.save(); g.globalAlpha = red ? 1 : 0.28; line(...bpEnd(BP_MATCH[0]), ...bpEnd(BP_MATCH[1]), mp, red ? C.red : C.pencil, red ? 5 : 1.6, 1901); g.restore(); }
  // the "a pair" tag on the c2 chord (fades when the other chords arrive)
  const ta = 1 - seg(t, BP_C3, BP_C3 + 0.3);
  if (ta > 0) { const [, y0] = bpEnd(BP_SHOW[0]); write([['a pair', C.ink]], BP_CX, y0 - 26, 44, seg(t, BP_C2 + 0.9, BP_C2 + 1.4), 'center', 'bold', ta); }
  // figures
  for (let i = 0; i < BP_N; i++) {
    const a = eout(seg(t, bpPopT(i), bpPopT(i) + 0.3)); if (a <= 0) continue;
    const [x, y] = bpFeet(i), hot = red > 0 && BP_MATCH.includes(i);
    person(x, y + (1 - a) * 20, { s: 0.7, color: hot ? C.red : C.ink, alpha: a });
  }
}

// centre of the ring: a count of people, then 23 / 365, then the pairs count, then the red 50.7%
function bp_centre(t) {
  g.save(); g.globalAlpha = 0.85 * seg(t, 0.6, 1.0) * FADE; g.fillStyle = C.paper;
  g.beginPath(); g.ellipse(BP_CX, BP_CY, 185, 120, 0, 0, 7); g.fill(); g.restore();
  const y = BP_CY + 20;
  const a1 = 1 - seg(t, BP_C1, BP_C1 + 0.3);
  if (a1 > 0) write([[String(tally(t, 0.6, 0.6 + VOICE.hook, 0, 23)), C.ink]], BP_CX, y, 110, 1, 'center', 'bold', a1 * seg(t, 0.6, 0.9));
  const a2 = seg(t, BP_C1 + 0.3, BP_C1 + 0.6) * (1 - seg(t, BP_C3, BP_C3 + 0.3));
  if (a2 > 0) write([['23 / 365', C.pencil]], BP_CX, y, 80, 1, 'center', 'bold', a2);
  const a3 = seg(t, BP_C3 + 0.3, BP_C3 + 0.6) * (1 - seg(t, BP_TW, BP_TW + 0.2));
  if (a3 > 0) {
    write([[String(tally(t, BP_C3 + 0.2, BP_C3 + 0.2 + (VOICE.c3 + 0.6) * 0.8 + 0.3, 0, 253)), C.ink]], BP_CX, y - 20, 100, 1, 'center', 'bold', a3);
    write([['pairs', C.pencil]], BP_CX, y + 62, 44, 1, 'center', 'bold', a3);
  }
  write([['50.7%', C.red]], BP_CX, y, 110, seg(t, BP_TW + 0.15, BP_TW + 0.6));
  if (t > BP_TW + 0.5) ellipse(BP_CX, y - 38, 190, 92, eout(seg(t, BP_TW + 0.5, BP_TW + 1.2)), C.red, 5, 950);
}

// ---- end card ----
const BP_P1 = 'pairs grow', BP_P2 = [['faster', C.red], [' than people.', C.ink]];
const BP_S1 = 'send this to someone', BP_S2 = 'with 22 coworkers.';
const bp_tw = (s, size) => { g.font = `bold ${Math.max(size, MIN_TEXT)}px ${HAND}`; return g.measureText(s).width; };
function bp_ending(t) {
  const a = seg(t, BP_W0, BP_W0 + BP_WD); if (!a) return;
  wash(a);
  titleCard(t, BP_NAME, 96, 560, BP_W0);
  pop(BP_P1, W / 2, 800, 84, seg(t, BP_TEND, BP_TEND + 0.25));
  const s2 = fitSize(BP_P2, 96), r = pop(BP_P2, W / 2, 950, s2, seg(t, BP_TFAST, BP_TFAST + 0.25));
  if (r && t > BP_TFAST + 0.3) line(r.x0, 980, r.x0 + bp_tw('faster', s2), 974, eout(seg(t, BP_TFAST + 0.3, BP_TFAST + 0.8)), C.red, 6, 80);
  const sp = seg(t, BP_TSEND, BP_TSEND + 0.25);
  pop([[BP_S1, C.pencil]], W / 2, 1180, 40, sp);
  pop([[BP_S2, C.pencil]], W / 2, 1232, 40, sp);
  write([[HANDLE, C.pencil]], W / 2, 1330, 40, seg(t, BP_TSEND + 0.4, BP_TSEND + 1.0), 'center', 'normal');
  write([['example · 365 days, no leap years, birthdays equally likely', C.pencil]], W / 2, 1400, 36, seg(t, BP_TSEND + 0.8, BP_TSEND + 1.4), 'center', 'normal');
}

window.SCENE = {
  name: BP_NAME, duration: BP_DUR,
  cues: { dur: BP_DUR, arp: 0.6, melody: BPT[0], build: BPT[BP_TWI - 1], twist: BP_TW, twist_end: BPT[BP_TWI + 1], resolve: BP_TEND, mid_arp: true,
          pings: [[BP_TW, ['D6', 'G6']], [BP_TEND, ['C6', 'E6', 'G6']]],
          voice: voiceTimes(BP_CAPS, [['hook', 0.3], ['end', BP_TEND], ['send', BP_TSEND]]) },
  sfx: [...BP_CAPS.map(c => ({ t: c[0], type: 'pop' })), { t: 0.3, type: 'pop' }, { t: 0.9, type: 'pop' },
        { t: BP_C3 + 0.2, type: 'rain', dur: (VOICE.c3 + 0.6) * 0.8 },
        { t: BP_TW - 0.8, type: 'whoosh', dur: 0.8 }, { t: BP_TW, type: 'thud' },
        { t: BP_TEND, type: 'pop' }, { t: BP_TSEND, type: 'pop' }],
  draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left';
    paper(eout(seg(t, 0, 0.4)));
    const [sx, sy] = shake(t, BP_TW); g.translate(sx, sy);
    const ha = 1 - seg(t, BP_HOOK_END, BP_HOOK_END + 0.3);
    pop(BP_H1, W / 2, 336, fitSize(BP_H1, 54), seg(t, 0.3, 0.55), 'center', 'bold', ha);
    pop(BP_H2, W / 2, 396, fitSize(BP_H2, 54), seg(t, 0.9, 1.15), 'center', 'bold', ha);
    if (t < BP_W0 + BP_WD + 0.1) {
      write([['example · 365 days, no leap years', C.pencil]], W / 2, 462, 40, seg(t, BP_EX, BP_EX + 0.9), 'center', 'normal');
      bp_ring(t);
      bp_centre(t);
      write([['70 people → ', C.pencil], ['99.9%', C.ink]], W / 2, 1430, 52, seg(t, BP_C4 + 0.3, BP_C4 + 1.0));
    }
    popTrack(t, BP_CAPS);
    bp_ending(t);
  },
};
