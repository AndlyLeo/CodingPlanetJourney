import type { ReactNode } from 'react';
import { Animated, Image, View } from 'react-native';

import { INGREDIENT_IMAGES } from '../../../data/world-themes';
import { type Cond, type Ingredient, type Target, isCond, isIngredient } from '../../../game/engine';
import { strings } from '../../../i18n';

// 方塊下面的小標籤、選單、失敗提示用的名稱：食材、動物（人物），或「如果」的條件（第 5 區；小標籤很窄，這裡給短名）
export const targetName = (t: Target): string =>
  isIngredient(t) ? strings.ingredients[t] : isCond(t) ? strings.game.condsShort[t] : strings.animals[t];

// 「如果」選單裡顯示的完整句子，例如「前面被擋住」
export const condFullName = (c: Cond): string => strings.game.conds[c];

// 食材圖示。有在 world-themes.ts 的 INGREDIENT_IMAGES 填圖片就顯示圖片，
// 沒有就用下面程式畫的簡易版。座標是 0 ~ 1 的比例（0.5 = 正中間），參數依序是：中心 x、中心 y、寬、高、顏色。
export function IngredientIcon({ item, size }: { item: Ingredient; size: number }) {
  const image = INGREDIENT_IMAGES[item];
  if (image) return <Image source={image} style={{ width: size, height: size }} resizeMode="contain" />;
  return <View style={{ width: size, height: size }}>{DRAW[item](size)}</View>;
}

function blob(s: number, cx: number, cy: number, w: number, h: number, color: string, extra: object = {}, key?: string) {
  return (
    <View
      key={key ?? `${cx}-${cy}-${w}-${color}`}
      style={{
        position: 'absolute',
        left: (cx - w / 2) * s,
        top: (cy - h / 2) * s,
        width: w * s,
        height: h * s,
        borderRadius: (Math.min(w, h) * s) / 2,
        backgroundColor: color,
        ...extra,
      }}
    />
  );
}

