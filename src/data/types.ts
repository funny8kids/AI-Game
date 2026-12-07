export type CoreTower = 'archer' | 'bombard' | 'storm' | 'guard';
/** 除第一关外，每一关都有自己专属的一座塔，在那一关里每局只能造一座。 */
export type UniqueTower = 'beehive' | 'heron' | 'hearth' | 'harpoon' | 'mirror' | 'quench' | 'orrery';
export type TowerKind = CoreTower | UniqueTower;
export type EnemyKind =
  | 'snuffer' | 'wickrat' | 'ironlid' | 'gloombat' | 'boss'
  | 'strawjack' | 'thistlekin' | 'gourdbrute' | 'rookwing' | 'barleymow'
  | 'dampling' | 'droplet' | 'hexer' | 'bogtoad' | 'glimmermoth' | 'muckmaw'
  | 'frostling' | 'rimestoat' | 'icehelm' | 'hailwing' | 'yeti'
  | 'bilgegob' | 'scuttler' | 'shellback' | 'gullsnatch' | 'dowse'
  | 'dustcap' | 'scarabling' | 'urnback' | 'kitehawk' | 'colossus'
  | 'sootling' | 'slagskink' | 'slagback' | 'smokewing' | 'furnaceking'
  | 'shadeling' | 'duskhound' | 'nightplate' | 'umbrawing' | 'greatgloom';
export type SoldierKind = 'wickguard' | 'lamplighter';
export type DamageKind = 'physical' | 'magic' | 'true';
export type SpellKind = 'ember' | 'watch';
export type LevelId = 'rustthroat' | 'searspike' | 'venomfen' | 'frostcrag' | 'rustport' | 'sandkeep' | 'forgeash' | 'stargaze';
/** 每一关都有自己专属的机制，用第三个按钮（E）发动。 */
export type PowerKind = 'watchfires' | 'bale' | 'fork' | 'icewall' | 'ferry' | 'sun' | 'vents' | 'lens';
export type Variant = 'wide' | 'tall';
export type Difficulty = 'story' | 'normal' | 'veteran';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  blurb: string;
  /** 它使用哪一套精灵图，以及画出来多大（高度以米计）。 */
  sprite: string;
  /** 它自己的画还没进游戏时，先用哪一套精灵图顶替。 */
  fallback?: string;
  height: number;
  hp: number;
  speed: number;
  armor: number;
  mres: number;
  bounty: number;
  lives: number;
  radius: number;
  flying?: boolean;
  boss?: boolean;
  melee: { dmg: [number, number]; cd: number };
  splitInto?: { kind: EnemyKind; count: number };
  heal?: { amount: number; radius: number; cd: number };
  /** 跳跃前进：先停顿蓄力，再一跃而起。 */
  hop?: boolean;
  /** 0..1：它能甩开多少减速。 */
  slowRes?: number;
  /** 每秒没有受伤时回复的体力比例。 */
  regen?: number;
  /** 体力低于这个比例时它会暴怒加速。 */
  enrage?: { at: number; speed: number };
  /** 一边走一边召唤帮手。 */
  summon?: { kind: EnemyKind; count: number; cd: number };
  /** 体温很高：被冷水浇过，甲胄裂得更深一倍。 */
  hot?: boolean;
  /** 它倒下时发出的声音。 */
  voice?: 'scrap' | 'squeak' | 'splash' | 'wing';
  /** 「新敌人」卡片上显示的简短标签。 */
  traits: string[];
}

export interface TowerLevel {
  cost: number;
  range: number;
  cd: number;
  dmg: [number, number];
  splash?: number;
  chains?: number;
  chainRange?: number;
  slow?: number;
  slowTime?: number;
  soldiers?: number;
  soldierHp?: number;
  soldierArmor?: number;
  respawn?: number;
  /** 虫群蜇咬、浸湿或标记持续多少秒。 */
  dur?: number;
  /** 敌人被加热或浸湿时，护甲被削掉的比例。 */
  melt?: number;
  /** 被标记的敌人从所有来源多受伤害的比例（0.25 = 多四分之一）。 */
  mark?: number;
  /** 同时被标记的敌人数量。 */
  targets?: number;
  /** 被鱼叉钉住的飞行敌人被按在路面上的秒数。 */
  ground?: number;
  /** 光束照住同一个敌人越久，强度最多涨到最初的几倍。 */
  ramp?: number;
  /** 这一发直接穿透的护甲比例。 */
  pierce?: number;
  /** 升级按钮上用一行说明这一级多了什么。 */
  note: string;
}

