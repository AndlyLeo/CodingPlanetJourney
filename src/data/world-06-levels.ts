import { type LevelDef, repChoose, repOf, slot, slots } from '../game/engine';

// 第 6 區「快樂農場鎮」的 12 個關卡（故事「小農夫的一天」：農夫爺爺出遠門，請小朋友當一天小農夫）。
// 這一區的學習目標：計數（每種動物每隻要吃的勺數不同，要數隻數、算總勺數）＋巢狀重複（重複裡面再放重複）。
// 這一區沒有新的動作積木：沿用「拿」（飼料、蛋、紅蘿蔔進到手上）和「放」（飼料倒進飼料槽、蛋和菜放進籃子）。
//   食譜（recipe）：第 6、7、12 關把「收一窩蛋」寫成食譜，主程式再用「做食譜」。
//   巢狀重複：重複裡面可以再放一個重複（最多兩層）。第 9、10 關是「隻數 × 每隻勺數」，第 6、7 關是「一排一排收」。
// 棋盤字元：
//   【全域保留字，意義和前幾區相同】. 地面　# 障礙（柵欄）　~ 水（池塘）　S 起點　F 旗子　G 收集物（第 8 關畫成菜園裡的小蟲，走過去就抓到）
//   【這一區的 legend】
//     b 飼料桶（拿不完）　T 飼料槽　B 收蛋籃／菜籃
//     e 雞窩（單次取用：每一格只有 1 顆蛋，拿過就空了）　v 菜畦（單次取用：每一格 1 根紅蘿蔔）
//     動物：c 雞（每隻 1 勺）　k 鴨（每隻 2 勺）　s 羊（每隻 3 勺）　p 豬（每隻 4 勺）　A 農夫爺爺
//   動物、飼料桶、飼料槽、籃子、雞窩、菜畦都是障礙，只能站在旁邊、面向它再用方塊。
// 飼料槽的規則：槽旁邊（含斜角）所有動物的勺數加總，就是這個槽要裝滿需要的勺數（見 engine.ts 的 FEED_NEED）。
//   「放」一次倒進一勺；多餵不失敗，只是會多用方塊、拿不到 3 顆星。到旗子時槽還沒滿，動物還餓著 = 失敗。
// startDir：0 上、1 右、2 下、3 左。par 是過關所需的最少方塊數（食譜裡的方塊、做食譜方塊都算）。
// par 是用 engine.ts 的 solveMin 驗證過的（見 check-zone6-levels.ts）；每一關的標準解法都實際跑過。
// 這一區的 layout 是「剛好夠用」的結構（重複的內容、轉身的格子都已經排好），小朋友要做的是填方塊、選對次數。
//   「一開始顯示的次數」都故意不是答案，所以一定要自己數隻數、算勺數。
// 這一區每關只有 1 種擺法（沒有 variants），因為重點是計數，不是「擺法會變」。
//
// 12 關：1～4 第一幕「早晨到中午」（餵食與計數）、5～8 第二幕「午後到傍晚」（收蛋、摘菜、除蟲，巢狀重複）、
//        9～12 第三幕「傍晚到晚上」（隻數 × 勺數、豐收晚會）。
// 文字（標題、說明、提示、過關一句話、爺爺的台詞）在 src/i18n/zh-TW.ts 的 worldLevels['06'] 與 worldDialogues['06']（之後再加）。
const FARM = {
  b: 'crate:feed', T: 'station:trough', B: 'station:basket',
  c: 'chicken', k: 'duck', s: 'sheep', p: 'pig', A: 'farmer',
  e: 'patch:egg', v: 'patch:carrot',
};

const MOVES = ['forward', 'left', 'right'] as const;
const FEEDING = [...MOVES, 'grab', 'drop'] as const;

// 一個雞窩／菜畦要做的事：左轉面向窩、拿、轉身面向籃子、放、左轉回到走道方向（共 6 個方塊）。
// 第 7 關把它預先放在食譜裡（紅蘿蔔版）；第 6、12 關由小朋友自己做食譜。
const collect = (item: 'egg' | 'carrot') => [
  slot('left'), slot('grab', item), slot('right'), slot('right'), slot('drop'), slot('left'),
];
const orders = (item: 'egg' | 'carrot', n: number) => Array.from({ length: n }, () => ({ item, at: 'B' }));

