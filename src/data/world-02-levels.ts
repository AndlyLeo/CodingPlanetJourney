import { type LevelDef, repChoose, slot, slots, until } from '../game/engine';

// 第 2 區「動物歡樂島」的 12 個關卡。
// 棋盤字元：. 地面　# 灌木（障礙）　~ 小溪（障礙）　S 起點　F 旗子　G 香蕉（收集物）
//          M 猴子　B 小鳥　E 小象　L 獅子　D 小鹿（動物也是障礙，只能站在旁邊、面向牠說話）
// startDir：0 上、1 右、2 下、3 左。par 是過關所需的最少指令數（已用程式驗證過）。
// talkOptions：說話對象的選單（含這一關沒出現的動物當干擾選項）。talks：必須依序說話的對象。
// 旗子放在「最後一次說話時站的位置」，說完話程式就結束在旗子上。
// 重複次數由小朋友自己選 2 ~ 4 次（repChoose 的第一個數字是一開始顯示的次數）。
export const world02Levels: LevelDef[] = [
  // 1 小象的早晨：認識「說話」方塊
  {
    id: 1, rows: 3, cols: 5,
    grid: ['.#.#~', 'S..FE', '...#.'],
    startDir: 1, allowed: ['forward', 'talk'],
    talkOptions: ['elephant'], talks: ['elephant'],
    layout: slots(5), par: 4,
  },
  // 2 大樹下的猴子：轉彎、面向對方、選對說話對象
  {
    id: 2, rows: 4, cols: 5,
    grid: ['~.###', '#.M..#', '..F..#', 'S...#'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['monkey', 'elephant', 'deer'], talks: ['monkey'],
    layout: slots(7), par: 5,
  },
  // 3 動物朋友：依序拜訪猴子和小鳥
  {
    id: 3, rows: 3, cols: 5,
    grid: ['.FB##', '....#', 'S.M#.'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['monkey', 'bird', 'deer'], talks: ['monkey', 'bird'],
    layout: slots(9), par: 7,
  },
  // 4 繞過小溪
  {
    id: 4, rows: 3, cols: 5,
    grid: ['.~~~~', 'S~...', '..FB#'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['bird', 'monkey'], talks: ['bird'],
    layout: slots(8), par: 6,
  },
  // 5 路邊的香蕉：走過香蕉就會收集
  {
    id: 5, rows: 3, cols: 5,
    grid: ['#.#.F', '.#.#G', 'S.G..'],
    startDir: 1, allowed: ['forward', 'left', 'right'],
    layout: slots(9), par: 7,
  },
  // 6 踏石階梯：選重複次數，把香蕉送給猴子
  {
    id: 6, rows: 5, cols: 5,
    grid: ['~.#M#', '.#.F#', '#..#.', '..#..', 'S#..~'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['monkey', 'bird', 'elephant'], talks: ['monkey'],
    layout: [repChoose(2, 4), slot(), slot()], par: 5,
  },
  // 7 獅子的路標：找出錯誤（第 3 個方塊應該是右轉）
  {
    id: 7, rows: 4, cols: 5,
    grid: ['#...#', '..FL.', '.....', 'S..##'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['lion', 'monkey'], talks: ['lion'],
    layout: [
      slot('forward'), slot('forward'), slot('left'), slot('forward'), slot('forward'), slot('talk', 'lion'),
    ],
    par: 6,
  },
  // 8 數一數幾步：自己選重複次數
  {
    id: 8, rows: 3, cols: 6,
    grid: ['..#...', 'S..FE~', '.#..##'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['elephant', 'lion'], talks: ['elephant'],
    layout: [repChoose(2, 1), slot(), slot()], par: 2,
  },
  // 9 走到瀑布：重複直到到達旗子
  {
    id: 9, rows: 3, cols: 7,
    grid: ['.#....~', 'S.....F', '.....#~'],
    startDir: 1, allowed: ['forward', 'left', 'right'],
    layout: [until(2)], par: 1,
  },
  // 10 石橋挑戰：過橋，跟對岸的小鹿說話
  {
    id: 10, rows: 4, cols: 6,
    grid: ['##~###', '..~...', '....FD', 'S.~...'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['deer', 'monkey', 'bird'], talks: ['deer'],
    layout: [slot(), slot(), repChoose(2, 1), slot(), slot()], par: 4,
  },
  // 11 動物派對：依序跟獅子、小象、小鹿說話，用最少的方塊
  {
    id: 11, rows: 4, cols: 5,
    grid: ['##.##', '..L.~','S.FE.', '..D..'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['lion', 'elephant', 'deer'], talks: ['lion', 'elephant', 'deer'],
    layout: [repChoose(4, 1), ...slots(8)], par: 7,
  },
  // 12 歡樂派對：收集香蕉，跟小鳥、猴子說話，走到派對大門
  {
    id: 12, rows: 5, cols: 5,
    grid: ['~##.L', '~..MF', '.#.#.', '...B.', 'S.G.G'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['bird', 'monkey', 'lion'], talks: ['bird', 'monkey'],
    layout: [repChoose(2, 1), ...slots(5), repChoose(2, 1), ...slots(3)], par: 9,
  },
];
