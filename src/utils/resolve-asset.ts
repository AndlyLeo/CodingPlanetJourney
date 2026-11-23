import { Image, ImageSourcePropType } from 'react-native';

export function safeResolveAssetSource(source: ImageSourcePropType) {
  if (typeof Image?.resolveAssetSource === 'function') {
    return Image.resolveAssetSource(source);
  }
  // 在 Node.js / SSR 打包掃描階段回傳預設尺寸，避免崩潰
  return { width: 1, height: 1, uri: '', scale: 1 };
}