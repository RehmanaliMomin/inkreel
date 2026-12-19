// <id>: starter scene from docs/templates/scene.js. Rename the XX_ prefix to your own (two letters + underscore).
// Read docs/BUILDER_BRIEF.md first. Shape: hook pops over the first visual, captions timed by the voice (voiceCaps),
// visual beats keyed to caption starts, a shaken twist, one tip, an end card (payoff, send line, handle, example label).

const XX_NAME = 'working title';
// ---- hook ----
const XX_HOOK_END = VOICE.hook + 0.9;
const XX_H1 = 'a hook line.', XX_H2 = [['with a ', C.ink], ['twist?', C.red]];
const XX_EX = 0.3 + 0.6 * VOICE.hook;

// ---- captions: one per voice.json key, in order; `screen` text exactly ----
const XX_CAPS = voiceCaps(XX_HOOK_END + 0.2, [
  { key: 'c1', parts: [['the first point.', C.ink]] },
  { key: 'c2', parts: [['the second point.', C.ink]] },
  { key: 'twist', parts: [['the surprise: ', C.ink], ['42', C.red], ['.', C.ink]], extra: 0.6 },
  { key: 'tip', parts: [['what to do ', C.ink], ['about it.', C.pencil]], extra: 0.4 },
], 0.15);
const xxK = k => XX_CAPS.findIndex(c => c[3] === k), XXT = XX_CAPS.map(c => c[0]), XX_TWI = xxK('twist');
const XX_TW = XXT[XX_TWI] + 0.05;
// ---- end card ----
const XX_W0 = XX_CAPS.end, XX_WD = 0.4, XX_TEND = XX_W0 + XX_WD + 0.3, XX_TSEND = XX_TEND + VOICE.end + 0.4;
const XX_DUR = Math.ceil((XX_TSEND + VOICE.send + 1.6) * 10) / 10;

// ---- the main visual: replace with a template (bars, chart, dots, people, tree, clock). Beats key to XXT[i]. ----
function xx_visual(t) {
  box(240, 640, 600, 420, '', eout(seg(t, 0.6, 1.4)));
  write([['c1', C.pencil]], 540, 760, 56, seg(t, XXT[0] + 0.2, XXT[0] + 0.8));
  write([['c2', C.pencil]], 540, 860, 56, seg(t, XXT[1] + 0.2, XXT[1] + 0.8));
  write([['42', C.red]], 540, 990, 96, seg(t, XX_TW + 0.2, XX_TW + 0.6));
  if (t > XX_TW + 0.5) ellipse(540, 960, 110, 70, eout(seg(t, XX_TW + 0.5, XX_TW + 1.2)), C.red, 5, 900);
}

function xx_ending(t) {
  const a = seg(t, XX_W0, XX_W0 + XX_WD); if (!a) return;
  wash(a);
  titleCard(t, XX_NAME, 96, 560, XX_W0);
  pop([['the ', C.ink], ['payoff', C.red], [' line.', C.ink]], W / 2, 900, 96, seg(t, XX_TEND, XX_TEND + 0.25));
  pop([['send this to someone who…', C.pencil]], W / 2, 1180, 40, seg(t, XX_TSEND, XX_TSEND + 0.25));
  write([[HANDLE, C.pencil]], W / 2, 1330, 40, seg(t, XX_TSEND + 0.4, XX_TSEND + 1.0), 'center', 'normal');
  write([['example · where the numbers come from', C.pencil]], W / 2, 1400, 36, seg(t, XX_TSEND + 0.8, XX_TSEND + 1.4), 'center', 'normal');
}

window.SCENE = {
  name: XX_NAME, duration: XX_DUR,
  cues: { dur: XX_DUR, arp: 0.6, melody: XXT[0], build: XXT[XX_TWI - 1], twist: XX_TW, twist_end: XXT[XX_TWI + 1], resolve: XX_TEND, mid_arp: true,
          pings: [[XX_TW, ['D6', 'G6']], [XX_TEND, ['C6', 'E6', 'G6']]],
          voice: voiceTimes(XX_CAPS, [['hook', 0.3], ['end', XX_TEND], ['send', XX_TSEND]]) },
  sfx: [...XX_CAPS.map(c => ({ t: c[0], type: 'pop' })), { t: 0.3, type: 'pop' }, { t: 0.9, type: 'pop' },
        { t: XX_TW - 0.8, type: 'whoosh', dur: 0.8 }, { t: XX_TW, type: 'thud' }, { t: XX_TEND, type: 'pop' }, { t: XX_TSEND, type: 'pop' }],
  draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'left';
    paper(eout(seg(t, 0, 0.4)));
    const [sx, sy] = shake(t, XX_TW); g.translate(sx, sy);
    const ha = 1 - seg(t, XX_HOOK_END, XX_HOOK_END + 0.3);
    pop(XX_H1, W / 2, 336, fitSize(XX_H1, 54), seg(t, 0.3, 0.55), 'center', 'bold', ha);
    pop(XX_H2, W / 2, 396, fitSize(XX_H2, 54), seg(t, 0.9, 1.15), 'center', 'bold', ha);
    if (t < XX_W0 + XX_WD + 0.1) {
      write([['example · where the numbers come from', C.pencil]], W / 2, 462, 40, seg(t, XX_EX, XX_EX + 0.9), 'center', 'normal');
      xx_visual(t);
    }
    popTrack(t, XX_CAPS);
    xx_ending(t);
  },
};
