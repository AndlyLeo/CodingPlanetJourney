import type { ImageSourcePropType } from 'react-native';

import type { PoolCard } from '../game/memory-game';
import { ANIMAL_IMAGES, INGREDIENT_IMAGES, getTheme } from './world-themes';
import { worlds } from './worlds';

// ============================================================================
// 記憶卡牌的規格與圖片登記。
// 規則：
//   第 N 組在「通關第 N 區」後解鎖；牌背是第 N+1 區的區域卡圖（zone-(N+1).png）；
//   牌面是第 2 區～第 N+1 區各區的物品與人物圖片，每次玩都隨機抽、隨機排位置。
// 圖片不是在這裡寫檔名，而是直接讀 world-themes.ts 裡已經登記的圖片，
// 所以你之後統一修改圖片檔名時，只要改 world-themes.ts，這裡完全不用動。
// ============================================================================

export type MemoryGrid = { rows: number; cols: number }; // rows 列 × cols 欄
const g = (rows: number, cols: number): MemoryGrid => ({ rows, cols });

// 每一組的 4 個關卡（由簡單到難）。所有格式的牌數都是偶數。
export const MEMORY_GROUPS: MemoryGrid[][] = [
  [g(2, 2), g(2, 3), g(2, 4), g(2, 5)], // 第 1 組
  [g(2, 3), g(2, 4), g(2, 5), g(2, 6)], // 第 2 組
  [g(2, 4), g(2, 5), g(2, 6), g(2, 7)], // 第 3 組
  [g(2, 5), g(2, 6), g(2, 7), g(4, 4)], // 第 4 組
  [g(2, 6), g(2, 7), g(4, 4), g(3, 6)], // 第 5 組（需要第 6 區卡圖，主線完成後補）
  [g(2, 7), g(4, 4), g(3, 6), g(4, 5)], // 第 6 組
  [g(4, 4), g(3, 6), g(4, 5), g(4, 6)], // 第 7 組
  [g(3, 6), g(4, 5), g(4, 6), g(4, 7)], // 第 8 組
];
export const MEMORY_GROUP_COUNT = MEMORY_GROUPS.length;

// 每一區提供哪些牌面。寫的是 world-themes.ts 裡登記的名字，
// 圖片還沒放進去（維持註解）的名字會自動略過，圖片到位後取消註解就會自動加入，不用改這裡。
type WorldCards = {
  animals: string[]; // 對應 ANIMAL_IMAGES
  ingredients: string[]; // 對應 INGREDIENT_IMAGES
  theme: ('obstacle' | 'water' | 'collectible')[]; // 對應該區 THEME 的 images（灌木、小溪、香蕉等）
};

const THEME_CARDS: WorldCards['theme'] = ['obstacle', 'water', 'collectible'];

const WORLD_CARDS: Record<number, WorldCards> = {
  2: { animals: ['monkey', 'bird', 'elephant', 'lion', 'deer'], ingredients: [], theme: THEME_CARDS },
  3: { animals: ['turtle', 'clownfish', 'dolphin', 'jellyfish', 'starfish'], ingredients: [], theme: THEME_CARDS },
  4: {
    animals: ['cat', 'oldchef', 'baker', 'pizzachef', 'sweetchef'],
    ingredients: ['tomato', 'pepper', 'flour', 'cheese', 'bread', 'strawberry'],
    theme: THEME_CARDS,
  },
  5: {
    animals: ['robot', 'manager', 'cashier'],
    ingredients: ['milk', 'egg', 'apple', 'noodle', 'juice', 'cookie'],
    theme: THEME_CARDS,
  },
  // 第 6～8 區：主線完成設計、圖片到位後，在這裡補上
};

const idOf = (world: number) => String(world).padStart(2, '0');

// 某一區所有「已經有圖片」的牌面
export function cardsOfWorld(world: number): PoolCard[] {
  const def = WORLD_CARDS[world];
  if (!def) return [];
  const animals = ANIMAL_IMAGES as Record<string, ImageSourcePropType | undefined>;
  const ingredients = INGREDIENT_IMAGES as Record<string, ImageSourcePropType | undefined>;
  const images = getTheme(idOf(world)).images as Record<string, ImageSourcePropType | undefined>;
  const out: PoolCard[] = [];
  for (const key of def.animals) if (animals[key]) out.push({ id: `w${world}-${key}`, image: animals[key] });
  for (const key of def.ingredients) if (ingredients[key]) out.push({ id: `w${world}-${key}`, image: ingredients[key] });
  for (const key of def.theme) if (images[key]) out.push({ id: `w${world}-${key}`, image: images[key] });
  return out;
}

// 第 group 組可以抽的牌面：第 2 區 ～ 第 group+1 區
export function poolOfGroup(group: number): PoolCard[] {
  const out: PoolCard[] = [];
  for (let w = 2; w <= group + 1; w++) out.push(...cardsOfWorld(w));
  return out;
}

// 第 group 組的牌背：第 group+1 區的區域卡圖（還沒有圖就是 undefined，這一組顯示「準備中」）
export function backImageOf(group: number): ImageSourcePropType | undefined {
  return worlds[group]?.image;
}

// 這一組是否已經準備好可以玩（有牌背圖，而且牌面圖片夠做出最大的關卡）
export function isGroupReady(group: number): boolean {
  const levels = MEMORY_GROUPS[group - 1];
  if (!levels || !backImageOf(group)) return false;
  return poolOfGroup(group).length >= 2;
}
