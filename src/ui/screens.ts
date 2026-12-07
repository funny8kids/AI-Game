import type { Save } from '../core/save';
import { ENEMIES, POWERS, TOWERS } from '../data/defs';
import { LEVELS } from '../data/levels';
import type { Difficulty } from '../data/types';
import { h, icon, uiAsset } from './el';

export interface ScreensHost {
  save: Save;
  play(level: number): void;
  resume(): void;
  restart(): void;
  toLevels(): void;
  toTitle(): void;
  next(): void;
  changed(): void;
  click(): void;
}

export type ScreenName = 'loading' | 'title' | 'select' | 'codex' | 'pause' | 'options' | 'result';

const DIFF: { id: Difficulty; name: string; text: string }[] = [
  { id: 'story', name: '剧情', text: '敌人更脆弱。在信标旁度过一个轻松的夜晚。' },
  { id: 'normal', name: '普通', text: '标准难度，故事本来的样子。' },
  { id: 'veteran', name: '老兵', text: '敌人强悍得多。每一份废料都要精打细算。' },
];

// a full address: a relative one inside a CSS custom property would be read against the stylesheet, not the page
const MAPS = new URL(import.meta.env.BASE_URL + 'assets/maps/', document.baseURI).href;

/** Everything that is not the playfield: loading, title, level choice, pause and the end-of-level card. */
export class Screens {
  private readonly el: Record<ScreenName, HTMLElement>;
  private readonly bar: HTMLElement;
  private readonly levelGrid: HTMLElement;
  private readonly diffLabel: HTMLElement;
  private readonly diffBtns: HTMLButtonElement[] = [];
  private readonly resultBody: HTMLElement;
  private readonly fader: HTMLElement;
  private readonly toggleRows: HTMLElement[] = [];
  current: ScreenName | null = null;
  private starTimers: number[] = [];