export const world06Levels: LevelDef[] = [
  // （第 1 關）早晨的雞舍：認識「拿」飼料、「放」進飼料槽。1 隻雞要 1 勺。飼料桶在左邊、飼料槽在前面。
  {
    id: 1, rows: 4, cols: 5, legend: FARM,
    grid: ['#.c.#', '#.T.#', '.bSF.', '#...#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: slots(7), par: 6,
  },
  // （第 2 關）3 隻小雞：數隻數，3 隻 × 1 勺 = 3 勺，用「重複 3 次」。一開始顯示 2 次，不夠，要自己改成 3。
  {
    id: 2, rows: 4, cols: 5, legend: FARM,
    grid: ['#ccc#', '#.T.#', '.bSF.', '#...#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repChoose(2, 4), slot(), slot()], par: 6,
  },
  // （第 3 關）鴨池：2 隻鴨，氣泡寫每隻 2 勺，2 隻 × 2 勺 = 4 勺。重複次數不再等於隻數。
  {
    id: 3, rows: 4, cols: 5, legend: FARM,
    grid: ['~kk.~', '#.T.#', '.bSF.', '#...#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repChoose(2, 4), slot(), slot()], par: 6,
  },
  // （第 4 關）中午的兩個畜欄：2 隻雞（2 勺）、1 頭豬（4 勺）。第二個畜欄的方向不同（飼料桶在上面、槽在右邊），
  // 同一段「左轉、拿、右轉、放」轉個方向還是一樣；兩次重複的次數不同。
  {
    id: 4, rows: 4, cols: 7, legend: FARM,
    grid: ['#cc...#', '#.Tb..#', '.bS.Tp.', '#..F..#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repChoose(2, 4), slot(), slot(), repChoose(2, 4), slot(), slot()], par: 12,
  },
  // （第 5 關）午後的雞窩：3 個雞窩各有 1 顆蛋，籃子在走道對面。收一窩要 7 個方塊（轉、拿、轉身、放、轉回、前進），重複 3 次。
  // 每個窩只能拿一次，所以一定要一窩一窩走。
  {
    id: 5, rows: 3, cols: 5, legend: FARM,
    grid: ['#eee#', '.S..F', '#BBB#'],
    startDir: 1, allowed: [...FEEDING], grabOptions: ['egg'], serves: orders('egg', 3),
    layout: [repChoose(2, 7)], par: 7,
  },
  // （第 6 關）兩排雞窩：第一次巢狀重複。把「收一窩」做成食譜（6 個方塊），
  // 內層「重複 2 次（做食譜、前進）」收一排，外層「重複 2 次」收兩排，排與排之間要「右轉、前進、左轉、前進」走到下一排。
  // 一開始內層顯示 4 次，不對，要自己數一排有 2 個窩。
  {
    id: 6, rows: 4, cols: 8, legend: FARM,
    grid: ['.ee.....', '.S..ee..', '.BB.....', '....BB.F'],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'recipe'], grabOptions: ['egg'], serves: orders('egg', 4),
    layout: [repOf(2, [repChoose(4, 2), slot(), slot(), slot(), slot()])], recipe: slots(6), par: 13,
  },
  // （第 7 關）傍晚的菜畦：和第 6 關一樣的做法，但這次食譜已經寫好（拿紅蘿蔔），每排有 3 棵，共 2 排。
  // 小朋友只要把「做食譜」「前進」放進重複、補上換排的方塊，並選對次數。
  {
    id: 7, rows: 4, cols: 10, legend: FARM,
    grid: ['.vvv......', '.S...vvv..', '.BBB......', '.....BBB.F'],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'recipe'], grabOptions: ['carrot'], serves: orders('carrot', 6),
    layout: [repOf(2, [repChoose(2, 2), slot(), slot(), slot(), slot()])], recipe: collect('carrot'), par: 12,
  },
  // （第 8 關）菜園除蟲：沒有拿放，走過去就抓到蟲（和收寶石一樣）。階梯形的走法：「前進 2 格、右轉、前進、左轉」重複 3 次。
  // 巢狀重複：內層「前進」重複 2 次，外層整段重複 3 次。
  {
    id: 8, rows: 4, cols: 7, legend: FARM,
    grid: ['S.G....', '....G..', '......G', '......F'],
    startDir: 1, allowed: [...MOVES],
    layout: [repOf(3, [repChoose(2, 1), slot(), slot(), slot()])], par: 4,
  },
  // （第 9 關）羊舍：3 隻羊，每隻 3 勺，要倒 9 勺。重複次數只能選 2～4，所以一次重複不夠，要「重複 3 次，裡面再重複 3 次」：
  // 外層是 3 隻、內層是每隻 3 勺（隻數 × 勺數）。
  {
    id: 9, rows: 4, cols: 5, legend: FARM,
    grid: ['#sss#', '#.T.#', '.bSF.', '#...#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repOf(2, [repChoose(2, 4)], true), slot(), slot()], par: 6,
  },
  // （第 10 關）羊和鴨住在一起：2 隻羊（3＋3）加 1 隻鴨（2）= 8 勺。要先把不同動物的勺數加起來，再想「2 × 4」。
  {
    id: 10, rows: 4, cols: 5, legend: FARM,
    grid: ['#sks#', '#.T.#', '.bSF.', '#...#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repOf(2, [repChoose(2, 4)], true), slot(), slot()], par: 6,
  },
  // （第 11 關）傍晚的兩個畜欄：豬欄（2 頭豬 = 8 勺 = 2 × 4）和鴨欄（3 隻鴨 = 6 勺 = 3 × 2）。
  // 兩個畜欄各自一個巢狀重複，次數不同；第二個畜欄的方向和第一個不同。
  {
    id: 11, rows: 4, cols: 7, legend: FARM,
    grid: ['#p.p..#', '#.Tbkk#', '.bS.Tk.', '#..F..#'],
    startDir: 0, allowed: [...FEEDING], grabOptions: ['feed'],
    layout: [repOf(2, [repChoose(2, 4)], true), slot(), slot(), repOf(2, [repChoose(2, 4)], true), slot(), slot()], par: 12,
  },
  // （第 12 關）豐收晚會：先餵豬（2 頭 = 8 勺 = 2 × 4），再收 2 個雞窩的蛋（食譜），最後走到旗子，跟農夫爺爺說話。
  {
    id: 12, rows: 4, cols: 9, legend: FARM,
    grid: ['#p.p#....', '#.T.ee...', '.bS...FA.', '#...BB..#'],
    startDir: 0, allowed: [...FEEDING, 'talk', 'recipe'], grabOptions: ['feed', 'egg'],
    talkOptions: ['farmer', 'pig', 'chicken'], talks: ['farmer'], serves: orders('egg', 2),
    layout: [repOf(2, [repChoose(2, 4)], true), slot(), repChoose(2, 1), repChoose(2, 2), slot()], recipe: slots(6), par: 15,
  },
];
