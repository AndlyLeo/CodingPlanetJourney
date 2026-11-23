import { type LayoutNode, type LevelDef, repChoose, slot, slots, until } from '../game/engine';

// 第 4 區「美食料理街」的 12 個關卡（故事「神祕評審與金湯匙」）。
// 這一區新增的積木與棋盤元素：
//   拿（grab）：站在食材箱旁邊、面向它，點方塊下面的小標籤選食材，手上一次只能拿一樣。
//   放（drop）：站在料理台旁邊、面向它，把手上的食材放上去。
//   食譜（recipe）：自己組一段「我的食譜」，再用「做食譜」方塊反覆使用（程式裡的函式）。食譜裡不能再放「做食譜」。
//   訂單（serves）：依序要送出的料理（食材 + 要放進哪一個料理台），畫面上方會顯示訂單。
// 棋盤字元：
//   【全域保留字，意義和前幾區相同】. 地面　# 障礙（花箱）　~ 水（小溪）　S 起點　F 旗子　G 收集物（這一區沒有用到）
//   【這一區的 legend】
//     食材箱（小寫）t 番茄　p 青椒　w 麵粉　c 起司　b 麵包　s 草莓
//     料理台（大寫與數字）P Q U 盤子　M 攪拌盆　O V W 烤窯　1 2 3 4 餐桌（數字會顯示在料理台上，方便對照訂單）
//     人物：K 老主廚　R 麵包師傅　Z 披薩師傅　Y 甜點師傅　C 小花貓
//   角色、食材箱、料理台都是障礙，只能站在旁邊、面向它再用方塊。
// startDir：0 上、1 右、2 下、3 左。par 是過關所需的最少方塊數（食譜裡的方塊、做食譜方塊都算）。
// 有「我的食譜」的關卡，par 是用 engine.ts 的 solveMin（以標準答案的食譜為準）驗證過的。
// 食譜的格子編號接在主程式後面；找錯誤的關卡把錯誤的方塊預先放在 preset 裡。
//
// 故事主線：老主廚扭傷了手，把祕密食譜本交給小學徒。今晚金湯匙大賽的神祕評審要來，
// 每一關角落都有一隻小花貓在偷吃——最後才揭曉，牠就是從城堡來的評審（牠只吃做得好的料理）。
// 文字（標題、說明、提示、過關一句話、人物台詞）在 src/i18n/zh-TW.ts 的 worldLevels['04'] 與 worldDialogues['04']。
const COOK = {
  t: 'crate:tomato', p: 'crate:pepper', w: 'crate:flour', c: 'crate:cheese', b: 'crate:bread', s: 'crate:strawberry',
  P: 'station:plate', Q: 'station:plate', U: 'station:plate',
  M: 'station:mixer',
  O: 'station:oven', V: 'station:oven', W: 'station:oven',
  '1': 'station:table', '2': 'station:table', '3': 'station:table', '4': 'station:table',
  K: 'oldchef', R: 'baker', Z: 'pizzachef', Y: 'sweetchef', C: 'cat',
};

const MOVES = ['forward', 'left', 'right'] as const;
const COOKING = [...MOVES, 'grab', 'drop'] as const;

// 第 4 關「找錯誤」用：第 5 個方塊應該是「放」，卻放了「拿」（手上已經有食材了）
const stolen: LevelDef['layout'] = [
  slot('forward'), slot('forward'), slot('grab', 'tomato'), slot('left'),
  slot('grab', 'tomato'), slot('right'), slot('right'), slot('talk', 'cat'),
];

// 第 8 關「找錯誤」用：主程式是對的，食譜裡第 4 個方塊應該是「右轉」
const bridgeMain: LayoutNode[] = [
  slot('forward'),
  { type: 'repeat', times: 2, body: [slot('recipe'), slot('left'), slot('forward'), slot('forward')] },
  slot('recipe'),
];

