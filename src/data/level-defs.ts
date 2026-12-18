import type { LevelDef } from '../game/engine';
import { world01Levels } from './world-01-levels';
import { world02Levels } from './world-02-levels';
import { world03Levels } from './world-03-levels';
import { world04Levels } from './world-04-levels';
import { world05Levels } from './world-05-levels';
import { world06Levels } from './world-06-levels';
import { LEVELS_PER_WORLD } from './worlds';

// 各區的關卡資料。新增區域時，在這裡加上對應的檔案即可。
const WORLD_LEVELS: Record<string, LevelDef[]> = {
  '01': world01Levels,
  '02': world02Levels,
  '03': world03Levels,
  '04': world04Levels,
  '05': world05Levels,
  '06': world06Levels,
  
};

export function getLevelDef(worldId: string, level: number): LevelDef | undefined {
  return WORLD_LEVELS[worldId]?.find((l) => l.id === level);
}

// 每一區的關卡數：由關卡資料的長度決定（第 1、2、4 區 12 關，第 3 區 10 關）。
// 還沒有關卡資料的區域，先用預設的 12 關。進度、解鎖、星星總數、「下一關」都用這個數字。
export function levelCountOf(worldId: string): number {
  return WORLD_LEVELS[worldId]?.length ?? LEVELS_PER_WORLD;
}

// 這一區可以收集的星星總數（每關最多 3 顆）
export function starsOfWorld(worldId: string): number {
  return levelCountOf(worldId) * 3;
}
