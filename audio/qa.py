"""Read-back check for one reel's voice lines: Whisper transcribes build/<id>/voice/<key>.wav and the text is scored against
the line's `say` text. Catches a voice that skipped, mangled or babbled a line before you spend a render on it.

Uses mlx-whisper on Apple silicon if installed, else faster-whisper. voice.json may set "lang" (default "en") and
"numbers": { "spoken words": "digits" } so that "fifty thousand" and "50,000" count as the same thing.
Run: python audio/qa.py <id>      prints one line per key, flags scores under 0.6, exits 1 if any line is flagged
"""
import difflib, re, sys, unicodedata
from common import build_dir, load_voice_spec

def transcriber(lang):
    try:
        import mlx_whisper
        return lambda p: mlx_whisper.transcribe(str(p), language=lang, path_or_hf_repo="mlx-community/whisper-large-v3-mlx",
                                                condition_on_previous_text=False)["text"]
    except ImportError:
        from faster_whisper import WhisperModel
        m = WhisperModel("large-v3", compute_type="int8")
        return lambda p: " ".join(s.text for s in m.transcribe(str(p), language=lang)[0])

def main(rid):
    spec = load_voice_spec(rid); lang = spec.get("lang", "en"); nums = spec.get("numbers", {})
    def norm(s):
        s = unicodedata.normalize("NFC", s).lower()
        for k, v in sorted(nums.items(), key=lambda kv: -len(kv[0])): s = s.replace(k.lower(), v)
        s = re.sub(r"(\d)[,.](?=\d)", r"\1", s)
        return re.sub(r"[^\w\s]", " ", s).split()
    tx = transcriber(lang); vd = build_dir(rid) / "voice"; bad = 0
    for line in spec["lines"]:
        heard = tx(vd / f"{line['key']}.wav").strip()
        r = difflib.SequenceMatcher(None, norm(line["say"]), norm(heard)).ratio()
        bad += r < 0.6
        print(f"{line['key']:6s} {r:.2f} {heard[:90]}{'  <-- CHECK' if r < 0.6 else ''}")
    print(rid, "lines flagged:", bad)
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main(sys.argv[1])
