import type { EnemyDef, EnemyKind, LevelId, PowerDef, PowerKind, SoldierKind, SpellDef, SpellKind, TowerDef, TowerKind } from './types';

export const START_LIVES = 20;
export const SELL_REFUND = 0.6;
export const TOWER_ORDER: TowerKind[] = ['archer', 'guard', 'storm', 'bombard'];

export const TOWERS: Record<TowerKind, TowerDef> = {
  archer: {
    kind: 'archer',
    name: '脉冲哨塔',
    blurb: '脉冲炮手又快又远，弹丸带着电光，连天上的目标也够得着。',
    damage: 'physical',
    hitsAir: true,
    levels: [
      { cost: 70, range: 5.4, cd: 0.8, dmg: [4, 7], note: '两名炮手，快速单发' },
      { cost: 110, range: 5.9, cd: 0.62, dmg: [8, 13], note: '加装顶棚：射速更快，威力更大' },
      { cost: 170, range: 6.5, cd: 0.46, dmg: [14, 22], note: '重型炮座：全场最远射程' },
    ],
  },
  guard: {
    kind: 'guard',
    name: '机兵营',
    blurb: '机兵列队出营，在路上设卡，把敌人拦在原地。哨位可以设在射程内的任何位置。',
    damage: 'physical',
    hitsAir: false,
    levels: [
      { cost: 70, range: 4.6, cd: 1.0, dmg: [2, 4], soldiers: 3, soldierHp: 50, soldierArmor: 0, respawn: 10, note: '三台机兵封住道路' },
      { cost: 110, range: 4.9, cd: 1.0, dmg: [4, 8], soldiers: 3, soldierHp: 95, soldierArmor: 0.25, respawn: 9, note: '加固营房：机兵更结实，带装甲' },
      { cost: 170, range: 5.2, cd: 0.9, dmg: [8, 14], soldiers: 3, soldierHp: 160, soldierArmor: 0.45, respawn: 8, note: '闸门堡垒：老兵机兵，出手很重' },
    ],
  },
  storm: {
    kind: 'storm',
    name: '电涌塔',
    blurb: '冷色晶体放出连锁电弧，在敌人之间跳跃，穿透护甲并使其减速。',
    damage: 'magic',
    hitsAir: true,
    levels: [
      { cost: 100, range: 4.8, cd: 1.6, dmg: [12, 20], chains: 2, chainRange: 2.4, slow: 0.25, slowTime: 1.2, note: '电弧再跳 2 个敌人' },
      { cost: 160, range: 5.2, cd: 1.5, dmg: [26, 40], chains: 3, chainRange: 2.6, slow: 0.3, slowTime: 1.4, note: '铜线圈：跳 3 个，伤害更高' },
      { cost: 240, range: 5.6, cd: 1.4, dmg: [48, 72], chains: 4, chainRange: 2.8, slow: 0.35, slowTime: 1.6, note: '巨型晶体：跳 4 个，减速更强' },
    ],
  },
  bombard: {
    kind: 'bombard',
    name: '重炮台',
    blurb: '重炮抛出慢速炮弹，在敌群里炸开。打不到任何空中目标。',
    damage: 'physical',
    hitsAir: false,
    levels: [
      { cost: 125, range: 5.6, cd: 3.0, dmg: [14, 24], splash: 1.7, note: '慢速炮弹，爆炸范围大' },
      { cost: 200, range: 6.0, cd: 2.8, dmg: [30, 50], splash: 1.95, note: '加箍炮管：炮更大，炸得更开' },
      { cost: 300, range: 6.5, cd: 2.6, dmg: [60, 96], splash: 2.25, note: '巨型重炮：整条路都在震' },
    ],
  },

  // ---------------------------------------------------------------- 每一关独有的塔，每局一座
  beehive: {
    kind: 'beehive',
    name: '蜂群机巢',
    home: 'marigold',
    blurb: '一群愤怒的无人机追着一个敌人蜇，把挤在它周围的也一起蜇，然后转向下一个。护甲能挡掉大部分蜇伤。',
    damage: 'physical',
    hitsAir: true,
    levels: [
      { cost: 130, range: 4.8, cd: 2.6, dmg: [3, 4], splash: 1.1, dur: 3, note: '一次一群，蜇一整片' },
      { cost: 170, range: 5.2, cd: 2.4, dmg: [5, 7], splash: 1.25, dur: 3.4, note: '扩容机架：蜂群更大，蜇得更狠' },
      { cost: 250, range: 5.6, cd: 2.2, dmg: [9, 12], splash: 1.4, dur: 3.8, note: '蜂房核心：蜂群缠得更久' },
    ],
  },
  heron: {
    kind: 'heron',
    name: '猎隼台',
    home: 'mosswater',
    blurb: '一架猎隼无人机扑出去，只钉一个敌人，优先修理工。半空中被击中的跳跃者吃满伤害。慢，但每一击都致命。',
    damage: 'physical',
    hitsAir: true,
    levels: [
      { cost: 140, range: 6, cd: 2.6, dmg: [55, 70], note: '一架猎隼，一次致命一击' },
      { cost: 180, range: 6.6, cd: 2.3, dmg: [100, 130], note: '高架平台：打得更狠，飞得更远' },
      { cost: 260, range: 7.2, cd: 2, dmg: [170, 220], note: '塔式机库：猎隼快如闪电' },
    ],
  },
  hearth: {
    kind: 'hearth',
    name: '热熔炉',
    home: 'frostspire',
    kindWord: '软化护甲',
    blurb: '热浪从炉口涌出，软化一切路过敌人的护甲，顺带灼伤。建在冰闸旁边，还能把冰闸化开。',
    damage: 'magic',
    hitsAir: false,
    levels: [
      { cost: 120, range: 4, cd: 0.5, dmg: [4, 6], melt: 0.45, note: '软化周围道路上的护甲' },
      { cost: 170, range: 4.4, cd: 0.5, dmg: [8, 11], melt: 0.6, note: '砖砌炉膛：更热、更广、熔得更深' },
      { cost: 240, range: 4.8, cd: 0.5, dmg: [14, 18], melt: 0.75, note: '锻炉：把装甲整个熔掉' },
    ],
  },
  harpoon: {
    kind: 'harpoon',
    name: '磁轨鱼叉炮',
    home: 'saltwind',
    blurb: '射出一支重型鱼叉，贯穿整列敌人，一路击裂外壳，还能把飞行单位拽到你的机兵面前。装填很慢。',
    damage: 'physical',
    hitsAir: true,
    levels: [
      { cost: 140, range: 6.4, cd: 3.6, dmg: [45, 60], pierce: 0.5, ground: 3, note: '贯穿整列；把飞行单位拽下来' },
      { cost: 190, range: 7, cd: 3.3, dmg: [80, 105], pierce: 0.5, ground: 3.5, note: '加固炮座：鱼叉更重，射程更远' },
      { cost: 270, range: 7.6, cd: 3, dmg: [140, 180], pierce: 0.5, ground: 4, note: '鱼叉巨炮：什么都挡不住' },
    ],
  },
  mirror: {
    kind: 'mirror',
    name: '聚光镜塔',
    home: 'dunehold',
    blurb: '把一束细日光折到一个敌人身上。烧穿任何护甲，而且照得越久越烫。成群的敌人会让它应接不暇。',
    damage: 'true',
    hitsAir: true,
    levels: [
      { cost: 140, range: 5.2, cd: 0.1, dmg: [15, 15], ramp: 3, note: '一束越照越烫的光' },
      { cost: 190, range: 5.7, cd: 0.1, dmg: [28, 28], ramp: 3.2, note: '方尖镜座：光束更猛' },
      { cost: 270, range: 6.2, cd: 0.1, dmg: [48, 48], ramp: 3.5, note: '日冕镜阵：热到能烧裂石头' },
    ],
  },
  quench: {
    kind: 'quench',
    name: '急冷塔',
    home: 'kilnrock',
    blurb: '喷出冷媒，减速敌人并冻裂护甲；熔渣冷脆，裂得更深。打不到空中目标。',
    damage: 'physical',
    hitsAir: false,
    levels: [
      { cost: 120, range: 5, cd: 1.4, dmg: [10, 14], splash: 1.25, slow: 0.3, slowTime: 2, melt: 0.4, dur: 4, note: '喷淋一片：减速并冻裂护甲' },
      { cost: 170, range: 5.4, cd: 1.3, dmg: [18, 26], splash: 1.4, slow: 0.35, slowTime: 2.2, melt: 0.5, dur: 4.5, note: '铁箍储罐：喷得更宽' },
      { cost: 240, range: 5.8, cd: 1.2, dmg: [30, 42], splash: 1.55, slow: 0.4, slowTime: 2.4, melt: 0.6, dur: 5, note: '高压冷媒塔：喷淋持续更久' },
    ],
  },
  orrery: {
    kind: 'orrery',
    name: '轨道标记塔',
    home: 'starfall',
    kindWord: '标记敌人',
    blurb: '扫描轨道，标记离信标最近的敌人。被标记的敌人受到更多伤害，且无法修复。它本身不造成伤害。',
    damage: 'true',
    hitsAir: true,
    levels: [
      { cost: 130, range: 5.6, cd: 1, dmg: [0, 0], targets: 3, mark: 0.4, dur: 6, note: '标记 3 个敌人：受伤 +40%' },
      { cost: 170, range: 6.2, cd: 0.85, dmg: [0, 0], targets: 4, mark: 0.5, dur: 7, note: '阵列平台：标记 4 个，更深' },
      { cost: 230, range: 6.8, cd: 0.7, dmg: [0, 0], targets: 5, mark: 0.6, dur: 8, note: '观星塔：一次标记 5 个' },
    ],
  },
};

