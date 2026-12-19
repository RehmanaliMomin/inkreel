---
name: make-reel
description: Make a short hand-drawn explainer reel (Instagram Reels, YouTube Shorts, TikTok) with inkreel, from a topic to a finished MP4 with voice, music and sound effects. Use when the user asks for a reel, short, explainer video or animated fact video in this repo, or says "make a reel about …".
---

# Make a reel

Work in the inkreel repo root. Read `AGENTS.md` once if you have not.

## 1. Facts and storyboard
- Pick an id (kebab-case). Run `./reel new <id>`.
- Research the topic. Write every number you will show into the **Facts** line of `reels/<id>/storyboard.md`, with its source or the maths.
- Choose one template for the main visual (DOTS, LINES, SCALE, FLOW, TREE, CLOCK; see `docs/ENGINE.md`).
- Fill in the beat table: hook (2 lines, one red word), 3–5 captions, a twist (red), a tip, a payoff (one red word), a send line.
- Keep captions at 42 characters or fewer. Aim for 20–36 s in total.
- Show the storyboard to the user before you go on, unless they asked you to run straight through.

## 2. Voice
- Write `reels/<id>/voice.json`: same keys as the beat table, `screen` = the caption exactly, `say` = the words to speak.
- Spell numbers the way they are said ("fifty point seven percent"). Add them to `numbers` so the QA step matches them.
- Run `./reel voice <id>`. If Whisper is installed, run `./reel qa <id>` and fix any flagged line by rewording `say`.

## 3. Scene
- Write `reels/<id>/scene.js` from the starter that `./reel new` copied, following `docs/BUILDER_BRIEF.md`.
- Copy the structure of the closest example in `reels/`.
- You may hand this step to a subagent: give it the brief path, the reel id and the storyboard.

## 4. Review loop (required)
- `./reel stills <id> <times…>`: every beat start + 0.3 s, the twist, the end card (about 12 stills).
- Read `review/<id>/sheet.png` (all stills in order), then single stills where you need detail.
- Fix overlaps, clipping, tiny text, two texts starting at once, text outside the safe zone. Repeat until clean.
- `./reel check <id>` must say ok.

## 5. Build and report
- `./reel build <id>` → `out/<id>.mp4`. Needs a soundfont (`scripts/get-soundfont.sh` or `SOUNDFONT=`).
- Report: the path, the duration, and anything you changed from the storyboard. Delete `review/<id>/`.
