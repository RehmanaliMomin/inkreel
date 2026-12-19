"""Original background music for one reel, written note by note from the scene's cue times (no samples, no licensing).

A light groove that sits under a voice: a plucked or mallet lead on 8th-note arpeggios, bass, soft hats and kick,
a one-bar riser into the twist, a half-second hole on the twist, and the home chord with a soft cymbal on the payoff.
Four palettes (marimba, e-piano, kalimba, nylon guitar), picked per reel; PALETTE=<0-3> overrides.
Cue times come from build/<id>/cues.json, which the scene writes (SCENE.cues: dur, arp, melody, build, twist, twist_end,
resolve, pings). MIDI at 60 BPM so 1 beat = 1 second; one bar = 2 s. Rendered with fluidsynth and a General MIDI
soundfont (SOUNDFONT=<path>, or one of the default locations below; scripts/get-soundfont.sh fetches MuseScore General, MIT).
Music stem target -18 LUFS; audio/mix.py ducks it under the voice and sets the final loudness.
Run: python audio/compose.py <id>  -> build/<id>/music.wav
"""
import json, os, pathlib, subprocess, sys
import mido
from common import ROOT, build_dir

scene = sys.argv[1]
OUT = build_dir(scene)
Q = json.loads((OUT / 'cues.json').read_text()); DUR = float(Q['dur'])
SF_CANDIDATES = [os.environ.get('SOUNDFONT'), ROOT / 'assets' / 'MuseScore_General.sf3',
                 '/opt/homebrew/share/soundfonts/default.sf2', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/usr/share/soundfonts/FluidR3_GM.sf2']
SF = next((pathlib.Path(p) for p in SF_CANDIDATES if p and pathlib.Path(p).exists()), None)
if not SF: sys.exit('No General MIDI soundfont found. Run scripts/get-soundfont.sh or set SOUNDFONT=<path to .sf2/.sf3>.')
TPB = 480

# lead GM program, bass GM program, pad program, key (semitones above C), chord loop (degree, quality), lead velocity
PALETTES = [
    dict(name='marimba + pizz', lead=12, bass=45, pad=89, key=0,  loop=[(0, ''), (7, ''), (9, 'm'), (5, '')],          vel=66, pat=[0, 2, 1, 3, 2, 4, 1, 2]),
    dict(name='e-piano + bass', lead=4,  bass=33, pad=88, key=5,  loop=[(0, 'maj7'), (9, 'm7'), (5, 'maj7'), (7, '')],  vel=60, pat=[0, 1, 2, 3, 4, 3, 2, 1]),
    dict(name='kalimba + pizz', lead=108, bass=45, pad=89, key=2, loop=[(9, 'm'), (5, ''), (0, ''), (7, '')],          vel=70, pat=[0, 2, 3, 2, 1, 3, 4, 3]),
    dict(name='nylon + bass',   lead=24, bass=32, pad=88, key=-3, loop=[(0, ''), (5, ''), (9, 'm'), (7, '')],          vel=64, pat=[0, 1, 3, 1, 2, 4, 2, 1]),
]

def pick_palette():
    # PALETTE=<0-3> wins, then cues "palette", else a stable pick from the reel id (so a series varies reel to reel)
    n = os.environ.get('PALETTE', Q.get('palette'))
    return PALETTES[(int(n) if n is not None else sum(map(ord, scene))) % len(PALETTES)]

P = pick_palette(); K = P['key']
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], '7': [0, 4, 7, 10], 'sus4': [0, 5, 7]}

def chord(deg, q):
    """bass note (octave 2) and three upper notes voiced closest to E4"""
    root = (K + deg) % 12
    bass = 36 + root if 36 + root <= 45 else 24 + root
    pcs = [(root + i) % 12 for i in QUAL[q]]
    if len(pcs) == 4: pcs = [pcs[1], pcs[2], pcs[3]]
    up = sorted(min((p + 12 * o for o in range(4, 7)), key=lambda n: abs(n - 64)) for p in pcs[:3])
    return bass, up

notes = []  # (channel, start, dur, note, vel)
def add(ch, t, d, n, v):
    if d > 0.02 and v > 0 and 0 <= t < DUR: notes.append((ch, t, d, int(n), int(v)))

BAR, LOOP, V = 2.0, P['loop'], P['vel']
T_ARP, T_MEL, T_BUILD, T_TW, T_TWE, T_RES = (float(Q[k]) for k in ('arp', 'melody', 'build', 'twist', 'twist_end', 'resolve'))
HOLE = 0.5                                                      # silence right after the twist hit

# chord timeline: loop bars until the twist, hole, loop again, V -> I on the payoff
SEQ, t, i = [], 0.0, 0
while t < T_TW - 1e-9: SEQ.append((round(t, 3), LOOP[i % 4], 'loop')); t += BAR; i += 1
SEQ.append((T_TW, (7, 'sus4'), 'twist'))
t, i = max(T_TW + HOLE, T_TWE), 0
while t < T_RES - 2.0 - 1e-9: SEQ.append((round(t, 3), LOOP[i % 4], 'after')); t += BAR; i += 1
SEQ += [(max(T_TW + HOLE, T_RES - 2.0), (7, ''), 'lead'), (T_RES, (0, ''), 'home'), (DUR, None, None)]

