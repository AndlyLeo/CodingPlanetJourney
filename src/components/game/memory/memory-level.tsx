import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StatusBar, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSfx } from '../../../audio/sound';
import { type MemoryGrid, backImageOf, poolOfGroup } from '../../../data/memory-cards';
import { worlds } from '../../../data/worlds';
import {
  type GameState,
  type Score,
  buildDeck,
  formatTime,
  initialState,
  memorizeSeconds,
  resolvePending,
  tapCard,
} from '../../../game/memory-game';
import { strings } from '../../../i18n';
import { loadMemoryBest, memoryKey, recordMemoryResult } from '../../../storage/memory-storage';
import { candy } from '../../../theme/candy';
import { Text } from '../app-text';
import { BackIconButton } from '../back-icon-button';
import { CandyButton } from '../candy-button';
import { ZONE_RATIO } from '../zone-card';
import { MemoryCard } from './memory-card';

type Props = {
  group: number; // 第幾組（1 ~ 8）
  level: number; // 第幾關（1 ~ 4）
  grid: MemoryGrid;
  isLast: boolean; // 是不是這一組的最後一關
  onNext: (score: Score) => void; // 玩完按「下一關」或「看成績」
  onReplay: () => void; // 重玩這一關
  onBack: () => void; // 返回
};

const MATCH_MS = 550; // 配對成功後，多久讓兩張牌消失
const MISMATCH_MS = 900; // 配錯後，多久把兩張牌翻回去

