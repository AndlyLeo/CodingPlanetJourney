import * as Speech from 'expo-speech';

let speechDisabled = false;

export async function safeSpeak(
  text: string,
  options?: Speech.SpeechOptions,
) {
  if (!text || speechDisabled) return;

  try {
    // 先確認系統 TTS 是否有可用的語音，避免空值例外
    const voices = await Speech.getAvailableVoicesAsync();
    if (!voices || voices.length === 0) return;

    // 避免連點或上一句還沒唸完就疊音
    const speaking = await Speech.isSpeakingAsync();
    if (speaking) {
      await Speech.stop();
    }

    Speech.speak(text, {
      language: 'zh-TW',
      rate: 0.95,
      ...options,
    });
  } catch {
    // 若平板系統 TTS 異常，直接靜音降級，避免拖垮整個關卡
    speechDisabled = true;
  }
}

export async function safeStopSpeak() {
  try {
    await Speech.stop();
  } catch {
    // 忽略停止時的例外
  }
}