for (t0, ch_, part), (t1, _, _) in zip(SEQ, SEQ[1:]):
    if ch_ is None or t1 <= t0: continue
    bass, up = chord(*ch_); span = t1 - t0
    tones = [bass + 12, up[0], up[1], up[2], up[0] + 12]
    if part == 'home':                                   # payoff: rolled chord, bass, soft ride cymbal
        for k, n in enumerate([bass, up[0], up[1], up[2]]): add(0, t0 + 0.06 * k, min(span, 4.0), n, V)
        add(2, t0, min(span, 4.0), bass, V - 10); add(9, t0, 1.0, 51, 40)
    elif part == 'twist':                                # hit, then the hole; the held chord starts after it
        add(9, t0, 0.4, 36, 100); add(9, t0, 0.4, 49, 70)
        for k, n in enumerate(up): add(0, t0 + HOLE + 0.08 * k, span - HOLE, n, V - 10)
        add(2, t0 + HOLE, span - HOLE, bass, V - 14)
    elif part == 'lead':                                 # V chord: steady 8ths, no drums, leaning in
        for k in range(int(span / 0.25)): add(0, t0 + k * 0.25, 0.3, tones[P['pat'][k % 8]], V - 8 + (6 if k % 2 == 0 else 0))
        add(2, t0, span, bass, V - 10)
    else:
        intro = t0 < T_ARP                                # before the first visual beat: pad + bass only
        groove = t0 >= T_MEL
        lift = 4 if T_BUILD <= t0 < T_TW else 0
        # bass: root on 1, fifth on the and-of-2, root on 3 (2-s bar)
        add(2, t0, 0.9, bass, V - 8 + lift); add(2, t0 + 1.5, 0.45, bass + 7, V - 16 + lift)
        if not intro:
            for k in range(8):                           # 8th-note lead over the chord tones
                acc = 8 if k in (0, 4) else (4 if k in (2, 6) else 0)
                add(0, t0 + k * 0.25, 0.32, tones[P['pat'][k]], V - 10 + acc + lift)
        if groove:                                       # drums: hats on 8ths, kick on 1 and 3, clap on 2 and 4 (soft)
            for k in range(8): add(9, t0 + k * 0.25, 0.1, 42, 34 + (12 if k % 2 == 0 else 0) + lift)
            add(9, t0, 0.2, 36, 72 + lift); add(9, t0 + 1.0, 0.2, 36, 62 + lift)
            add(9, t0 + 0.5, 0.2, 39, 44 + lift); add(9, t0 + 1.5, 0.2, 39, 48 + lift)
    # pad under everything, quiet
    if part not in ('twist',):
        for n in up: add(1, t0, span, n - 12 if n > 67 else n, 26)

# riser into the twist: one bar of 16th hats with rising velocity, then the hit above
r0 = T_TW - 1.0
for k in range(16): add(9, r0 + k / 16, 0.06, 42, 30 + int(50 * k / 15))
add(9, T_TW - 0.5, 0.5, 38, 30)                           # a soft snare roll feel: one hit, the hats carry the rise

# pings on the twist and the payoff, in key, on the lead instrument
PC = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def midi(n): return 12 * (int(n[-1]) + 1) + PC[n[:-1]]
pings = Q.get('pings', [])
for tp, ns in (pings[:1] + pings[-1:]) if len(pings) > 1 else pings:
    for k, n in enumerate(ns[:2]): add(0, tp + 0.08 * k, 1.6, midi(n) + K - 12, V)

mid = mido.MidiFile(ticks_per_beat=TPB)
tr = mido.MidiTrack(); mid.tracks.append(tr)
ev = [(0, mido.MetaMessage('set_tempo', tempo=1_000_000)),
      (0, mido.Message('program_change', channel=0, program=P['lead'])),
      (0, mido.Message('program_change', channel=1, program=P['pad'])),
      (0, mido.Message('program_change', channel=2, program=P['bass'])),
      (0, mido.Message('control_change', channel=0, control=91, value=60)),
      (0, mido.Message('control_change', channel=1, control=91, value=100)),
      (0, mido.Message('control_change', channel=1, control=7, value=50)),
      (0, mido.Message('control_change', channel=2, control=7, value=95)),
      (0, mido.Message('control_change', channel=9, control=7, value=80))]
for ch, t, d, n, v in notes:
    ev.append((t, mido.Message('note_on', channel=ch, note=max(0, min(127, n)), velocity=min(127, v))))
    ev.append((min(DUR + 1.5, t + d), mido.Message('note_off', channel=ch, note=max(0, min(127, n)), velocity=0)))
ev.sort(key=lambda e: (e[0], e[1].type == 'note_on'))
last = 0
for t, msg in ev:
    tick = round(t * TPB); tr.append(msg.copy(time=tick - last)); last = tick
mid.save(OUT / "music.mid")

raw = OUT / "music.raw.wav"
subprocess.run(["fluidsynth", "-ni", "-q", "-r", "48000", "-g", "0.7", "-F", str(raw), str(SF), str(OUT / "music.mid")], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af",
                f"atrim=0:{DUR},afade=t=in:d=0.6,afade=t=out:st={DUR - 1.5}:d=1.5,lowpass=f=12000,loudnorm=I=-18:TP=-2:LRA=9",
                "-ar", "48000", str(OUT / "music.wav")], check=True)
raw.unlink(missing_ok=True)
print(scene, "palette", P['name'], "notes", len(notes), "->", OUT / "music.wav")
