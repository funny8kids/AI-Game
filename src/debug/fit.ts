// Development checks, loaded only with ?debug in the address: a text-overflow detector and a tour of every screen.

/** What app.ts puts on `window` in debug mode, plus the two checks added here. */
interface DebugWindow {
  /** The running app. The tour drives its screens, HUD and game directly, so it is left untyped. */
  ll: any;
  llErrors: string[];
  llStep(frames?: number, dt?: number): unknown;
  llFit(): string[];
  llTour(level?: number): Promise<Record<string, unknown>>;
}
const dw = window as unknown as DebugWindow;

/** Every visible piece of interface text that leaves the screen or the box it is drawn in. */
dw.llFit = function () {
  const BOX = '.plank,.pbtn,.panel,.ribbon,.rbtn,.card,.stat,.lv,.chip,.cost,.dialog,.tm-item,.banner,.hint,.foe,.frame,.wave-tag,.seg,.toggle,.tally,.keys';
  const out: string[] = [];
  const vw = innerWidth, vh = innerHeight;
  const walker = document.createTreeWalker(document.getElementById('ui') || document.body, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const txt = (n.textContent ?? '').trim();
    if (!txt) continue;
    const el = n.parentElement;
    if (!el || el.classList.contains('key')) continue; // a key-cap badge is meant to sit on the rim of its button
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    let hidden = false;
    for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) { hidden = true; break; }
    }
    if (hidden) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width === 0 || b.height === 0) continue;
    const issues: string[] = [];
    if (b.left < -1 || b.top < -1 || b.right > vw + 1 || b.bottom > vh + 1) issues.push('超出屏幕');
    const box = el.closest(BOX);
    if (box) {
      const q = box.getBoundingClientRect();
      const tol = 1.5;
      if (b.left < q.left - tol || b.right > q.right + tol || b.top < q.top - tol || b.bottom > q.bottom + tol)
        issues.push('溢出 ' + box.className.split(' ').slice(0, 2).join('.') + ' 超出 ' + [Math.round(q.left - b.left), Math.round(b.right - q.right), Math.round(q.top - b.top), Math.round(b.bottom - q.bottom)].map((v) => Math.max(0, v)).join('/'));
    }
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') issues.push('被截断');
    if (issues.length) out.push(txt.slice(0, 28) + ' <' + el.className.split(' ')[0] + '> ' + issues.join(', '));
  }
  return out;
};

/** Opens every screen and the main in-game states in turn and runs llFit on each; returns what it found. */
dw.llTour = async function (level = 0) {
  const ll = dw.ll;
  const res: Record<string, unknown> = {};
  const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const note = (k: string) => { const f = dw.llFit(); if (f.length) res[k] = f; };
  ll.screens.show('title'); await nap(350); note('标题');
  ll.screens.show('select'); await nap(350); note('选关');
  ll.screens.show('options'); await nap(350); note('选项');
  await ll.startLevel(level); ll.screens.show(null); ll.hud.show(true); await nap(300);
  const g = ll.game, w = g.world;
  dw.llStep(10); note('界面静置');
  g.selectPad(0); ll.hud.onSelection(); dw.llStep(5); await nap(350); note('建造菜单');
  w.gold = 9999; g.build('guard'); dw.llStep(140); g.selectPad(0); ll.hud.onSelection(); dw.llStep(5); await nap(350); note('塔卡片');
  g.deselect(); g.callWave(); dw.llStep(30); await nap(350); note('开波');
  dw.llStep(500); await nap(200); note('波中');
  ll.togglePause(); await nap(350); note('暂停');
  ll.togglePause(); await nap(100);
  ll.screens.result({ won: true, stars: 3, level, kills: 1234, lives: 20, best: true, hasNext: true, onStar() {} }); await nap(500); note('胜利');
  ll.screens.result({ won: false, stars: 0, level, kills: 1234, lives: 0, best: false, hasNext: false, onStar() {} }); await nap(500); note('失败');
  ll.screens.show(null);
  res.size = innerWidth + 'x' + innerHeight;
  res.errors = dw.llErrors.slice(0, 3);
  return res;
};

export {};
