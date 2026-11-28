import type { ImageSourcePropType } from 'react-native';

import type { Animal, Ingredient, StationKind } from '../game/engine';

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
   // 第 4 區「美食料理街」的人物與小花貓（圖片到位後取消註解；沒有圖片時用程式畫的簡易版）
   // 第 5 區「奇妙超市城」的人物（圖片到位後取消註解；沒有圖片時用 animal-icon.tsx 程式畫的簡易版）
    robot: require('../../assets/images/game/animal-robot.png'), // 搬搬（夜間打掃機器人）
    manager: require('../../assets/images/game/animal-manager.png'), // 店長
    cashier: require('../../assets/images/game/animal-cashier.png'), // 收銀阿姨
    oldchef: require('../../assets/images/game/animal-oldchef.png'), // 老主廚
    baker: require('../../assets/images/game/animal-baker.png'), // 麵包師傅
    pizzachef: require('../../assets/images/game/animal-pizzachef.png'), // 披薩師傅
    sweetchef: require('../../assets/images/game/animal-sweetchef.png'), // 甜點師傅
    cat: require('../../assets/images/game/animal-cat.png'), // 小花貓
    turtle: require('../../assets/images/game/animal-turtle.png'), // 海龜
    clownfish: require('../../assets/images/game/animal-clownfish.png'), // 小丑魚
    dolphin: require('../../assets/images/game/animal-dolphin.png'), // 海豚
    jellyfish: require('../../assets/images/game/animal-jellyfish.png'), // 水母
    starfish: require('../../assets/images/game/animal-starfish.png'), // 海星
};

// ---------- 食材與料理台（第 4 區起使用，所有區域共用） ----------
// 食材：建議正方形透明背景 PNG，例如 256 × 256。沒有圖片時用 ingredient-icon.tsx 程式畫的簡易版。
export const INGREDIENT_IMAGES: Partial<Record<Ingredient, ImageSourcePropType>> = {
   tomato: require('../../assets/images/game/w4-tomato.png'), // 番茄
   pepper: require('../../assets/images/game/w4-pepper.png'), // 青椒
   flour: require('../../assets/images/game/w4-flour.png'), // 麵粉
   cheese: require('../../assets/images/game/w4-cheese.png'), // 起司
   bread: require('../../assets/images/game/w4-bread.png'), // 麵包
   strawberry: require('../../assets/images/game/w4-strawberry.png'), // 草莓
  // 第 5 區「奇妙超市城」的商品（圖片到位後取消註解；已有的第 4 區食材圖也可以沿用）
   milk: require('../../assets/images/game/ing-milk.png'), // 牛奶
   egg: require('../../assets/images/game/ing-egg.png'), // 雞蛋
   apple: require('../../assets/images/game/ing-apple.png'), // 蘋果
   noodle: require('../../assets/images/game/ing-noodle.png'), // 麵條
   juice: require('../../assets/images/game/ing-juice.png'), // 果汁
   cookie: require('../../assets/images/game/ing-cookie.png'), // 餅乾
};

// 料理台：盤子、攪拌盆、烤窯、餐桌。建議正方形透明背景 PNG。沒有圖片時用 kitchen-props.tsx 程式畫的簡易版。
export const STATION_IMAGES: Partial<Record<StationKind, ImageSourcePropType>> = {
   plate: require('../../assets/images/game/station-plate.png'), // 盤子
   mixer: require('../../assets/images/game/station-mixer.png'), // 攪拌盆
   oven: require('../../assets/images/game/station-oven.png'), // 烤窯
   table: require('../../assets/images/game/station-table.png'), // 餐桌
   counter: require('../../assets/images/game/station-counter.png'), // 收銀台（第 5 區）
   cart: require('../../assets/images/game/station-cart.png'), // 購物車（第 5 區，選用）
};

