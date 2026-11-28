import { type LevelDef, repChoose, slot, slots, until } from '../game/engine';

// 第 5 區「奇妙超市城」的關卡（故事「搬搬機器人的祕密」）。
// 這一區新增的積木與玩法：
//   如果（if）：方塊下面的小標籤選「什麼情況」。情況成立，才做它後面的那一個方塊；不成立就跳過那一個。
//   否則（else）：上一個「如果」不成立時，才做它後面的那一個方塊。（「如果／否則」都算 1 個方塊）
//   今日貨架（variants）：貨架每天擺法不一樣。同一個程式要在每一種擺法都過關，所以「數步數」的程式會失敗，要用條件。
// 棋盤字元：
//   【全域保留字，意義和前幾區相同】. 地面　# 障礙（這一區畫成貨架）　~ 水（打翻的牛奶，不能走）　S 起點　F 旗子　G 收集物（這一區沒用到）
//   【這一區的 legend】
//     貨架（商品箱，小寫）m 牛奶　e 雞蛋　a 蘋果　n 麵條　j 果汁　k 餅乾
//     收銀台與購物車（大寫）C 收銀台　T 購物車
//     人物：M 店長　A 收銀阿姨　R 搬搬（機器人）　Y 小花貓
//   角色、貨架（商品箱）、收銀台都是障礙，只能站在旁邊、面向它再用方塊。
// startDir：0 上、1 右、2 下、3 左。par 是過關所需的最少方塊數（「如果」「否則」也各算 1 個）。
// par 是用 engine.ts 的 solveMin 驗證過的（見 check-zone5-levels.ts）；每一關的標準解法都實際跑過。
// layout 的格子通常比 par 多 1 格（給小朋友一點空間，也方便放錯了再換）；驗證 par 時用「剛好 par 格」的版本。
//
// 12 關的編號就是企劃書的第 1～12 關（1～4 第一幕「奇怪的早晨」，5～8 第二幕「追查」，9～12 第三幕「教搬搬寫程式」）。
// 第 8 關起有人物說話：搬搬（robot）、店長（manager）、收銀阿姨（cashier）、小花貓（cat）；台詞在 zh-TW.ts 的 worldDialogues['05']。
// 第 9 關是「補完程式」：預先放好一部分方塊，孩子補「否則」和「右轉」；第 10、12 關用「我的食譜」，食譜裡放「如果」。
// 文字（標題、說明、提示、過關一句話）在 src/i18n/zh-TW.ts 的 worldLevels['05']。
const MARKET = {
  m: 'crate:milk', e: 'crate:egg', a: 'crate:apple', n: 'crate:noodle', j: 'crate:juice', k: 'crate:cookie',
  C: 'station:counter', T: 'station:cart',
  M: 'manager', A: 'cashier', R: 'robot', Y: 'cat',
};

const MOVES = ['forward', 'left', 'right'] as const;

