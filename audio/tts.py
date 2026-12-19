"""Voiceover for one reel: one audio file per line, and the spoken length of each line for the scene.

Input  reels/<id>/voice.json
         { "engine": "edge" | "say", "voice": "<voice name>", "rate": "+5%", "lines": [{ "key", "screen", "say" }] }
         screen = the caption text on screen, say = what the voice reads (spell numbers and acronyms the way they are spoken).
Output build/<id>/voice/<key>.wav (48 kHz mono, silence trimmed), build/<id>/durations.json,
       build/<id>/voice.js (window.VOICE = { key: seconds }), which the scene reads through voiceCaps() in core.js.

Engines
  edge  Microsoft Edge read-aloud voices through the edge-tts package. Needs internet. Good multilingual voices
        (e.g. en-US-AndrewNeural, en-GB-SoniaNeural, hi-IN-MadhurNeural). It uses an unofficial endpoint: fine for
        experiments, check the terms before you depend on it.
  say   macOS built-in `say` (fully local, no download). voice = a name from `say -v '?'`, e.g. Samantha.
  Add your own: write a function (text, voice, rate, out_path) that saves any audio file, and register it in ENGINES.

Run: python audio/tts.py <id>
"""
import asyncio, json, subprocess, sys, tempfile, pathlib
from common import build_dir, duration, load_voice_spec, trim_to_wav

def edge(text, voice, rate, out):
    import edge_tts
    async def go():
        audio = bytearray()
        async for c in edge_tts.Communicate(text, voice or "en-US-AndrewNeural", rate=rate or "+0%").stream():
            if c["type"] == "audio": audio += c["data"]
        pathlib.Path(out).write_bytes(audio)
    asyncio.run(go())

def say(text, voice, rate, out):
    # rate "+5%" -> words per minute around the default 180
    wpm = 180
    if rate and rate.endswith("%"): wpm = int(180 * (1 + int(rate[:-1]) / 100))
    subprocess.run(["say", "-v", voice or "Samantha", "-r", str(wpm), "-o", str(out), "--data-format=LEI16@24000", text], check=True)

ENGINES = {"edge": (edge, ".mp3"), "say": (say, ".wav")}

def main(rid):
    spec = load_voice_spec(rid)
    fn, ext = ENGINES[spec.get("engine", "edge")]
    b = build_dir(rid); vd = b / "voice"; vd.mkdir(exist_ok=True)
    durs = {}
    for line in spec["lines"]:
        with tempfile.TemporaryDirectory() as tmp:
            raw = pathlib.Path(tmp) / f"raw{ext}"
            fn(line["say"], spec.get("voice"), spec.get("rate"), raw)
            trim_to_wav(raw, vd / f"{line['key']}.wav")
        durs[line["key"]] = round(duration(vd / f"{line['key']}.wav"), 3)
        print(f"{line['key']:6s} {durs[line['key']]:5.2f}s  {line['screen']}")
    (b / "durations.json").write_text(json.dumps(durs, indent=1) + "\n")
    (b / "voice.js").write_text("window.VOICE = " + json.dumps(durs) + ";\n")
    print(rid, "total speech", round(sum(durs.values()), 1), "s")

if __name__ == "__main__":
    main(sys.argv[1])