  constructor(parent: HTMLElement, private readonly host: ScreensHost, signal: AbortSignal) {
    const click = <T extends () => void>(fn: T) => (): void => {
      host.click();
      fn();
    };

    // --- loading
    this.bar = h('i');
    const loading = h('div.screen.loading.on', icon('lantern'), h('p', '正在点亮信标…'), h('div.barrel', this.bar));

    // --- title
    const title = h(
      'div.screen.title',
      h('div.corner',
        h<'button'>('button.rbtn.small', { 'aria-label': '图鉴', onClick: click(() => this.show('codex')) }, icon('watch')),
        h<'button'>('button.rbtn.small', { 'aria-label': '设置', onClick: click(() => this.show('options')) }, icon('gear')),
      ),
      h<'button'>('button.pbtn.wide.primary', { onClick: click(() => host.toLevels()) }, icon('play'), '开始'),
    );

    // --- codex
    const codexBody = h('div.codex-body');
    // 塔
    const towerSection = h('div.codex-section');
    towerSection.appendChild(h('h2', '防御塔'));
    const towerGrid = h('div.codex-grid');
    for (const t of Object.values(TOWERS)) {
      const card = h('div.codex-card');
      // 尝试加载塔图标
      const icon = document.createElement('img');
      icon.className = 'codex-portrait';
      icon.src = `${import.meta.env.BASE_URL}assets/ui/icons/${t.kind === 'archer' ? 'bow' : t.kind === 'guard' ? 'shield' : t.kind === 'storm' ? 'bolt' : t.kind === 'bombard' ? 'bomb' : 'watch'}.webp`;
      icon.alt = t.name;
      icon.onerror = () => { icon.style.display = 'none'; };
      card.appendChild(icon);
      card.appendChild(h('h3', t.name));
      card.appendChild(h('p', t.blurb));
      const stats = h('div.codex-stats');
      stats.appendChild(h('span', `射程 ${t.levels[0].range}`));
      stats.appendChild(h('span', `伤害 ${t.levels[0].dmg[0]}-${t.levels[0].dmg[1]}`));
      stats.appendChild(h('span', t.hitsAir ? '对空' : '对地'));
      card.appendChild(stats);
      towerGrid.appendChild(card);
    }
    towerSection.appendChild(towerGrid);
    codexBody.appendChild(towerSection);
    // 敌人
    const enemySection = h('div.codex-section');
    enemySection.appendChild(h('h2', '敌人'));
    const enemyGrid = h('div.codex-grid');
    for (const e of Object.values(ENEMIES)) {
      if (e.sprite && e.sprite !== e.kind) continue; // skip variants
      const card = h('div.codex-card');
      // 尝试加载肖像
      const portrait = document.createElement('img');
      portrait.className = 'codex-portrait';
      portrait.src = `${import.meta.env.BASE_URL}assets/ui/portraits/${e.kind}.webp`;
      portrait.alt = e.name;
      portrait.onerror = () => { portrait.style.display = 'none'; };
      card.appendChild(portrait);
      card.appendChild(h('h3', e.name));
      if (e.blurb) card.appendChild(h('p', e.blurb));
      const stats = h('div.codex-stats');
      stats.appendChild(h('span', `身高 ${e.height}m`));
      if (e.hp) stats.appendChild(h('span', `生命 ${e.hp}`));
      if (e.armor) stats.appendChild(h('span', `护甲 ${e.armor}`));
      card.appendChild(stats);
      enemyGrid.appendChild(card);
    }
    enemySection.appendChild(enemyGrid);
    codexBody.appendChild(enemySection);
    const codex = h(
      'div.screen.veil',
      h('div.panel.dialog.codex',
        h('header', h<'button'>('button.rbtn', { 'aria-label': '返回', onClick: click(() => this.show(this.codexBack)) }, icon('back')), h('div.ribbon', '图鉴')),
        codexBody,
      ),
    );

    // --- level select
    this.levelGrid = h('div.levels');
    this.diffLabel = h('div.label');
    const seg = h('div.seg');
    for (const d of DIFF) {
      const b = h<'button'>('button.pbtn.sm', {
        onClick: click(() => {
          host.save.data.difficulty = d.id;
          host.save.write();
          this.refreshLevels();
        }),
      }, d.name);
      this.diffBtns.push(b);
      seg.appendChild(b);
    }
    const select = h(
      'div.screen.select',
      h('header', h<'button'>('button.rbtn', { 'aria-label': '返回', onClick: click(() => host.toTitle()) }, icon('back')), h('div.ribbon', '选择阵地')),
      this.levelGrid,
      h('footer', seg, this.diffLabel),
    );

    // --- pause and options share their switches
    const pause = h(
      'div.screen.veil',
      h(
        'div.panel.dialog',
        h('div.ribbon', '已暂停'),
        h(
          'div.col',
          h<'button'>('button.pbtn.primary', { onClick: click(() => host.resume()) }, icon('play'), '继续'),
          h<'button'>('button.pbtn', { onClick: click(() => host.restart()) }, icon('restart'), '重新开始'),
          h<'button'>('button.pbtn', { onClick: click(() => host.toLevels()) }, icon('home'), '退出'),
        ),
        this.toggles(),
        h(
          'div.keys',
          h('b', '1 2 3 4'), h('span', '建造脉冲哨塔、机兵营、电涌塔、重炮台'),
          h('b', 'Space'), h('span', '提前拉响警报'),
          h('b', 'U · X · R'), h('span', '升级 · 出售 · 调防'),
          h('b', 'Q · W'), h('span', '陨火齐射 · 紧急集结'),
          h('b', 'F · P'), h('span', '双倍速度 · 暂停'),
          h('b', '滚轮, 拖拽'), h('span', '缩放与移动视角'),
        ),
      ),
    );
    const options = h(
      'div.screen.veil',
      h('div.panel.dialog', h('div.ribbon', '设置'), this.toggles(), this.fullscreenButton(), h<'button'>('button.pbtn.primary', { onClick: click(() => this.show(this.optionsBack)) }, '完成')),
    );

    // --- result
    this.resultBody = h('div.panel.dialog');
    const result = h('div.screen.veil', this.resultBody);

    this.fader = h('div.fader');
    this.el = { loading, title, codex, select, pause, options, result };
    parent.append(title, codex, select, pause, options, result, loading, this.fader);
    this.current = 'loading';
    this.syncArt();
    window.addEventListener('resize', () => this.syncArt(), { signal });
  }

