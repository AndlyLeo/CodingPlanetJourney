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
  // ---------- 第 6 區「快樂農場鎮」 ----------
  // 小雞（母雞）：白色圓身體、紅色的雞冠和肉垂、黃色的嘴
  chicken: (s) => [
    blob(s, 0.2, 0.62, 0.2, 0.3, '#F1E6D0', { transform: [{ rotate: '25deg' }] }, 'wingL'),
    blob(s, 0.8, 0.62, 0.2, 0.3, '#F1E6D0', { transform: [{ rotate: '-25deg' }] }, 'wingR'),
    blob(s, 0.5, 0.56, 0.72, 0.7, '#FFFDF5', {}, 'body'),
    blob(s, 0.4, 0.2, 0.13, 0.15, '#E8402E', {}, 'comb1'),
    blob(s, 0.5, 0.15, 0.15, 0.18, '#E8402E', {}, 'comb2'),
    blob(s, 0.6, 0.2, 0.13, 0.15, '#E8402E', {}, 'comb3'),
    ...eyes(s, 0.42, 0.14, 0.09),
    <View
      key="beak"
      style={{
        position: 'absolute',
        left: 0.5 * s - 0.09 * s,
        top: 0.48 * s,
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
    blob(s, 0.5, 0.7, 0.08, 0.12, '#E8402E', {}, 'wattle'),
  ],
  // 鴨子：黃色圓身體、橘色扁扁的嘴、小翅膀
  duck: (s) => [
    blob(s, 0.2, 0.66, 0.18, 0.28, '#F2C21B', { transform: [{ rotate: '20deg' }] }, 'wingL'),
    blob(s, 0.8, 0.66, 0.18, 0.28, '#F2C21B', { transform: [{ rotate: '-20deg' }] }, 'wingR'),
    blob(s, 0.5, 0.56, 0.78, 0.72, '#FFD93B', {}, 'body'),
    blob(s, 0.5, 0.17, 0.1, 0.12, '#FFD93B', {}, 'tuft'),
    ...eyes(s, 0.42, 0.15, 0.09),
    blob(s, 0.5, 0.58, 0.34, 0.14, '#FF9F1C', {}, 'beak'),
    blob(s, 0.5, 0.62, 0.2, 0.04, '#E07B00', {}, 'beakLine'),
  ],
  // 綿羊：白色蓬鬆的羊毛、深灰色的臉和耳朵
  sheep: (s) => [
    blob(s, 0.26, 0.36, 0.34, 0.34, '#FFFFFF', {}, 'wool1'),
    blob(s, 0.5, 0.26, 0.38, 0.34, '#FFFFFF', {}, 'wool2'),
    blob(s, 0.74, 0.36, 0.34, 0.34, '#FFFFFF', {}, 'wool3'),
    blob(s, 0.24, 0.62, 0.34, 0.34, '#FFFFFF', {}, 'wool4'),
    blob(s, 0.76, 0.62, 0.34, 0.34, '#FFFFFF', {}, 'wool5'),
    blob(s, 0.5, 0.8, 0.4, 0.24, '#FFFFFF', {}, 'wool6'),
    blob(s, 0.22, 0.5, 0.16, 0.1, '#5A5A66', { transform: [{ rotate: '-20deg' }] }, 'earL'),
    blob(s, 0.78, 0.5, 0.16, 0.1, '#5A5A66', { transform: [{ rotate: '20deg' }] }, 'earR'),
    blob(s, 0.5, 0.56, 0.42, 0.5, '#5A5A66', {}, 'face'),
    blob(s, 0.4, 0.5, 0.1, 0.1, '#FFFFFF', {}, 'eyeL'),
    blob(s, 0.6, 0.5, 0.1, 0.1, '#FFFFFF', {}, 'eyeR'),
    blob(s, 0.41, 0.51, 0.05, 0.05, '#2B1B12', {}, 'pupilL'),
    blob(s, 0.61, 0.51, 0.05, 0.05, '#2B1B12', {}, 'pupilR'),
    blob(s, 0.5, 0.68, 0.1, 0.06, '#F6A5B5', {}, 'nose'),
  ],
  // 小豬：粉紅色圓臉、大大的圓鼻子、兩個鼻孔
  pig: (s) => [
    blob(s, 0.22, 0.28, 0.22, 0.24, '#F59BB0', { transform: [{ rotate: '-25deg' }] }, 'earL'),
    blob(s, 0.78, 0.28, 0.22, 0.24, '#F59BB0', { transform: [{ rotate: '25deg' }] }, 'earR'),
    blob(s, 0.5, 0.52, 0.74, 0.7, '#FFB6C8', {}, 'head'),
    ...eyes(s, 0.42, 0.17, 0.08),
    blob(s, 0.5, 0.64, 0.38, 0.26, '#F58FAA', {}, 'snout'),
    blob(s, 0.43, 0.64, 0.07, 0.1, '#B84A68', {}, 'nostrilL'),
    blob(s, 0.57, 0.64, 0.07, 0.1, '#B84A68', {}, 'nostrilR'),
  ],
  // 農夫爺爺：草帽、白色的大鬍子、笑瞇瞇的臉
  farmer: (s) => [
    blob(s, 0.5, 0.32, 0.9, 0.16, '#E9C46A', {}, 'brim'),
    blob(s, 0.5, 0.2, 0.5, 0.3, '#F2D27E', {}, 'crown'),
    blob(s, 0.5, 0.28, 0.5, 0.06, '#D9534F', {}, 'ribbon'),
    blob(s, 0.5, 0.6, 0.56, 0.5, '#F2C79A', {}, 'face'),
    blob(s, 0.3, 0.62, 0.1, 0.12, '#F2C79A', {}, 'earL'),
    blob(s, 0.7, 0.62, 0.1, 0.12, '#F2C79A', {}, 'earR'),
    ...eyes(s, 0.54, 0.12, 0.07),
    blob(s, 0.38, 0.47, 0.14, 0.04, '#D8DCE4', {}, 'browL'),
    blob(s, 0.62, 0.47, 0.14, 0.04, '#D8DCE4', {}, 'browR'),
    blob(s, 0.5, 0.74, 0.5, 0.22, '#EEF0F5', {}, 'beard'),
    blob(s, 0.5, 0.62, 0.1, 0.08, '#E8A98A', {}, 'nose'),
  ],
  // ---------- 第 4 區「美食料理街」 ----------
  // 老主廚：高高的白色廚師帽、灰白色的大鬍子
  oldchef: (s) => [
    blob(s, 0.34, 0.22, 0.26, 0.24, '#FFFFFF', {}, 'hat1'),
    blob(s, 0.5, 0.15, 0.3, 0.28, '#FFFFFF', {}, 'hat2'),
    blob(s, 0.66, 0.22, 0.26, 0.24, '#FFFFFF', {}, 'hat3'),
    blob(s, 0.5, 0.34, 0.5, 0.12, '#F0F3F8', {}, 'band'),
    blob(s, 0.5, 0.58, 0.56, 0.5, '#F6D3B0', {}, 'face'),
    blob(s, 0.3, 0.6, 0.1, 0.12, '#F6D3B0', {}, 'earL'),
    blob(s, 0.7, 0.6, 0.1, 0.12, '#F6D3B0', {}, 'earR'),
    ...eyes(s, 0.52, 0.12, 0.07),
    blob(s, 0.38, 0.46, 0.14, 0.04, '#C9CED8', {}, 'browL'),
    blob(s, 0.62, 0.46, 0.14, 0.04, '#C9CED8', {}, 'browR'),
    blob(s, 0.5, 0.72, 0.44, 0.2, '#DDE1E8', {}, 'mustache'),
    blob(s, 0.5, 0.6, 0.1, 0.08, '#E8A98A', {}, 'nose'),
  ],
  // 麵包師傅：白色廚師帽、圓圓的笑臉、粉紅色的臉頰
  baker: (s) => [
    blob(s, 0.36, 0.22, 0.26, 0.22, '#FFFFFF', {}, 'hat1'),
    blob(s, 0.5, 0.16, 0.28, 0.26, '#FFFFFF', {}, 'hat2'),
    blob(s, 0.64, 0.22, 0.26, 0.22, '#FFFFFF', {}, 'hat3'),
    blob(s, 0.5, 0.34, 0.52, 0.1, '#F0F3F8', {}, 'band'),
    blob(s, 0.5, 0.6, 0.6, 0.56, '#F2C79A', {}, 'face'),
    blob(s, 0.34, 0.64, 0.12, 0.08, '#F59BA0', {}, 'cheekL'),
    blob(s, 0.66, 0.64, 0.12, 0.08, '#F59BA0', {}, 'cheekR'),
    ...eyes(s, 0.54, 0.12, 0.07),
    blob(s, 0.5, 0.72, 0.2, 0.06, '#B5523A', {}, 'smile'),
  ],
  // 披薩師傅：紅色的帽子、黑色的小鬍子
  pizzachef: (s) => [
    blob(s, 0.5, 0.24, 0.62, 0.26, '#E0463C', {}, 'cap'),
    blob(s, 0.5, 0.35, 0.66, 0.08, '#B9332B', {}, 'brim'),
    blob(s, 0.5, 0.6, 0.58, 0.52, '#F2C79A', {}, 'face'),
    ...eyes(s, 0.52, 0.12, 0.07),
    blob(s, 0.5, 0.68, 0.34, 0.1, '#5A3B28', {}, 'mustache'),
    blob(s, 0.5, 0.78, 0.14, 0.05, '#B5523A', {}, 'mouth'),
  ],
  // 甜點師傅：粉紅色的高帽子、長長的睫毛和腮紅
  sweetchef: (s) => [
    blob(s, 0.36, 0.2, 0.26, 0.22, '#FF9EC4', {}, 'hat1'),
    blob(s, 0.5, 0.13, 0.28, 0.26, '#FF9EC4', {}, 'hat2'),
    blob(s, 0.64, 0.2, 0.26, 0.22, '#FF9EC4', {}, 'hat3'),
    blob(s, 0.5, 0.33, 0.52, 0.1, '#FF74AA', {}, 'band'),
    blob(s, 0.5, 0.6, 0.6, 0.56, '#F6D3B0', {}, 'face'),
    blob(s, 0.34, 0.64, 0.12, 0.08, '#FF9EB5', {}, 'cheekL'),
    blob(s, 0.66, 0.64, 0.12, 0.08, '#FF9EB5', {}, 'cheekR'),
    ...eyes(s, 0.54, 0.12, 0.07),
    blob(s, 0.5, 0.72, 0.16, 0.05, '#D9506E', {}, 'smile'),
  ],
  // 小花貓：橘色的臉、尖尖的耳朵、白色的嘴巴、鬍鬚
  cat: (s) => [
    blob(s, 0.24, 0.24, 0.24, 0.24, '#F4A24A', { transform: [{ rotate: '35deg' }], borderRadius: s * 0.04 }, 'earL'),
    blob(s, 0.76, 0.24, 0.24, 0.24, '#F4A24A', { transform: [{ rotate: '-35deg' }], borderRadius: s * 0.04 }, 'earR'),
    blob(s, 0.24, 0.25, 0.1, 0.1, '#FFB3C1', { transform: [{ rotate: '35deg' }] }, 'earInL'),
    blob(s, 0.76, 0.25, 0.1, 0.1, '#FFB3C1', { transform: [{ rotate: '-35deg' }] }, 'earInR'),
    blob(s, 0.5, 0.56, 0.76, 0.66, '#F4A24A', {}, 'head'),
    blob(s, 0.5, 0.3, 0.06, 0.12, '#D9781E', {}, 'stripe1'),
    blob(s, 0.36, 0.32, 0.05, 0.1, '#D9781E', { transform: [{ rotate: '-20deg' }] }, 'stripe2'),
    blob(s, 0.64, 0.32, 0.05, 0.1, '#D9781E', { transform: [{ rotate: '20deg' }] }, 'stripe3'),
    blob(s, 0.5, 0.7, 0.36, 0.26, '#FFF4E2', {}, 'muzzle'),
    ...eyes(s, 0.5, 0.15, 0.09),
    blob(s, 0.5, 0.62, 0.09, 0.06, '#FF8FA3', {}, 'nose'),
    blob(s, 0.28, 0.68, 0.18, 0.02, '#7A5A3A', { transform: [{ rotate: '8deg' }] }, 'whisker1'),
    blob(s, 0.72, 0.68, 0.18, 0.02, '#7A5A3A', { transform: [{ rotate: '-8deg' }] }, 'whisker2'),
  ],
};
