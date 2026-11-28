import { Fragment } from 'react';
import { View } from 'react-native';

import { Text } from '../app-text';
import type { Command } from '../../../game/engine';
import { candy } from '../../../theme/candy';

export const COMMAND_COLORS: Record<Command, { face: string; edge: string }> = {
  forward: { face: '#4CC35A', edge: '#2E8F3B' }, // 前進：綠
  left: { face: '#2F8BFF', edge: '#1B5FD1' }, // 左轉：藍
  right: { face: '#FF9F1C', edge: '#D9770A' }, // 右轉：橘
  talk: { face: '#B15CF0', edge: '#8A3DC4' }, // 說話：紫
  grab: { face: '#F0506E', edge: '#C23352' }, // 拿（第 4 區）：紅粉
  drop: { face: '#14B8A6', edge: '#0E8F82' }, // 放（第 4 區）：青綠
  recipe: { face: '#B5835A', edge: '#8A5E3B' }, // 食譜（第 4 區）：木頭棕
  if: { face: '#FFD84A', edge: '#D9A400' }, // 如果（第 5 區）：檸檬黃（比「右轉」的橘更淡更黃）
  else: { face: '#7C93B3', edge: '#566C8C' }, // 否則（第 5 區）：灰藍
};

// 指令圖示：用 View 畫的箭頭（前進＝向上、左轉＝向左彎、右轉＝向右彎）
// 第 4 區：拿＝箱子裡拿出東西（箭頭向上）、放＝東西放到盤子上（箭頭向下）、食譜＝翻開的食譜本
// 第 5 區：如果＝分岔路（左邊那條亮、右邊暗）、否則＝分岔路（右邊那條亮、左邊暗）
export function CommandIcon({ cmd, size, color = '#FFFFFF' }: { cmd: Command; size: number; color?: string }) {
  const s = size;
  const clear = 'transparent';

  // 如果／否則：一根往上的樹幹，分成左右兩條路，各接一個向上的箭頭；成立走的那一條亮、另一條暗
  if (cmd === 'if' || cmd === 'else') {
    const ink = cmd === 'if' ? '#5A3E00' : color; // 黃底上用深色圖示才看得清楚
    const dim = cmd === 'if' ? 'rgba(90,62,0,0.3)' : 'rgba(255,255,255,0.38)';
    const leftOn = cmd === 'if';
    const branch = (isLeft: boolean) => {
      const on = isLeft === leftOn;
      const c = on ? ink : dim;
      const cx = isLeft ? 0.26 : 0.74; // 這條路的中心位置
      return (
        <Fragment key={isLeft ? 'bl' : 'br'}>
          <View style={{ position: 'absolute', left: (cx - 0.06) * s, top: 0.36 * s, width: 0.12 * s, height: 0.24 * s, backgroundColor: c }} />
          <View
            style={{
              position: 'absolute',
              left: (cx - 0.17) * s,
              top: 0.1 * s,
              width: 0,
              height: 0,
              borderLeftWidth: 0.17 * s,
              borderRightWidth: 0.17 * s,
              borderBottomWidth: 0.26 * s,
              borderLeftColor: clear,
              borderRightColor: clear,
              borderBottomColor: c,
            }}
          />
        </Fragment>
      );
    };
    return (
      <View style={{ width: s, height: s }}>
        <View style={{ position: 'absolute', left: 0.44 * s, top: 0.7 * s, width: 0.12 * s, height: 0.22 * s, backgroundColor: ink }} />
        <View style={{ position: 'absolute', left: 0.2 * s, top: 0.58 * s, width: 0.6 * s, height: 0.12 * s, borderRadius: 0.04 * s, backgroundColor: ink }} />
        {[branch(true), branch(false)]}
      </View>
    );
  }

  // 說話：白色對話框 + 三個點 + 左下角的小尾巴
  if (cmd === 'talk') {
    return (
      <View style={{ width: s, height: s }}>
        <View
          style={{
            position: 'absolute',
            left: 0.1 * s,
            top: 0.14 * s,//0.14
            width: 0.8 * s,
            height: 0.54 * s,
            borderRadius: 0.2 * s,
            backgroundColor: color,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.07 * s,
          }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: 0.1 * s, height: 0.1 * s, borderRadius: 0.05 * s, backgroundColor: '#8A3DC4' }} />
          ))}
        </View>
        <View
          style={{
            position: 'absolute',
            left: 0.2 * s,
            top: 0.62 * s,//0.62
            width: 0,
            height: 0,
            borderTopWidth: 0.2 * s,
            borderRightWidth: 0.2 * s,
            borderTopColor: color,
            borderRightColor: clear,
          }}
        />
      </View>
    );
  }

  // 拿：白色的箱子，箭頭從箱子裡向上
  if (cmd === 'grab') {
    return (
      <View style={{ width: s, height: s }}>
        <View style={{ position: 'absolute', left: 0.16 * s, top: 0.54 * s, width: 0.68 * s, height: 0.32 * s, borderRadius: 0.08 * s, backgroundColor: color }} />
        <View style={{ position: 'absolute', left: 0.16 * s, top: 0.54 * s, width: 0.68 * s, height: 0.08 * s, borderTopLeftRadius: 0.08 * s, borderTopRightRadius: 0.08 * s, backgroundColor: 'rgba(0,0,0,0.18)' }} />
        <View style={{ position: 'absolute', left: 0.44 * s, top: 0.28 * s, width: 0.12 * s, height: 0.3 * s, backgroundColor: color }} />
        <View
          style={{
            position: 'absolute',
            left: 0.3 * s,
            top: 0.05 * s,
            width: 0,
            height: 0,
            borderLeftWidth: 0.2 * s,
            borderRightWidth: 0.2 * s,
            borderBottomWidth: 0.24 * s,
            borderLeftColor: clear,
            borderRightColor: clear,
            borderBottomColor: color,
          }}
        />
      </View>
    );
  }

  // 放：白色的盤子，箭頭向下放到盤子上
  if (cmd === 'drop') {
    return (
      <View style={{ width: s, height: s }}>
        <View style={{ position: 'absolute', left: 0.12 * s, top: 0.68 * s, width: 0.76 * s, height: 0.2 * s, borderRadius: 0.1 * s, backgroundColor: color }} />
        <View style={{ position: 'absolute', left: 0.24 * s, top: 0.72 * s, width: 0.52 * s, height: 0.07 * s, borderRadius: 0.035 * s, backgroundColor: 'rgba(0,0,0,0.18)' }} />
        <View style={{ position: 'absolute', left: 0.44 * s, top: 0.1 * s, width: 0.12 * s, height: 0.3 * s, backgroundColor: color }} />
        <View
          style={{
            position: 'absolute',
            left: 0.3 * s,
            top: 0.38 * s,
            width: 0,
            height: 0,
            borderLeftWidth: 0.2 * s,
            borderRightWidth: 0.2 * s,
            borderTopWidth: 0.24 * s,
            borderLeftColor: clear,
            borderRightColor: clear,
            borderTopColor: color,
          }}
        />
      </View>
    );
  }

  // 食譜：翻開的食譜本，兩頁各有三行字
  if (cmd === 'recipe') {
    const page = (left: number, rot: string, key: string) => (
      <View key={key} style={{ position: 'absolute', left: left * s, top: 0.2 * s, width: 0.38 * s, height: 0.6 * s, borderRadius: 0.06 * s, backgroundColor: color, transform: [{ rotate: rot }] }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ position: 'absolute', left: 0.06 * s, top: (0.1 + i * 0.15) * s, width: 0.26 * s, height: 0.05 * s, borderRadius: 0.025 * s, backgroundColor: '#B5835A' }} />
        ))}
      </View>
    );
    return <View style={{ width: s, height: s }}>{[page(0.1, '-4deg', 'l'), page(0.52, '4deg', 'r')]}</View>;
  }

  if (cmd === 'forward') {
    return (
      <View style={{ width: s, height: s }}>
        <View style={{ position: 'absolute', left: 0.43 * s, top: 0.36 * s, width: 0.14 * s, height: 0.52 * s, backgroundColor: color }} />
        <View
          style={{
            position: 'absolute',
            left: 0.3 * s,
            top: 0.08 * s,
            width: 0,
            height: 0,
            borderLeftWidth: 0.2 * s,
            borderRightWidth: 0.2 * s,
            borderBottomWidth: 0.26 * s,
            borderLeftColor: clear,
            borderRightColor: clear,
            borderBottomColor: color,
          }}
        />
      </View>
    );
  }

  const left = cmd === 'left';
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: (left ? 0.55 : 0.31) * s, top: 0.38 * s, width: 0.14 * s, height: 0.52 * s, backgroundColor: color }} />
      <View style={{ position: 'absolute', left: (left ? 0.3 : 0.31) * s, top: 0.38 * s, width: 0.39 * s, height: 0.14 * s, backgroundColor: color }} />
      <View
        style={{
          position: 'absolute',
          left: (left ? 0.06 : 0.68) * s,
          top: 0.25 * s,
          width: 0,
          height: 0,
          borderTopWidth: 0.2 * s,
          borderBottomWidth: 0.2 * s,
          borderTopColor: clear,
          borderBottomColor: clear,
          borderLeftWidth: left ? 0 : 0.26 * s,
          borderRightWidth: left ? 0.26 * s : 0,
          borderLeftColor: left ? clear : color,
          borderRightColor: left ? color : clear,
        }}
      />
    </View>
  );
}

type Props = {
  cmd: Command;
  size: number;
  label?: string; // 有提供時，顯示在圖示下方
  glow?: boolean; // 執行中的方塊：金色外框
};

// 指令方塊：圓角色塊 + 箭頭圖示，立體感與其他按鈕一致。
export function CommandBlock({ cmd, size, label, glow }: Props) {
  const c = COMMAND_COLORS[cmd];
  const edge = Math.max(2, size * 0.05); // 立體邊緣再薄一點，內邊界縮小
  const iconSize = label ? size * 0.52 : size * 0.78;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.22,
        backgroundColor: c.edge,
        paddingBottom: edge,
      }}>
      <View
        style={{
          flex: 1,
          borderRadius: size * 0.2,
          backgroundColor: c.face,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: glow ? 3 : 0,
          borderColor: candy.gold,
        }}>
        <CommandIcon cmd={cmd} size={iconSize} />
        {label ? (
          <Text
            allowFontScaling={false}
            style={{ color: cmd === 'if' ? '#5A3E00' : '#FFFFFF', fontSize: size * 0.24, fontWeight: '900', includeFontPadding: false, marginTop: -size * 0.02 }}>
            {label}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
