// inkreel renderer: drives engine/index.html in headless Chrome and pipes frames to ffmpeg (1080x1920 @ 30 fps).
// The reel's id comes from REEL=<id> (a folder in reels/). Usually called through ./reel, not directly.
//   node render.mjs <engine_dir> frames <outdir> t1 t2 ...        PNG stills at the given times (seconds)
//   node render.mjs <engine_dir> cues <out.json>                 write SCENE.cues (music beat times) if the scene has them
//   node render.mjs <engine_dir> activity <out.json>             drawing activity per frame + SCENE.sfx (for scenes with sfx)
//   node render.mjs <engine_dir> video  <out.mp4>                 whole film (or START=sec DURATION=sec for a part)
//   WORKERS=N  split the frame range over N Chrome processes, encode segments, concat with ffmpeg
//   env: REEL=<reels/ id> THEME=dark|light CRF=23 PRESET=medium FMT=jpeg|png JPEGQ=0.96 CHROME=<path> GPU=0 (software canvas; scales better with WORKERS)
//   (internal) node render.mjs <engine_dir> segment <out.mp4> <f0> <f1>
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [,, ep, mode, out, ...rest] = process.argv;
const FPS = 30, W = 1080, H = 1920;
// Chrome or Chromium: CHROME=<path>, else the usual install locations on macOS and Linux
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => fs.existsSync(p));
if (!CHROME) { console.error('No Chrome found. Install Chrome or Chromium, or set CHROME=<path to the binary>.'); process.exit(2); }
const CRF = process.env.CRF || '23', PRESET = process.env.PRESET || 'medium', FMT = (process.env.FMT || 'jpeg').toLowerCase(), JQ = +(process.env.JPEGQ || 0.96);
const engineDir = path.resolve(ep);


async function openPage() {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true, protocolTimeout: 0,
    args: ['--force-device-scale-factor=1', '--hide-scrollbars', '--allow-file-access-from-files', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--no-first-run', ...(process.env.GPU === '0' ? ['--disable-gpu', '--disable-gpu-compositing'] : [])],
  });
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const q = new URLSearchParams({ reel: process.env.REEL || process.env.SCENE || 'compound-one-percent', ...(process.env.THEME ? { theme: process.env.THEME } : {}) });
  await page.goto('file://' + path.join(engineDir, 'index.html') + '?' + q + '#render');
  await page.evaluate(() => window.__ready); await page.evaluate(() => document.fonts.ready);
  return { browser, page, errs };
}
const grab = (page, t, fmt) => page.evaluate(async (t, fmt, q) => { await window.__seek(t); return document.getElementById('c').toDataURL(fmt, q); }, t, fmt === 'png' ? 'image/png' : 'image/jpeg', JQ)
  .then(u => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'));

function ffmpegArgs(o) {
  const inFmt = FMT === 'png' ? ['-c:v', 'png'] : ['-c:v', 'mjpeg'];
  const vf = FMT === 'png' ? 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' : 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p';
  return ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), ...inFmt, '-i', '-', '-vf', vf, '-c:v', 'libx264', '-preset', PRESET, '-crf', CRF,
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS), '-movflags', '+faststart', o];
}
async function renderSegment(o, f0, f1, label = '') {
  const { browser, page, errs } = await openPage();
  const ff = spawn('ffmpeg', ffmpegArgs(o), { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise(r => ff.on('close', r));
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const buf = await grab(page, f / FPS, FMT);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - f0) % 300 === 299) console.log(`${label} frame ${f + 1 - f0}/${f1 - f0}  ${((Date.now() - t0) / (f + 1 - f0)).toFixed(0)} ms/frame`);
  }
  ff.stdin.end(); await done;
  const ms = (Date.now() - t0) / Math.max(1, f1 - f0);
  console.log(`${label} done ${f1 - f0} frames, ${ms.toFixed(1)} ms/frame (incl. encode), errors ${JSON.stringify(errs)}`);
  await browser.close();
  return ms;
}

