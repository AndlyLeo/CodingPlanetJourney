import { type LayoutNode, type LevelDef, repChoose, slot, slots, until } from '../game/engine';

// 第 3 區「海底珊瑚王國」的 10 個關卡（故事「尋找月光珍珠」，劇情比前兩區短，所以是 10 關，不是 12 關）。
// 棋盤字元：
//   【全域保留字，意義和前兩區相同，只有外觀不同】
//   . 地面（沙地）　# 珊瑚（障礙）　~ 水道（障礙）　S 起點　F 旗子　G 小珍珠（收集物）
//   【這一區的 legend：角色字元】T 海龜　C 小丑魚　P 海豚　J 水母　R 海星
//   角色也是障礙，只能站在旁邊、面向牠說話。
// startDir：0 上、1 右、2 下、3 左。par 是過關所需的最少指令數（已用 engine.ts 的 solveMin 驗證過）。
// talkOptions：說話對象的選單（含干擾選項）。talks：必須依序說話的對象。
// 旗子放在「最後一次說話時站的位置」；沒有說話的關卡，旗子就是終點。
// 重複次數由小朋友自己選 2 ~ 4 次（repChoose 的第一個數字是一開始顯示的次數）。
//
// 故事主線：月光慶典的夜晚，城堡的「月光珍珠」不見了！
//   海龜爺爺 → 小丑魚 → 小珍珠小徑 → 海豚 → 珊瑚階梯 → 木橋（水母）→ 小丑魚三兄弟 → 修路標（海豚）
//   → 小海星的家（還回珍珠）→ 城堡大門，把珍珠交給海龜爺爺。
//   文字（標題、說明、提示、過關一句話、角色台詞）在 src/i18n/zh-TW.ts 的 worldLevels['03'] 與 worldDialogues['03']。
const SEA = { T: 'turtle', C: 'clownfish', P: 'dolphin', J: 'jellyfish', R: 'starfish' };

// 第 8 關「找錯誤」用：重複 3 次的珊瑚階梯，第 2 個方塊故意放錯（應該是右轉）
const brokenStairs: LayoutNode = {
  type: 'repeat',
  times: 3,
  body: [slot('forward'), slot('left'), slot('forward'), slot('left')],
};

export const world03Levels: LevelDef[] = [
  // 1 海龜爺爺的請求：複習「前進」與「說話」
  {
    id: 1, rows: 3, cols: 5, legend: SEA,
    grid: ['..#..', 'S..FT', '.#...'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['turtle', 'clownfish'], talks: ['turtle'],
    layout: slots(5), par: 4,
  },
  // 2 小丑魚在珊瑚裡：轉彎、面向對方、選對說話對象
  {
    id: 2, rows: 4, cols: 5, legend: SEA,
    grid: ['#....', '.#C..', '..F..', 'S....'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['clownfish', 'turtle', 'dolphin'], talks: ['clownfish'],
    layout: slots(7), par: 5,
  },
  // 3 小珍珠小徑：走過小珍珠就會收集（沒有說話）
  {
    id: 3, rows: 3, cols: 5, legend: SEA,
    grid: ['.#..F', '.##.G', 'S.G..'],
    startDir: 1, allowed: ['forward', 'left', 'right'],
    layout: slots(9), par: 7,
  },
  // 4 海豚的消息：繞過珊瑚，走到旗子，再面向海豚說話
  {
    id: 4, rows: 4, cols: 5, legend: SEA,
    grid: ['.#...', '..FP.', '.~.~.', 'S....'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['dolphin', 'jellyfish', 'clownfish'], talks: ['dolphin'],
    layout: slots(9), par: 7,
  },
  // 5 珊瑚浪階梯：把「前進、右轉、前進、左轉」放進重複，選對次數，收集階梯上的小珍珠
  {
    id: 5, rows: 4, cols: 5, legend: SEA,
    grid: ['S.#.#', '.G.#.', '#.G..', '#..F.'],
    startDir: 1, allowed: ['forward', 'left', 'right'],
    layout: [repChoose(2, 4)], par: 4,
  },
  // 6 長長的木橋：重複直到到達旗子，過橋後跟水母說話
  {
    id: 6, rows: 3, cols: 7, legend: SEA,
    grid: ['.#~~~#.', 'S....FJ', '.#~~~#.'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['jellyfish', 'dolphin', 'turtle'], talks: ['jellyfish'],
    layout: [until(1), slot()], par: 2,
  },
  // 7 小丑魚三兄弟：重複裡放「說話」，對三隻小丑魚一一打招呼
  {
    id: 7, rows: 5, cols: 5, legend: SEA,
    grid: ['#.#..', 'FC...', '.C#..', '.C...', 'S.~..'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['clownfish', 'dolphin', 'starfish'], talks: ['clownfish', 'clownfish', 'clownfish'],
    layout: [repChoose(2, 4)], par: 4,
  },
  // 8 修好珊瑚路標：找出錯誤（重複裡第 2 個方塊應該是右轉），再跟海豚說話
  {
    id: 8, rows: 5, cols: 5, legend: SEA,
    grid: ['...P.', '.#.F#', '#..#.', '..#..', 'S.#..'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['dolphin', 'jellyfish'], talks: ['dolphin'],
    layout: [brokenStairs, slot('talk', 'dolphin')], par: 5,
  },
  // 9 夥伴接力：依序跟水母、海豚、海星說話（要自己轉向、選對對象）
  {
    id: 9, rows: 5, cols: 5, legend: SEA,
    grid: ['#...#', '..J..', 'S.FP.', '..R..', '#...#'],
    startDir: 1, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['jellyfish', 'dolphin', 'starfish'], talks: ['jellyfish', 'dolphin', 'starfish'],
    layout: slots(10), par: 8,
  },
  // 10 月光慶典：珊瑚階梯（重複）→ 右轉 → 長廊（重複直到）→ 把珍珠交給海龜爺爺
  {
    id: 10, rows: 6, cols: 8, legend: SEA,
    grid: ['.#..#..#', '..#..#..', '....G.FT', '#.G.#...', '.G..#...', 'S.#..#..'],
    startDir: 0, allowed: ['forward', 'left', 'right', 'talk'],
    talkOptions: ['turtle', 'starfish', 'dolphin'], talks: ['turtle'],
    layout: [repChoose(2, 4), slot(), until(1), slot()], par: 7,
  },
];
