import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { levelCountOf } from '../data/level-defs';

import { Text } from '../components/game/app-text';
import { CandyButton } from '../components/game/candy-button';
import { LockIcon } from '../components/game/lock-icon';
import { ComingSoonScreen, ComingSoonSlot } from '../components/game/coming-soon-screen';
import {
  currentVoiceLabel,
  currentVoiceStyleLabel,
  cycleVoice,
  cycleVoiceStyle,
  stopSpeaking,
} from '../audio/speech';
import { getLevelTrack, setLevelTrack, setMusicEnabled, setSfxEnabled } from '../audio/sound';
import { LEVEL_TRACKS, isTrackUnlocked } from '../data/music-tracks';
import { WORLD_COUNT } from '../data/worlds';
import { strings } from '../i18n';
import {
  completeNextLevel,
  jumpToLevel,
  loadLevelStars,
  loadUnlockedWorldCount,
  resetWorldProgress,
  unlockNextWorld,
} from '../storage/progress-storage';
import {
  loadMusicEnabled,
  loadSfxEnabled,
  loadVoiceEnabled,
  saveVoiceEnabled,
} from '../storage/settings-storage';

// 暫時的設定頁：「選擇外觀」入口，加上測試用的進度按鈕。正式設定頁會取代這個檔案。
export default function SettingsScreen() {
  const router = useRouter();
  const [worldCount, setWorldCount] = useState(1);
  const [doneLevels, setDoneLevels] = useState(0);
  const [testWorld, setTestWorld] = useState('01'); // 測試功能操作的區域（目前已解鎖的最後一區）
  const params = useLocalSearchParams<{ world?: string }>();
  // 從哪一區的地圖進入設定，就預設測試那一區
  const focusWorld = useRef<string | null>(params.world ? String(params.world).padStart(2, '0') : null);
  const pickInit = useRef(false);
  const [totalLevels, setTotalLevels] = useState(12);
  const [pickWorld, setPickWorld] = useState('01'); // 「跳到」功能選的區域
  const [pickLevel, setPickLevel] = useState(1); // 「跳到」功能選的關卡
  const [voice, setVoice] = useState(true);
  const [voiceLabel, setVoiceLabel] = useState(strings.settings?.voiceAuto ?? '自動');
  const [styleLabel, setStyleLabel] = useState(strings.settings?.voiceStyleNames?.[1] ?? '');
  const [sfx, setSfx] = useState(true);
  const [music, setMusic] = useState(true);
  const [track, setTrack] = useState(getLevelTrack());
  const [trackNote, setTrackNote] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const idOf = (n: number) => String(n).padStart(2, '0');
    const count = await loadUnlockedWorldCount();

    // 測試功能操作的區域：從地圖進來就用那一區；否則用已解鎖區域裡第一個還沒完成的
    let worldId = idOf(count);
    const focus = focusWorld.current;
    if (focus && Number(focus) <= count) {
      worldId = focus;
    } else {
      for (let i = 1; i <= count; i++) {
        if ((await loadLevelStars(idOf(i))).some((s) => s < 1)) {
          worldId = idOf(i);
          break;
        }
      }
    }

    const stars = await loadLevelStars(worldId);
    setWorldCount(count);
    setTestWorld(worldId);
    setDoneLevels(stars.filter((s) => s >= 1).length);
    setTotalLevels(stars.length);

    // 第一次進入時，「跳到」功能預設選目前這一區與第一個還沒完成的關卡
    if (!pickInit.current) {
      pickInit.current = true;
      const firstOpen = stars.findIndex((s) => s < 1);
      setPickWorld(worldId);
      setPickLevel(firstOpen >= 0 ? firstOpen + 1 : 1);
    }

    setVoice(await loadVoiceEnabled());
    setVoiceLabel(await currentVoiceLabel());
    setStyleLabel(await currentVoiceStyleLabel());
    setSfx(await loadSfxEnabled());
    setMusic(await loadMusicEnabled());
    setTrack(getLevelTrack());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // 輔助安全格式化函式：若 i18n 尚未定義對應函式或為字串時自動防呆
  const formatText = (
    fnOrStr: ((...args: any[]) => string) | string | undefined,
    fallback: string,
    ...args: any[]
  ): string => {
    if (typeof fnOrStr === 'function') return fnOrStr(...args);
    if (typeof fnOrStr === 'string') return fnOrStr;
    return fallback;
  };

  return (
    <ComingSoonScreen
      title={strings.settings?.title ?? '設定'}
      message={`${formatText(
        strings.settings?.unlockStatus,
        `已解鎖區域：${worldCount} / ${WORLD_COUNT}`,
        worldCount,
        WORLD_COUNT,
      )}\n${formatText(
        strings.settings?.levelStatusWorld,
        `第 ${Number(testWorld)} 區進度：${doneLevels} / ${totalLevels}`,
        Number(testWorld),
        doneLevels,
        totalLevels,
      )}`}>
      <ComingSoonSlot>
        <CandyButton
          label={strings.settings?.chooseLook ?? '選擇外觀'}
          onPress={() => router.push('/character-select')}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={voice ? (strings.settings?.voiceOn ?? '語音：開') : (strings.settings?.voiceOff ?? '語音：關')}
          variant={voice ? 'primary' : 'secondary'}
          onPress={async () => {
            const next = !voice;
            setVoice(next);
            await saveVoiceEnabled(next);
            if (!next) stopSpeaking?.();
          }}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={formatText(
            strings.settings?.testWorldLabel,
            `區域：${Number(pickWorld)}`,
            Number(pickWorld),
          )}
          variant="secondary"
          onPress={() => {
            const next = (Number(pickWorld) % WORLD_COUNT) + 1;
            setPickWorld(String(next).padStart(2, '0'));
            setPickLevel(1);
          }}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={formatText(
            strings.settings?.testLevelLabel,
            `關卡：${pickLevel}`,
            pickLevel,
          )}
          variant="secondary"
          onPress={() => {
            const total = typeof levelCountOf === 'function' ? levelCountOf(pickWorld) : 12;
            setPickLevel((l) => (l % Math.max(1, total)) + 1);
          }}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={formatText(
            strings.settings?.jumpTo,
            `跳到 ${Number(pickWorld)}-${pickLevel}`,
            Number(pickWorld),
            pickLevel,
          )}
          onPress={async () => {
            focusWorld.current = pickWorld;
            await jumpToLevel(pickWorld, pickLevel);
            await refresh();
          }}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={formatText(
            strings.settings?.voiceChange,
            `語音：${voiceLabel}`,
            voiceLabel,
          )}
          variant="secondary"
          onPress={async () => setVoiceLabel(await cycleVoice())}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={formatText(
            strings.settings?.voiceStyle,
            `語氣：${styleLabel}`,
            styleLabel,
          )}
          variant="secondary"
          onPress={async () => setStyleLabel(await cycleVoiceStyle())}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={sfx ? (strings.settings?.sfxOn ?? '音效：開') : (strings.settings?.sfxOff ?? '音效：關')}
          variant={sfx ? 'primary' : 'secondary'}
          onPress={async () => {
            const next = !sfx;
            setSfx(next);
            await setSfxEnabled(next);
          }}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={music ? (strings.settings?.musicOn ?? '音樂：開') : (strings.settings?.musicOff ?? '音樂：關')}
          variant={music ? 'primary' : 'secondary'}
          onPress={async () => {
            const next = !music;
            setMusic(next);
            await setMusicEnabled(next);
          }}
        />
      </ComingSoonSlot>
      <View style={{ width: '100%', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>
          {strings.settings?.levelMusic ?? '關卡音樂'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {LEVEL_TRACKS.map((t) => {
            const unlocked = isTrackUnlocked(t.id, worldCount);
            const selected = track === t.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={formatText(strings.settings?.trackLabel, t.id, t.id)}
                onPress={async () => {
                  if (!unlocked) {
                    setTrackNote(
                      formatText(
                        strings.settings?.trackLocked,
                        `第 ${t.unlockWorld} 區解鎖`,
                        t.unlockWorld,
                      ),
                    );
                    return;
                  }
                  setTrackNote(null);
                  setTrack(t.id);
                  await setLevelTrack(t.id);
                }}
                style={{
                  minWidth: 96,
                  height: 48,
                  borderRadius: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: !unlocked ? '#7B7F8A' : selected ? '#FF9F1C' : '#FFD166',
                  borderWidth: selected ? 3 : 0,
                  borderColor: '#FFFFFF',
                  paddingHorizontal: 12,
                }}>
                {unlocked ? (
                  <Text style={{ color: selected ? '#FFFFFF' : '#4B2A7B', fontSize: 16, fontWeight: '800' }}>
                    {formatText(strings.settings?.trackLabel, t.id, t.id)}
                  </Text>
                ) : (
                  <LockIcon size={20} variant="silver" />
                )}
              </Pressable>
            );
          })}
        </View>
        {trackNote ? <Text style={{ color: '#FFE23A', fontSize: 14, fontWeight: '800' }}>{trackNote}</Text> : null}
      </View>
      <ComingSoonSlot>
        <CandyButton
          label={strings.settings?.completeLevel ?? '完成下一關'}
          variant="secondary"
          onPress={() => completeNextLevel(testWorld).then(refresh)}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={strings.settings?.unlockNext ?? '解鎖下一區'}
          variant="secondary"
          onPress={() => unlockNextWorld().then(refresh)}
        />
      </ComingSoonSlot>
      <ComingSoonSlot>
        <CandyButton
          label={strings.settings?.resetUnlock ?? '重設進度'}
          variant="secondary"
          onPress={() => resetWorldProgress().then(refresh)}
        />
      </ComingSoonSlot>
    </ComingSoonScreen>
  );
}
