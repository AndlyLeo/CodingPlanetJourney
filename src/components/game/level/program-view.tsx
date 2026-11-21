import type { MutableRefObject } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '../app-text';
import type { Animal, Command, LayoutNode } from '../../../game/engine';
import { strings } from '../../../i18n';
import { candy } from '../../../theme/candy';
import { CommandBlock } from './command-block';

type Props = {
  layout: LayoutNode[];
  values: (Command | null)[];
  targets: (Animal | null)[]; // 每個空格選的說話對象
  times: number[]; // 每個「重複」區塊目前選的次數（依出現順序）
  size: number; // 每個格子的大小
  activeSlot: number | null; // 執行中的格子（金色外框）
  editable: boolean;
  slotRefs: MutableRefObject<(View | null)[]>; // 供拖曳放開時，量出每個格子的位置
  onClear: (index: number) => void;
  onPickTarget: (index: number) => void; // 輕點說話方塊下面的小標籤：選說話對象
  onCycleTimes: (repeatIndex: number) => void; // 輕點「重複 N 次」：在 2、3、4 次之間切換
};

// 程式區：由空格、「重複」區塊、「重複直到」區塊組成。輕點已放好的方塊可以拿掉。
export function ProgramView({
  layout,
  values,
  targets,
  times,
  size,
  activeSlot,
  editable,
  slotRefs,
  onClear,
  onPickTarget,
  onCycleTimes,
}: Props) {
  const gap = Math.max(6, size * 0.16);

  const renderSlot = (index: number) => {
    const value = values[index];
    const active = activeSlot === index;
    const target = targets[index];
    return (
      <Pressable
        key={`s${index}`}
        ref={(r) => {
          slotRefs.current[index] = r;
        }}
        collapsable={false}
        onPress={() => {
          if (editable && value) onClear(index);
        }}
        accessibilityRole="button"
        accessibilityLabel={value ? strings.game.commands[value] : undefined}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.22,
          borderWidth: active ? 4 : 2,
          borderStyle: value ? 'solid' : 'dashed',
          borderColor: active ? candy.gold : value ? 'transparent' : 'rgba(75,42,123,0.5)',
          backgroundColor: value ? 'transparent' : 'rgba(255,255,255,0.55)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {value ? <CommandBlock cmd={value} size={size - (active ? 8 : 4)} /> : null}
        {value === 'talk' && (
          // 說話對象的小標籤：輕點它選對象；輕點方塊其他地方是拿掉方塊
          <Pressable
            onPress={() => {
              if (editable) onPickTarget(index);
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={target ? strings.animals[target] : strings.game.pickNone}
            style={{
              position: 'absolute',
              left: 2,
              right: 2,
              bottom: 2,
              height: Math.max(14, size * 0.3),
              borderRadius: size * 0.15,
              backgroundColor: target ? candy.white : candy.gold,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{ fontSize: Math.max(9, size * 0.2), fontWeight: '900', color: candy.ink, includeFontPadding: false }}>
              {target ? strings.animals[target] : strings.game.pickNone}
            </Text>
          </Pressable>
        )}
      </Pressable>
    );
  };

  let index = 0;
  let repeatIndex = 0;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap }}>
      {layout.map((node, i) => {
        if (node.type === 'slot') return renderSlot(index++);
        const base = index;
        index += node.body.length;
        const isUntil = node.type === 'until';
        const rIndex = node.type === 'repeat' ? repeatIndex++ : -1;
        const choosable = node.type === 'repeat' && node.choose === true;
        const color = isUntil ? { border: '#2F8BFF', bg: 'rgba(47,139,255,0.16)', text: '#1B5FD1' } : { border: '#FF9F1C', bg: 'rgba(255,159,28,0.18)', text: '#B35A00' };
        const label = isUntil ? strings.game.untilLabel : strings.game.repeatLabel(times[rIndex] ?? (node.type === 'repeat' ? node.times : 0));
        const fontSize = Math.max(11, size * 0.26);
        return (
          <View
            key={`r${i}`}
            style={{
              borderWidth: 3,
              borderColor: color.border,
              borderRadius: 14,
              backgroundColor: color.bg,
              padding: 6,
              gap: 4,
            }}>
            {choosable ? (
              // 次數由小朋友選：輕點在 2、3、4 次之間切換
              <Pressable
                onPress={() => {
                  if (editable) onCycleTimes(rIndex);
                }}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: candy.white,
                  borderRadius: fontSize,
                  borderWidth: 2,
                  borderColor: color.border,
                  paddingHorizontal: fontSize * 0.6,
                  paddingVertical: fontSize * 0.1,
                }}>
                <Text allowFontScaling={false} style={{ fontSize, fontWeight: '900', color: color.text, includeFontPadding: false }}>
                  {label} ▾
                </Text>
              </Pressable>
            ) : (
              <Text allowFontScaling={false} style={{ fontSize, fontWeight: '900', color: color.text, includeFontPadding: false }}>
                {label}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: gap * 0.6 }}>{node.body.map((_, j) => renderSlot(base + j))}</View>
          </View>
        );
      })}
    </View>
  );
}
