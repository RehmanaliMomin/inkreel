"""Paths and small helpers shared by the audio scripts.

Layout for a reel <id>:
  reels/<id>/voice.json      the spoken lines (written by you or your agent)
  reels/<id>/scene.js        the animation
  build/<id>/                everything generated: voice/<key>.wav, voice.js, cues.json, music.wav, sfx.wav, mix.wav
  out/<id>.mp4               the finished reel
"""
import json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]

def reel_dir(rid): return ROOT / "reels" / rid
def build_dir(rid):
    d = ROOT / "build" / rid; d.mkdir(parents=True, exist_ok=True); return d

def load_voice_spec(rid):
    p = reel_dir(rid) / "voice.json"
    if not p.exists(): raise SystemExit(f"{p} not found")
    return json.loads(p.read_text())

def duration(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                         capture_output=True, text=True).stdout
    return float(out or 0)

# trim leading/trailing silence so caption timing hugs the spoken words; 48 kHz mono out
TRIM = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,"
        "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse")

def trim_to_wav(src, dst):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", TRIM, "-ar", "48000", "-ac", "1", str(dst)], check=True)
