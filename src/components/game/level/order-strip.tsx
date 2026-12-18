import { View } from 'react-native';

import { Text } from '../app-text';
import type { Serve } from '../../../game/engine';
import { strings } from '../../../i18n';
import { IngredientIcon } from './ingredient-icon';

type Props = {
  serves: Serve[]; // 訂單：依序要送出的料理
  done: number; // 已經送出幾份（前面幾份打勾）
  height: number; // 整條的高度
  width: number; // 可以使用的寬度
  showStation: boolean; // 這一關有好幾個料理台時，顯示對應的號碼
};

// 訂單條：顯示在棋盤上方。每一份料理是「（料理台號碼）+ 食材」，送出後會打勾。
export function OrderStrip({ serves, done, height, width, showStation }: Props) {
    // 項目很多（4 份以上）時，字和圖示稍微縮小，才放得進一整條
  const dense = serves.length >= 4;
  const itemH = height - 10; // 項目和外框之間上下只留約 3px，框內的上下邊界不要太大
  const icon = Math.round(itemH * (dense ? 0.7 : 0.78));
  const font = Math.max(13, Math.round(height * (dense ? 0.38 : 0.44)));


  return (
    <View
      style={{
        width,
        height,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 6,
        borderRadius: height * 0.3,
        backgroundColor: 'rgba(255,255,255,0.78)',
        borderWidth: 2,
        borderColor: '#B5835A',
      }}>
      <Text allowFontScaling={false} style={{ fontSize: font, fontWeight: '900', color: '#8A5E3B', includeFontPadding: false }}>
        {strings.game.orderTitle}
      </Text>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
        {serves.map((sv, i) => {
          const finished = i < done;
          const current = i === done;
          return (
            <View
              key={i}
              accessibilityLabel={`${showStation ? sv.at : ''}${strings.ingredients[sv.item]}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
                paddingHorizontal: 4,
                height: itemH,
                borderRadius: height * 0.24,
                backgroundColor: finished ? 'rgba(76,195,90,0.28)' : '#FFFFFF',
                borderWidth: current ? 3 : 2,
                borderColor: finished ? '#4CC35A' : current ? '#FF9F1C' : '#D5DCE8',
                opacity: finished ? 0.75 : 1,
              }}>
              {showStation && (
                <Text allowFontScaling={false} style={{ fontSize: font, fontWeight: '900', color: '#4B2A7B', includeFontPadding: false }}>
                  {sv.at}
                </Text>
              )}
              <IngredientIcon item={sv.item} size={icon} />
              {finished && (
                <Text allowFontScaling={false} style={{ fontSize: font, fontWeight: '900', color: '#2E8F3B', includeFontPadding: false }}>
                  ✓
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
