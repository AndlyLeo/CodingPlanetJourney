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
  const icon = Math.round(height * 0.6);
  const font = Math.max(11, Math.round(height * 0.3));
  return (
    <View
      style={{
        width,
        height,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 8,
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
                height: height * 0.78,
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