export type WorldTheme = {
  floorA: string; // 地面顏色（棋盤格交錯的兩種顏色）
  floorB: string;
  border: string; // 棋盤外框顏色
  obstacle: 'rock' | 'bush' | 'coral' | 'planter' | 'shelf'; // 障礙（# 字元）畫成石頭、灌木、珊瑚、花箱或貨架
  collectible: 'gem' | 'banana' | 'pearl'; // 收集物（G 字元）畫成寶石、香蕉或小珍珠
  water: string; // 小溪（~ 字元）的水色
  waterLight: string; // 水波紋的顏色
  // 圖片（全部選填）。有填就用圖片取代程式畫的簡易版。
  images: {
    floorA?: ImageSourcePropType; // 地面格子 A（填了 floorA 沒填 floorB 時，兩種格子都用 floorA）
    floorB?: ImageSourcePropType; // 地面格子 B
    obstacle?: ImageSourcePropType; // 障礙：石頭、灌木、珊瑚、花箱或貨架
    water?: ImageSourcePropType; // 小溪（第 3 區是水道）格子
    collectible?: ImageSourcePropType; // 收集物：寶石、香蕉或小珍珠
    goal?: ImageSourcePropType; // 旗子（終點）
    crate?: ImageSourcePropType; // 食材箱的箱子（第 4 區起；上面的食材另外用 INGREDIENT_IMAGES 疊上去）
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
  floorA: '#F3DFA9',
  floorB: '#EAD393',
  border: '#1E8FB8', // 深海藍外框
  obstacle: 'coral',
  collectible:  require('../../assets/images/game/w3-pearl.png'),
  water: '#3EC3EA',
  waterLight: '#C4F4FF',
  images: {
    // floorA: require('../../assets/images/game/w3-floor-a.png'),
    // floorB: require('../../assets/images/game/w3-floor-b.png'),
     obstacle: require('../../assets/images/game/w3-coral.png'),
     water: require('../../assets/images/game/w3-water.png'),
     collectible: require('../../assets/images/game/w3-pearl.png'),
     goal: require('../../assets/images/game/w3-goal2.png'),
  },
};

// 第 4 區「美食料理街」：鵝卵石地面、花箱障礙、小溪、食材箱與料理台。
// 需要美術提供的圖片（都放在 assets/images/game/，透明背景 PNG，正方形）：
//   w4-planter.png 花箱（障礙）　w4-water.png 小溪格子　w4-crate.png 食材箱的箱子（木桶）
//   w4-goal.png 終點（選填）　w4-floor-a.png / w4-floor-b.png 鵝卵石地面（選填）
//   另外還有 ing-*.png（6 種食材）、station-*.png（4 種料理台）、animal-oldchef / baker / pizzachef / sweetchef / cat.png
const THEME_04: WorldTheme = {
  floorA: '#EBDDC3',
  floorB: '#E0CEAD',
  border: '#B5835A', // 木頭色外框
  obstacle: 'planter',
  collectible: 'gem',
  water: '#42B4F0',
  waterLight: '#BDEBFF',
  images: {
    // floorA: require('../../assets/images/game/w4-floor-a.png'),
    // floorB: require('../../assets/images/game/w4-floor-b.png'),
     obstacle: require('../../assets/images/game/w4-planter.png'),
     water: require('../../assets/images/game/w4-water.png'),
     crate: require('../../assets/images/game/w4-crate.png'),
    // goal: require('../../assets/images/game/w4-goal.png'),
  },
};

// 第 5 區「奇妙超市城」：淺色磁磚地面、貨架障礙、打翻的牛奶（水，不能走）、商品與收銀台。
// 需要美術提供的圖片（都放在 assets/images/game/，透明背景 PNG，正方形）：
//   w5-shelf.png 貨架（障礙）　w5-spill.png 打翻的牛奶（水）　w5-crate.png 商品箱（第 4 區的木桶也可以沿用）
//   w5-goal.png 終點（選填）　w5-floor-a.png / w5-floor-b.png 磁磚地面（選填）
//   另外還有 ing-milk / egg / apple / noodle / juice / cookie.png（6 種商品）、
//   station-counter.png（收銀台）、station-cart.png（購物車，選用）、animal-robot / manager / cashier.png
const THEME_05: WorldTheme = {
  floorA: '#F4EEE4',
  floorB: '#E8DFD1',
  border: '#E0457B', // 超市招牌的紅粉色外框
  obstacle: 'shelf',
  collectible: 'gem',
  water: '#EAF4FF', // 打翻的牛奶：乳白偏藍
  waterLight: '#FFFFFF',
  images: {
    // floorA: require('../../assets/images/game/w5-floor-a.png'),
    // floorB: require('../../assets/images/game/w5-floor-b.png'),
     obstacle: require('../../assets/images/game/w5-shelf.png'),
     water: require('../../assets/images/game/w5-spill.png'),
     crate: require('../../assets/images/game/w5-crate.png'),
    // goal: require('../../assets/images/game/w5-goal.png'),
  },
};

const THEMES: Record<string, WorldTheme> = {
  '01': THEME_01,
  '02': THEME_02,
  '03': THEME_03,
  '04': THEME_04,
  '05': THEME_05,
};

// 沒有設定主題的區域，先用第 1 區的外觀。新增區域時：在上面加一份 THEME_0X，再登記到 THEMES。
export function getTheme(worldId: string): WorldTheme {
  return THEMES[worldId] ?? THEME_01;
}
