import { Image, View } from 'react-native';

import { Text } from '../app-text';
import { STATION_IMAGES, type WorldTheme } from '../../../data/world-themes';
import type { Ingredient, StationKind } from '../../../game/engine';
import { IngredientIcon } from './ingredient-icon';

// 第 4 區「美食料理街」的棋盤道具：食材箱、料理台。都是障礙，只能站在旁邊、面向它再用「拿」或「放」。
// 沒有圖片時用程式畫的簡易版；換圖片請改 src/data/world-themes.ts（INGREDIENT_IMAGES、STATION_IMAGES、theme.images.crate）。

const wrap = (cell: number, row: number, col: number) => ({
  position: 'absolute' as const,
  left: col * cell,
  top: row * cell,
  width: cell,
  height: cell,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
});

// 食材箱：木桶，上面露出這個箱子裡的食材
export function CrateTile({ cell, row, col, ingredient, theme }: { cell: number; row: number; col: number; ingredient: Ingredient; theme: WorldTheme }) {
  return (
    <View pointerEvents="none" style={wrap(cell, row, col)}>
      <View style={{ position: 'absolute', left: cell * 0.1, top: cell * 0.78, width: cell * 0.8, height: cell * 0.12, borderRadius: cell * 0.06, backgroundColor: 'rgba(0,0,0,0.2)' }} />
      {theme.images.crate ? (
        <Image source={theme.images.crate} style={{ width: cell * 0.92, height: cell * 0.92 }} resizeMode="contain" />
      ) : (
        <>
          <View style={{ position: 'absolute', left: cell * 0.12, top: cell * 0.34, width: cell * 0.76, height: cell * 0.5, borderRadius: cell * 0.12, backgroundColor: '#B9814B' }} />
          <View style={{ position: 'absolute', left: cell * 0.12, top: cell * 0.46, width: cell * 0.76, height: cell * 0.06, backgroundColor: '#8A5A2B' }} />
          <View style={{ position: 'absolute', left: cell * 0.12, top: cell * 0.68, width: cell * 0.76, height: cell * 0.06, backgroundColor: '#8A5A2B' }} />
          <View style={{ position: 'absolute', left: cell * 0.12, top: cell * 0.3, width: cell * 0.76, height: cell * 0.16, borderRadius: cell * 0.08, backgroundColor: '#D9A566' }} />
        </>
      )}
      <View style={{ position: 'absolute', left: cell * 0.2, top: cell * 0.04, width: cell * 0.6, height: cell * 0.5, alignItems: 'center', justifyContent: 'center' }}>
        <IngredientIcon item={ingredient} size={cell * 0.5} />
      </View>
    </View>
  );
}

type Placed = { item: Ingredient; count: number };