export const world05Levels: LevelDef[] = [
  // （企劃第 1 關）開店前的巡視：複習「重複直到」，第一次看到「擺法會變」。兩種擺法的走道長短不同，
  // 用「重複」數步數的程式，換一種擺法就會衝過頭撞牆；只有「重複直到」兩種擺法都能走到旗子。
  {
    id: 1, rows: 4, cols: 9, legend: MARKET,
    grid: ['#########', '#m#e#a#kY', 'S.......F', '#########'],
    variants: [['#########', '#e#aY####', 'S...F####', '#########']],
    startDir: 0, allowed: [...MOVES],
    layout: [slot(), repChoose(2, 2), until(2)], par: 2,
  },
  // （企劃第 2 關）擋路的貨架：第一個「如果」。L 型走道，轉彎的位置每天不一樣，只會前進或數步數會撞到貨架。
  {
    id: 2, rows: 5, cols: 6, legend: MARKET,
    grid: ['S...#.', '###.##', '###.##', '###.##', '###F##'],
    variants: [['S.#...', '#.####', '#.####', '#.####', '#F####']],
    startDir: 1, allowed: [...MOVES, 'if'], condOptions: ['blocked', 'free'],
    layout: [until(4)], par: 3,
  },
  // （企劃第 3 關）岔路口：換條件。條件選單有 3 個，要選對（右邊有路，不是前面被擋住）。
  // 岔路口的位置每天不一樣；選「前面被擋住」會一路衝到走道盡頭。走道上還有往上的小岔路（左邊有路）當干擾。
  {
    id: 3, rows: 6, cols: 8, legend: MARKET,
    grid: ['###.####', 'S.....##', '###.####', '###.####', '###.####', '###F####'],
    variants: [['#.######', 'S......#', '#####.##', '#####.##', '#####.##', '#####F##']],
    startDir: 1, allowed: [...MOVES, 'if'], condOptions: ['blocked', 'free', 'rightFree'],
    layout: [until(4)], par: 3,
  },
  // （企劃第 4 關）監視器的畫面：找錯誤。「如果」的條件選錯了（預先放的是「右邊有路」，應該是「前面被擋住」）。
  // 三種擺法：只有第 1 種沒有往右的小岔路，所以第 1 種會過關，第 2、3 種走進死路，孩子看「哪一種沒過關」就能判斷。
  {
    id: 4, rows: 6, cols: 7, legend: MARKET,
    grid: ['S.....#', '#####.#', '#####.#', '#####.#', '#####.#', '#####F#'],
    variants: [
      ['S.....#', '##.##.#', '##.##.#', '##.##.#', '#####.#', '#####F#'],
      ['S....#.', '#.##.##', '#.##.##', '####.##', '####.##', '####F##'],
    ],
    startDir: 1, allowed: [...MOVES, 'if'], condOptions: ['blocked', 'free', 'rightFree'],
    layout: [{ type: 'until', body: [slot('if', 'rightFree'), slot('right'), slot('forward')] }], par: 3,
  },
  // （企劃第 5 關）跟著貨架轉彎：黑影的腳印繞著貨架一圈一圈往內走。三種螺旋走道，一路右轉。
  {
    id: 5, rows: 7, cols: 7, legend: MARKET,
    grid: ['S.....#', '#####.#', '....#.#', '.##.#.#', '.##F#.#', '.####.#', '......#'],
    variants: [
      ['#######', 'S......', '######.', '...#.#.', '.#F#.#.', '.#####.', '.......'],
      ['.######', '.#S....', '######.', '...F##.', '.#####.', '.#####.', '.......'],
    ],
    startDir: 1, allowed: [...MOVES, 'if'], condOptions: ['blocked', 'free', 'rightFree'],
    layout: [until(4)], par: 3,
  },
  // （企劃第 6 關）貨架與收銀台：第一次「否則」。貨架和收銀台輪流排好了：貨架拿貨，收銀台放貨。
  {
    id: 6, rows: 3, cols: 8, legend: MARKET,
    grid: ['########', '#mCmCmC#', 'S.....F#'],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'if', 'else'], condOptions: ['shelf', 'counter'],
    grabOptions: ['milk'], serves: [{ item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }],
    layout: [until(7)], par: 7, // 這一關格子剛好 7 格：貨架和收銀台排得很規律，不用條件的程式要 8 個方塊，放不進去，一定要用「如果／否則」
  },
  // （企劃第 7 關）補貨機器人：新條件「手上有東西」。貨架（拿）和收銀台（放）成對出現，
  // 但每一對之間隔的距離每天不一樣；沒有貨架也沒有收銀台的地方，什麼都不做。
  {
    id: 7, rows: 3, cols: 9, legend: MARKET,
    grid: ['#########', '#mC#mC#mC', 'S.......F'],
    variants: [['#########', '#mC##mCmC', 'S.......F']],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'if', 'else'], condOptions: ['holding', 'shelf'],
    grabOptions: ['milk'], serves: [{ item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }],
    layout: [until(7)], par: 7,
  },
  // （企劃第 8 關）神祕的腳印：新條件「前面是人物」加說話，新角色搬搬。倉庫的走道上有一個方形的影子，
  // 牠每天站的位置都不一樣（三種擺法），只有「如果前面是人物，就說話」才不會對著貨架說話、也不會錯過牠。
  {
    id: 8, rows: 5, cols: 8, legend: MARKET,
    grid: ['########', '#m#R#e#k', 'S......F', '#a#j#n#m', '########'],
    variants: [
      ['########', '#m#e#R#k', 'S......F', '#a#j#n#m', '########'],
      ['########', '#mR#a#e#', 'S......F', '#e#j#n#k', '########'],
    ],
    startDir: 1, allowed: [...MOVES, 'talk', 'if'], condOptions: ['person', 'shelf'],
    talkOptions: ['robot', 'cat'], talks: ['robot'],
    layout: [until(5)], par: 5,
  },
  // （企劃第 9 關）搬搬的老程式：補完程式。搬搬的程式只寫了一半（前面有路就前進），孩子補上「否則」和「右轉」。
  // 棋盤是搬搬亂推貨架推出來的：三種擺法，前面沒路時要一直右轉到有路為止（有的地方要連轉兩次才能掉頭）。
  {
    id: 9, rows: 6, cols: 7, legend: MARKET,
    grid: ['..F##..', '...#...', '......#', '....#..', 'S#..#..', '.......'],
    variants: [
      ['....#..', 'S.#.#..', '.#.....', '.##.#..', '.#.F.#.', '..##...'],
      ['.#.#...', '.#..##F', 'S......', '....##.', '.#..##.', '.....#.'],
    ],
    startDir: 1, allowed: [...MOVES, 'if', 'else'], condOptions: ['blocked', 'free'],
    layout: [{ type: 'until', body: [slot('if', 'free'), slot('forward'), slot(), slot()] }], par: 4,
  },
  // （企劃第 10 關）補貨食譜：把「一站要做的事」寫成食譜（8 個方塊），主程式只要「前進、做食譜」重複。
  // 每一站的北邊是貨架、南邊是收銀台；沒有站的地方，食譜裡的「如果」會讓它什麼都不做。兩種擺法的站位不同。
  // par 是用 solveMin 驗證過的（以標準答案的食譜為準）：主程式 2 個 ＋ 食譜 8 個。
  {
    id: 10, rows: 5, cols: 9, legend: MARKET,
    grid: ['#########', '#m##m##m#', 'S.......F', '#C##C##C#', '#########'],
    variants: [['#########', '##mm##m##', 'S.......F', '##CC##C##', '#########']],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'if', 'recipe'], condOptions: ['shelf', 'holding', 'counter'],
    grabOptions: ['milk'], serves: [{ item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }],
    layout: [until(2)], recipe: slots(8), par: 10,
  },
  // （企劃第 11 關）走出貨架迷宮：右手貼牆法。三個不同的迷宮，一個程式走出去。
  {
    id: 11, rows: 7, cols: 9, legend: MARKET,
    grid: ['#########', '#S#...#.#', '#.#.#.#.#', '#.#.#.#.#', '#.#.#.#.#', '#...#..F#', '#########'],
    variants: [
      ['#########', '#..S....#', '#.#######', '#..F....#', '#.#####.#', '#.#.....#', '#########'],
      ['#########', '#...#...#', '#.#####.#', '#.#..F#.#', '#.#.#.#.#', '#...#S..#', '#########'],
    ],
    startDir: 1, allowed: [...MOVES, 'if', 'else'], condOptions: ['blocked', 'free', 'rightFree'],
    layout: [until(7)], par: 6,
  },
  // （企劃第 12 關）超市城的夜晚：總整理。搬搬第一次當夜班店員：走一圈（轉角右轉）、每一站補貨（食譜）、最後向小花貓報告。
  // 三種擺法的走道長短和站位都不同；擺法 ×3、條件、重複直到、食譜、說話全部用上。
  // par：主程式 5 個（如果、右轉、前進、做食譜、說話）＋ 食譜 8 個，solveMin 驗證過（以標準答案的食譜為準）。
  {
    id: 12, rows: 8, cols: 8, legend: MARKET,
    grid: ['#m#m##R#', 'S.....##', '#C#C#.##', '#####.##', '####C.m#', '#####.##', '####MF##', '####AY##'],
    variants: [
      ['#######R', '##m#####', 'S......#', '##C###.#', '#####C.m', '#####C.m', '#####MF#', '#####AY#'],
      ['#mmm###R', 'S....###', '#CCC.###', '####.###', '####.###', '####.###', '###MF###', '###AY###'],
    ],
    startDir: 1, allowed: [...MOVES, 'grab', 'drop', 'talk', 'if', 'else', 'recipe'], condOptions: ['blocked', 'holding', 'shelf'],
    grabOptions: ['milk'], serves: [{ item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }, { item: 'milk', at: 'C' }],
    talkOptions: ['cat', 'manager', 'cashier'], talks: ['cat'],
    layout: [until(4), slot()], recipe: slots(8), par: 13,
  },
];