export const world04Levels: LevelDef[] = [
  // 1 野餐桌的番茄：認識「拿」和「放」
  {
    id: 1, rows: 4, cols: 5, legend: COOK,
    grid: ['.#.K.', '..P..', 'S.Ft.', '#...#'],
    startDir: 1, allowed: [...COOKING],
    grabOptions: ['tomato'], serves: [{ item: 'tomato', at: 'P' }],
    layout: slots(7), par: 5,
  },
  // 2 蔬菜木桶：三個食材箱，要選對食材
  {
    id: 2, rows: 5, cols: 6, legend: COOK,
    grid: ['.#..#.', '.tpc..', 'S.FP..', '..C...', '#....#'],
    startDir: 1, allowed: [...COOKING],
    grabOptions: ['pepper', 'tomato', 'cheese'], serves: [{ item: 'pepper', at: 'P' }],
    layout: slots(8), par: 6,
  },
  // 3 披薩窯：兩種食材、依訂單順序送進烤窯（先麵粉，再番茄）
  {
    id: 3, rows: 5, cols: 5, legend: COOK,
    grid: ['#.Z..', '..w.#', 'S.FO.', '..t..', '.#..#'],
    startDir: 1, allowed: [...COOKING],
    grabOptions: ['flour', 'tomato', 'pepper'], serves: [{ item: 'flour', at: 'O' }, { item: 'tomato', at: 'O' }],
    layout: slots(12), par: 10,
  },
  // 4 偷吃的小花貓：找出錯誤（手上有食材時不能再拿），最後跟小花貓說話
  {
    id: 4, rows: 4, cols: 6, legend: COOK,
    grid: ['..#P..', '.S.Ft.', '..#C..', '#....#'],
    startDir: 1, allowed: [...COOKING, 'talk'],
    grabOptions: ['tomato', 'pepper'], talkOptions: ['cat', 'oldchef'], talks: ['cat'],
    serves: [{ item: 'tomato', at: 'P' }],
    layout: stolen, par: 8,
  },
  // 5 祕密食譜本：第一次做出「食譜」，兩個攤位用同一個食譜
  {
    id: 5, rows: 5, cols: 6, legend: COOK,
    grid: ['#.#..#', '.t.t..', 'S..F..', '.P.Q..', '.#...#'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['tomato'], serves: [{ item: 'tomato', at: 'P' }, { item: 'tomato', at: 'Q' }],
    layout: slots(7), recipe: slots(5), par: 11,
  },
  // 6 三個烤窯：食譜加重複，最後一個攤位要另外做
  {
    id: 6, rows: 7, cols: 4, legend: COOK,
    grid: ['R.C.', 'bFW.', '#..#', 'b.V.', '#..#', 'b.O.', '.S#.'],
    startDir: 0, allowed: [...COOKING, 'recipe'],
    grabOptions: ['bread'], serves: [{ item: 'bread', at: 'O' }, { item: 'bread', at: 'V' }, { item: 'bread', at: 'W' }],
    layout: [slot(), repChoose(2, 4), slot()], recipe: slots(5), par: 11,
  },
  // 7 噴泉廣場：繞著噴泉走一圈，同一個食譜在四個不同的方向都能用
  {
    id: 7, rows: 5, cols: 7, legend: COOK,
    grid: ['~Y.1.#~', '~.S...~', '~4Fs.2~', '~.....~', '~#.3.#~'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['strawberry'],
    serves: [{ item: 'strawberry', at: '1' }, { item: 'strawberry', at: '2' }, { item: 'strawberry', at: '3' }, { item: 'strawberry', at: '4' }],
    layout: [slot(), slot(), repChoose(2, 5)], recipe: slots(5), par: 12,
  },
  // 8 寫錯的食譜：找出食譜裡的錯誤，改一處，三個攤位同時變對
  {
    id: 8, rows: 6, cols: 8, legend: COOK,
    grid: ['~~~~~~~~', '~~C~~#~~', '.t.t.t..', 'S....F..', '.P.Q.U..', '~~~~~~~~'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['tomato'],
    serves: [{ item: 'tomato', at: 'P' }, { item: 'tomato', at: 'Q' }, { item: 'tomato', at: 'U' }],
    layout: bridgeMain,
    recipe: [slot('left'), slot('grab', 'tomato'), slot('right'), slot('left'), slot('drop')],
    par: 11,
  },
  // 9 圓桌聚餐：食材箱在外面、餐桌在中間（和噴泉廣場相反），用「重複直到」不用數次數
  {
    id: 9, rows: 5, cols: 5, legend: COOK,
    grid: ['C.t.#', '.S...', 'tF1.t', '.....', '#.t.#'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['tomato'],
    serves: [{ item: 'tomato', at: '1' }, { item: 'tomato', at: '1' }, { item: 'tomato', at: '1' }, { item: 'tomato', at: '1' }],
    layout: [slot(), slot(), until(5)], recipe: slots(5), par: 12,
  },
  // 10 停電了：只剩 10 個方塊，食譜裡也可以包含走路，主程式只要重複
  {
    id: 10, rows: 5, cols: 8, legend: COOK,
    grid: ['#.#.#.#.', '.P.Q.U..', 'S......F', '.p.p.p..', '#.#.#.#.'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['pepper'],
    serves: [{ item: 'pepper', at: 'P' }, { item: 'pepper', at: 'Q' }, { item: 'pepper', at: 'U' }],
    layout: [slot(), repChoose(2, 1)], recipe: slots(8), par: 10,
  },
  // 11 階梯廚房：沿著階梯走，每一階都有一個攤位，食譜加重複
  {
    id: 11, rows: 5, cols: 8, legend: COOK,
    grid: ['.t....#.', 'S.1t....', '....2t..', '.#...F3.', '#.#.#.#.'],
    startDir: 1, allowed: [...COOKING, 'recipe'],
    grabOptions: ['tomato'],
    serves: [{ item: 'tomato', at: '1' }, { item: 'tomato', at: '2' }, { item: 'tomato', at: '3' }],
    layout: [slot(), slot(), repChoose(2, 6)], recipe: slots(4), par: 12,
  },
  // 12 金湯匙頒獎：更長的階梯，用「重複直到」送完四桌，最後跟小花貓說話
  {
    id: 12, rows: 6, cols: 9, legend: COOK,
    grid: ['.t.......', 'S.1t.....', '....2t...', '.#....3t.', '#......F4', '.#.....C.'],
    startDir: 1, allowed: [...COOKING, 'talk', 'recipe'],
    grabOptions: ['tomato', 'strawberry'], talkOptions: ['cat', 'oldchef'], talks: ['cat'],
    serves: [{ item: 'tomato', at: '1' }, { item: 'tomato', at: '2' }, { item: 'tomato', at: '3' }, { item: 'tomato', at: '4' }],
    layout: [slot(), slot(), until(6), slot(), slot()], recipe: slots(4), par: 14,
  },
];
