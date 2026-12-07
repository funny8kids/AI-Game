/**
 * 一条路存了两份：地面米（模拟用它来量），以及隐含的地图像素（x * ppu, y * ppu * k）。
 * 沿路的距离始终以地面米计。
 */
export interface PathSample {
  x: number;
  y: number;
  /** 地面上的单位切向量。 */
  tx: number;
  ty: number;
}

export class Path {
  readonly xs: Float32Array;
  readonly ys: Float32Array;
  readonly cum: Float32Array;
  readonly length: number;
  private readonly n: number;

  constructor(px: number[][], readonly ppu: number, readonly k: number) {
    const n = px.length;
    this.n = n;
    this.xs = new Float32Array(n);
    this.ys = new Float32Array(n);
    this.cum = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.xs[i] = px[i][0] / ppu;
      this.ys[i] = px[i][1] / (ppu * k);
      if (i > 0) this.cum[i] = this.cum[i - 1] + Math.hypot(this.xs[i] - this.xs[i - 1], this.ys[i] - this.ys[i - 1]);
    }
    this.length = this.cum[n - 1];
  }

  private seg(d: number): number {
    // 二分查找距离 d 所在的那一段
    let lo = 0;
    let hi = this.n - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.cum[mid] <= d) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  /** 距离 d 处的中心线位置。 */
  at(d: number, out: PathSample): PathSample {
    const dd = d < 0 ? 0 : d > this.length ? this.length : d;
    const i = this.seg(dd);
    const l = this.cum[i + 1] - this.cum[i] || 1e-6;
    const t = (dd - this.cum[i]) / l;
    const ax = this.xs[i];
    const ay = this.ys[i];
    const bx = this.xs[i + 1];
    const by = this.ys[i + 1];
    out.x = ax + (bx - ax) * t;
    out.y = ay + (by - ay) * t;
    // 切向量在短窗口内平滑，精灵才不会在折线的棱角上突然转向
    const j0 = Math.max(0, i - 1);
    const j1 = Math.min(this.n - 1, i + 2);
    let tx = this.xs[j1] - this.xs[j0];
    let ty = this.ys[j1] - this.ys[j0];
    const m = Math.hypot(tx, ty) || 1;
    tx /= m;
    ty /= m;
    out.tx = tx;
    out.ty = ty;
    // 两端之外继续直行，于是东西可以从路外走进来，也能从闸门走出去
    if (d < 0) {
      out.x += tx * d;
      out.y += ty * d;
    } else if (d > this.length) {
      out.x += tx * (d - this.length);
      out.y += ty * (d - this.length);
    }
    return out;
  }

  /**
   * 距离 d 处的位置，再按屏幕像素横向推开 `lanePx`（路无论怎么画，屏幕上宽度都一样，
   * 所以车道也得在屏幕空间里排布）。
   */
  sample(d: number, lanePx: number, out: PathSample): PathSample {
    this.at(d, out);
    if (lanePx !== 0) {
      const sx = out.tx;
      const sy = out.ty * this.k;
      const m = Math.hypot(sx, sy) || 1;
      const nx = -sy / m;
      const ny = sx / m;
      out.x += (nx * lanePx) / this.ppu;
      out.y += (ny * lanePx) / (this.ppu * this.k);
    }
    return out;
  }

  /** 中心线上离 (x, y) 最近的点：沿路的距离，以及它离得有多远。 */
  nearest(x: number, y: number): { d: number; dist: number } {
    let best = Infinity;
    let bd = 0;
    for (let i = 0; i < this.n - 1; i++) {
      const ax = this.xs[i];
      const ay = this.ys[i];
      const vx = this.xs[i + 1] - ax;
      const vy = this.ys[i + 1] - ay;
      const l2 = vx * vx + vy * vy || 1e-9;
      let t = ((x - ax) * vx + (y - ay) * vy) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + vx * t;
      const py = ay + vy * t;
      const dd = (x - px) * (x - px) + (y - py) * (y - py);
      if (dd < best) {
        best = dd;
        bd = this.cum[i] + Math.sqrt(l2) * t;
      }
    }
    return { d: bd, dist: Math.sqrt(best) };
  }
}
