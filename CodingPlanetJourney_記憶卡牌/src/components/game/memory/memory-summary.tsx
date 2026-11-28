import { useEffect, useState } from 'react';
import { StatusBar, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatTime, type Score } from '../../../game/memory-game';
import { strings } from '../../../i18n';
import { type BestMap, loadMemoryBest, memoryKey } from '../../../storage/memory-storage';
import { candy } from '../../../theme/candy';
import { Text } from '../app-text';
import { CandyButton } from '../candy-button';

type Props = {
  group: number;
  results: (Score | null)[]; // 這一次玩的每一關成績（沒玩的關卡是 null）
  onAgain: () => void; // 再玩一次（從第 1 關開始）
  onBack: () => void;
};

// 一組 4 個關卡玩完後的成績：每一關這次的翻錯次數與時間，以及最佳成績，還有全部關卡的總時間。
export function MemorySummary({ group, results, onAgain, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const t = strings.memory;
  const [best, setBest] = useState<BestMap>({});

  useEffect(() => {
    let alive = true;
    loadMemoryBest().then((m) => alive && setBest(m));
    return () => {
      alive = false;
    };
  }, []);

  const totalMs = results.reduce((a, r) => a + (r?.ms ?? 0), 0);
  const totalMistakes = results.reduce((a, r) => a + (r?.mistakes ?? 0), 0);
  const font = Math.max(14, Math.min(20, H * 0.05));

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: candy.screenBg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingHorizontal: Math.max(insets.left, insets.right, 12),
      }}>
      <StatusBar hidden />
      <View
        style={{
          width: Math.min(W * 0.9, 560),
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderRadius: 26,
          borderWidth: 4,
          borderColor: candy.gold,
          paddingVertical: 12,
          paddingHorizontal: 16,
          gap: 6,
        }}>
        <Text allowFontScaling={false} style={{ color: candy.gold, fontSize: Math.max(22, H * 0.075), fontWeight: '900', textAlign: 'center' }}>
          {t.summaryTitle(group)}
        </Text>

        <Row cells={['', t.thisTime, t.bestRecord]} font={font * 0.85} head />
        {results.map((r, i) => {
          const b = best[memoryKey(group, i + 1)];
          return (
            <Row
              key={i}
              font={font}
              cells={[
                t.levelLabel(i + 1),
                r ? `${t.mistakesShort(r.mistakes)}　${formatTime(r.ms)}` : '—',
                b ? `${t.mistakesShort(b.mistakes)}　${formatTime(b.ms)}` : '—',
              ]}
            />
          );
        })}
        <Row font={font} cells={[t.total, `${t.mistakesShort(totalMistakes)}　${formatTime(totalMs)}`, '']} total />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <View style={{ flex: 1 }}>
            <CandyButton variant="secondary" label={t.back} onPress={onBack} />
          </View>
          <View style={{ flex: 1.3 }}>
            <CandyButton label={t.again} onPress={onAgain} />
          </View>
        </View>
      </View>
    </View>
  );
}

function Row({ cells, font, head, total }: { cells: string[]; font: number; head?: boolean; total?: boolean }) {
  const color = head ? '#CBB8F0' : total ? candy.gold : candy.white;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: total ? 2 : 0, borderTopColor: 'rgba(255,255,255,0.35)', paddingTop: total ? 4 : 0 }}>
      <Text allowFontScaling={false} style={{ flex: 0.8, color, fontSize: font, fontWeight: '900' }}>
        {cells[0]}
      </Text>
      <Text allowFontScaling={false} numberOfLines={1} style={{ flex: 1.6, color, fontSize: font, fontWeight: '800' }}>
        {cells[1]}
      </Text>
      <Text allowFontScaling={false} numberOfLines={1} style={{ flex: 1.6, color: head ? color : '#CBB8F0', fontSize: font, fontWeight: '800' }}>
        {cells[2]}
      </Text>
    </View>
  );
}