/** 某一关独有的塔（如果有）。 */
export function uniqueTower(level: LevelId): TowerKind | null {
  for (const d of Object.values(TOWERS)) if (d.home === level) return d.kind;
  return null;
}

const foe = (d: Omit<EnemyDef, 'sprite' | 'lives' | 'mres' | 'armor'> & Partial<Pick<EnemyDef, 'sprite' | 'lives' | 'mres' | 'armor'>>): EnemyDef => ({
  sprite: d.kind, lives: 1, mres: 0, armor: 0, ...d,
});

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  // ---------------------------------------------------------------- 1. 锈喉隘口：熄光军团的杂兵
  snuffer: foe({
    kind: 'snuffer', name: '灭灯兵', height: 1.3,
    blurb: '熄光军团的杂兵。把干活用的灭灯罩扣在头上当帽子。',
    hp: 34, speed: 1.25, bounty: 5, radius: 0.36,
    melee: { dmg: [3, 5], cd: 1.0 }, traits: ['杂兵，数量多'],
  }),
  wickrat: foe({
    kind: 'wickrat', name: '蚀线鼠', height: 0.85, voice: 'squeak',
    blurb: '专门啃线缆取乐。来得又快，从来不是一只。',
    hp: 15, speed: 2.5, bounty: 3, radius: 0.32,
    melee: { dmg: [1, 3], cd: 0.8 }, traits: ['极快', '成群出现'],
  }),
  ironlid: foe({
    kind: 'ironlid', name: '铁盖重卫', height: 2.3,
    blurb: '洗劫了厨房，出来时浑身是甲。脉冲弹打在锅盖上叮当作响。',
    hp: 190, speed: 0.8, armor: 0.65, bounty: 16, lives: 2, radius: 0.62,
    melee: { dmg: [10, 16], cd: 1.4 }, traits: ['重甲', '怕电', '下手很重'],
  }),
  gloombat: foe({
    kind: 'gloombat', name: '冷凝蝠', height: 1.0, voice: 'wing',
    blurb: '驮着一罐冷凝剂，直奔信标。飞过你的机兵头顶。',
    hp: 26, speed: 1.95, bounty: 6, radius: 0.36, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '无法拦截', '重炮打不到'],
  }),
  boss: foe({
    kind: 'boss', name: '灭灯总管', height: 4.3,
    blurb: '别的信标都是他亲手掐灭的。他一走动，地面都在抖。',
    hp: 2100, speed: 0.55, armor: 0.35, mres: 0.25, bounty: 150, lives: 10, radius: 1.1, boss: true,
    melee: { dmg: [28, 40], cd: 1.6 }, traits: ['体型巨大', '漏过去扣 10 点能量'],
  }),

  // ---------------------------------------------------------------- 2. 枯穗平原：枯萎军团
  strawjack: foe({
    kind: 'strawjack', name: '麦秆机兵', fallback: 'snuffer', height: 1.45,
    blurb: '稻草扎的哨兵，站久了决定自己走。满肚子稻草和坏主意。',
    hp: 38, speed: 1.2, bounty: 5, radius: 0.36,
    melee: { dmg: [3, 5], cd: 1.0 }, traits: ['杂兵，数量多'],
  }),
  thistlekin: foe({
    kind: 'thistlekin', name: '刺球机', fallback: 'wickrat', height: 0.8, voice: 'squeak',
    blurb: '长了腿的刺球。什么都粘，尤其爱粘你的机兵。',
    hp: 14, speed: 2.7, bounty: 3, radius: 0.3,
    melee: { dmg: [2, 4], cd: 0.7 }, traits: ['极快', '成群出现'],
  }),
  gourdbrute: foe({
    kind: 'gourdbrute', name: '罐甲重卫', fallback: 'ironlid', height: 2.25,
    blurb: '在燃料罐里长大，还把罐子穿在身上。罐子裂了就发飙。',
    hp: 210, speed: 0.75, armor: 0.65, bounty: 17, lives: 2, radius: 0.62,
    enrage: { at: 0.45, speed: 1.6 },
    melee: { dmg: [10, 16], cd: 1.4 }, traits: ['罐体护甲', '重伤后冲锋', '怕电'],
  }),
  rookwing: foe({
    kind: 'rookwing', name: '盗水鸦', fallback: 'gloombat', height: 1.0, voice: 'wing',
    blurb: '偷了一只浇水壶，而且很清楚该往哪儿浇。',
    hp: 30, speed: 1.9, bounty: 6, radius: 0.36, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '无法拦截', '重炮打不到'],
  }),
  barleymow: foe({
    kind: 'barleymow', name: '草垛男爵', fallback: 'boss', height: 4.3,
    blurb: '整垛麦草站起来走路。一边走一边往下掉麦秆机兵。',
    hp: 2300, speed: 0.55, armor: 0.2, mres: 0.2, bounty: 160, lives: 10, radius: 1.1, boss: true,
    summon: { kind: 'strawjack', count: 2, cd: 9 },
    melee: { dmg: [28, 40], cd: 1.6 }, traits: ['体型巨大', '边走边掉麦秆机兵', '漏过去扣 10 点能量'],
  }),

  // ---------------------------------------------------------------- 3. 毒沼栈道：沼民
  dampling: foe({
    kind: 'dampling', name: '淤泥团', height: 1.05, voice: 'splash',
    blurb: '一滩赌气的冷凝泥，专门灭火。戳破它，会蹦出两个小泥团。',
    hp: 85, speed: 0.85, armor: 0.3, bounty: 8, radius: 0.46,
    melee: { dmg: [4, 7], cd: 1.2 }, splitInto: { kind: 'droplet', count: 2 }, traits: ['又慢又硬', '一分为二', '不怕脉冲弹'],
  }),
  droplet: foe({
    kind: 'droplet', name: '小泥团', sprite: 'dampling', height: 0.62, voice: 'splash',
    blurb: '半个淤泥团，双倍的火气。',
    hp: 24, speed: 1.55, bounty: 2, radius: 0.28,
    melee: { dmg: [2, 3], cd: 1.0 }, traits: ['小而快'],
  }),
  hexer: foe({
    kind: 'hexer', name: '焊补工', height: 2.15,
    blurb: '对着一截熄灭的焊条念念有词，身边的同伴就都好了。',
    hp: 110, speed: 1.0, mres: 0.6, bounty: 14, lives: 2, radius: 0.46,
    melee: { dmg: [4, 6], cd: 1.5 }, heal: { amount: 16, radius: 3.2, cd: 4 }, traits: ['治疗周围敌人', '抗电'],
  }),
  bogtoad: foe({
    kind: 'bogtoad', name: '跳蟾', fallback: 'wickrat', height: 0.9, voice: 'splash',
    blurb: '蹲着一动不动，然后突然出现在别处。',
    hp: 30, speed: 2.1, bounty: 4, radius: 0.34, hop: true,
    melee: { dmg: [2, 4], cd: 0.9 }, traits: ['跳跃前进', '成簇出现'],
  }),
  glimmermoth: foe({
    kind: 'glimmermoth', name: '磷光蛾', fallback: 'gloombat', height: 1.05, voice: 'wing',
    blurb: '见不得一点火光。带着一片湿叶子来闷熄它。',
    hp: 34, speed: 1.8, mres: 0.5, bounty: 7, radius: 0.36, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '抗电', '重炮打不到'],
  }),
  muckmaw: foe({
    kind: 'muckmaw', name: '淤泥巨颚', fallback: 'boss', height: 4.0, voice: 'splash',
    blurb: '毒沼之王，自己也差不多就是毒沼。剩下的那部分会爬起来继续走。',
    hp: 2500, speed: 0.5, armor: 0.25, mres: 0.3, bounty: 170, lives: 10, radius: 1.15, boss: true,
    regen: 0.012, splitInto: { kind: 'dampling', count: 3 },
    melee: { dmg: [30, 42], cd: 1.7 }, traits: ['体型巨大', '放着不管会回血', '炸出一堆淤泥团'],
  }),

  // ---------------------------------------------------------------- 4. 霜脊雪峰：霜冻军团
  frostling: foe({
    kind: 'frostling', name: '霜冻兵', fallback: 'snuffer', height: 1.3,
    blurb: '从寒潮里凿出来的小鬼。喜欢信标熄着、脚趾冻僵。',
    hp: 40, speed: 1.25, bounty: 5, radius: 0.36, slowRes: 0.5,
    melee: { dmg: [3, 6], cd: 1.0 }, traits: ['杂兵，数量多', '难减速'],
  }),
  rimestoat: foe({
    kind: 'rimestoat', name: '冰霜鼬', fallback: 'wickrat', height: 0.8, voice: 'squeak',
    blurb: '白里透白还是白。先看见尾巴尖，再看见它已经过去了。',
    hp: 18, speed: 2.7, bounty: 3, radius: 0.32, slowRes: 0.5,
    melee: { dmg: [2, 4], cd: 0.8 }, traits: ['极快', '难减速'],
  }),
  icehelm: foe({
    kind: 'icehelm', name: '冰甲重卫', fallback: 'ironlid', height: 2.3,
    blurb: '把掉进去的冰潭穿在身上。鱼也跟着来了。',
    hp: 230, speed: 0.8, armor: 0.7, bounty: 18, lives: 2, radius: 0.62, slowRes: 1,
    melee: { dmg: [11, 17], cd: 1.4 }, traits: ['冰甲', '无法减速', '怕电'],
  }),
  hailwing: foe({
    kind: 'hailwing', name: '雹翼枭', fallback: 'gloombat', height: 1.05, voice: 'wing',
    blurb: '一只猫头鹰，一颗雪球，一个非常明确的计划。',
    hp: 36, speed: 1.9, bounty: 7, radius: 0.36, flying: true, slowRes: 0.5,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '无法拦截', '难减速'],
  }),
  yeti: foe({
    kind: 'yeti', name: '霜原巨兽', fallback: 'boss', height: 4.3,
    blurb: '雪山派它下来看看那点光。它顺手带了棵树。',
    hp: 2700, speed: 0.55, armor: 0.3, mres: 0.3, bounty: 180, lives: 10, radius: 1.1, boss: true, slowRes: 1, regen: 0.01,
    melee: { dmg: [30, 44], cd: 1.6 }, traits: ['体型巨大', '无法减速', '放着不管会回血'],
  }),

  // ---------------------------------------------------------------- 5. 锈港船坞：舱底船员
  bilgegob: foe({
    kind: 'bilgegob', name: '舱底机工', fallback: 'snuffer', height: 1.3,
    blurb: '舱底的机工，二等。发了一只水桶，没有后续指示。',
    hp: 44, speed: 1.3, bounty: 5, radius: 0.36,
    melee: { dmg: [4, 6], cd: 1.0 }, traits: ['杂兵，数量多'],
  }),
  scuttler: foe({
    kind: 'scuttler', name: '铁钳蟹', fallback: 'wickrat', height: 0.8, voice: 'squeak',
    blurb: '横着走，很急，大钳子冲在前面。',
    hp: 24, speed: 2.4, armor: 0.35, bounty: 4, radius: 0.34,
    melee: { dmg: [3, 5], cd: 0.8 }, traits: ['快', '硬壳：脉冲弹会弹开'],
  }),
  shellback: foe({
    kind: 'shellback', name: '壳甲重卫', fallback: 'ironlid', height: 2.25,
    blurb: '一百岁了，一次也没急过。你扔什么都吓不着它。',
    hp: 270, speed: 0.7, armor: 0.8, bounty: 19, lives: 2, radius: 0.64,
    melee: { dmg: [12, 18], cd: 1.5 }, traits: ['最厚的护甲', '极慢', '怕电'],
  }),
  gullsnatch: foe({
    kind: 'gullsnatch', name: '掠夺鸥', fallback: 'gloombat', height: 1.05, voice: 'wing',
    blurb: '偷薯条、偷帽子，偶尔偷火。',
    hp: 38, speed: 2.25, bounty: 7, radius: 0.36, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞得快', '无法拦截', '重炮打不到'],
  }),
  dowse: foe({
    kind: 'dowse', name: '熄灯船长', fallback: 'boss', height: 4.3,
    blurb: '专为彻底掐灭这点光而来。他走到哪儿，船员就从哪儿跳船。',
    hp: 3000, speed: 0.55, armor: 0.4, mres: 0.2, bounty: 190, lives: 10, radius: 1.1, boss: true,
    summon: { kind: 'bilgegob', count: 3, cd: 10 },
    melee: { dmg: [32, 46], cd: 1.6 }, traits: ['体型巨大', '召唤船员上岸', '漏过去扣 10 点能量'],
  }),

  // ---------------------------------------------------------------- 6. 沙暴要塞：沙尘劫掠者
  dustcap: foe({
    kind: 'dustcap', name: '沙盔兵', fallback: 'snuffer', height: 1.3,
    blurb: '捡了个罐子当头盔，就跟着出来抢劫。',
    hp: 48, speed: 1.3, bounty: 5, radius: 0.36,
    melee: { dmg: [4, 7], cd: 1.0 }, traits: ['杂兵，数量多'],
  }),
  scarabling: foe({
    kind: 'scarabling', name: '沙甲虫', fallback: 'wickrat', height: 0.78, voice: 'squeak',
    blurb: '它说是它把太阳推过天空的。它更希望天黑着。',
    hp: 20, speed: 2.6, armor: 0.3, bounty: 3, radius: 0.32,
    melee: { dmg: [2, 4], cd: 0.8 }, traits: ['极快', '铺天盖地', '脉冲弹会弹开'],
  }),
  urnback: foe({
    kind: 'urnback', name: '罐背重卫', fallback: 'ironlid', height: 2.25,
    blurb: '罐子才是凶的那部分。别问里面装了什么。',
    hp: 290, speed: 0.75, armor: 0.75, bounty: 19, lives: 2, radius: 0.64,
    enrage: { at: 0.35, speed: 1.7 },
    melee: { dmg: [12, 18], cd: 1.4 }, traits: ['陶罐护甲', '快倒下时狂奔', '怕电'],
  }),
  kitehawk: foe({
    kind: 'kitehawk', name: '风隼', fallback: 'gloombat', height: 1.1, voice: 'wing',
    blurb: '绕着一切看起来累的东西打转，比如一小团火。',
    hp: 48, speed: 1.8, armor: 0.2, bounty: 7, radius: 0.38, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '飞行单位里的硬骨头', '重炮打不到'],
  }),
  colossus: foe({
    kind: 'colossus', name: '沙海巨像', fallback: 'boss', height: 4.4,
    blurb: '在这儿站了一千年的岗。现在换了个东家。',
    hp: 3500, speed: 0.46, armor: 0.6, mres: 0.1, bounty: 200, lives: 10, radius: 1.15, boss: true,
    melee: { dmg: [36, 50], cd: 1.8 }, traits: ['体型巨大', '石质躯体：脉冲弹几乎留不下痕', '电弧专钻裂缝'],
  }),

  // ---------------------------------------------------------------- 7. 熔炉废墟：炉灰帮
  sootling: foe({
    kind: 'sootling', name: '炉灰兵', fallback: 'snuffer', height: 1.3,
    blurb: '从旧烟囱里扫出来的，一肚子火。',
    hp: 54, speed: 1.3, mres: 0.2, bounty: 5, radius: 0.36,
    melee: { dmg: [4, 7], cd: 1.0 }, traits: ['杂兵，数量多'],
  }),
  slagskink: foe({
    kind: 'slagskink', hot: true, name: '炉渣蜥', fallback: 'wickrat', height: 0.75, voice: 'squeak',
    blurb: '住在温暖的裂缝里。一出来就是一大群。',
    hp: 24, speed: 2.8, bounty: 3, radius: 0.32,
    melee: { dmg: [3, 5], cd: 0.7 }, traits: ['路上最快的家伙', '成群出现'],
  }),
  slagback: foe({
    kind: 'slagback', hot: true, name: '熔渣重卫', fallback: 'ironlid', height: 2.3,
    blurb: '铸造厂的车间主任。把炉门背在身上，谁都别想忘。',
    hp: 320, speed: 0.75, armor: 0.75, mres: 0.25, bounty: 20, lives: 2, radius: 0.64,
    enrage: { at: 0.4, speed: 1.5 },
    melee: { dmg: [13, 20], cd: 1.4 }, traits: ['铁甲', '受伤就红眼', '下手极重'],
  }),
  smokewing: foe({
    kind: 'smokewing', name: '烟翼蝠', fallback: 'gloombat', height: 1.05, voice: 'wing',
    blurb: '一团坏脾气，长了翅膀，还带着一对鼓风机。',
    hp: 50, speed: 1.9, armor: 0.5, bounty: 8, radius: 0.36, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '脉冲弹只能穿透一半', '电弧不受影响'],
  }),
  furnaceking: foe({
    kind: 'furnaceking', hot: true, name: '熔炉之王', fallback: 'boss', height: 4.3,
    blurb: '熔炉废墟里最后一座炉子，炉火还旺，而且会走路。他要掐灭唯一另一处火。',
    hp: 4000, speed: 0.5, armor: 0.5, mres: 0.3, bounty: 210, lives: 10, radius: 1.15, boss: true,
    summon: { kind: 'sootling', count: 3, cd: 9 }, enrage: { at: 0.3, speed: 1.4 },
    melee: { dmg: [38, 52], cd: 1.7 }, traits: ['体型巨大', '咳出炉灰兵', '快没血时过热'],
  }),

  // ---------------------------------------------------------------- 8. 观星残塔：永夜本身
  shadeling: foe({
    kind: 'shadeling', name: '影兵', fallback: 'snuffer', height: 1.3,
    blurb: '一块黑暗碎片，举着灭灯罩。永远还有更多。',
    hp: 60, speed: 1.35, mres: 0.3, bounty: 5, radius: 0.36,
    melee: { dmg: [5, 8], cd: 1.0 }, traits: ['杂兵，数量多', '电弧在它身上会变弱'],
  }),
  duskhound: foe({
    kind: 'duskhound', name: '暮色猎犬', fallback: 'wickrat', height: 1.0, voice: 'squeak',
    blurb: '跑在夜色前面，看看还有哪里亮着。',
    hp: 30, speed: 2.9, bounty: 4, radius: 0.36,
    melee: { dmg: [3, 6], cd: 0.7 }, traits: ['极快', '成群狩猎'],
  }),
  nightplate: foe({
    kind: 'nightplate', name: '夜甲重卫', fallback: 'ironlid', height: 2.4,
    blurb: '一具空铠甲，里面什么都没有。那份「什么都没有」非常坚决。',
    hp: 360, speed: 0.8, armor: 0.7, mres: 0.5, bounty: 22, lives: 2, radius: 0.64,
    melee: { dmg: [14, 22], cd: 1.4 }, traits: ['重甲', '同样抗电', '得把家底都拿出来'],
  }),
  umbrawing: foe({
    kind: 'umbrawing', name: '影鸮', fallback: 'gloombat', height: 1.15, voice: 'wing',
    blurb: '从天上剪下来的一只鸮。带着终结一切的锥筒。',
    hp: 58, speed: 2.0, mres: 0.4, bounty: 8, radius: 0.38, flying: true,
    melee: { dmg: [0, 0], cd: 9 }, traits: ['飞行', '抗电', '重炮打不到'],
  }),
  greatgloom: foe({
    kind: 'greatgloom', name: '永夜之影', fallback: 'boss', height: 4.6,
    blurb: '所有熄灭过的信标同时站了起来。它碰到火，一切就结束了。',
    hp: 5200, speed: 0.5, armor: 0.4, mres: 0.4, bounty: 300, lives: 20, radius: 1.2, boss: true,
    summon: { kind: 'shadeling', count: 4, cd: 8 }, regen: 0.006,
    melee: { dmg: [44, 60], cd: 1.7 }, traits: ['它就是黑暗本身', '影兵从它披风里涌出', '漏过去直接结束'],
  }),
};