const DRAW: Record<Ingredient, (s: number) => ReactNode> = {
  // 番茄：紅色圓身體、綠色的蒂
  tomato: (s) => [
    blob(s, 0.5, 0.58, 0.8, 0.72, '#E8402E', {}, 'body'),
    blob(s, 0.32, 0.44, 0.16, 0.1, '#FF8A7A', { transform: [{ rotate: '-30deg' }] }, 'shine'),
    blob(s, 0.34, 0.24, 0.3, 0.12, '#3DA14A', { transform: [{ rotate: '-20deg' }] }, 'leafL'),
    blob(s, 0.66, 0.24, 0.3, 0.12, '#3DA14A', { transform: [{ rotate: '20deg' }] }, 'leafR'),
    blob(s, 0.5, 0.2, 0.08, 0.16, '#2E7D32', {}, 'stem'),
  ],
  // 青椒：綠色的胖長條、深綠色的蒂
  pepper: (s) => [
    blob(s, 0.5, 0.58, 0.66, 0.74, '#3FB44B', {}, 'body'),
    blob(s, 0.34, 0.6, 0.12, 0.5, '#2E9A3B', {}, 'fold1'),
    blob(s, 0.66, 0.6, 0.12, 0.5, '#2E9A3B', {}, 'fold2'),
    blob(s, 0.36, 0.4, 0.12, 0.1, '#8DE08F', { transform: [{ rotate: '-30deg' }] }, 'shine'),
    blob(s, 0.5, 0.16, 0.1, 0.2, '#2E7D32', { transform: [{ rotate: '15deg' }] }, 'stem'),
  ],
  // 麵粉：米色的袋子、綁起來的袋口、小麥標誌
  flour: (s) => [
    blob(s, 0.5, 0.6, 0.7, 0.68, '#F4E3C1', { borderWidth: Math.max(2, s * 0.04), borderColor: '#C9A66B' }, 'sack'),
    blob(s, 0.5, 0.22, 0.4, 0.16, '#E2C78F', {}, 'top'),
    blob(s, 0.5, 0.3, 0.2, 0.06, '#B5835A', {}, 'tie'),
    blob(s, 0.5, 0.62, 0.28, 0.28, '#FFF7E6', {}, 'label'),
    blob(s, 0.5, 0.62, 0.1, 0.2, '#D9A441', {}, 'wheat'),
  ],
  // 起司：黃色的楔形、幾個小洞
  cheese: (s) => [
    blob(s, 0.5, 0.62, 0.8, 0.46, '#FFD34E', { borderRadius: s * 0.1 }, 'body'),
    blob(s, 0.5, 0.38, 0.8, 0.2, '#FFE27A', { borderRadius: s * 0.08 }, 'top'),
    blob(s, 0.3, 0.62, 0.14, 0.14, '#F0B429', {}, 'hole1'),
    blob(s, 0.56, 0.7, 0.1, 0.1, '#F0B429', {}, 'hole2'),
    blob(s, 0.72, 0.58, 0.08, 0.08, '#F0B429', {}, 'hole3'),
  ],
  // 麵包：金棕色的長麵包、三道刀痕
  bread: (s) => [
    blob(s, 0.5, 0.58, 0.84, 0.5, '#D9953F', {}, 'body'),
    blob(s, 0.5, 0.5, 0.68, 0.28, '#E8B062', {}, 'top'),
    blob(s, 0.32, 0.5, 0.1, 0.22, '#B5742A', { transform: [{ rotate: '20deg' }] }, 'cut1'),
    blob(s, 0.5, 0.5, 0.1, 0.22, '#B5742A', { transform: [{ rotate: '20deg' }] }, 'cut2'),
    blob(s, 0.68, 0.5, 0.1, 0.22, '#B5742A', { transform: [{ rotate: '20deg' }] }, 'cut3'),
  ],
  // 草莓：紅色的心形、綠色的葉子、黃色的小籽
  strawberry: (s) => [
    blob(s, 0.5, 0.52, 0.76, 0.6, '#F0324B', {}, 'top'),
    blob(s, 0.5, 0.72, 0.46, 0.4, '#F0324B', {}, 'bottom'),
    blob(s, 0.36, 0.2, 0.28, 0.12, '#3DA14A', { transform: [{ rotate: '-20deg' }] }, 'leafL'),
    blob(s, 0.64, 0.2, 0.28, 0.12, '#3DA14A', { transform: [{ rotate: '20deg' }] }, 'leafR'),
    blob(s, 0.5, 0.2, 0.12, 0.12, '#2E7D32', {}, 'leafC'),
    blob(s, 0.34, 0.5, 0.06, 0.06, '#FFE066', {}, 'seed1'),
    blob(s, 0.52, 0.46, 0.06, 0.06, '#FFE066', {}, 'seed2'),
    blob(s, 0.68, 0.54, 0.06, 0.06, '#FFE066', {}, 'seed3'),
    blob(s, 0.44, 0.66, 0.06, 0.06, '#FFE066', {}, 'seed4'),
    blob(s, 0.58, 0.72, 0.06, 0.06, '#FFE066', {}, 'seed5'),
  ],
  // ---------- 第 6 區「快樂農場鎮」（美術圖片到位前的簡易版；圖片填在 world-themes.ts 的 INGREDIENT_IMAGES） ----------
  // 飼料：木碗裡堆著金黃色的小顆粒
  feed: (s) => [
    blob(s, 0.5, 0.46, 0.6, 0.32, '#E6B04A', {}, 'mound'),
    blob(s, 0.38, 0.4, 0.08, 0.08, '#C98A2B', {}, 'p1'),
    blob(s, 0.52, 0.34, 0.08, 0.08, '#C98A2B', {}, 'p2'),
    blob(s, 0.64, 0.44, 0.08, 0.08, '#C98A2B', {}, 'p3'),
    blob(s, 0.46, 0.5, 0.08, 0.08, '#FFD97A', {}, 'p4'),
    blob(s, 0.5, 0.72, 0.76, 0.34, '#B9814B', {}, 'bowl'),
    blob(s, 0.5, 0.6, 0.76, 0.1, '#D9A566', {}, 'rim'),
  ],
  // 紅蘿蔔：橘色的長身體、綠色的葉子
  carrot: (s) => [
    blob(s, 0.4, 0.18, 0.12, 0.26, '#3DA14A', { transform: [{ rotate: '-20deg' }] }, 'leafL'),
    blob(s, 0.5, 0.14, 0.12, 0.3, '#2E8F3B', {}, 'leafC'),
    blob(s, 0.6, 0.18, 0.12, 0.26, '#3DA14A', { transform: [{ rotate: '20deg' }] }, 'leafR'),
    blob(s, 0.5, 0.6, 0.34, 0.74, '#FF8A1F', {}, 'body'),
    blob(s, 0.5, 0.46, 0.16, 0.03, '#E06A00', {}, 'line1'),
    blob(s, 0.5, 0.62, 0.12, 0.03, '#E06A00', {}, 'line2'),
    blob(s, 0.42, 0.4, 0.06, 0.14, '#FFB066', { transform: [{ rotate: '8deg' }] }, 'shine'),
  ],
  // 高麗菜：圓圓的淺綠色，葉脈
  cabbage: (s) => [
    blob(s, 0.5, 0.56, 0.8, 0.74, '#8CCB5A', {}, 'body'),
    blob(s, 0.5, 0.56, 0.56, 0.52, '#A9DC7A', {}, 'inner'),
    blob(s, 0.5, 0.56, 0.04, 0.5, '#6FB03F', {}, 'vein1'),
    blob(s, 0.36, 0.58, 0.04, 0.36, '#6FB03F', { transform: [{ rotate: '-25deg' }] }, 'vein2'),
    blob(s, 0.64, 0.58, 0.04, 0.36, '#6FB03F', { transform: [{ rotate: '25deg' }] }, 'vein3'),
  ],
  // ---------- 第 5 區「奇妙超市城」的商品（美術圖片到位前的簡易版；圖片填在 world-themes.ts 的 INGREDIENT_IMAGES） ----------
  // 牛奶：白色紙盒、藍色盒頂、紅色標籤
  milk: (s) => [
    blob(s, 0.5, 0.6, 0.5, 0.66, '#FFFFFF', { borderRadius: s * 0.05, borderWidth: Math.max(2, s * 0.03), borderColor: '#CFE3F7' }, 'box'),
    blob(s, 0.5, 0.26, 0.5, 0.18, '#5AA9F0', { borderRadius: s * 0.04 }, 'top'),
    blob(s, 0.5, 0.58, 0.28, 0.22, '#F0506E', { borderRadius: s * 0.04 }, 'label'),
    blob(s, 0.5, 0.58, 0.12, 0.12, '#FFFFFF', {}, 'drop'),
  ],
  // 雞蛋：米白色的蛋、一點高光
  egg: (s) => [
    blob(s, 0.5, 0.58, 0.56, 0.7, '#FFF1D6', { borderWidth: Math.max(2, s * 0.03), borderColor: '#E9C98F' }, 'body'),
    blob(s, 0.38, 0.42, 0.1, 0.16, '#FFFFFF', { transform: [{ rotate: '20deg' }] }, 'shine'),
  ],
  // 蘋果：紅色圓身體、棕色的梗、綠色的葉子
  apple: (s) => [
    blob(s, 0.5, 0.6, 0.78, 0.7, '#E5383B', {}, 'body'),
    blob(s, 0.34, 0.46, 0.14, 0.1, '#FF8A8C', { transform: [{ rotate: '-30deg' }] }, 'shine'),
    blob(s, 0.5, 0.24, 0.07, 0.18, '#7A4B22', {}, 'stem'),
    blob(s, 0.64, 0.22, 0.26, 0.12, '#3DA14A', { transform: [{ rotate: '-20deg' }] }, 'leaf'),
  ],
  // 麵條：白色的碗、黃色的麵條
  noodle: (s) => [
    blob(s, 0.5, 0.42, 0.7, 0.14, '#F5C84C', {}, 'n1'),
    blob(s, 0.5, 0.5, 0.64, 0.12, '#FFD966', {}, 'n2'),
    blob(s, 0.5, 0.68, 0.8, 0.44, '#FFFFFF', { borderWidth: Math.max(2, s * 0.03), borderColor: '#F0506E' }, 'bowl'),
    blob(s, 0.5, 0.84, 0.36, 0.08, '#F0506E', {}, 'foot'),
  ],
  // 果汁：橘色的盒子、吸管
  juice: (s) => [
    blob(s, 0.5, 0.62, 0.52, 0.64, '#FF9F1C', { borderRadius: s * 0.05 }, 'box'),
    blob(s, 0.5, 0.64, 0.3, 0.26, '#FFE29A', { borderRadius: s * 0.1 }, 'label'),
    blob(s, 0.62, 0.2, 0.07, 0.3, '#14B8A6', { transform: [{ rotate: '18deg' }] }, 'straw'),
  ],
  // 餅乾：金黃色的圓餅、巧克力豆
  cookie: (s) => [
    blob(s, 0.5, 0.55, 0.78, 0.78, '#E0A458', { borderWidth: Math.max(2, s * 0.03), borderColor: '#B87D34' }, 'body'),
    blob(s, 0.36, 0.42, 0.12, 0.12, '#5B3A1E', {}, 'c1'),
    blob(s, 0.62, 0.4, 0.1, 0.1, '#5B3A1E', {}, 'c2'),
    blob(s, 0.5, 0.58, 0.12, 0.12, '#5B3A1E', {}, 'c3'),
    blob(s, 0.34, 0.68, 0.1, 0.1, '#5B3A1E', {}, 'c4'),
    blob(s, 0.66, 0.68, 0.12, 0.12, '#5B3A1E', {}, 'c5'),
  ],
};

// 角色手上拿著的食材：跟著角色走，顯示在角色所在格子的右上角（pos 就是角色的位置動畫值）
export function HeldItem({ cell, pos, item }: { cell: number; pos: Animated.ValueXY; item: Ingredient | null }) {
  if (!item) return null;
  const d = cell * 0.46;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell, transform: [{ translateX: pos.x }, { translateY: pos.y }] }}>
      <View
        style={{
          position: 'absolute',
          right: cell * 0.02,
          top: cell * 0.02,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: 'rgba(255,255,255,0.92)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <IngredientIcon item={item} size={d * 0.8} />
      </View>
    </Animated.View>
  );
}
