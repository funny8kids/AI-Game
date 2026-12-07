// 关卡 id 改名后，原版工程（无 __GAME_PROBE__）的真实点击冒烟：八关都能进、素材都取得到、控制台干净。
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
const require = createRequire('H:/游戏/last-lantern/package.json');
const puppeteer = require('puppeteer-core');
const url = 'http://127.0.0.1:4181/';
const names = ['锈喉隘口','枯穗平原','毒沼栈道','霜脊雪峰','锈港船坞','沙暴要塞','熔炉废墟','观星残塔'];
const errors = [], network = [], canvasFallback = [];
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--autoplay-policy=user-gesture-required'],
  defaultViewport: { width: 1600, height: 900 },
});
const page = await browser.newPage();
await page.setCacheEnabled(false);
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => {
  if (r.status() >= 400) return network.push({ url: r.url(), status: r.status() });
  if (r.url().includes('/assets/') && (r.headers()['content-type'] || '').includes('text/html')) {
    network.push({ url: r.url(), fallback: 'index.html instead of an asset' });
  }
});
const pause = ms => new Promise(r => setTimeout(r, ms));
const drawn = () => page.evaluate(() => {
  const c = document.querySelector('canvas');
  const hud = document.querySelector('button[aria-label="暂停"]');
  return { canvas: !!c, w: c ? c.width : 0, h: c ? c.height : 0, hud: !!hud && !!hud.offsetParent };
});
try {
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await pause(3000);
  await page.click('.screen.title.on button.primary');
  await page.waitForSelector('.screen.select.on button.lv', { timeout: 30000 });
  const levelButtons = await page.$$eval('.screen.select.on button.lv', bs =>
    bs.map(b => (b.getAttribute('aria-label') || '').trim()));
  if (levelButtons.length !== 8) throw new Error(`level select shows ${levelButtons.length} of 8 levels: ${levelButtons}`);
  const results = [];
  for (let i = 0; i < names.length; i++) {
    await page.click(`button.lv[aria-label="${names[i]}"]`);
    await pause(4000);
    const state = await drawn();
    if (!state.canvas || !state.hud || state.w < 800) {
      throw new Error(`${names[i]} did not reach play: ${JSON.stringify(state)}`);
    }
    const file = `.qa/shots/${i}.png`;
    await page.screenshot({ path: file });
    results.push({ case: names[i], ...state, shot: file });
    await page.click('button[aria-label="暂停"]');
    await page.waitForSelector('.screen.on button', { timeout: 15000 });
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('.screen.on button')].find(x => (x.textContent || '').trim() === '退出');
      if (!b) throw new Error('pause screen has no 退出 button: ' + [...document.querySelectorAll('.screen.on button')].map(x => x.textContent.trim()));
      b.click();
    });
    await page.waitForSelector('.screen.select.on button.lv', { timeout: 15000 });
    await pause(800);
  }
  if (!(await drawn()).canvas) throw new Error('no canvas at the end');
  if (errors.length || network.length) throw new Error(`errors=${JSON.stringify(errors)} network=${JSON.stringify(network)}`);
  await writeFile('H:/游戏/last-lantern/.qa/rename-smoke.json', JSON.stringify({ url, results, errors, network, status: 'pass' }, null, 2));
  console.log(JSON.stringify({ status: 'pass', cases: results.length, results }));
} catch (e) {
  await writeFile('H:/游戏/last-lantern/.qa/rename-smoke.json', JSON.stringify({ url, errors, network, status: 'failed', reason: String(e) }, null, 2));
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
