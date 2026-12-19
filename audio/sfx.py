"""Sound effects for reels that list them (SCENE.sfx), all synthesized with numpy (no sample files).

Input  build/<id>/activity.json, written by `node engine/render.mjs engine activity ...` (drawing activity per frame at
       15 fps + SCENE.sfx). Output build/<id>/sfx.wav, mixed under the music and voice by audio/mix.py.
- explicit events: tick, pop, patter (many small pops), rain (dense soft pops), whoosh, thud; each { t, type, dur?, gain? }
- optional pencil scratch that follows the drawing activity (SCRATCH=1)
Run: python audio/sfx.py <id>
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy import signal as ss
from common import build_dir

SR = 48000
scene = sys.argv[1]
OUT = build_dir(scene)
A = json.loads((OUT / "activity.json").read_text())
if not A.get("sfx"):
    (OUT / "sfx.wav").unlink(missing_ok=True); print(scene, "has no sfx; skipped"); sys.exit(0)
DUR = float(A["dur"]); N = int(DUR * SR); rng = np.random.default_rng(1943)
mix = np.zeros(N)

def bp(x, lo, hi, order=2): return ss.sosfilt(ss.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return ss.sosfilt(ss.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def place(sig, t, gain=1.0):
    i = int(t * SR)
    if i >= N: return
    j = min(N, i + len(sig)); mix[i:j] += sig[:j - i] * gain

# ---- pencil scratch from drawing activity ----
fps = A["fps"]; act = A["act"]
level = np.array([min(1.0, 0.55 * a["write"] + 0.3 * min(a["ink"], 3)) for a in act])
env = np.interp(np.arange(N) / SR, np.arange(len(level)) / fps, level)
env = ss.lfilter([0.002], [1, -0.998], env)                        # smooth: ~10 ms attack/release
env /= max(1e-9, env.max()) if env.max() > 1 else 1
grain = np.repeat(rng.uniform(0.3, 1.0, N // 900 + 1), 900)[:N]   # ~53 Hz grain, like graphite on paper
scratch = bp(rng.standard_normal(N), 1800, 7000) * grain
scratch /= np.sqrt(np.mean(scratch ** 2))
# pencil scratch is off by default: under a voice it reads as background hiss. SCRATCH=1 turns it on (good for voiceless reels).
if os.environ.get('SCRATCH'): mix += scratch * env * 10 ** (-18 / 20)

# ---- explicit events ----
def tick():
    n = int(0.03 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 180) * 0.5 + bp(rng.standard_normal(n), 2000, 6000) * np.exp(-t * 300) * 0.3
def pop(f=900):
    n = int(0.08 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t * (1 - 0.3 * t / 0.08)) * np.exp(-t * 60) * 0.35 + rng.standard_normal(n) * np.exp(-t * 400) * 0.05
def patter(dur, rate=22, soft=1.0):
    out = np.zeros(int(dur * SR) + SR // 4); k = 0.0
    while True:
        k += rng.exponential(1 / rate)
        if k >= dur: break
        p = pop(rng.uniform(650, 1200)) * rng.uniform(0.4, 1.0) * soft; i = int(k * SR); out[i:i + len(p)] += p
    return out
def rain(dur):
    x = patter(dur, rate=55, soft=0.6); n = len(x); t = np.arange(n) / SR
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7                 # swells and settles with the fall
    return lp(x, 3500) * shape
def whoosh(dur):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); out = np.zeros(n); seg = n // 16
    for k in range(16):                                                    # band sweeps up
        lo = 300 * (10 ** (k / 15)); y = bp(x, lo, min(lo * 2.5, 20000)); out[k * seg:(k + 1) * seg] = y[k * seg:(k + 1) * seg]
    return out * np.sin(np.pi * t / dur) ** 2 * 0.5
def thud():
    n = int(0.45 * SR); t = np.arange(n) / SR; f = 62 - 18 * t / 0.45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.9 + lp(rng.standard_normal(n), 300) * np.exp(-t * 30) * 0.4

MAKE = {'tick': lambda e: tick(), 'pop': lambda e: pop(), 'patter': lambda e: patter(e.get('dur', 1.0)),
        'rain': lambda e: rain(e.get('dur', 2.0)), 'whoosh': lambda e: whoosh(e.get('dur', 0.8)), 'thud': lambda e: thud()}
# peak level per sound type (dBFS, before the 0.55 mix weight); patter/rain are levels per single pop
PEAK = {'tick': -6, 'pop': -8, 'patter': -8, 'rain': -10, 'whoosh': -8, 'thud': -3}
for e in A["sfx"]:
    x = MAKE[e['type']](e)
    ref = np.abs(pop(900)).max() if e['type'] in ('patter', 'rain') else np.abs(x).max()
    place(x / max(1e-9, ref) * 10 ** (PEAK[e['type']] / 20), e['t'], e.get('gain', 1.0))

mix = np.tanh(mix * 1.2) / 1.2                                          # gentle safety limiter
sf.write(OUT / "sfx.wav", np.stack([mix, mix], 1), SR, subtype='PCM_24')
print(scene, "sfx", len(A["sfx"]), "events ->", OUT / "sfx.wav")
