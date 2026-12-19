# Engine reference

A scene is one classic script, `reels/<id>/scene.js`. It shares globals with `engine/core.js` and `engine/templates/*.js`.
Coordinates are the 1080x1920 design space. Time `t` is seconds. Every helper is a pure function of `t`.

## Core (`engine/core.js`)
| Name | What it does |
|------|--------------|
| `W, H, C` | Frame size; theme colours `C.paper`, `C.ink`, `C.pencil`, `C.red` |
| `HAND, HANDLE, MIN_TEXT` | Font list, the channel handle (from `engine/brand.js`), smallest text size (36) |
| `seg(t, a, b)` | 0 before `a`, 1 after `b`, linear between |
| `clamp, eio, eout, ein, backOut` | Clamp and easing curves |
| `rng(seed)` | Seeded random numbers: same sequence every render |
| `paper(a)` | Clears the frame to paper + grid; call first in `draw` |
| `wash(a)` | Fades back to clean paper for the end card |
| `ink(pts, p, color, w, k)` | Hand-drawn polyline, `p` = fraction drawn |
| `line, arrow, ellipse` | Hand-drawn shapes on top of `ink` |
| `write(parts, x, y, size, p, align, weight, alpha)` | Text that writes on left to right; `parts` = `[[text, color], …]` or a string |
| `pop(parts, x, y, size, p, …)` | Text that pops in with a slight overshoot |
| `fitSize(parts, size, maxW)` | Largest size up to `size` that fits `maxW` (default 840) |
| `titleCard(t, text, size, y, t0)` | Title that writes on, with a red underline |
| `voiceCaps(t0, list, gap)` | Caption timings from the voice: `[[start, end, parts, key], …]`, `.end` = when the last one is gone |
| `paceCaps(t0, list, gap)` | Caption timings from word counts, for reels without a voice |
| `popTrack(t, caps)` / `captionTrack(t, caps)` | Draws the current caption (pop-in / write-on) at y 1572 |
| `voiceTimes(caps, extra)` | `{ key: start }` map for `cues.voice` |
| `shake(t, t0)` | `[dx, dy]` for the twist shake |
| `fadeGroup(a, fn)` | Everything drawn inside `fn` is multiplied by `a` |
| `fadeWin(t, a, b)` | Fade in at `a`, fade out by `b` |
| `countdown(t, t0, opts)` | "pause & guess" ring |
| `PEN_ON`, `drawPen()` | Optional pencil tip that follows whatever is drawing |

## Templates (`engine/templates/`)
Each file starts with a usage comment. Read it before you use the template.
| File | For | Main helpers |
|------|-----|--------------|
| `dots.js` | samples, odds, filters | `dots`, `dotGrid`, `dotPile`, `drawDots`, `mixPos`, `radialReveal`, `tally` |
| `lines.js` | growth, decay, trends | `chart` → `.axes`, `.plot`, `.scatter`, `.segment`, `.xd`, `.yv` |
| `scale.js` | comparisons, prices | `bars`, `balance`, `priceTag` |
| `flow.js` | people, places, movement | `person`, `along`, `box`, `shop`, `flowArrow` |
| `tree.js` | choices, outcomes, subsets | `treeLayout`, `drawTree`, `fanEnds`, `fanPaths`, `drawFan`, `venn` |
| `clock.js` | time, plans vs reality | `clockFace`, `calendarCells`, `drawCalendar`, `timeAxis`, `timeSpan` |

## Renderer (`engine/render.mjs`)
Headless Chrome seeks the page to each frame time and pipes JPEG frames to ffmpeg. `WORKERS=N` splits the frames over N Chrome processes.
Modes: `frames` (stills), `video`, `cues`, `activity`. `./reel` calls it for you.
