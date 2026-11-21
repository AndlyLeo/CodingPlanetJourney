import type { ReactNode } from 'react';
import { Image, View } from 'react-native';

import { ANIMAL_IMAGES } from '../../../data/world-themes';
import type { Animal } from '../../../game/engine';

// 動物圖示。有在 world-themes.ts 的 ANIMAL_IMAGES 填圖片就顯示圖片，
// 沒有就用下面程式畫的簡易版（臉朝正面）。每種動物是一個 draw 函式，想改造型直接改裡面的數字：
// 座標是 0 ~ 1 的比例（0.5 = 正中間），參數依序是：中心 x、中心 y、寬、高、顏色。

export function AnimalIcon({ animal, size }: { animal: Animal; size: number }) {
  const image = ANIMAL_IMAGES[animal];
  if (image) return <Image source={image} style={{ width: size, height: size }} resizeMode="contain" />;
  const draw = DRAW[animal] ?? drawFallback; // 還沒有向量版的角色，先畫簡單的圓臉，不會當機
  return <View style={{ width: size, height: size }}>{draw(size)}</View>;
}

// 畫一個圓或橢圓。extra 可以加邊框、旋轉等樣式。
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

const eyes = (s: number, y: number, gap: number, d: number): ReactNode[] => [
  blob(s, 0.5 - gap, y, d, d, '#2B1B12', {}, 'eyeL'),
  blob(s, 0.5 + gap, y, d, d, '#2B1B12', {}, 'eyeR'),
  blob(s, 0.5 - gap + d * 0.15, y - d * 0.15, d * 0.35, d * 0.35, '#FFFFFF', {}, 'shineL'),
  blob(s, 0.5 + gap + d * 0.15, y - d * 0.15, d * 0.35, d * 0.35, '#FFFFFF', {}, 'shineR'),
];

// 保底：沒有圖片也沒有向量版時，畫一張灰藍色的圓臉
const drawFallback = (s: number): ReactNode => [blob(s, 0.5, 0.52, 0.7, 0.7, '#9FB4C8', {}, 'face'), ...eyes(s, 0.46, 0.13, 0.09)];

