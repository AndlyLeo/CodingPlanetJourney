import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '../../components/game/app-text';
import { BackIconButton } from '../../components/game/back-icon-button';
import { ZONE_RATIO, ZoneCard } from '../../components/game/zone-card';
import { MEMORY_GROUPS, MEMORY_GROUP_COUNT, isGroupReady } from '../../data/memory-cards';
import { worlds } from '../../data/worlds';
import { strings } from '../../i18n';
import { type BestMap, clearedCount, loadMemoryBest } from '../../storage/memory-storage';
import { loadUnlockedWorldCount } from '../../storage/progress-storage';
import { candy } from '../../theme/candy';

const background = require('../../../assets/images/worlds/world-select-bg.jpg');
const bgSize = Image.resolveAssetSource(background);
const NOTICE_MS = 1500;

// 記憶卡牌的選組畫面：第 N 組在通關第 N 區後解鎖，牌背是第 N+1 區的區域卡圖。
export default function MemorySelectScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const t = strings.memory;

  const [unlockedWorlds, setUnlockedWorlds] = useState(1);
  const [best, setBest] = useState<BestMap>({});
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([loadUnlockedWorldCount(), loadMemoryBest()]).then(([count, map]) => {
        if (!alive) return;
        setUnlockedWorlds(count);
        setBest(map);
      });
      return () => {
        alive = false;
      };
    }, []),
  );
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const cardW = Math.min(W / 3.5, H * 0.72 * ZONE_RATIO);
  const gap = cardW * 0.14;
  const sidePad = Math.max(insets.left, insets.right) + Math.max(56, W * 0.07);
  const bgScale = Math.max(W / bgSize.width, H / bgSize.height);

  // 第 N 組要通關第 N 區（也就是已解鎖到第 N+1 區）才解鎖
  const unlockedGroups = Math.min(MEMORY_GROUP_COUNT, Math.max(0, unlockedWorlds - 1));

  const show = (text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => setNotice(null), NOTICE_MS);
  };

  const onPressGroup = (group: number) => {
    if (group > unlockedGroups) return show(strings.worlds.locked);
    if (!isGroupReady(group)) return show(t.comingSoon);
    router.push(`/memory/${group}`);
  };

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <Image
        source={background}
        style={{
          position: 'absolute',
          left: (W - bgSize.width * bgScale) / 2,
          top: (H - bgSize.height * bgScale) / 2,
          width: bgSize.width * bgScale,
          height: bgSize.height * bgScale,
        }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ height: H, alignItems: 'center', paddingHorizontal: sidePad, paddingBottom: H * 0.06, columnGap: gap }}>
        {Array.from({ length: MEMORY_GROUP_COUNT }, (_, i) => {
          const group = i + 1;
          const back = worlds[group]; // 第 N 組的牌背：第 N+1 區的區域卡圖
          if (!back) return null;
          const open = group <= unlockedGroups && isGroupReady(group);
          return (
            <ZoneCard
              key={group}
              world={back}
              name={t.groupName(group)}
              width={cardW}
              unlocked={open}
              current={group === unlockedGroups && open}
              stars={clearedCount(best, group, MEMORY_GROUPS[i].length)}
              total={MEMORY_GROUPS[i].length}
              label={t.title}
              onPress={() => onPressGroup(group)}
            />
          );
        })}
      </ScrollView>

      <View style={{ position: 'absolute', left: insets.left + 12, top: insets.top + 10 }}>
        <BackIconButton size={48} accessibilityLabel={strings.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>

      {notice && (
        <View pointerEvents="none" style={styles.noticeWrap}>
          <View style={styles.notice}>
            <Text allowFontScaling={false} style={styles.noticeText}>
              {notice}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#8FD4F8', overflow: 'hidden' },
  noticeWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  notice: {
    backgroundColor: 'rgba(75,42,123,0.94)',
    borderColor: candy.white,
    borderWidth: 3,
    borderRadius: 28,
    paddingHorizontal: 32,
    paddingVertical: 14,
  },
  noticeText: { color: candy.white, fontSize: 26, fontWeight: '800' },
});
