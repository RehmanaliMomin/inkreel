"""Final audio mix for one reel: every voice line placed at its on-screen time, music ducked under the voice (sidechain),
optional sound effects, then one loudness target (-14 LUFS, true peak -1.5 dB, the usual short-video target).

Inputs build/<id>/cues.json (its "voice" map: key -> start second, written by the scene via voiceTimes()),
       build/<id>/voice/<key>.wav, build/<id>/music.wav, build/<id>/sfx.wav (optional).
Output build/<id>/mix.wav (48 kHz stereo). Voice about -16 LUFS, music about -27 LUFS under speech and -21 between lines.
Run: python audio/mix.py <id>
"""
import json, subprocess, sys
import numpy as np, soundfile as sf
from common import build_dir, load_voice_spec

scene = sys.argv[1]
OUT = build_dir(scene)
Q = json.loads((OUT / "cues.json").read_text()); DUR = float(Q['dur']); SR = 48000
times = Q.get('voice') or {}
if not times: sys.exit(f"{scene}: no voice times in cues (the scene must set cues.voice = voiceTimes(...))")

# voice stem: every line at its start time
voice = np.zeros(int(DUR * SR) + SR)
for key, t in times.items():
    p = OUT / "voice" / f"{key}.wav"
    if not p.exists(): print("missing voice line", key); continue
    x, sr = sf.read(p, dtype='float64'); x = x if x.ndim == 1 else x.mean(1)
    assert sr == SR, (p, sr)
    i = int(t * SR); j = min(len(voice), i + len(x)); voice[i:j] += x[:j - i]
    if i + len(x) > DUR * SR: print(f"warning: line {key} ends at {t + len(x) / SR:.2f}s, past the reel's {DUR:.2f}s")
voice = voice[:int(DUR * SR)]
vp = OUT / "voice.wav"; sf.write(vp, voice, SR, subtype='PCM_24')

music = OUT / "music.wav"; sfx = OUT / "sfx.wav"
inputs = ["-i", str(music), "-i", str(vp)] + (["-i", str(sfx)] if sfx.exists() else [])
# voice to -16 LUFS; music ducked by the voice (sidechain), with a little headroom between lines; sfx under both
# voice.json "deess": true tames a bright or hissy voice (some cloned voices over-sharpen s and sh): de-esser + high-shelf cut.
# Applied to the stem here, so the per-line wavs stay raw.
VOICE_FX = ("deesser=i=0.6:m=0.6:f=0.4:s=o,highshelf=f=5500:g=-7:width_type=q:width=0.7,lowpass=f=10000,"
            if load_voice_spec(scene).get("deess") else "")
chain = ("[1:a]" + VOICE_FX + "loudnorm=I=-16:TP=-1.5:LRA=7,asplit=2[v][vsc];"
         "[0:a]volume=-3dB[m0];[m0][vsc]sidechaincompress=threshold=0.015:ratio=8:attack=12:release=420:makeup=1:level_sc=1.4[duck];"
         + ("[2:a]volume=-10dB[fx];[duck][v][fx]amix=inputs=3:weights='1 1 1':normalize=0[mix];" if sfx.exists() else "[duck][v]amix=inputs=2:weights='1 1':normalize=0[mix];")
         + "[mix]loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.89:level=0[a]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", chain, "-map", "[a]", "-ar", "48000", "-ac", "2",
                str(OUT / "mix.wav")], check=True)
print(scene, "mix:", len(times), "voice lines, sfx" if sfx.exists() else "no sfx", "->", OUT / "mix.wav")