if (mode === 'frames') {
  fs.mkdirSync(out, { recursive: true });
  const { browser, page, errs } = await openPage();
  const t0 = Date.now();
  for (const t of rest) fs.writeFileSync(path.join(out, `t${t}.png`), await grab(page, +t, 'png'));
  console.log(`frames ${rest.length} in ${((Date.now() - t0) / 1000).toFixed(1)}s, errors ${JSON.stringify(errs)}`);
  await browser.close();
} else if (mode === 'segment') {
  await renderSegment(out, +rest[0], +rest[1], `[${rest[0]}-${rest[1]}]`);
} else if (mode === 'video') {
  const { browser, page } = await openPage(); const T = await page.evaluate(() => window.__duration); await browser.close();
  const start = +(process.env.START || 0), dur = process.env.DURATION ? +process.env.DURATION : T - start;
  const F0 = Math.round(start * FPS), F1 = Math.min(Math.round(T * FPS), F0 + Math.round(dur * FPS)), N = Math.max(1, +(process.env.WORKERS || 1));
  const t0 = Date.now();
  if (N === 1) await renderSegment(out, F0, F1, '[1/1]');
  else {
    const frames = F1 - F0, nseg = frames >= N * 240 ? N * 3 : N, size = Math.ceil(frames / nseg), tmp = out + '.parts'; fs.mkdirSync(tmp, { recursive: true });
    const jobs = []; for (let i = 0; i * size < frames; i++) jobs.push({ i, a: F0 + i * size, b: Math.min(F1, F0 + (i + 1) * size), file: path.join(tmp, `seg_${String(i).padStart(3, '0')}.mp4`) });
    let next = 0, failed = false;
    const worker = async () => {
      while (next < jobs.length && !failed) {
        const j = jobs[next++];
        const code = await new Promise(r => { const p = spawn(process.execPath, [path.resolve(process.argv[1]), ep, 'segment', j.file, String(j.a), String(j.b)], { stdio: ['ignore', 'inherit', 'inherit'], env: process.env }); p.on('close', r); });
        if (code !== 0) { failed = true; console.error('segment failed', j); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(N, jobs.length) }, worker));
    if (failed) process.exit(1);
    const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, jobs.map(j => `file '${path.resolve(j.file)}'`).join('\n') + '\n');
    await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', c => (c ? rej(new Error('concat failed')) : res())));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const s = (Date.now() - t0) / 1000, fr = F1 - F0;
  console.log(`video ${out}: ${fr} frames in ${s.toFixed(1)}s  = ${(s / fr * 1000).toFixed(1)} ms/frame wall, WORKERS=${N}`);
} else if (mode === 'cues') {
  // music cue times computed by the scene itself (SCENE.cues); a scene without them keeps a hand-written cues file
  const { browser, page } = await openPage(); const c = await page.evaluate(() => window.SCENE.cues || null); await browser.close();
  if (c) fs.writeFileSync(out, JSON.stringify(c, null, 1) + '\n');
  console.log(c ? 'cues written ' + out : 'scene has no cues; kept ' + out);
} else if (mode === 'activity') {
  // per-frame drawing activity (15 fps) + the scene's explicit sound events, for audio/sfx.py
  const { browser, page } = await openPage(); const T = await page.evaluate(() => window.__duration), FR = 15, act = [];
  for (let f = 0; f < Math.round(T * FR); f++) act.push(await page.evaluate(async t => { await window.__seek(t); return window.__act(); }, f / FR));
  const sfx = await page.evaluate(() => window.SCENE.sfx || null); await browser.close();
  fs.writeFileSync(out, JSON.stringify({ fps: FR, dur: T, act, sfx }) + '\n');
  console.log('activity written ' + out + (sfx ? ' with ' + sfx.length + ' sound events' : ''));
} else { console.error('modes: frames | video | segment | cues | activity'); process.exit(2); }
