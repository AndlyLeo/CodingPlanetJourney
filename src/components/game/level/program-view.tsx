import { Fragment, type MutableRefObject, type ReactNode } from 'react';
import { Pressable, View, type ViewInstance } from 'react-native';

import { Text } from '../app-text';
import { type Command, type LayoutNode, type RepeatNode, type Target, type UntilNode, slotCount } from '../../../game/engine';
import { strings } from '../../../i18n';
import { candy } from '../../../theme/candy';
import { CommandBlock } from './command-block';
import { targetName } from './ingredient-icon';

// 把主程式頂層「連續的空格」併成一段（讓條件分組能跨過相鄰的格子），「重複」區塊各自獨立
type TopItem = { kind: 'slots'; nodes: LayoutNode[] } | { kind: 'block'; node: Exclude<LayoutNode, { type: 'slot' }> };
function groupTop(layout: LayoutNode[]): TopItem[] {
  const out: TopItem[] = [];
  for (const node of layout) {
    if (node.type === 'slot') {
      const last = out[out.length - 1];
      if (last && last.kind === 'slots') last.nodes.push(node);
      else out.push({ kind: 'slots', nodes: [node] });
    } else out.push({ kind: 'block', node });
  }
  return out;
}

type Props = {
  layout: LayoutNode[];
  values: (Command | null)[];
  targets: (Target | null)[]; // 每個空格選的說話對象或食材
  times: number[]; // 每個「重複」區塊目前選的次數（依出現順序）
  size: number; // 每個格子的大小
  activeSlot: number | null; // 執行中的格子（金色外框）
  editable: boolean;
  slotRefs: MutableRefObject<(ViewInstance | null)[]>; // 供拖曳放開時，量出每個格子的位置
  onClear: (index: number) => void;
  onPickTarget: (index: number) => void; // 輕點說話方塊下面的小標籤：選說話對象
  onCycleTimes: (repeatIndex: number) => void; // 輕點「重複 N 次」：在 2、3、4 次之間切換
  recipeLength?: number; // 「我的食譜」的格子數（第 4 區起）；沒有食譜的關卡不用給。食譜的格子編號接在主程式後面
  condMark?: { slot: number; ok: boolean } | null; // 執行中「如果」的結果：在那一格閃一下 ✓（成立）或 ✗（不成立）
};

