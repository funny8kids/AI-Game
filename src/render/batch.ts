import * as THREE from 'three';
import { SLOTS, type Anim } from './atlas';

const FLOATS = 12; // 每个顶点的十二个分量：x y u v  r g b a  flash add tex lift

const VERT = /* glsl */ `precision highp float;
in vec2 position;
in vec2 uv;
in vec4 tint;
in vec4 fx;
uniform vec2 uCam;
uniform vec2 uScale;
out vec2 vUv;
out vec4 vTint;
out vec4 vFx;
void main() {
  vUv = uv;
  vTint = tint;
  vFx = fx;
  gl_Position = vec4((position - uCam) * uScale, 0.0, 1.0);
}`;

function sampler(n: number): string {
  let s = 'vec4 pick(float t, vec2 uv) {\n';
  for (let i = 0; i < n; i++) s += `  ${i ? 'else ' : ''}if (t < ${i}.5) return texture(uTex[${i}], uv);\n`;
  return s + '  return vec4(0.0);\n}\n';
}

const FRAG = (n: number) => /* glsl */ `precision highp float;
uniform sampler2D uTex[${n}];
uniform vec4 uRim;
uniform vec3 uRimCol;
uniform vec4 uInk;
uniform float uInkW;
in vec2 vUv;
in vec4 vTint;
in vec4 vFx;
out vec4 o;
${sampler(n)}
void main() {
  // 横向与纵向各一个屏幕像素，用的是画本身的坐标（在这里取，每个像素都要跑一遍）
  vec2 ddx = dFdx(vUv);
  vec2 ddy = dFdy(vUv);
  vec4 t = pick(vFx.z, vUv);
  vec3 c = t.rgb;
  // vFx.w：小数部分是提亮值；整数部分存标记，1 = 边缘光，2 = 墨线
  float flags = floor(vFx.w);
  float lift = fract(vFx.w);
  if (lift > 0.0) {
    // 提亮：把暗处的画提亮并保住它原来的颜色，这样角色在夜色背景前依然认得出来
    float ta = max(t.a, 0.001);
    vec3 u = c / ta;
    u = mix(u, sqrt(u), lift);
    float l = dot(u, vec3(0.3, 0.59, 0.11));
    c = mix(vec3(l), u, 1.0 + 0.3 * lift) * ta;
  }
  vec3 rgb = c * vTint.rgb;
  if (mod(flags, 2.0) >= 1.0) {
    // 边缘光：沿着迎光的那一侧画上一道细细的月光（或日光），
    // 就像在角色画上打过一版单色的底片
    vec2 off = (ddx * uRim.x + ddy * uRim.y) * uRim.z;
    float open = 1.0 - pick(vFx.z, vUv + off).a;
    rgb += uRimCol * (t.a * open * uRim.w);
  }
  if (flags >= 2.0 && uInk.w > 0.0) {
    // 墨线：画本身的轮廓缩到实际尺寸后会细得看不见，于是角色的边缘再描一道墨线，
    // 无论缩到哪一级，屏幕上的宽度都一样。角色就是这样从画好的背景前跳出来的。
    vec2 ox = ddx * uInkW;
    vec2 oy = ddy * uInkW;
    float inner = min(min(pick(vFx.z, vUv + ox).a, pick(vFx.z, vUv - ox).a), min(pick(vFx.z, vUv + oy).a, pick(vFx.z, vUv - oy).a));
    float edge = clamp(t.a - inner, 0.0, 1.0);
    rgb = mix(rgb, uInk.rgb * t.a, edge * uInk.w);
  }
  // 受击闪白：一格过曝的暖色画面，像是拍摄的时候灯靠得太近
  rgb = mix(rgb, vec3(1.0, 0.93, 0.78) * t.a, vFx.x);
  float a = t.a * vTint.a;
  o = vec4(rgb * vTint.a, a * (1.0 - vFx.y));
}`;

/** 只要剪影，用来生成投影的遮罩。 */
const FRAG_SHADOW = (n: number) => /* glsl */ `precision highp float;
uniform sampler2D uTex[${n}];
in vec2 vUv;
in vec4 vTint;
in vec4 vFx;
out vec4 o;
${sampler(n)}
void main() {
  float a = pick(vFx.z, vUv).a * vTint.a;
  o = vec4(a, a, a, a);
}`;

/**
 * 屏幕上的每一张图都要从这里走一遍：先带着排序键入队，再从远到近排好，
 * 最后一次调用画完。所有图集同时绑定，所以排序不会把批次拆散。
 */
export class SpriteBatch {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.RawShaderMaterial;
  private readonly stage: Float32Array;
  private readonly keys: Float32Array;
  private readonly order: Uint32Array;
  private readonly gpu: Float32Array;
  private readonly buffer: THREE.InterleavedBuffer;
  private readonly geo: THREE.BufferGeometry;
  count = 0;
  /** 每米多少地图像素。 */
  ppu = 128;

