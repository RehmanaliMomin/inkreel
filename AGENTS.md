# inkreel: notes for coding agents

inkreel makes short hand-drawn explainer reels (1080x1920, 20–36 s) entirely from code: a canvas scene, a voiceover,
original music and sound effects, rendered by headless Chrome and ffmpeg. You write the storyboard, the voice lines and
the scene. The `reel` command does the rest.

## Make a reel
Use the `make-reel` skill (`.claude/skills/make-reel/SKILL.md`). In short:
1. `./reel new <id>`. Fill in `reels/<id>/storyboard.md`: facts with sources, the look, the beat table.
2. Write `reels/<id>/voice.json`: one line per caption key. `screen` is the caption, `say` is how it is spoken.
3. `./reel voice <id>`, then `./reel qa <id>` if Whisper is installed.
4. Write `reels/<id>/scene.js` following `docs/BUILDER_BRIEF.md`. Hand it to a subagent if you like; the brief is self-contained.
5. Review loop: `./reel stills <id> t1 t2 …`, read the PNGs, fix, repeat. Then `./reel check <id>`.
6. `./reel build <id>` → `out/<id>.mp4`.

## Layout
- `engine/`: `core.js` (drawing helpers), `templates/` (six visual templates), `render.mjs` (renderer), `brand.js` (handle, font, theme).
- `audio/`: `tts.py` (voice), `qa.py` (Whisper read-back), `compose.py` (music), `sfx.py` (sound effects), `mix.py` (final mix).
- `reels/<id>/`: your inputs. `build/<id>/`: generated files. `out/`: finished videos. `review/`: stills (delete after review).
- `docs/`: `BUILDER_BRIEF.md`, `ENGINE.md`, `templates/`.

## Rules
- Never invent numbers. Every number on screen must be in the storyboard's Facts line with its source.
- Do not edit `engine/` or `audio/` while making a reel. Change the engine in a separate change, and re-render the examples to check it.
- Scenes are pure functions of `t`. No `Date`, no `Math.random` (use `rng(seed)`), no state kept between `draw` calls.
- Full renders are slow and heat the machine. Review with stills. Run `./reel build` once at the end.