const DRAW: Partial<Record<Animal, (s: number) => ReactNode>> = {
  // 猴子：褐色臉、淺色臉孔、兩側大耳朵
  monkey: (s) => [
    blob(s, 0.17, 0.5, 0.26, 0.26, '#8A4F1F', {}, 'earL'),
    blob(s, 0.83, 0.5, 0.26, 0.26, '#8A4F1F', {}, 'earR'),
    blob(s, 0.17, 0.5, 0.14, 0.14, '#F3C98B', {}, 'earInL'),
    blob(s, 0.83, 0.5, 0.14, 0.14, '#F3C98B', {}, 'earInR'),
    blob(s, 0.5, 0.48, 0.7, 0.7, '#A8672B', {}, 'head'),
    blob(s, 0.5, 0.58, 0.5, 0.4, '#F3C98B', {}, 'face'),
    ...eyes(s, 0.46, 0.13, 0.09),
    blob(s, 0.5, 0.6, 0.12, 0.08, '#6B3A1A', {}, 'nose'),
    blob(s, 0.5, 0.72, 0.18, 0.06, '#8A4F1F', {}, 'mouth'),
  ],
  // 小鳥：藍色圓身體、黃色嘴巴、小翅膀
  bird: (s) => [
    blob(s, 0.5, 0.54, 0.74, 0.7, '#4DA3FF', {}, 'body'),
    blob(s, 0.5, 0.66, 0.46, 0.38, '#CFE8FF', {}, 'belly'),
    blob(s, 0.5, 0.17, 0.12, 0.14, '#4DA3FF', {}, 'tuft1'),
    blob(s, 0.4, 0.2, 0.1, 0.12, '#4DA3FF', {}, 'tuft2'),
    blob(s, 0.2, 0.62, 0.2, 0.3, '#2F7FDC', { transform: [{ rotate: '25deg' }] }, 'wingL'),
    blob(s, 0.8, 0.62, 0.2, 0.3, '#2F7FDC', { transform: [{ rotate: '-25deg' }] }, 'wingR'),
    ...eyes(s, 0.42, 0.14, 0.1),
    <View
      key="beak"
      style={{
        position: 'absolute',
        left: 0.5 * s - 0.09 * s,
        top: 0.5 * s,
        width: 0,
        height: 0,
        borderLeftWidth: 0.09 * s,
        borderRightWidth: 0.09 * s,
        borderTopWidth: 0.14 * s,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: '#FFB020',
      }}
    />,
  ],
  // 小象：灰色臉、兩側粉色大耳朵、長鼻子
  elephant: (s) => [
    blob(s, 0.15, 0.4, 0.3, 0.4, '#B9C0CC', {}, 'earL'),
    blob(s, 0.85, 0.4, 0.3, 0.4, '#B9C0CC', {}, 'earR'),
    blob(s, 0.15, 0.4, 0.18, 0.26, '#F7B6C8', {}, 'earInL'),
    blob(s, 0.85, 0.4, 0.18, 0.26, '#F7B6C8', {}, 'earInR'),
    blob(s, 0.5, 0.42, 0.56, 0.56, '#A9B0BC', {}, 'head'),
    blob(s, 0.5, 0.74, 0.18, 0.4, '#A9B0BC', { borderBottomLeftRadius: 0.09 * s, borderBottomRightRadius: 0.09 * s }, 'trunk'),
    blob(s, 0.37, 0.78, 0.07, 0.12, '#FFFFFF', {}, 'tuskL'),
    blob(s, 0.63, 0.78, 0.07, 0.12, '#FFFFFF', {}, 'tuskR'),
    ...eyes(s, 0.38, 0.13, 0.08),
  ],
  // 獅子：橘色鬃毛、金黃色臉
  lion: (s) => [
    blob(s, 0.5, 0.5, 0.92, 0.92, '#D9781E', {}, 'mane'),
    blob(s, 0.2, 0.24, 0.18, 0.18, '#F6B94B', {}, 'earL'),
    blob(s, 0.8, 0.24, 0.18, 0.18, '#F6B94B', {}, 'earR'),
    blob(s, 0.5, 0.52, 0.6, 0.6, '#F6B94B', {}, 'face'),
    ...eyes(s, 0.46, 0.13, 0.08),
    blob(s, 0.5, 0.57, 0.14, 0.09, '#5A2E12', {}, 'nose'),
    blob(s, 0.5, 0.7, 0.22, 0.07, '#8A4F1F', {}, 'mouth'),
  ],
  // 小鹿：淺褐色臉、頭上的角、白色斑點
  deer: (s) => [
    <View key="antlerL" style={{ position: 'absolute', left: 0.26 * s, top: 0.02 * s, width: 0.05 * s, height: 0.3 * s, backgroundColor: '#8A5A2B', borderRadius: 0.03 * s, transform: [{ rotate: '-20deg' }] }} />,
    <View key="antlerR" style={{ position: 'absolute', left: 0.69 * s, top: 0.02 * s, width: 0.05 * s, height: 0.3 * s, backgroundColor: '#8A5A2B', borderRadius: 0.03 * s, transform: [{ rotate: '20deg' }] }} />,
    blob(s, 0.2, 0.4, 0.24, 0.16, '#C98B4E', { transform: [{ rotate: '-25deg' }] }, 'earL'),
    blob(s, 0.8, 0.4, 0.24, 0.16, '#C98B4E', { transform: [{ rotate: '25deg' }] }, 'earR'),
    blob(s, 0.5, 0.55, 0.58, 0.6, '#D9A066', {}, 'head'),
    blob(s, 0.5, 0.72, 0.34, 0.26, '#F6DDB8', {}, 'muzzle'),
    blob(s, 0.36, 0.34, 0.06, 0.06, '#FFFFFF', {}, 'spot1'),
    blob(s, 0.64, 0.36, 0.05, 0.05, '#FFFFFF', {}, 'spot2'),
    ...eyes(s, 0.5, 0.13, 0.08),
    blob(s, 0.5, 0.68, 0.1, 0.07, '#4A2A14', {}, 'nose'),
  ],
  // ---------- 第 3 區「海底珊瑚王國」 ----------
  // 海龜：綠色龜殼、淺綠色的頭和四隻小鰭
  turtle: (s) => [
    blob(s, 0.14, 0.42, 0.2, 0.3, '#7FC66B', { transform: [{ rotate: '-30deg' }] }, 'flipL'),
    blob(s, 0.86, 0.42, 0.2, 0.3, '#7FC66B', { transform: [{ rotate: '30deg' }] }, 'flipR'),
    blob(s, 0.2, 0.82, 0.2, 0.2, '#7FC66B', {}, 'footL'),
    blob(s, 0.8, 0.82, 0.2, 0.2, '#7FC66B', {}, 'footR'),
    blob(s, 0.5, 0.58, 0.68, 0.62, '#4E9B3F', {}, 'shell'),
    blob(s, 0.5, 0.58, 0.5, 0.44, '#6FBF58', {}, 'shellIn'),
    blob(s, 0.5, 0.58, 0.14, 0.14, '#4E9B3F', {}, 'shellDot'),
    blob(s, 0.5, 0.24, 0.34, 0.3, '#9ADB82', {}, 'head'),
    ...eyes(s, 0.22, 0.09, 0.07),
  ],
  // 小丑魚：橘色身體、兩條白色條紋、小尾巴
  clownfish: (s) => [
    blob(s, 0.86, 0.5, 0.24, 0.3, '#FF8A1F', { transform: [{ rotate: '20deg' }] }, 'tail'),
    blob(s, 0.45, 0.5, 0.78, 0.6, '#FF8A1F', {}, 'body'),
    blob(s, 0.34, 0.5, 0.1, 0.56, '#FFFFFF', {}, 'stripe1'),
    blob(s, 0.62, 0.5, 0.1, 0.5, '#FFFFFF', {}, 'stripe2'),
    blob(s, 0.45, 0.16, 0.3, 0.14, '#FF6B00', {}, 'fin'),
    ...eyes(s, 0.44, 0.2, 0.08),
    blob(s, 0.18, 0.58, 0.1, 0.05, '#B24A00', {}, 'mouth'),
  ],
  // 海豚：藍色身體、淺色肚子、背鰭和長長的嘴
  dolphin: (s) => [
    blob(s, 0.5, 0.1, 0.14, 0.2, '#2F7FDC', { transform: [{ rotate: '-10deg' }] }, 'dorsal'),
    blob(s, 0.5, 0.5, 0.76, 0.62, '#4DA3FF', {}, 'body'),
    blob(s, 0.5, 0.66, 0.56, 0.3, '#D6EBFF', {}, 'belly'),
    blob(s, 0.5, 0.74, 0.3, 0.14, '#4DA3FF', {}, 'snout'),
    blob(s, 0.16, 0.52, 0.18, 0.12, '#2F7FDC', { transform: [{ rotate: '25deg' }] }, 'finL'),
    blob(s, 0.84, 0.52, 0.18, 0.12, '#2F7FDC', { transform: [{ rotate: '-25deg' }] }, 'finR'),
    ...eyes(s, 0.42, 0.15, 0.08),
    blob(s, 0.5, 0.64, 0.18, 0.05, '#2B3A55', {}, 'smile'),
  ],
  // 水母：粉紫色傘帽、下面幾條彎彎的觸手
  jellyfish: (s) => [
    blob(s, 0.25, 0.78, 0.07, 0.34, '#E3A6F5', {}, 'tent1'),
    blob(s, 0.42, 0.8, 0.07, 0.38, '#E3A6F5', {}, 'tent2'),
    blob(s, 0.58, 0.8, 0.07, 0.38, '#E3A6F5', {}, 'tent3'),
    blob(s, 0.75, 0.78, 0.07, 0.34, '#E3A6F5', {}, 'tent4'),
    blob(s, 0.5, 0.4, 0.76, 0.66, '#F2B8F8', {}, 'dome'),
    blob(s, 0.5, 0.62, 0.76, 0.14, '#E08FEA', {}, 'rim'),
    blob(s, 0.34, 0.2, 0.14, 0.1, '#FFFFFF', { opacity: 0.6 }, 'shine'),
    ...eyes(s, 0.42, 0.14, 0.08),
  ],
  // 海星：橘紅色五個角（用五根轉了角度的圓條拼出來）、中間有小圓點
  starfish: (s) => [
    ...[0, 72, 144, 216, 288].map((deg) =>
      blob(s, 0.5, 0.52, 0.22, 0.78, '#FF8A4C', { transform: [{ rotate: `${deg}deg` }] }, `arm${deg}`),
    ),
    blob(s, 0.5, 0.52, 0.42, 0.42, '#FFA070', {}, 'center'),
    blob(s, 0.5, 0.2, 0.06, 0.06, '#FFD2B8', {}, 'dot1'),
    blob(s, 0.22, 0.45, 0.06, 0.06, '#FFD2B8', {}, 'dot2'),
    blob(s, 0.78, 0.45, 0.06, 0.06, '#FFD2B8', {}, 'dot3'),
    ...eyes(s, 0.5, 0.1, 0.07),
  ],
};