// 程式區：由空格、「重複」區塊、「重複直到」區塊組成，有食譜的關卡下面還有一個「我的食譜」框。輕點已放好的方塊可以拿掉。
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
  recipeLength = 0,
  condMark = null,
}: Props) {
  const gap = Math.max(9, size * 0.12);//Math.max(6, size * 0.16);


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
          borderRadius: size * 0.18, //0.22
          borderWidth: active ? 4 : 1,
          borderStyle: value ? 'solid' : 'dashed',
          borderColor: active ? candy.gold : value ? 'transparent' : 'rgba(75,42,123,0.5)',
          backgroundColor: value ? 'transparent' : 'rgba(255,255,255,0.55)',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {value ? <CommandBlock cmd={value} size={size - (active ? 8 : 4)} /> : null}
        {(value === 'talk' || value === 'grab' || value === 'if') && (
          // 說話對象（或要拿的食材、「如果」的情況）的小標籤：輕點它來選；輕點方塊其他地方是拿掉方塊
          <Pressable
            onPress={() => {
              if (editable) onPickTarget(index);
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={target ? targetName(target) : value === 'grab' ? strings.game.pickIngredientNone : value === 'if' ? strings.game.pickCondNone : strings.game.pickNone}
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
              {target ? targetName(target) : value === 'grab' ? strings.game.pickIngredientNone : value === 'if' ? strings.game.pickCondNone : strings.game.pickNone}
            </Text>
          </Pressable>
        )}
        {condMark && condMark.slot === index && value === 'if' && (
          // 執行時「如果」的結果：成立 ✓ 綠色、不成立 ✗ 紅色
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -size * 0.14,
              right: -size * 0.14,
              width: size * 0.5,
              height: size * 0.5,
              borderRadius: size * 0.25,
              backgroundColor: condMark.ok ? '#2E9A3B' : '#E8402E',
              borderWidth: 2,
              borderColor: candy.white,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text allowFontScaling={false} style={{ fontSize: size * 0.32, fontWeight: '900', color: candy.white, includeFontPadding: false }}>
              {condMark.ok ? '✓' : '✗'}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  // 「如果／否則」會影響它後面的那一個方塊，所以把它們和後面那一格放進同一個「不換行」的小框，
  // 不會被自動換行拆開。連續的條件、以及「如果…」後面接的「否則…」也連在同一個框裡。
  // 小框不會跨過「重複」「食譜」的邊界（每個區塊各自分組）。
  const isCondCmd = (i: number) => values[i] === 'if' || values[i] === 'else';
  const renderRun = (idxs: number[]) => {
    const out: ReactNode[] = [];
    let p = 0;
    while (p < idxs.length) {
      if (!isCondCmd(idxs[p])) {
        out.push(renderSlot(idxs[p]));
        p++;
        continue;
      }
      const group = [idxs[p]];
      p++;
      while (p < idxs.length) {
        group.push(idxs[p]);
        const last = idxs[p];
        p++;
        if (isCondCmd(last)) continue; // 這一格也是條件，它也要接下一格
        if (p < idxs.length && values[idxs[p]] === 'else') continue; // 「如果…動作」後面接「否則」：連在一起
        break;
      }
      out.push(
        <View
          key={`g${group[0]}`}
          style={{
            flexDirection: 'row',
            flexWrap: 'nowrap',
            alignItems: 'center',
            gap: gap * 0.1,
            padding: 3,
            borderRadius: size * 0.28,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: '#D9A400',
            backgroundColor: 'rgba(255,216,74,0.22)',
          }}>
          {group.map((i) => renderSlot(i))}
        </View>,
      );
    }
    return out;
  };

  let index = 0;
  let repeatIndex = 0;
  const recipeBase = slotCount(layout);

  // 「重複」「重複直到」區塊。第 6 區起，重複裡面可以再放一個「重複」（巢狀，最多兩層）。
  // 空格編號、次數編號都依「由外到內、由上到下」的順序取，和 engine.ts 的 flatSlots、repeatNodes 排的順序一樣。
  const renderBlock = (node: RepeatNode | UntilNode, key: string, depth: number): ReactNode => {
    const isUntil = node.type === 'until';
    const rIndex = node.type === 'repeat' ? repeatIndex++ : -1;
    const choosable = node.type === 'repeat' && node.choose === true;
    const color = isUntil
      ? { border: '#2F8BFF', bg: 'rgba(47,139,255,0.16)', text: '#1B5FD1' }
      : depth > 0
        ? { border: '#E8750A', bg: 'rgba(255,159,28,0.3)', text: '#8F4600' } // 裡面那一層：顏色深一點，看得出是「重複裡面的重複」
        : { border: '#FF9F1C', bg: 'rgba(255,159,28,0.18)', text: '#B35A00' };
    const label = isUntil ? strings.game.untilLabel : strings.game.repeatLabel(times[rIndex] ?? (node.type === 'repeat' ? node.times : 0));
    const fontSize = Math.max(11, size * 0.26);
    const parts: ReactNode[] = [];
    let run: number[] = [];
    const flush = () => {
      if (run.length) parts.push(...renderRun(run));
      run = [];
    };
    node.body.forEach((child, j) => {
      if (child.type === 'slot') run.push(index++);
      else {
        flush();
        parts.push(renderBlock(child, `${key}-${j}`, depth + 1));
      }
    });
    flush();
    return (
      <View
        key={key}
        style={{
          maxWidth: '100%',
          flexShrink: 1,
          borderWidth: 3,
          borderColor: color.border,
          borderRadius: 14,
          backgroundColor: color.bg,
          padding: depth > 0 ? 4 : 6,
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
              paddingHorizontal: fontSize * 1.6,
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: gap * 0.6 }}>{parts}</View>
      </View>
    );
  };

  return (
    <View style={{ width: '100%',gap: gap * 1.4 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap }}>
      {groupTop(layout).map((item, i) => {
        if (item.kind === 'slots') {
          const idxs = item.nodes.map(() => index++);
          return <Fragment key={`t${i}`}>{renderRun(idxs)}</Fragment>;
        }
        return renderBlock(item.node, `r${i}`, 0);
      })}
    </View>
    {recipeLength > 0 && (
      // 我的食譜：自己組一段可以重複使用的方塊，主程式用「食譜」方塊來執行它
      <View
        style={{
          alignSelf: 'stretch',
          maxWidth: '100%',   // 新增
          flexShrink: 1,      // 新增
          borderWidth: 3,
          borderColor: '#B5835A',
          borderRadius: 14,
          backgroundColor: 'rgba(181,131,90,0.16)',
          padding: 6,
          gap: 4,
        }}>
        <Text allowFontScaling={false} style={{ fontSize: Math.max(11, size * 0.26), fontWeight: '900', color: '#8A5E3B', includeFontPadding: false }}>
          {strings.game.recipeTitle}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: gap * 0.6 }}>
          {renderRun(Array.from({ length: recipeLength }, (_, j) => recipeBase + j))}
        </View>
      </View>
    )}
    </View>
  );
}
