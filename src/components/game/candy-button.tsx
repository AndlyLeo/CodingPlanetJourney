import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { playSfx } from '../../audio/sound';
import { Text } from './app-text';
import { candy } from '../../theme/candy';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  accessibilityLabel?: string;
  icon?: ReactNode; // 選填：有給圖示時，按鈕顯示圖示而不顯示文字（例如上鎖的按鈕只顯示鎖頭）
};

// 卡通立體按鈕：按下時按鈕面下沉，底部厚度縮小，整體高度不變，不會讓版面跳動。
export function CandyButton({ label, onPress, variant = 'primary', accessibilityLabel, icon }: Props) {
  const colors = variant === 'primary' ? candy.primary : candy.secondary;
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      onPress={() => {
        playSfx('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: colors.edge,
          paddingBottom: pressed ? 2 : 6,
          marginTop: pressed ? 4 : 0,
        },
      ]}>
      <View style={[styles.face, { backgroundColor: colors.face }]}>
        {icon ?? (
          <Text
            numberOfLines={1}
            style={[styles.label, isPrimary ? styles.labelPrimary : styles.labelSecondary]}>
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 26,//32
  },
  face: {
    minHeight: 36, // 兒童手指好點擊的最小高度 56
    borderRadius: 25, //30
    paddingHorizontal: 12, //20
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 22,
    fontWeight: '700', //800
  },
  labelPrimary: {
    color: candy.white,
    textShadowColor: candy.ink,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  labelSecondary: {
    color: candy.ink,
  },
});
