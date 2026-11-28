import { type Score, isBetter } from '../game/memory-game';
import { readItem, writeItem } from './local-store';

// 記憶卡牌的最佳成績（本機保存）。每一關只保留最佳：翻錯次數少的比較好，次數一樣時間短的比較好。
// 格式：{ "1-1": { mistakes: 2, ms: 31200 }, ... }，key 是「組別-關卡」，例如第 1 組第 3 關是 "1-3"。
const KEY = 'memoryBest';

export type BestMap = Record<string, Score>;

export const memoryKey = (group: number, level: number) => `${group}-${level}`;

export async function loadMemoryBest(): Promise<BestMap> {
  try {
    const parsed = JSON.parse((await readItem(KEY)) ?? '{}');
    if (!parsed || typeof parsed !== 'object') return {};
    const out: BestMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, Partial<Score>>)) {
      if (v && Number.isFinite(v.mistakes) && Number.isFinite(v.ms)) out[k] = { mistakes: v.mistakes as number, ms: v.ms as number };
    }
    return out;
  } catch {
    return {};
  }
}

// 一關玩完後呼叫：回傳這一關目前的最佳成績，以及這次是不是新紀錄
export async function recordMemoryResult(
  group: number,
  level: number,
  score: Score,
): Promise<{ best: Score; isNew: boolean }> {
  const map = await loadMemoryBest();
  const key = memoryKey(group, level);
  const old = map[key];
  const isNew = isBetter(score, old);
  if (isNew) {
    map[key] = score;
    try {
      await writeItem(KEY, JSON.stringify(map));
    } catch {
      // 存檔失敗時仍讓小朋友看到成績
    }
  }
  return { best: isNew ? score : (old as Score), isNew };
}

// 這一組已經玩過（有最佳成績）的關卡數
export function clearedCount(map: BestMap, group: number, levels: number): number {
  let n = 0;
  for (let l = 1; l <= levels; l++) if (map[memoryKey(group, l)]) n++;
  return n;
}

// 測試用：清除所有記憶卡牌成績
export async function resetMemoryBest(): Promise<void> {
  await writeItem(KEY, '{}');
}
