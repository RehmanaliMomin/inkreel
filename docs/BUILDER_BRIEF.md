# Builder brief: write one reel's scene

Give this file to the agent (or subagent) that writes `reels/<id>/scene.js`. The storyboard and the voice come first.

## Read first
1. `reels/<id>/storyboard.md`: the facts, the look and the beat table. Build exactly what it says.
2. `reels/<id>/voice.json`: the caption keys and the `screen` text for each one.
3. `docs/ENGINE.md`: the core helpers and the six templates.
4. One finished example in `reels/` with a similar look. Copy its structure: timings block, beat functions, end card, `window.SCENE`.

## Write
- Only `reels/<id>/scene.js`. Do not edit `engine/`, `audio/`, `reel`, the storyboard or `voice.json`.
- Prefix every top-level name with the reel's own prefix (two letters + underscore, e.g. `bp_`, `BP_`). Never clash with a core or template name.
- Lay out in the 1080x1920 design space. The engine scales into the Reels/Shorts safe area itself.
- `window.SCENE = { name, duration, cues, sfx, draw(t) }`. `draw(t)` paints the whole frame for time `t` and keeps no state between calls.

## Shape of a voice-led reel
1. **Hook.** No title card. Paper fades in over 0.4 s. Two hook lines pop at 0.3 s and 0.9 s (y 336 / 396, about 54 px). The main visual starts under the hook from about 0.6 s. The hook holds until `VOICE.hook + 0.9`, then fades over 0.3 s.
2. **Captions** come from `voiceCaps(HOOK_END + 0.2, [{ key, parts, extra }, …])`, one per `voice.json` key in order, with the `screen` text exactly. Draw them with `popTrack(t, CAPS)`. `VOICE.<key>` is the spoken length in seconds. Use `extra` only where a visual needs time after the line ends.
3. **Beats** key to caption starts (`CAPS[i][0]`) and to fractions of the spoken length (`start + 0.4 * VOICE.c1`), never to fixed seconds.
4. **Twist** (key `twist`): call `shake(t, T_TWIST)` and translate by it right after `paper()`. The twist number or word turns red, with a red ring or underline.
5. **Tip** (key `tip`): one thing the viewer can do, with its own small visual.
6. **End card**: `wash()`, `titleCard()`, the payoff line (red word underlined), the send line in pencil, `HANDLE`, then the pencil "example · …" line. Duration = send line start + `VOICE.send` + about 1.6 s.
7. **Cues** (required): `{ dur, arp, melody, build, twist, twist_end, resolve, mid_arp: true, pings, voice: voiceTimes(CAPS, [['hook', 0.3], ['end', T_END], ['send', T_SEND]]) }`. Every `voice.json` key appears in `voice` exactly once. `./reel check` enforces this.
8. **Sound effects** (optional): `sfx: [{ t, type, dur? }]` with types tick, pop, patter, rain, whoosh, thud.

## Rules
- Every number on screen comes from the storyboard's Facts line. Never invent one.
- Text is at least 36 px (the engine enforces it). Labels that carry meaning are 40 px or more.
- Keep text inside x 120–960, y 150–1600. Start only one new text at a time.
- Red is only for the hook's key word, the twist and the end-card payoff word.
- Keep the pencil "example · …" label readable.
- Length 20–36 s. If the reel runs long, cut `extra` and end-card gaps first. Never cut a voice line.

## Review loop (required)
```
./reel stills <id> <t1> <t2> ...
```
Take about 12 stills: every beat start + 0.3 s, the twist, the end card. Read them. Fix overlaps, clipping, two texts starting at once, tiny text, text outside the safe zone. Repeat until clean. Then run `./reel check <id>`. Delete `review/<id>/` when done. Do not run `./reel build` unless asked: full renders are slow.

## Final reply (max 8 lines)
Duration. Caption keys in order with start times. Every deviation from the storyboard and why.
