import { ENEMIES, uniqueTower } from '../data/defs';
import { rosterOf } from '../data/levels';
import type { EnemyDef, LevelDef } from '../data/types';
import type { Atlas } from '../render/atlas';
import { uiAsset } from '../ui/el';

/** 此刻画某个敌人所用的精灵集：画好并加载了就用它自己的，还没加载就用替身。 */
export function spriteOf(atlas: Atlas, def: EnemyDef): string {
  return atlas.has(def.sprite + (def.flying ? '.fly_side' : '.walk_side')) ? def.sprite : (def.fallback ?? 'snuffer');
}

/** 一关除了通用表之外还要加载的表：出场阵容，以及它自己的那座塔（连同住在上面的猎隼）。 */
export function castSheets(atlas: Atlas, level: LevelDef): string[] {
  const cast = rosterOf(level).map((k) => {
    const d = ENEMIES[k];
    return atlas.exists(d.sprite) ? d.sprite : (d.fallback ?? 'snuffer');
  });
  const own = uniqueTower(level.id);
  if (own) cast.push('u_' + level.id);
  if (own === 'heron') cast.push('heron');
  return [...new Set(cast)].filter((s) => atlas.exists(s));
}

/** 界面上代表某个敌人的那张图。 */
export function portraitKey(atlas: Atlas, def: EnemyDef): string {
  return spriteOf(atlas, def) + (def.flying ? '.fly_side' : '.walk_side');
}

/** 界面里某个敌人的特写图；没有就返回 null。 */
export function faceOf(atlas: Atlas, def: EnemyDef): string | null {
  const s = spriteOf(atlas, def);
  return atlas.hasFace(s) ? uiAsset('portraits/' + s) : null;
}

/** 一关阵容在界面上要显示的特写图，开局前先去取回来。 */
export function castFaces(atlas: Atlas, level: LevelDef): string[] {
  return castSheets(atlas, level)
    .filter((s) => atlas.hasFace(s))
    .map((s) => uiAsset('portraits/' + s));
}
