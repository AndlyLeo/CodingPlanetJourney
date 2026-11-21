import type { ImageSourcePropType } from 'react-native';

// 區域內部地圖。圖片檔名規則：assets/images/worlds/map-1.png、map-2.png ……
// 地圖圖片只放場景；關卡圓盤、關卡編號、星星、設定與返回按鈕都由程式繪製。
// 關卡點的位置單位是「地圖圖片的像素」（以 1672 × 941 量出），
// 程式會依螢幕大小自動換算。每個區域的關卡位置不同，各自設定在這裡。

export type WorldMapDef = {
  image: ImageSourcePropType;
  nodes: { level: number; x: number; y: number }[]; // 關卡圓盤中心
};

export const worldMaps: Record<string, WorldMapDef> = {
  '01': {
    image: require('../../assets/images/worlds/map-1.png'),
    nodes: [
      { level: 1, x: 190, y: 492 },
      { level: 2, x: 453, y: 428 },
      { level: 3, x: 643, y: 312 },
      { level: 4, x: 862, y: 337 },
      { level: 5, x: 1093, y: 357 },
      { level: 6, x: 1345, y: 342 },
      { level: 7, x: 1460, y: 476 },
      { level: 8, x: 1437, y: 659 },
      { level: 9, x: 1140, y: 676 },
      { level: 10, x: 858, y: 720 },
      { level: 11, x: 608, y: 766 },
      { level: 12, x: 311, y: 748 },
    ],
  },
  // 第 2 區「動物歡樂島」：沿著石階路從左上角出發，過石橋（第 10 關），到右下角的派對大門。
  // 座標是依地圖圖片估算的，如果圓盤沒有剛好落在石板路上，直接微調 x、y 即可。
  '02': {
    image: require('../../assets/images/worlds/map-2.png'),
    nodes: [
      { level: 1, x: 130, y: 295 },
      { level: 2, x: 295, y: 325 },
      { level: 3, x: 440, y: 340 },
      { level: 4, x: 610, y: 365 },
      { level: 5, x: 580, y: 530 },
      { level: 6, x: 760, y: 540 },
      { level: 7, x: 960, y: 535 },
      { level: 8, x: 1150, y: 480 },
      { level: 9, x: 1350, y: 535 },
      { level: 10, x: 1540, y: 650 },
      { level: 11, x: 1325, y: 750 },
      { level: 12, x: 1120, y: 770 },
    ],
  },
  // 第 3 區「海底珊瑚王國」（10 關）：從左邊的石拱門出發，沿沙路過木橋，到右上角的海底城堡大門。
  // 座標是依 map-3.png 估算的（相鄰關卡約相距 125 ~ 175 像素），如果圓盤沒有剛好落在沙路上，直接微調 x、y 即可。
  '03': {
    image: require('../../assets/images/worlds/map-3.png'),
    nodes: [
      { level: 1, x: 1310, y: 555 },
      { level: 2, x: 360, y: 500 },
      { level: 3, x: 825, y: 505 },
      { level: 4, x: 800, y: 282 },
      { level: 5, x: 1215, y: 800 },
      { level: 6, x: 950, y: 700 },
      { level: 7, x: 500, y: 580 },
      { level: 8, x: 1020, y: 470 },
      { level: 9, x: 1305, y: 365 },
      { level: 10, x: 1160, y: 282 },
    ],
  },
};
