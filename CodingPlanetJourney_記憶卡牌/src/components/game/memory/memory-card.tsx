import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, type ImageSourcePropType, Pressable, View } from 'react-native';

import { candy } from '../../../theme/candy';

type Props = {
  width: number;
  height: number;
  faceUp: boolean; // 翻開（看到牌面圖案）
  gone: boolean; // 已配對，消失
  image: ImageSourcePropType; // 牌面圖案
  back?: ImageSourcePropType; // 牌背（區域卡圖）
  backColor: string; // 沒有牌背圖時的底色
  disabled: boolean;
  onPress: () => void;
};

const FLIP_MS = 220;

// 一張牌：點一下翻開（左右翻轉的動畫），配對成功後縮小消失。
export function MemoryCard({ width, height, faceUp, gone, image, back, backColor, disabled, onPress }: Props) {
  const flip = useRef(new Animated.Value(faceUp ? 1 : 0)).current; // 0 = 牌背，1 = 牌面
  const vanish = useRef(new Animated.Value(gone ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(flip, { toValue: faceUp ? 1 : 0, duration: FLIP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
  }, [faceUp, flip]);

  useEffect(() => {
    Animated.timing(vanish, { toValue: gone ? 1 : 0, duration: 260, useNativeDriver: true }).start();
  }, [gone, vanish]);

  const radius = Math.max(8, width * 0.14);
  const border = Math.max(3, width * 0.04);
  const scaleX = flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 1] });
  const backOpacity = flip.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const faceOpacity = flip.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });
  const vanishScale = vanish.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] });
  const vanishOpacity = vanish.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || gone || faceUp}
      accessibilityRole="button"
      style={{ width, height }}>
      <Animated.View
        style={{
          width,
          height,
          opacity: vanishOpacity,
          transform: [{ scale: vanishScale }, { scaleX }],
        }}>
        {/* 牌背：區域卡圖 */}
        <Animated.View
          style={{
            position: 'absolute',
            width,
            height,
            opacity: backOpacity,
            borderRadius: radius,
            borderWidth: border,
            borderColor: candy.white,
            backgroundColor: backColor,
            overflow: 'hidden',
          }}>
          {back ? <Image source={back} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : null}
        </Animated.View>
        {/* 牌面：圖案 */}
        <Animated.View
          style={{
            position: 'absolute',
            width,
            height,
            opacity: faceOpacity,
            borderRadius: radius,
            borderWidth: border,
            borderColor: candy.gold,
            backgroundColor: '#FFFDF2',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}>
          <View style={{ width: '82%', height: '82%' }}>
            <Image source={image} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
