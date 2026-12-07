import * as THREE from 'three';
import atlasData from '../data/atlas.json';

export interface Anim {
  /** 精灵着色器里的贴图槽位。 */
  tex: number;
  /** 图集里每米多少像素。 */
  ppm: number;
  /** 每张图停多少秒。 */
  dur: number;
  n: number;
  /** 每帧六个数：x、y、w、h（图集像素），以及帧内的锚点。 */
  f: Float32Array;
  sw: number;
  sh: number;
}

export interface TowerMarks {
  archers?: number[][];
  front?: number[];
  roof?: number[];
  flame?: number[];
  archerH?: number;
  gun?: number[];
  crystal?: number[];
  door?: number[];
  glow?: number[];
  /** 专属塔各自的部件：机巢的门、猎隼的栖架、聚光镜、急冷塔的喷口、轨道标记塔。 */
  hive?: number[];
  perch?: number[];
  mirror?: number[];
  nozzle?: number[];
  orrery?: number[];
  height: number;
}

interface RawAnim {
  sheet: string;
  ppm: number;
  dur: number;
  frames: number[][];
}

const raw = atlasData as unknown as {
  sheets: Record<string, { w: number; h: number }>;
  anims: Record<string, RawAnim>;
  towers: Record<string, TowerMarks>;
  heights?: Record<string, number>;
  /** 以它被画出的高度计算，一个行走周期让角色前进多少米。 */
  strides?: Record<string, number>;
  /** 界面上有现成特写的精灵集（assets/ui/portraits）。 */
  portraits?: string[];
};

/** 精灵着色器能同时绑定多少张贴图（见 batch.ts）。 */
export const SLOTS = 14;
/** 每一关都要用到的图集；其余是这一关自己的阵容，随它来去。 */
const COMMON = ['fx', 'towers', 'mech', 'wickguard', 'lamplighter', 'archer'];

export type Tier = 'full' | 'half';

/** 0 号槽是一张内置的小图：左边是纯白方块，右边是柔和的圆点。 */
function builtin(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 32, 32);
  const grad = g.createRadialGradient(48, 16, 0, 48, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(32, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

export class Atlas {
  /** 长度始终是 SLOTS：精灵批次直接持有这个数组，所以在这里换进来的图集下一帧就上屏。 */
  readonly textures: THREE.Texture[] = [];
  readonly anims = new Map<string, Anim>();
  readonly towers = raw.towers;
  /** 白方块与柔圆点，各作为只有一帧的动画。 */
  readonly white: Anim;
  readonly dot: Anim;
  private readonly slotOf = new Map<string, number>();
  private readonly faces = new Set(raw.portraits ?? []);
  private readonly bySheet = new Map<string, Anim[]>();
  private readonly blank: THREE.Texture;
  private readonly firstCast: number;
  private tier: Tier = 'full';
  private castJob = 0;

  constructor() {
    this.blank = builtin();
    for (let i = 0; i < SLOTS; i++) this.textures.push(this.blank);
    this.white = { tex: 0, ppm: 128, dur: 1, n: 1, f: new Float32Array([4, 4, 24, 24, 12, 12]), sw: 64, sh: 32 };
    this.dot = { tex: 0, ppm: 128, dur: 1, n: 1, f: new Float32Array([33, 1, 30, 30, 15, 15]), sw: 64, sh: 32 };
    for (const [key, a] of Object.entries(raw.anims)) {
      const sheet = raw.sheets[a.sheet];
      if (!sheet) continue;
      const f = new Float32Array(a.frames.length * 6);
      a.frames.forEach((fr, i) => f.set(fr, i * 6));
      const an: Anim = { tex: -1, ppm: a.ppm, dur: a.dur, n: a.frames.length, f, sw: sheet.w, sh: sheet.h };
      this.anims.set(key, an);
      let list = this.bySheet.get(a.sheet);
      if (!list) this.bySheet.set(a.sheet, (list = []));
      list.push(an);
    }
    this.firstCast = 1 + COMMON.filter((n) => raw.sheets[n]).length;
  }

  private async fetchSheet(name: string): Promise<THREE.Texture> {
    const base = import.meta.env.BASE_URL + 'assets/atlas/';
    const t = await new THREE.TextureLoader().loadAsync(base + name + (this.tier === 'half' ? '@half' : '') + '.webp');
    t.premultiplyAlpha = true;
    t.colorSpace = THREE.NoColorSpace;
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  private seat(name: string, slot: number, tex: THREE.Texture): void {
    this.textures[slot] = tex;
    this.slotOf.set(name, slot);
    for (const an of this.bySheet.get(name) ?? []) an.tex = slot;
  }

  /** 每一关共用的图集。 */
  async load(tier: Tier, onProgress: (done: number, total: number) => void): Promise<void> {
    this.tier = tier;
    const names = COMMON.filter((n) => raw.sheets[n]);
    let done = 0;
    await Promise.all(
      names.map(async (n, i) => {
        const t = await this.fetchSheet(n);
        this.seat(n, 1 + i, t);
        onProgress(++done, names.length);
      }),
    );
  }

  /** 这套精灵是否已经画好并打包过（与此刻是否已加载无关）。 */
  exists(sheet: string): boolean {
    return !!raw.sheets[sheet];
  }

  /**
   * 把即将开打这一关的阵容换进来，把上一关的送走；两关都用到的图集原地不动。
   * 所有图都准备好可以显示时兑现。
   */
  async useCast(sheets: string[]): Promise<void> {
    const job = ++this.castJob;
    const want = [...new Set(sheets)].filter((n) => raw.sheets[n] && !COMMON.includes(n)).slice(0, SLOTS - this.firstCast);
    const loaded = await Promise.all(want.map(async (n) => (this.slotOf.has(n) ? null : await this.fetchSheet(n))));
    if (job !== this.castJob) {
      for (const t of loaded) t?.dispose();
      return;
    }
    // 把不再需要的图腾出位置
    const free: number[] = [];
    for (let s = this.firstCast; s < SLOTS; s++) free.push(s);
    for (const [name, slot] of [...this.slotOf]) {
      if (slot < this.firstCast) continue;
      if (want.includes(name)) free.splice(free.indexOf(slot), 1);
      else {
        this.textures[slot].dispose();
        this.textures[slot] = this.blank;
        this.slotOf.delete(name);
        for (const an of this.bySheet.get(name) ?? []) an.tex = -1;
      }
    }
    want.forEach((n, i) => {
      const t = loaded[i];
      if (t) this.seat(n, free.shift()!, t);
    });
  }

  get(name: string): Anim {
    const a = this.anims.get(name);
    if (!a || a.tex < 0) throw new Error('missing drawing: ' + name);
    return a;
  }

  /** 这张图存在且它的图集已加载时为真。 */
  has(name: string): boolean {
    const a = this.anims.get(name);
    return !!a && a.tex >= 0;
  }

  /** 角色图集是按多少米高画的。 */
  heightOf(sprite: string): number {
    return raw.heights?.[sprite] ?? 1.3;
  }

  /** 以它被画出的高度计算，一个行走周期让角色前进多少米；没量过就是 0。 */
  strideOf(sprite: string): number {
    return raw.strides?.[sprite] ?? 0;
  }

  /** 这套精灵是否有现成的界面特写。 */
  hasFace(sprite: string): boolean {
    return this.faces.has(sprite);
  }
}