  private optionsBack: ScreenName = 'title';
  private codexBack: ScreenName = 'title';

  private toggles(): HTMLElement {
    const row = h('div.toggles');
    const mk = (key: 'music' | 'sound' | 'film', ic: string, label: string): void => {
      const btn = h<'button'>('button.rbtn.small', { 'aria-label': label }, icon(ic));
      const state = h('span');
      const wrap = h('div.toggle', btn, state);
      wrap.dataset.key = key;
      wrap.dataset.label = label;
      btn.addEventListener('click', () => {
        this.host.save.data[key] = !this.host.save.data[key];
        this.host.save.write();
        this.host.changed();
        this.host.click();
        this.syncToggles();
      });
      row.appendChild(wrap);
    };
    mk('music', 'music', '音乐');
    mk('sound', 'sound', '音效');
    mk('film', 'hourglass', '胶片滤镜');
    this.toggleRows.push(row);
    return row;
  }

  private fullscreenButton(): HTMLElement | null {
    const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (!root.requestFullscreen && !root.webkitRequestFullscreen) return null;
    return h<'button'>('button.pbtn.sm', {
      onClick: () => {
        this.host.click();
        if (document.fullscreenElement) void document.exitFullscreen();
        else if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
        else root.webkitRequestFullscreen?.();
      },
    }, '全屏');
  }

  private syncToggles(): void {
    const d = this.host.save.data;
    for (const row of this.toggleRows) {
      for (const wrap of Array.from(row.children) as HTMLElement[]) {
        const key = wrap.dataset.key as 'music' | 'sound' | 'film';
        const on = d[key];
        wrap.querySelector('button')!.classList.toggle('off', !on);
        wrap.querySelector('span')!.textContent = `${wrap.dataset.label}：${on ? '开启' : '关闭'}`;
      }
    }
  }

  /** The title painting comes in two shapes; use the one that fits the window. */
  private syncArt(): void {
    const tall = window.innerWidth / window.innerHeight < 0.9;
    const url = `url(${uiAsset(tall ? 'title_tall' : 'title_wide')})`;
    this.el.title.style.backgroundImage = url;
    // the level picker uses the same painting without the name on it, far out of focus
    this.el.select.style.setProperty('--art', `url(${uiAsset('wallpaper')})`);
    this.el.title.style.backgroundPosition = tall ? 'center 30%' : 'center';
  }

  progress(p: number): void {
    this.bar.parentElement!.style.setProperty('--p', p.toFixed(3));
  }

  show(name: ScreenName | null): void {
    if (name === 'options' && this.current && this.current !== 'options') this.optionsBack = this.current;
    if (name === 'codex' && this.current && this.current !== 'codex') this.codexBack = this.current;
    for (const [k, el] of Object.entries(this.el)) el.classList.toggle('on', k === name);
    this.current = name;
    if (name === 'select') this.refreshLevels();
    if (name === 'pause' || name === 'options') this.syncToggles();
    if (name !== 'result') {
      for (const t of this.starTimers) clearTimeout(t);
      this.starTimers = [];
    }
    // put the keyboard and gamepad on the obvious choice
    const first = name ? (this.el[name].querySelector('.primary') as HTMLElement | null) : null;
    if (first && matchMedia('(hover: hover) and (pointer: fine)').matches) first.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
  }

  fade(on: boolean): Promise<void> {
    this.fader.classList.toggle('on', on);
    return new Promise((res) => window.setTimeout(res, 380));
  }

  /** Buttons of the screen that is up, in reading order, for arrow keys and gamepads. */
  focusables(): HTMLElement[] {
    if (!this.current) return [];
    return (Array.from(this.el[this.current].querySelectorAll('button')) as HTMLButtonElement[]).filter((b) => !b.disabled && b.offsetParent !== null && !b.classList.contains('locked'));
  }

