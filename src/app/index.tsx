import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMusic } from '../audio/use-music';
import { Text } from '../components/game/app-text';
import { CandyButton } from '../components/game/candy-button';
import { LockIcon } from '../components/game/lock-icon';
import { strings } from '../i18n';
import { loadUnlockedWorldCount } from '../storage/progress-storage';
import { candy } from '../theme/candy';

// 三層結構：背景層（純背景）→ 標題 logo 層（透明 PNG）→ 按鈕層（程式繪製，文字來自語系檔）
const background = require('../../assets/images/home/welcome-bg-clean.png');
const titleLogo = require('../../assets/images/home/title-logo.png');

const bgSize = Image.resolveAssetSource(background);
const logoSize = Image.resolveAssetSource(titleLogo);
const logoRatio = logoSize.width / logoSize.height;
const NOTICE_MS = 1500; // 「尚未解鎖」提示的顯示時間
const PHONE_LOGO_SCALE = 1.25; // 手機的 LOGO 放大倍率
const PHONE_MINI_FLEX = 1.5 * 1.5; // 手機的小遊戲按鈕寬度比例（原本是 1.5，加長 50%）

export default function WelcomeScreen() {
  const router = useRouter();
  useMusic('welcome');
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isPhone = Math.min(width, height) < 600;

  // 小遊戲（記憶卡牌）：通關第 1 區後解鎖。每次回到首頁都重新檢查。
  const [miniUnlocked, setMiniUnlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadUnlockedWorldCount().then((count) => alive && setMiniUnlocked(count >= 2));
      return () => {
        alive = false;
      };
    }, []),
  );
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    [],
  );
  const onPressMini = () => {
    if (miniUnlocked) {
      router.push('/memory');
      return;
    }
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(strings.worlds.locked);
    noticeTimer.current = setTimeout(() => setNotice(null), NOTICE_MS);
  };

  // 背景主體在左右兩側，標題與按鈕放在中央欄，避開主體。
  const columnWidth = Math.min(width * 0.55, 520);
  const bgScale = Math.max(width / bgSize.width, height / bgSize.height);

  return (
    <View style={styles.root}>
      {/* 背景：等比例放大到填滿畫面，多出的邊緣置中裁切 */}
      <Image
        source={background}
        style={{
          position: 'absolute',
          left: (width - bgSize.width * bgScale) / 2,
          top: (height - bgSize.height * bgScale) / 2,
          width: bgSize.width * bgScale,
          height: bgSize.height * bgScale,
        }}
      />
      <StatusBar hidden />
      <View
        style={[
          styles.center,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <View style={{ width: columnWidth, alignItems: 'center', gap: 20 }}>
          <Image
            source={titleLogo}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={strings.welcome.logoLabel}
            style={{
              width: isPhone ? `${PHONE_LOGO_SCALE * 100}%` : '100%',
              aspectRatio: logoRatio,
              maxHeight: height * 0.42 * (isPhone ? PHONE_LOGO_SCALE : 1),
            }}

          />
          <View style={styles.buttonRow}>
            <View style={styles.primarySlot}>
              <CandyButton label={strings.welcome.start} onPress={() => router.push('/worlds')} />
            </View>
            <View style={[styles.miniSlot, isPhone && { flex: PHONE_MINI_FLEX }]}>
              <CandyButton
                variant="secondary"
                label={strings.welcome.minigame}
                accessibilityLabel={miniUnlocked ? strings.welcome.minigame : `${strings.welcome.minigame}，${strings.worlds.locked}`}
                icon={miniUnlocked ? undefined : <LockIcon size={26} variant="silver" />}
                onPress={onPressMini}
              />
            </View>
            <View style={styles.secondarySlot}>
              <CandyButton
                variant="secondary"
                label={strings.welcome.settings}
                onPress={() => router.push('/settings')}
              />
            </View>
          </View>
        </View>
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
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  buttonRow: { flexDirection: 'row', width: '100%', gap: 12, alignItems: 'flex-start' },
  primarySlot: { flex: 3 },
  miniSlot: { flex: 1.5 },
  secondarySlot: { flex: 2 },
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
