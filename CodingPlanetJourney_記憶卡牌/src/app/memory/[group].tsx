import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { useMusic } from '../../audio/use-music';
import { ComingSoonScreen } from '../../components/game/coming-soon-screen';
import { MemoryLevel } from '../../components/game/memory/memory-level';
import { MemorySummary } from '../../components/game/memory/memory-summary';
import { MEMORY_GROUPS } from '../../data/memory-cards';
import type { Score } from '../../game/memory-game';
import { strings } from '../../i18n';

// 記憶卡牌：一組 4 個關卡，依序玩完後顯示各關成績。網址的 group 是組別編號（1 ~ 8）。
export default function MemoryGroupScreen() {
  const router = useRouter();
  const { group } = useLocalSearchParams<{ group: string }>();
  const g = Number(group);
  const levels = MEMORY_GROUPS[g - 1];

  const [levelIndex, setLevelIndex] = useState(0);
  const [attempt, setAttempt] = useState(0); // 重玩時加 1，讓這一關重新發牌
  const [results, setResults] = useState<(Score | null)[]>(() => (levels ?? []).map(() => null));
  useMusic('level');

  if (!levels) return <ComingSoonScreen title={strings.memory.title} />;

  const goHome = () => router.replace('/'); // 返回主畫面

  if (levelIndex >= levels.length) {
    return (
      <MemorySummary
        group={g}
        results={results}
        onAgain={() => {
          setResults(levels.map(() => null));
          setLevelIndex(0);
          setAttempt((a) => a + 1);
        }}
        onBack={goHome}
      />
    );
  }

  return (
    <MemoryLevel
      key={`${levelIndex}-${attempt}`}
      group={g}
      level={levelIndex + 1}
      grid={levels[levelIndex]}
      isLast={levelIndex === levels.length - 1}
      onNext={(score) => {
        setResults((prev) => prev.map((r, i) => (i === levelIndex ? score : r)));
        setLevelIndex((i) => i + 1);
      }}
      onReplay={() => setAttempt((a) => a + 1)}
      onBack={goHome}
    />
  );
}