// 記憶卡牌的一個關卡：先亮牌讓小朋友記憶，時間到蓋起來，連翻兩張配對，全部配完就過關。
// 計時從牌蓋起來、可以開始翻牌的那一刻開始算（記憶時間不算）。
export function MemoryLevel({ group, level, grid, isLast, onNext, onReplay, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const t = strings.memory;
  const count = grid.rows * grid.cols;

  const deck = useMemo(() => buildDeck(poolOfGroup(group), count / 2), [group, count]);
  const back = backImageOf(group);
  const backColor = worlds[group]?.cardColor ?? '#7CCBF4';

  const [phase, setPhase] = useState<'memorize' | 'play' | 'done'>('memorize');
  const [left, setLeft] = useState(memorizeSeconds(count));
  const [gs, setGs] = useState<GameState>(() => initialState(count));
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState<Score | undefined>();
  const [outcome, setOutcome] = useState<{ score: Score; best: Score; isNew: boolean } | null>(null);

  const gsRef = useRef(gs);
  const aliveRef = useRef(true);
  const acc = useRef(0); // 已累計的遊玩毫秒數
  const since = useRef<number | null>(null); // 目前這一段計時的開始時間（App 在背景時為 null）
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    aliveRef.current = true;
    loadMemoryBest().then((m) => aliveRef.current && setBest(m[memoryKey(group, level)]));
    return () => {
      aliveRef.current = false;
      timers.current.forEach(clearTimeout);
    };
  }, [group, level]);

  // 記憶倒數
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0 && phase === 'memorize') setPhase('play');
  }, [left, phase]);

  // 遊玩計時：App 切到背景就暫停，不會把離開的時間算進去
  useEffect(() => {
    if (phase !== 'play') return;
    acc.current = 0;
    since.current = Date.now();
    const read = () => acc.current + (since.current !== null ? Date.now() - since.current : 0);
    const id = setInterval(() => setElapsed(read()), 200);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (since.current === null) since.current = Date.now();
      } else if (since.current !== null) {
        acc.current += Date.now() - since.current;
        since.current = null;
      }
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [phase]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(
      setTimeout(() => {
        if (aliveRef.current) fn();
      }, ms),
    );
  };

  const finish = (st: GameState) => {
    const ms = Math.round(acc.current + (since.current !== null ? Date.now() - since.current : 0));
    since.current = null;
    acc.current = ms;
    setElapsed(ms);
    setPhase('done');
    playSfx('win');
    const score: Score = { mistakes: st.mistakes, ms };
    recordMemoryResult(group, level, score)
      .then((r) => aliveRef.current && setOutcome({ score, best: r.best, isNew: r.isNew }))
      .catch(() => aliveRef.current && setOutcome({ score, best: score, isNew: false }));
  };

  const onTap = (i: number) => {
    if (phase !== 'play') return;
    const r = tapCard(deck, gsRef.current, i);
    if (r.event === 'ignore') return;
    gsRef.current = r.state;
    setGs(r.state);
    playSfx('tap');
    if (r.event === 'flip') return;
    later(() => playSfx(r.event === 'match' ? 'gem' : 'bump'), 260);
    later(() => {
      const res = resolvePending(gsRef.current);
      gsRef.current = res.state;
      setGs(res.state);
      if (res.finished) finish(res.state);
    }, r.event === 'match' ? MATCH_MS : MISMATCH_MS);
  };

  // ---------- 版面 ----------
  const padX = Math.max(insets.left, insets.right, 8) + 10;
  const hudH = Math.min(64, Math.max(46, H * 0.15));
  const hudTop = Math.max(insets.top, 6) + 4;
  const boardTop = hudTop + hudH + 6;
  const availW = W - padX * 2;
  const availH = H - boardTop - Math.max(insets.bottom, 6) - 6;
  const gap = Math.max(6, Math.min(12, availW / 60));
  const maxH = (availH - gap * (grid.rows - 1)) / grid.rows;
  const maxW = (availW - gap * (grid.cols - 1)) / grid.cols;
  const cardW = Math.max(30, Math.min(maxW, maxH * ZONE_RATIO, H * 0.55 * ZONE_RATIO));
  const cardH = cardW / ZONE_RATIO;
  const boardW = cardW * grid.cols + gap * (grid.cols - 1);
  const boardH = cardH * grid.rows + gap * (grid.rows - 1);
  const pillFont = Math.max(13, Math.min(19, hudH * 0.34));

  const bestText = best ? `${t.mistakes(best.mistakes)}  ${formatTime(best.ms)}` : t.none;

  return (
    <View style={{ flex: 1, backgroundColor: candy.screenBg }}>
      <StatusBar hidden />

      {/* 上方：返回、關卡、翻錯次數、計時、最佳成績、重玩 */}
      <View style={{ position: 'absolute', left: padX, right: padX, top: hudTop, height: hudH, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <BackIconButton size={Math.min(hudH, 52)} accessibilityLabel={t.back} onPress={onBack} />
        <Pill text={`${t.groupName(group)} ${t.levelLabel(level)}`} font={pillFont} height={hudH * 0.72} />
        {phase === 'memorize' ? (
          <Pill text={`${t.memorize} ${Math.max(left, 0)}`} font={pillFont} height={hudH * 0.72} highlight />
        ) : (
          <>
            <Pill text={t.mistakes(gs.mistakes)} font={pillFont} height={hudH * 0.72} />
            <Pill text={`⏱ ${formatTime(elapsed)}`} font={pillFont} height={hudH * 0.72} />
          </>
        )}
        <Pill text={`${t.best} ${bestText}`} font={pillFont * 0.9} height={hudH * 0.72} soft />
        <View style={{ flex: 1 }} />
        <View style={{ minWidth: 84 }}>
          <CandyButton variant="secondary" label={t.replay} onPress={onReplay} />
        </View>
      </View>

      {/* 牌 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: boardTop, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: boardW, height: boardH }}>
          {deck.map((card, i) => {
            const r = Math.floor(i / grid.cols);
            const c = i % grid.cols;
            return (
              <View key={card.uid} style={{ position: 'absolute', left: c * (cardW + gap), top: r * (cardH + gap) }}>
                <MemoryCard
                  width={cardW}
                  height={cardH}
                  faceUp={phase === 'memorize' || gs.up[i]}
                  gone={gs.gone[i]}
                  image={card.image as number}
                  back={back}
                  backColor={backColor}
                  disabled={phase !== 'play'}
                  onPress={() => onTap(i)}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* 過關：這次成績與最佳成績 */}
      {phase === 'done' && outcome && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(30,15,60,0.62)', alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: Math.min(W * 0.8, 460),
              backgroundColor: candy.screenBg,
              borderRadius: 26,
              borderWidth: 4,
              borderColor: candy.gold,
              paddingVertical: 14,
              paddingHorizontal: 18,
              alignItems: 'center',
              gap: 6,
            }}>
            <Text allowFontScaling={false} style={{ color: candy.gold, fontSize: 28, fontWeight: '900' }}>
              {t.win}
            </Text>
            {outcome.isNew && (
              <Text allowFontScaling={false} style={{ color: candy.star, fontSize: 18, fontWeight: '900' }}>
                ★ {t.newBest}
              </Text>
            )}
            <ScoreLine label={t.thisTime} score={outcome.score} />
            <ScoreLine label={t.bestRecord} score={outcome.best} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8, alignSelf: 'stretch' }}>
              <View style={{ flex: 1 }}>
                <CandyButton variant="secondary" label={t.replay} onPress={onReplay} />
              </View>
              <View style={{ flex: 1.3 }}>
                <CandyButton label={isLast ? t.seeResults : t.next} onPress={() => onNext(outcome.score)} />
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

function Pill({ text, font, height, highlight, soft }: { text: string; font: number; height: number; highlight?: boolean; soft?: boolean }) {
  return (
    <View
      style={{
        height,
        paddingHorizontal: 10,
        borderRadius: height / 2,
        backgroundColor: highlight ? candy.gold : soft ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.88)',
        justifyContent: 'center',
      }}>
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: font, fontWeight: '900', color: highlight ? candy.ink : soft ? candy.white : candy.ink }}>
        {text}
      </Text>
    </View>
  );
}

function ScoreLine({ label, score }: { label: string; score: Score }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Text allowFontScaling={false} style={{ color: '#CBB8F0', fontSize: 18, fontWeight: '800', minWidth: 76 }}>
        {label}
      </Text>
      <Text allowFontScaling={false} style={{ color: candy.white, fontSize: 20, fontWeight: '900' }}>
        {strings.memory.mistakes(score.mistakes)}　{formatTime(score.ms)}
      </Text>
    </View>
  );
}