export interface TowerDef {
  kind: TowerKind;
  name: string;
  blurb: string;
  damage: DamageKind;
  hitsAir: boolean;
  levels: TowerLevel[];
  /** 这座塔专属的那一关（在那里每局只能造一座）；通用塔没有。 */
  home?: LevelId;
  /** 当常见的「伤害 · 射程」说不清楚时，卡片副标题上写的字。 */
  kindWord?: string;
}

export interface SpellDef {
  kind: SpellKind;
  name: string;
  blurb: string;
  cooldown: number;
}

export interface WaveGroup {
  kind: EnemyKind;
  count: number;
  gap: number;
  at: number;
  path: number;
  hpMul?: number;
}

export interface WaveDef {
  groups: WaveGroup[];
  /** 这一波最后一个敌人出生后，到下一波自动到来之间的秒数。 */
  next: number;
}

export interface Light {
  /** 地图像素，以及离地高度（米）。 */
  x: number;
  y: number;
  h: number;
  r: number;
  color: [number, number, number];
  power: number;
}

export interface LayoutData {
  size: [number, number];
  ppu: number;
  k: number;
  roadHalf: number;
  paths: number[][][];
  pads: number[][];
  entrances: number[][];
  exit: number[];
  lantern: number[];
  /** 灯里那团画出来的火苗的高度（地图像素）。 */
  flameH: number;
  /** 敌人走到离路终点多少米时抵达营门，扑向信标。 */
  gate: number;
  lights: Light[];
  occluders: number[][][];
  fires: number[][];
  /** 这一关专属机制在画面上的位置（地图像素）。 */
  extras: {
    braziers?: number[][];
    fork?: number[];
    wall?: number[];
    raft?: { y: number; stops: number[] };
    vents?: number[][];
    lens?: number[];
  };
}

export interface PowerDef {
  kind: PowerKind;
  name: string;
  blurb: string;
  /** 提示行上用几个字说明该做什么。 */
  how: string;
  cooldown: number;
  /** 为真时，需要玩家在场上选一个落点。 */
  aim: boolean;
  icon: string;
}

export interface LevelTheme {
  /** 远离火光时角色的配色模型（乘在画出来的颜色上）。 */
  ambient: [number, number, number];
  /** 火光落在角色和画面上的颜色。 */
  warm: [number, number, number];
  /** 画面上动态火光的强度（夜战关多，白天关少）。 */
  lightGain: number;
  /** 主光在屏幕上的方向，用来投影。 */
  shadowDir: [number, number];
  shadowLen: number;
  shadowColor: [number, number, number];
  shadowAlpha: number;
  /** 整帧的最终调色。 */
  grade: { lift: [number, number, number]; gain: [number, number, number]; sat: number };
  /**
   * 画面本身，在任何东西画上去之前：这样角色就像赛璐珞站在绘制背景前面那样分得开。
   * `wb` 乘在每一种颜色上；`lo` 与 `hi` 再叠上去，分别往最暗处和最亮处乘
   * （用来把阴影、天空与浅色石头上的一层黄去掉，中间调原样保留）；`sat` 是它的饱和度。
   */
  bg: { wb: [number, number, number]; lo: [number, number, number]; hi: [number, number, number]; sat: number };
  /**
   * 角色压在画面上：`own` 是它离火光的距离——自己的颜色还剩多少不被环境色吃掉，
   * `ink` 是描在它边缘那条线有多黑（0 不描，1 就是墨色本身）。
   */
  cel: { own: number; ink: number };
  backdrop: [number, number, number];
  /** 空中飘动的碎屑：火星、落叶、萤火或雪。 */
  weather: 'embers' | 'leaves' | 'fireflies' | 'snow' | 'petals' | 'sand' | 'stars';
  music: string;
}

export interface LevelDef {
  id: LevelId;
  index: number;
  name: string;
  tagline: string;
  startGold: number;
  /** 这一关所有敌人的体力都要乘上这个系数。 */
  hp: number;
  /** 最后一波的敌人分到多少赏金（按其赏金的比例，在最后三分之一的波次里平均递减）。 */
  latePay?: number;
  /** 两种版式里其中一种再乘这个系数，让两边难度大致相同。 */
  layoutHp?: Partial<Record<Variant, number>>;
  /** 最后一波的敌人还要再硬这么多（0.5 = 再硬一半），从第一波起均匀递增。 */
  ramp?: number;
  waves: WaveDef[];
  theme: LevelTheme;
  power: PowerKind;
}