// 料理台：盤子、攪拌盆、烤窯、餐桌。label 是訂單上對應的號碼（同一關有好幾個料理台時才會顯示）。
export function StationTile({ cell, row, col, kind, label, placed }: { cell: number; row: number; col: number; kind: StationKind; label?: string; placed?: Placed }) {
  const image = STATION_IMAGES[kind];
  return (
    <View pointerEvents="none" style={wrap(cell, row, col)}>
      <View style={{ position: 'absolute', left: cell * 0.1, top: cell * 0.8, width: cell * 0.8, height: cell * 0.1, borderRadius: cell * 0.05, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      {image ? <Image source={image} style={{ width: cell * 0.92, height: cell * 0.92 }} resizeMode="contain" /> : <StationDraw kind={kind} cell={cell} />}
      {placed && (
        <View style={{ position: 'absolute', left: cell * 0.29, top: cell * 0.2, width: cell * 0.42, height: cell * 0.42, alignItems: 'center', justifyContent: 'center' }}>
          <IngredientIcon item={placed.item} size={cell * 0.42} />
        </View>
      )}
      {placed && placed.count > 1 && (
        <View style={{ position: 'absolute', right: cell * 0.06, bottom: cell * 0.1, minWidth: cell * 0.3, height: cell * 0.26, borderRadius: cell * 0.13, backgroundColor: '#4B2A7B', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: cell * 0.18, fontWeight: '900', includeFontPadding: false }}>
            ×{placed.count}
          </Text>
        </View>
      )}
      {label ? (
        <View style={{ position: 'absolute', left: cell * 0.04, top: cell * 0.04, width: cell * 0.3, height: cell * 0.3, borderRadius: cell * 0.15, backgroundColor: '#4B2A7B', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: cell * 0.2, fontWeight: '900', includeFontPadding: false }}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function StationDraw({ kind, cell }: { kind: StationKind; cell: number }) {
  if (kind === 'plate') {
    const d = cell * 0.8;
    return (
      <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: '#FFFFFF', borderWidth: Math.max(3, cell * 0.05), borderColor: '#D5DCE8', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: d * 0.6, height: d * 0.6, borderRadius: d * 0.3, backgroundColor: '#F1F4FA' }} />
      </View>
    );
  }
  if (kind === 'mixer') {
    return (
      <View style={{ width: cell * 0.84, height: cell * 0.84 }}>
        <View style={{ position: 'absolute', left: cell * 0.04, top: cell * 0.3, width: cell * 0.76, height: cell * 0.46, borderTopLeftRadius: cell * 0.06, borderTopRightRadius: cell * 0.06, borderBottomLeftRadius: cell * 0.38, borderBottomRightRadius: cell * 0.38, backgroundColor: '#7FA7D9' }} />
        <View style={{ position: 'absolute', left: 0, top: cell * 0.26, width: cell * 0.84, height: cell * 0.1, borderRadius: cell * 0.05, backgroundColor: '#A9C6EA' }} />
        <View style={{ position: 'absolute', left: cell * 0.5, top: cell * 0.02, width: cell * 0.07, height: cell * 0.42, borderRadius: cell * 0.035, backgroundColor: '#B5835A', transform: [{ rotate: '25deg' }] }} />
      </View>
    );
  }
  if (kind === 'oven') {
    return (
      <View style={{ width: cell * 0.86, height: cell * 0.84 }}>
        <View style={{ position: 'absolute', left: 0, top: cell * 0.06, width: cell * 0.86, height: cell * 0.78, borderTopLeftRadius: cell * 0.43, borderTopRightRadius: cell * 0.43, borderBottomLeftRadius: cell * 0.08, borderBottomRightRadius: cell * 0.08, backgroundColor: '#C96B3C' }} />
        <View style={{ position: 'absolute', left: cell * 0.22, top: cell * 0.36, width: cell * 0.42, height: cell * 0.48, borderTopLeftRadius: cell * 0.21, borderTopRightRadius: cell * 0.21, backgroundColor: '#3A2418' }} />
        <View style={{ position: 'absolute', left: cell * 0.35, top: cell * 0.54, width: cell * 0.16, height: cell * 0.26, borderRadius: cell * 0.08, backgroundColor: '#FF8A1F' }} />
        <View style={{ position: 'absolute', left: cell * 0.39, top: cell * 0.62, width: cell * 0.08, height: cell * 0.14, borderRadius: cell * 0.04, backgroundColor: '#FFD34E' }} />
      </View>
    );
  }
  // 餐桌：紅白格子桌巾
  const sq = cell * 0.8;
  const unit = (sq - cell * 0.12) / 3;
  return (
    <View style={{ width: sq, height: sq, borderRadius: cell * 0.1, backgroundColor: '#FFFFFF', borderWidth: Math.max(3, cell * 0.05), borderColor: '#B5835A', padding: cell * 0.03 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {[0, 1, 2].map((j) => (
            <View key={j} style={{ width: unit, height: unit, backgroundColor: (i + j) % 2 === 0 ? '#E24B4B' : '#FFFFFF' }} />
          ))}
        </View>
      ))}
    </View>
  );
}
