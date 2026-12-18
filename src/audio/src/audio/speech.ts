import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

import { strings } from '../i18n';
import {
  loadVoiceEnabled,
  loadVoiceId,
  loadVoiceStyle,
  saveVoiceId,
  saveVoiceStyle,
} from '../storage/settings-storage';
import { duckMusic } from './sound';

// 語音說明（文字轉語音，TTS）。
// 使用 expo-speech。如果目前安裝的 APK 還不包含這個原生模組（需要重新建置才會有），
// 這裡會先檢查，沒有就直接略過，不去載入 expo-speech，APP 不會出錯，只是沒有聲音。

type Voice = { identifier: string; name: string; language: string; quality?: string };

type SpeechModule = {
  speak: (
    text: string,
    options?: {
      language?: string;
      voice?: string;
      rate?: number;
      pitch?: number;
      onStart?: () => void;
      onDone?: () => void;
      onStopped?: () => void;
      onError?: (error: unknown) => void;
    },
  ) => void;
  stop: () => unknown;
  getAvailableVoicesAsync: () => Promise<Voice[]>;
};

// 語音風格：用音調與語速調出比較童趣的聲音（expo-speech 的音調範圍是 0.5 ~ 2.0）。
// 這是把系統語音的音調拉高，不是真正的卡通角色配音。
const VOICE_STYLES = [
  { pitch: 1.0, rate: 0.85 }, // 標準
  { pitch: 1.2, rate: 0.9 }, // 可愛
  { pitch: 1.5, rate: 0.95 }, // 卡通
  { pitch: 1.8, rate: 1.1 }, // 小精靈
];

let cached: SpeechModule | null | undefined;

function getSpeech(): SpeechModule | null {
  if (Platform.OS === 'web') return null;
  if (cached !== undefined) return cached;
  try {
    cached = requireOptionalNativeModule('ExpoSpeech') ? (require('expo-speech') as SpeechModule) : null;
  } catch {
    cached = null;
  }
  return cached;
}

// ---------- 聲音清單 ----------
let voicesCache: Voice[] | null = null;
let webUtterance: SpeechSynthesisUtterance | null = null;

// ---------- 網頁版專用 ----------
// 瀏覽器的 speechSynthesis 和手機 APP 的差異：
//  1. 語音清單是「非同步」載入的，剛打開網頁時 getVoices() 常常是空的，要等 voiceschanged 事件。
//  2. voiceURI 在有些瀏覽器（例如安卓 Chrome）不是唯一的，所以用「voiceURI + 名稱 + 語言」合成一個唯一的身分。
//  3. 清單裡會混有粵語（zh-HK、yue）等其他腔調，這裡只留國語，台灣國語（zh-TW）排最前面。
const webVoiceKey = (v: { voiceURI: string; name: string; lang: string }) => `${v.voiceURI}||${v.name}||${v.lang}`;
const normLang = (lang: string) => lang.toLowerCase().replace(/_/g, '-');
const isChineseLang = (lang: string) => {
  const l = normLang(lang);
  return l === 'zh' || l.startsWith('zh-') || l.startsWith('cmn');
};
// 粵語：語言碼是 yue / zh-hk / zh-yue，或名稱裡有粵語、廣東話、Cantonese、Hong Kong、香港
const isCantonese = (v: { name: string; language: string }) => {
  const l = normLang(v.language);
  return l.startsWith('yue') || l === 'zh-hk' || l.includes('-yue') || /粵|粤|廣東|广东|cantonese|hong ?kong|香港/i.test(v.name);
};

// 等語音清單載入完成（最多等 2 秒），避免在清單還是空的時候就挑聲音
function waitForWebVoices(timeoutMs = 2000): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !window.speechSynthesis) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      synth.removeEventListener?.('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    synth.addEventListener?.('voiceschanged', finish);
    setTimeout(finish, timeoutMs);
  });
}

// 網頁版可以選的聲音：國語、不重複、台灣國語在前
async function listWebVoices(): Promise<Voice[]> {
  if (voicesCache) return voicesCache;
  const raw = await waitForWebVoices();
  const seen = new Set<string>();
  const all: Voice[] = [];
  for (const v of raw) {
    const key = webVoiceKey(v);
    if (seen.has(key)) continue;
    seen.add(key);
    all.push({ identifier: key, name: v.name, language: v.lang, quality: 'Default' });
  }
  const chinese = all.filter((v) => isChineseLang(v.language));
  const mandarin = chinese.filter((v) => !isCantonese(v));
  const pool = (mandarin.length > 0 ? mandarin : chinese).sort(
    (a, b) =>
      Number(normLang(b.language).endsWith('-tw')) - Number(normLang(a.language).endsWith('-tw')) || a.name.localeCompare(b.name),
  );
  if (pool.length > 0) voicesCache = pool; // 清單還是空的就不要快取，下次再試
  return pool;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  // 語音清單之後又有變動（例如分批載入）時，清掉快取，下次重新整理清單
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    voicesCache = null;
  });
  // 方便在瀏覽器的 Console 查看：__zhVoices()
  (window as unknown as { __zhVoices?: () => string[] }).__zhVoices = () =>
    window.speechSynthesis.getVoices().map((v) => `${v.name} | ${v.lang} | ${v.voiceURI}`);
}

