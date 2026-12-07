// 用浏览器真实解码 public/assets/audio 下的每个 mp3，确认改名/搬运后音频仍然是完整可听的。
import { createRequire } from 'node:module';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const require = createRequire('H:/游戏/last-lantern/package.json');
const puppeteer = require('puppeteer-core');
const url = 'http://127.0.0.1:4181/';
const root = 'H:/游戏/last-lantern';

function list(dir, base) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...list(p, base));
    else if (name.endsWith('.mp3')) out.push('/' + path.relative(base, p).replace(/\\/g, '/'));
  }
  return out;
}
const files = list(path.join(root, 'public/assets/audio'), path.join(root, 'public'));

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  defaultViewport: { width: 800, height: 600 },
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
const results = await page.evaluate(async (paths) => {
  const ctx = new AudioContext();
  const out = [];
  for (const p of paths) {
    const res = await fetch(p);
    if (!res.ok) { out.push({ file: p, error: 'http ' + res.status }); continue; }
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    let peak = 0, nonzero = 0, total = 0;
    for (const ch of buf.numberOfChannels ? Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)) : []) {
      for (let i = 0; i < ch.length; i++) {
        const v = Math.abs(ch[i]);
        if (v > peak) peak = v;
        if (v !== 0) nonzero++;
        total++;
      }
    }
    out.push({ file: p, duration: buf.duration, peak: +peak.toFixed(4), nonzero, total });
  }
  return out;
}, files);
await browser.close();

const bad = [];
for (const r of results) {
  if (r.error) { bad.push([r.file, r.error]); continue; }
  const music = r.file.includes('/music/'); // boss 曲本就短，门槛按最短的一首定
  if (r.duration < (music ? 10 : 0.3)) bad.push([r.file, 'too short ' + r.duration]);
  if (r.peak > 0.95) bad.push([r.file, 'clipping ' + r.peak]);
  if (r.peak < 0.05) bad.push([r.file, 'near silent ' + r.peak]);
  if (r.nonzero / r.total < 0.5) bad.push([r.file, 'mostly empty ' + (r.nonzero / r.total).toFixed(3)]);
}
const summary = {
  status: bad.length === 0 && errors.length === 0 ? 'pass' : 'failed',
  count: results.length,
  worstPeak: Math.max(...results.map(r => r.peak || 0)),
  shortestSfx: Math.min(...results.filter(r => !r.file.includes('/music/')).map(r => r.duration || 9e9)),
  shortestMusic: Math.min(...results.filter(r => r.file.includes('/music/')).map(r => r.duration || 9e9)),
  problems: bad,
  errors,
  files: results,
};
writeFileSync(path.join(root, '.qa/audio.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ ...summary, files: undefined }));
if (summary.status !== 'pass') process.exitCode = 1;