export const POWERS: Record<PowerKind, PowerDef> = {
  watchfires: {
    kind: 'watchfires', name: '哨戒焰', icon: 'p_watchfires', cooldown: 30, aim: false,
    blurb: '点燃路边一只警戒火盆。火光里的敌人会减速，并多承受三分之一伤害。',
    how: '点亮一只警戒火盆',
  },
  bale: {
    kind: 'bale', name: '碾压滚雷', icon: 'p_bale', cooldown: 36, aim: false,
    blurb: '从闸门里放出一只巨型滚雷。它沿着最热闹的路往回滚，把撞上的一切碾平、撞散。',
    how: '从闸门滚向最繁忙的路',
  },
  fork: {
    kind: 'fork', name: '岔路信号灯', icon: 'p_fork', cooldown: 5, aim: false,
    blurb: '扳动路牌上的信号灯。敌人会走它照亮的那条栈道。',
    how: '点路牌，让敌人改走另一条',
  },
  icewall: {
    kind: 'icewall', name: '急冻冰闸', icon: 'p_icewall', cooldown: 40, aim: false,
    blurb: '在短路上冻出一道冰闸。所有地面单位都会停下来砍它，直到它碎掉。',
    how: '暂时封住短路',
  },
  ferry: {
    kind: 'ferry', name: '摆渡驳船', icon: 'p_ferry', cooldown: 3, aim: false,
    blurb: '一条带建塔平台的驳船。把它派到港湾另一头，站在上面的塔也跟着走。',
    how: '点浮标，把驳船派过去',
  },
  sun: {
    kind: 'sun', name: '天光聚焦', icon: 'p_sun', cooldown: 34, aim: true,
    blurb: '把沙漠的烈日引到一处。光圈里的每座塔在一段时间内攻速翻倍。',
    how: '选择要照射的塔',
  },
  vents: {
    kind: 'vents', name: '总鼓风机', icon: 'p_vents', cooldown: 36, aim: false,
    blurb: '路上的炉栅会轮流自己喷火。拉下总闸，三处同时喷发。',
    how: '三处炉栅同时喷发',
  },
  lens: {
    kind: 'lens', name: '天穹透镜', icon: 'p_lens', cooldown: 38, aim: true,
    blurb: '把观测塔的透镜转向道路。光束灼烧并减速它碰到的东西，跟着你指的方向走。',
    how: '指出光束该烧哪里',
  },
};