// 取得手機上符合目前語言（繁體中文）的語音，品質較好的排在前面
export async function listVoices(): Promise<Voice[]> {
  if (Platform.OS === 'web') return listWebVoices();
  if (voicesCache) return voicesCache;
  try {
    let all: Voice[];
    {
      const speech = getSpeech();
      if (!speech) return [];
      all = await speech.getAvailableVoicesAsync();
    }
    const [base, region] = strings.speechLanguage.toLowerCase().split('-');
    const bases = base === 'zh' ? ['zh', 'cmn'] : [base];
    const languageMatches = all.filter((v) => {
      const lang = v.language.toLowerCase().replace(/_/g, '-');
      return bases.some((b) => lang.startsWith(`${b}-`) || lang === b);
    });
    const regionMatches = region
      ? languageMatches.filter((v) => v.language.toLowerCase().replace(/_/g, '-').endsWith(`-${region}`))
      : languageMatches;
    const matchingVoices = (regionMatches.length > 0 ? regionMatches : languageMatches).sort(
      (a, b) => Number(b.quality === 'Enhanced') - Number(a.quality === 'Enhanced') || a.name.localeCompare(b.name),
    );
    if (matchingVoices.length > 0 || Platform.OS !== 'web') {
      voicesCache = matchingVoices;
    }
    return matchingVoices;
  } catch (error) {
    console.warn('listVoices error:', error);
    if (Platform.OS !== 'web') voicesCache = [];
  }
  return voicesCache ?? [];
}

// 沒有手動選擇聲音時，預設使用清單中的第幾個（從 1 開始，順序與設定頁「聲音」按鈕顯示的 n/總數相同）。
// 清單少於這個數量的裝置，會改用品質較好的聲音，再不行就交給系統預設。
const DEFAULT_VOICE_NUMBER = 7;

// 實際使用的聲音：使用者選的；沒選（預設）時使用上面指定的那一個
async function pickVoiceId(): Promise<string | undefined> {
  const voices = await listVoices();
  const chosen = await loadVoiceId();
  if (chosen && voices.some((v) => v.identifier === chosen)) return chosen;
  if (Platform.OS === 'web') return voices[0]?.identifier; // 網頁版：清單第 1 個（台灣國語優先，已排除粵語）
  return voices[DEFAULT_VOICE_NUMBER - 1]?.identifier ?? voices.find((v) => v.quality === 'Enhanced')?.identifier;
}

// ---------- 唸出文字 ----------
// 會先停掉正在唸的內容；使用者在設定中關閉語音說明時不會唸。
export async function speak(text: string): Promise<void> {
  if (!text) return;
  if (!(await loadVoiceEnabled())) return;
  try {
    const voice = await pickVoiceId();
    const style = VOICE_STYLES[await loadVoiceStyle()] ?? VOICE_STYLES[1];
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
        console.warn('Web Speech Synthesis is not available in this browser.');
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const availableVoices = synth.getVoices();
      let selectedVoice = voice ? availableVoices.find((item) => webVoiceKey(item) === voice) : undefined;
      if (!selectedVoice) {
        const first = (await listWebVoices())[0];
        selectedVoice = first ? availableVoices.find((item) => webVoiceKey(item) === first.identifier) : undefined;
      }
      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else {
        utterance.lang = strings.speechLanguage;
      }
      utterance.rate = style.rate;
      utterance.pitch = style.pitch;
      utterance.onstart = () => {
        if (webUtterance === utterance) duckMusic(true);
      };
      const finish = () => {
        if (webUtterance === utterance) {
          webUtterance = null;
          duckMusic(false);
        }
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      webUtterance = utterance;
      synth.speak(utterance);
      return;
    }

    const speech = getSpeech();
    if (!speech) return;
    speech.stop();
    // 說話時壓低背景音樂，說完（或被中斷）再恢復
    speech.speak(text, {
      language: strings.speechLanguage,
      ...(voice ? { voice } : {}),
      rate: style.rate,
      pitch: style.pitch,
      onStart: () => duckMusic(true),
      onDone: () => duckMusic(false),
      onStopped: () => duckMusic(false),
      onError: () => duckMusic(false),
    });
  } catch (error) {
    if (Platform.OS === 'web') {
      console.warn('Web speech playback error:', error);
    }
  }
}

export function stopSpeaking(): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    webUtterance = null;
    duckMusic(false);
    return;
  }
  try {
    getSpeech()?.stop();
  } catch {
    // 略過
  }
}

// ---------- 設定頁：換聲音 ----------
async function labelFor(id: string): Promise<string> {
  if (!id) return strings.settings.voiceAuto;
  const voices = await listVoices();
  const index = voices.findIndex((v) => v.identifier === id);
  return index < 0 ? strings.settings.voiceAuto : `${index + 1}/${voices.length}`;
}

export async function currentVoiceLabel(): Promise<string> {
  return labelFor(await loadVoiceId());
}

// 依序切換：自動 → 第 1 個 → 第 2 個 …… → 回到自動，並用新的聲音唸一句話試聽
export async function cycleVoice(): Promise<string> {
  const voices = await listVoices();
  const current = await loadVoiceId();
  const ids = ['', ...voices.map((v) => v.identifier)];
  const next = ids[(Math.max(0, ids.indexOf(current)) + 1) % ids.length];
  await saveVoiceId(next);
  await speak(strings.settings.voiceSample);
  return labelFor(next);
}

// ---------- 設定頁：換音調風格 ----------
export async function currentVoiceStyleLabel(): Promise<string> {
  return strings.settings.voiceStyleNames[await loadVoiceStyle()] ?? strings.settings.voiceStyleNames[1];
}

// 依序切換：標準 → 可愛 → 卡通 → 小精靈 → 標準，並用新的風格唸一句話試聽
export async function cycleVoiceStyle(): Promise<string> {
  const next = ((await loadVoiceStyle()) + 1) % VOICE_STYLES.length;
  await saveVoiceStyle(next);
  await speak(strings.settings.voiceSample);
  return strings.settings.voiceStyleNames[next];
}
