import type { ImageSourcePropType } from 'react-native';

import type { Animal } from '../game/engine';

// ============================================================================
// 每個區域的關卡棋盤外觀（主題）。
// 棋盤目前都是用程式畫的簡易版。想換成圖片時：
//   1. 把圖片（透明背景 PNG）放進 assets/images/game/ 資料夾
//   2. 把下面對應那一行最前面的 // 拿掉，檔名改成你的檔名
//   3. 有填圖片就顯示圖片，沒填（維持註解）就用程式畫的簡易版，不會出錯
// 圖片會自動縮放成一格的大小，建議用正方形、圓角留白的圖，不用管像素尺寸。
// ============================================================================

// ---------- 動物（所有區域共用） ----------
// 建議尺寸：正方形，例如 256 × 256，動物朝向正面，背景透明。
export const ANIMAL_IMAGES: Partial<Record<Animal, ImageSourcePropType>> = {
   monkey: require('../../assets/images/game/animal-monkey.png'),
   bird: require('../../assets/images/game/animal-bird.png'),
   elephant: require('../../assets/images/game/animal-elephant.png'),
   lion: require('../../assets/images/game/animal-lion.png'),
   deer: require('../../assets/images/game/animal-deer.png'),
   // 第 3 區「海底珊瑚王國」的夥伴。圖片到位後，把下面幾行最前面的 // 拿掉（檔案要先放進 assets/images/game/）。
   // 沒有圖片時，會用 animal-icon.tsx 裡程式畫的簡易版。
   turtle: require('../../assets/images/game/animal-turtle.png'), // 海龜
   clownfish: require('../../assets/images/game/animal-clownfish.png'), // 小丑魚
   dolphin: require('../../assets/images/game/animal-dolphin.png'), // 海豚
   jellyfish: require('../../assets/images/game/animal-jellyfish.png'), // 水母
   starfish: require('../../assets/images/game/animal-starfish.png'), // 海星
};

export type WorldTheme = {
  floorA: string; // 地面顏色（棋盤格交錯的兩種顏色）
  floorB: string;
  border: string; // 棋盤外框顏色
  obstacle: 'rock' | 'bush' | 'coral'; // 障礙（# 字元）畫成石頭、灌木或珊瑚
  collectible: 'gem' | 'banana' | 'pearl'; // 收集物（G 字元）畫成寶石、香蕉或小珍珠
  water: string; // 小溪（~ 字元）的水色
  waterLight: string; // 水波紋的顏色
  // 圖片（全部選填）。有填就用圖片取代程式畫的簡易版。
  images: {
    floorA?: ImageSourcePropType; // 地面格子 A（填了 floorA 沒填 floorB 時，兩種格子都用 floorA）
    floorB?: ImageSourcePropType; // 地面格子 B
    obstacle?: ImageSourcePropType; // 障礙：石頭、灌木或珊瑚
    water?: ImageSourcePropType; // 小溪（第 3 區是水道）格子
    collectible?: ImageSourcePropType; // 收集物：寶石、香蕉或小珍珠
    goal?: ImageSourcePropType; // 旗子（終點）
  };
};

const THEME_01: WorldTheme = {
  floorA: '#A6DF72',
  floorB: '#97D464',
  border: 'rgba(255,255,255,0.95)',
  obstacle: 'rock',
  collectible: 'gem',
  water: '#4DB8F0',
  waterLight: '#A8E2FF',
  images: {},
};

// 第 2 區「動物歡樂島」
const THEME_02: WorldTheme = {
  floorA: '#9BE06A',
  floorB: '#8BD45B',
  border: '#8A5A2B', // 木頭色外框，和地圖上的石階路搭配
  obstacle: 'bush',
  collectible: 'banana',
  water: '#3FB0F2',
  waterLight: '#B5E8FF',
  images: {
    // floorA: require('../../assets/images/game/w2-floor-a.png'),
    // floorB: require('../../assets/images/game/w2-floor-b.png'),
    obstacle: require('../../assets/images/game/w2-bush.png'),
    water: require('../../assets/images/game/w2-water.png'),
    collectible: require('../../assets/images/game/w2-banana.png'),
    // goal: require('../../assets/images/game/w2-goal.png'),
  },
};

// 第 3 區「海底珊瑚王國」：沙色地面（和地圖上的沙路搭配）、珊瑚障礙、水道、小珍珠收集物。
// 需要美術提供的圖片（都放在 assets/images/game/，透明背景 PNG，正方形）：
//   w3-coral.png 珊瑚（障礙）　w3-pearl.png 小珍珠（收集物）　w3-water.png 水道格子
//   w3-goal.png 終點（旗子或發光貝殼，選填）　w3-floor-a.png / w3-floor-b.png 沙地格子（選填）
const THEME_03: WorldTheme = {
  floorA: '#42c8f5',
  floorB: '#93e7ea',
  border: '#1E8FB8', // 深海藍外框
  obstacle: 'coral',
  collectible: 'pearl',
  water: '#3EC3EA',
  waterLight: '#C4F4FF',
  images: {
    // floorA: require('../../assets/images/game/w3-floor-a.png'),
    // floorB: require('../../assets/images/game/w3-floor-b.png'),
    obstacle: require('../../assets/images/game/w3-coral.png'),
    water: require('../../assets/images/game/w3-water.png'),
    collectible: require('../../assets/images/game/w3-pearl.png'),
    // goal: require('../../assets/images/game/w3-goal.png'),
  },
};

const THEMES: Record<string, WorldTheme> = {
  '01': THEME_01,
  '02': THEME_02,
  '03': THEME_03,
};

// 沒有設定主題的區域，先用第 1 區的外觀。新增第 4 區以後：在上面加一份 THEME_04，再登記到 THEMES。
export function getTheme(worldId: string): WorldTheme {
  return THEMES[worldId] ?? THEME_01;
}
