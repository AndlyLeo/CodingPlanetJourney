import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// 只在「網頁版」使用的根頁面（平板用瀏覽器開啟、或加到主畫面時）。手機／平板上的原生 APP 不會用到這個檔案。
// 目的：固定畫面大小（不縮放、不下拉重新整理、不選取文字），並讓遊戲背景色填滿整個視窗。
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="zh-TW">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#4B2A7B" />
        <title>CodingPlanetJourney</title>
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `html,body{background:#4B2A7B;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