  constructor(textures: THREE.Texture[], readonly capacity = 3072, shadow = false) {
    // 图集一直把这个数组保持在 SLOTS 个槽位上，关卡变化时就往里换图集
    const n = SLOTS;
    this.stage = new Float32Array(capacity * 4 * FLOATS);
    this.gpu = new Float32Array(capacity * 4 * FLOATS);
    this.keys = new Float32Array(capacity);
    this.order = new Uint32Array(capacity);
    this.buffer = new THREE.InterleavedBuffer(this.gpu, FLOATS);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(this.buffer, 2, 0));
    geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(this.buffer, 2, 2));
    geo.setAttribute('tint', new THREE.InterleavedBufferAttribute(this.buffer, 4, 4));
    geo.setAttribute('fx', new THREE.InterleavedBufferAttribute(this.buffer, 4, 8));
    const idx = new Uint32Array(capacity * 6);
    for (let i = 0; i < capacity; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    this.geo = geo;
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERT,
      fragmentShader: shadow ? FRAG_SHADOW(n) : FRAG(n),
      uniforms: {
        uTex: { value: textures }, uCam: { value: new THREE.Vector2() }, uScale: { value: new THREE.Vector2(1, 1) },
        uRim: { value: new THREE.Vector4(0.7, 0.7, 2, 0) }, uRimCol: { value: new THREE.Vector3(1, 1, 1) },
        uInk: { value: new THREE.Vector4(0.1, 0.06, 0.12, 0) }, uInkW: { value: 1.5 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: shadow ? THREE.MaxEquation : THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: shadow ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: shadow ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
  }

  begin(): void {
    this.count = 0;
  }

  /** 给 `lift >= 1` 的角色用的边缘光：光在屏幕上的方向（y 向上）、线宽（缓冲像素）、强度、颜色。 */
  setRim(dx: number, dy: number, width: number, strength: number, r: number, g: number, b: number): void {
    const m = Math.hypot(dx, dy) || 1;
    (this.material.uniforms.uRim.value as THREE.Vector4).set(dx / m, dy / m, width, strength);
    (this.material.uniforms.uRimCol.value as THREE.Vector3).set(r, g, b);
  }

  /** 给带墨线标记（`lift` + 2）的角色用的墨线：颜色、强度（0..1）、线宽（缓冲像素）。 */
  setInk(r: number, g: number, b: number, strength: number, width: number): void {
    (this.material.uniforms.uInk.value as THREE.Vector4).set(r, g, b, strength);
    this.material.uniforms.uInkW.value = width;
  }

  /** 原始四边形：四个角（左上、右上、左下、右下），单位是地图像素。 */
  quad(
    tex: number, key: number,
    x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number,
    u0: number, v0: number, u1: number, v1: number,
    r: number, g: number, b: number, a: number, flash = 0, add = 0, lift = 0,
  ): void {
    if (this.count >= this.capacity) return;
    const s = this.stage;
    let o = this.count * 4 * FLOATS;
    this.keys[this.count] = key;
    this.count++;
    for (let i = 0; i < 4; i++) {
      s[o] = i === 0 ? x0 : i === 1 ? x1 : i === 2 ? x2 : x3;
      s[o + 1] = i === 0 ? y0 : i === 1 ? y1 : i === 2 ? y2 : y3;
      s[o + 2] = i & 1 ? u1 : u0;
      s[o + 3] = i & 2 ? v1 : v0;
      s[o + 4] = r;
      s[o + 5] = g;
      s[o + 6] = b;
      s[o + 7] = a;
      s[o + 8] = flash;
      s[o + 9] = add;
      s[o + 10] = tex;
      s[o + 11] = lift;
      o += FLOATS;
    }
  }

  /**
   * 一张直立的图，锚点落在地图像素 (x, y) 上。
   * `scale` 乘在它的原始尺寸上；`flip` 把它镜像；`top`/`bottom` 裁掉上下（按它高度的比例）。
   */
  put(
    an: Anim, frame: number, x: number, y: number, key: number, scale = 1, flip = false,
    r = 1, g = 1, b = 1, a = 1, flash = 0, add = 0, top = 0, bottom = 1, sy = 1, lift = 0, lean = 0,
  ): void {
    const f = an.f;
    const o = (frame % an.n) * 6;
    const k = (this.ppu / an.ppm) * scale;
    const fw = f[o + 2];
    const fh = f[o + 3];
    const ox = f[o + 4];
    const oy = f[o + 5];
    let l = -ox * k;
    let rr = (fw - ox) * k;
    if (flip) {
      l = (ox - fw) * k;
      rr = ox * k;
    }
    const t = (fh * top - oy) * k * sy;
    const bt = (fh * bottom - oy) * k * sy;
    let u0 = f[o] / an.sw;
    let u1 = (f[o] + fw) / an.sw;
    if (flip) {
      const tmp = u0;
      u0 = u1;
      u1 = tmp;
    }
    const v0 = (f[o + 1] + fh * top) / an.sh;
    const v1 = (f[o + 1] + fh * bottom) / an.sh;
    // `lean` 把顶边往旁边推（地图像素）：角色在原地摇摆
    this.quad(an.tex, key, x + l + lean, y + t, x + rr + lean, y + t, x + l, y + bt, x + rr, y + bt, u0, v0, u1, v1, r, g, b, a, flash, add, lift);
  }

  /** 绕锚点转过角度的一张图（箭矢、炮口的闪光、翻滚的弹壳）。 */
  putRot(an: Anim, frame: number, x: number, y: number, key: number, scale: number, rot: number, r = 1, g = 1, b = 1, a = 1, add = 0, flipY = false): void {
    const f = an.f;
    const o = (frame % an.n) * 6;
    const k = (this.ppu / an.ppm) * scale;
    const fw = f[o + 2];
    const fh = f[o + 3];
    const l = -f[o + 4] * k;
    const rr = (fw - f[o + 4]) * k;
    let t = -f[o + 5] * k;
    let bt = (fh - f[o + 5]) * k;
    if (flipY) {
      t = -t;
      bt = -bt;
    }
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const u0 = f[o] / an.sw;
    const u1 = (f[o] + fw) / an.sw;
    const v0 = f[o + 1] / an.sh;
    const v1 = (f[o + 1] + fh) / an.sh;
    this.quad(
      an.tex, key,
      x + l * c - t * s, y + l * s + t * c, x + rr * c - t * s, y + rr * s + t * c,
      x + l * c - bt * s, y + l * s + bt * c, x + rr * c - bt * s, y + rr * s + bt * c,
      u0, v0, u1, v1, r, g, b, a, 0, add,
    );
  }

  /**
   * 直立的图投在地面上的影子：同一帧，脚还站在原地，头被推过 (dx, dy) 地图像素。
   */
  putShadow(an: Anim, frame: number, x: number, y: number, scale: number, flip: boolean, dx: number, dy: number, a: number, squash = 1): void {
    const f = an.f;
    const o = (frame % an.n) * 6;
    const k = (this.ppu / an.ppm) * scale;
    const fw = f[o + 2];
    const fh = f[o + 3];
    const ox = f[o + 4];
    const oy = f[o + 5];
    let l = -ox * k;
    let rr = (fw - ox) * k;
    if (flip) {
      l = (ox - fw) * k;
      rr = ox * k;
    }
    // 帧的上边与下边离脚有多高，按站立高度的比例算
    const hpx = oy * k;
    const ft = hpx > 1 ? 1 : 0;
    const fb = hpx > 1 ? -((fh - oy) * k) / hpx : 0;
    let u0 = f[o] / an.sw;
    let u1 = (f[o] + fw) / an.sw;
    if (flip) {
      const tmp = u0;
      u0 = u1;
      u1 = tmp;
    }
    const v0 = f[o + 1] / an.sh;
    const v1 = (f[o + 1] + fh) / an.sh;
    const tx = dx * hpx * ft * squash;
    const ty = dy * hpx * ft * squash;
    const bx = dx * hpx * fb * squash;
    const by = dy * hpx * fb * squash;
    this.quad(an.tex, 0, x + l + tx, y + ty, x + rr + tx, y + ty, x + l + bx, y + by, x + rr + bx, y + by, u0, v0, u1, v1, 1, 1, 1, a);
  }

  /** 内置贴图里的一块纯色矩形或柔圆点。 */
  rect(an: Anim, x: number, y: number, w: number, h: number, key: number, r: number, g: number, b: number, a: number, add = 0, rot = 0): void {
    const f = an.f;
    const u0 = f[0] / an.sw;
    const u1 = (f[0] + f[2]) / an.sw;
    const v0 = f[1] / an.sh;
    const v1 = (f[1] + f[3]) / an.sh;
    if (rot === 0) {
      this.quad(an.tex, key, x, y, x + w, y, x, y + h, x + w, y + h, u0, v0, u1, v1, r, g, b, a, 0, add);
    } else {
      // (x, y) 是左边的中点；w 沿着这个角度，h 是厚度
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const hx = (-s * h) / 2;
      const hy = (c * h) / 2;
      this.quad(an.tex, key, x - hx, y - hy, x + c * w - hx, y + s * w - hy, x + hx, y + hy, x + c * w + hx, y + s * w + hy, u0, v0, u1, v1, r, g, b, a, 0, add);
    }
  }

  /** 从远到近排好序，再把四边形交给 GPU。 */
  end(camX: number, camY: number, sx: number, sy: number): void {
    const n = this.count;
    const ord = this.order;
    for (let i = 0; i < n; i++) ord[i] = i;
    const keys = this.keys;
    // 插入排序：帧与帧之间顺序几乎不变
    const sub = ord.subarray(0, n);
    sub.sort((a, b) => keys[a] - keys[b] || a - b);
    const span = 4 * FLOATS;
    for (let i = 0; i < n; i++) {
      const src = sub[i] * span;
      this.gpu.set(this.stage.subarray(src, src + span), i * span);
    }
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, n * span);
    this.buffer.needsUpdate = true;
    this.geo.setDrawRange(0, n * 6);
    (this.material.uniforms.uCam.value as THREE.Vector2).set(camX, camY);
    (this.material.uniforms.uScale.value as THREE.Vector2).set(sx, sy);
  }
}