/** 每一关独有机制背后的数值。 */
export const MECH = {
  watchfires: { radius: 3.0, lit: 16, rest: 22, slow: 0.25, vuln: 1.33 },
  bale: { speed: 7.5, reach: 20, dmg: 70, knock: 2.4, radius: 1.15 },
  icewall: { hp: 300, life: 18, stop: 0.55 },
  ferry: { speed: 2.8 },
  sun: { radius: 3.4, time: 10, haste: 2 },
  vents: { radius: 1.3, every: 7, warn: 1.6, burn: 2.2, dps: 55 },
  lens: { radius: 1.6, time: 7, dps: 34, slow: 0.3, steer: 6 },
} as const;

export interface SoldierDef {
  kind: SoldierKind;
  name: string;
  sprite: string;
  height: number;
  radius: number;
  speed: number;
}

export const SOLDIERS: Record<SoldierKind, SoldierDef> = {
  wickguard: { kind: 'wickguard', name: '机兵', sprite: 'wickguard', height: 1.65, radius: 0.42, speed: 3.6 },
  lamplighter: { kind: 'lamplighter', name: '工程兵', sprite: 'lamplighter', height: 1.85, radius: 0.4, speed: 3.8 },
};

export const SPELLS: Record<SpellKind, SpellDef> = {
  ember: { kind: 'ember', name: '陨火齐射', blurb: '从信标上方向任意地点倾泻一阵陨火。', cooldown: 55 },
  watch: { kind: 'watch', name: '紧急集结', blurb: '两名工程兵赶到，守住一段路一段时间。', cooldown: 14 },
};

export const EMBER = { count: 7, radius: 2.3, splash: 1.5, dmg: [34, 52] as [number, number], over: 1.3, fall: 0.55 };
export const WATCH = { count: 2, life: 22, hp: 60, dmg: [3, 6] as [number, number], cd: 1.0, reach: 2.2 };

export const DIFFICULTY_HP = { story: 0.75, normal: 1, veteran: 1.3 } as const;
