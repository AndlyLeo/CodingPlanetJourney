import type { ImageSourcePropType } from 'react-native';

// 區域內部地圖。圖片檔名規則：assets/images/worlds/map-1.jpg、map-2.jpg ……
// 地圖圖片只放場景；關卡圓盤、關卡編號、星星、設定與返回按鈕都由程式繪製。
// 關卡點的位置單位是「地圖圖片的像素」（以 1672 × 941 量出），
// 程式會依螢幕大小自動換算。每個區域的關卡位置不同，各自設定在這裡。

export type WorldMapDef = {
  image: ImageSourcePropType;
  nodes: { level: number; x: number; y: number }[]; // 關卡圓盤中心
};

export const worldMaps: Record<string, WorldMapDef> = {
  '01': {
    image: require('../../assets/images/worlds/map-1.jpg'),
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
    image: require('../../assets/images/worlds/map-2.jpg'),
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
  // 座標是依 map-3.jpg 估算的（相鄰關卡約相距 125 ~ 175 像素），如果圓盤沒有剛好落在沙路上，直接微調 x、y 即可。
  '03': {
    image: require('../../assets/images/worlds/map-3.jpg'),
    nodes: [
      { level: 1, x: 300, y: 445 },
      { level: 2, x: 420, y: 515 },
      { level: 3, x: 550, y: 575 },
      { level: 4, x: 690, y: 582 },
      { level: 5, x: 820, y: 548 },
      { level: 6, x: 950, y: 508 },
      { level: 7, x: 1085, y: 478 },
      { level: 8, x: 1215, y: 440 },
      { level: 9, x: 1315, y: 365 },
      { level: 10, x: 1160, y: 282 },
    ],
  },
  // 第 4 區「美食料理街」（12 關）：從左下角的野餐桌出發，沿著石板路經過披薩窯、麵包攤、噴泉廣場，
  // 一路往上到右上角的城堡與餐廳。座標是依 map-4.jpg 估算的（相鄰關卡約相距 110 ~ 140 像素），
  // 如果圓盤沒有剛好落在石板路上，直接微調 x、y 即可。
  '04': {
    image: require('../../assets/images/worlds/map-4.jpg'),
    nodes: [
      { level: 1, x: 300, y: 805 },
      { level: 2, x: 435, y: 800 },
      { level: 3, x: 565, y: 775 },
      { level: 4, x: 690, y: 725 },
      { level: 5, x: 820, y: 675 },
      { level: 6, x: 945, y: 625 },
      { level: 7, x: 1070, y: 580 },
      { level: 8, x: 1195, y: 525 },
      { level: 9, x: 1310, y: 455 },
      { level: 10, x: 1320, y: 345 },
      { level: 11, x: 1200, y: 285 },
      { level: 12, x: 1070, y: 260 },
    ],
  },
  // 第 5 區「奇妙超市城」：從左下角的玩具店前出發，沿著發亮的蛇形走道，一路往上到中央的玻璃電梯與圓環。
  // 座標是依 map-5.jpg 估算的（最後三關因為透視縮小，點與點靠得比較近），
  // 如果圓盤沒有剛好落在走道的圓點上，或太擠不好點，直接微調 x、y 即可。
  // 12 關的位置是依地圖上的圓點先排的，可以離開主要道路，之後再自行微調。
  
  '05': {
    image: require('../../assets/images/worlds/map-5.jpg'),
    nodes: [
      { level: 1, x: 1400, y: 880 },
      { level: 2, x: 1200, y: 850 },
      { level: 3, x: 1010, y: 810 },
      { level: 4, x: 800, y: 720 },
      { level: 5, x: 900, y: 640 },
      { level: 6, x: 1030, y: 600 },
      { level: 7, x: 1160, y: 580 },
      { level: 8, x: 1290, y: 550 },
      { level: 9, x: 1450, y: 460 },
      { level: 10, x: 1340, y: 400 },
      { level: 11, x: 1200, y: 370 },
      { level: 12, x: 1050, y: 220 },
    ],
  },

// 第 6 區「快樂農場鎮」（12 關）：關卡點先沿用第 5 區的座標，測試後再依 map-6.jpg 的路微調 x、y。
  '06': {
    image: require('../../assets/images/worlds/map-6.jpg'),
    nodes: [
      { level: 1, x: 350, y: 320 },
      { level: 2, x: 500, y: 350 },
      { level: 3, x: 630, y: 430 },
      { level: 4, x: 400, y: 550 },
      { level: 5, x: 640, y: 700 },
      { level: 6, x: 890, y: 740 },
      { level: 7, x: 1240, y: 820 },
      { level: 8, x: 1500, y: 750 },
      { level: 9, x: 1420, y: 560 },
      { level: 10, x: 1050, y: 450 },
      { level: 11, x: 1280, y: 400 },
      { level: 12, x: 1550, y: 300 },
    ],
  },
};  