  refreshLevels(): void {
    const save = this.host.save;
    const diff = save.data.difficulty;
    DIFF.forEach((d, i) => {
      this.diffBtns[i].classList.toggle('chosen', d.id === diff);
      this.diffBtns[i].classList.toggle('dim', d.id !== diff);
      if (d.id === diff) this.diffLabel.textContent = d.text;
    });
    this.levelGrid.replaceChildren();
    LEVELS.forEach((lv, i) => {
      const got = save.starsFor(lv.id, diff);
      const frame = h('div.frame');
      frame.style.setProperty('--img', `url(${MAPS}${lv.id}_wide@thumb.webp)`);
      frame.appendChild(h('div.pw', { title: POWERS[lv.power].name }, icon(POWERS[lv.power].icon)));
      const stars = h('div.stars', ...[0, 1, 2].map((k) => icon('star', k < got ? '' : 'empty')));
      const card = h<'button'>(
        'button.lv' + (got === 0 ? '.primary' : ''),
        { 'aria-label': lv.name },
        frame,
        h('h3', lv.name),
        stars,
        h('p', lv.tagline),
      );
      card.addEventListener('click', () => {
        this.host.click();
        this.host.play(i);
      });
      this.levelGrid.appendChild(card);
    });
  }

  result(o: { won: boolean; stars: number; level: number; kills: number; lives: number; best: boolean; hasNext: boolean; onStar(): void }): void {
    const kids: (HTMLElement | null)[] = [h('div.ribbon', o.won ? '胜利！' : '信标熄灭')];
    const starEls: HTMLElement[] = [];
    if (o.won) {
      const row = h('div.stars');
      for (let k = 0; k < 3; k++) {
        const s = icon('star', 'empty');
        starEls.push(s);
        row.appendChild(s);
      }
      kids.push(row);
      const lastLevel = o.level === LEVELS.length - 1;
      const line = lastLevel
        ? '「永夜之影」已被击溃。废土上的每一座信标，都能从这一座重新点亮。'
        : o.stars === 3
          ? '几乎没有损失一丝能量。信标光芒四射。'
          : o.stars === 2
            ? '信标还在燃烧，道路重归寂静。'
            : '险胜一场，但信标还亮着。';
      kids.push(h('p.line', line));
      if (o.best) kids.push(h('p.soft', '「' + LEVELS[o.level].name + '」刷新了最佳成绩。'));
    } else {
      kids.push(h('p.line', '黑暗碰到了信标。'), h('p.soft', '提示：让机兵把敌人拦在原地，脉冲哨塔和电涌塔才打得动。升级比多造一座塔更划算。'));
    }
    kids.push(h('div.tally', h('span', icon('sword'), String(o.kills)), h('span', icon('lantern'), `${Math.max(0, o.lives)}/20`)));
    const click = (fn: () => void) => (): void => {
      this.host.click();
      fn();
    };
    const buttons = h('div.buttons');
    buttons.appendChild(h<'button'>('button.pbtn.sm', { onClick: click(() => this.host.toLevels()) }, icon('home'), '选关'));
    buttons.appendChild(h<'button'>('button.pbtn.sm' + (o.won && o.hasNext ? '' : '.primary'), { onClick: click(() => this.host.restart()) }, icon('restart'), o.won ? '再来一次' : '再试一次'));
    if (o.won && o.hasNext) buttons.appendChild(h<'button'>('button.pbtn.sm.primary', { onClick: click(() => this.host.next()) }, icon('play'), '下一关'));
    kids.push(buttons);
    this.resultBody.replaceChildren(...(kids.filter(Boolean) as HTMLElement[]));
    this.show('result');
    starEls.forEach((s, k) => {
      if (k >= o.stars) return;
      this.starTimers.push(
        window.setTimeout(() => {
          s.classList.remove('empty');
          s.classList.add('pop');
          o.onStar();
        }, 550 + k * 420),
      );
    });
  }
}
