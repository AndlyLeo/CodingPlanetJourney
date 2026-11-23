// 關卡的遊戲規則（純邏輯，不含畫面）。
// 小朋友排好指令後，用 simulate() 一步一步算出角色的位置，畫面再依照結果播放動畫。

export type Dir = 0 | 1 | 2 | 3; // 0 = 上、1 = 右、2 = 下、3 = 左（順時針）
// 前進、左轉、右轉、說話；第 4 區新增：拿（從食材箱拿食材）、放（放到料理台）、做食譜（執行「我的食譜」）
export type Command = 'forward' | 'left' | 'right' | 'talk' | 'grab' | 'drop' | 'recipe';

// 動物（說話的對象）。第 2 區「動物歡樂島」開始使用；第 3 區「海底珊瑚王國」新增海底夥伴。
export type Animal =
  | 'monkey' | 'bird' | 'elephant' | 'lion' | 'deer' // 第 2 區
  | 'turtle' | 'clownfish' | 'dolphin' | 'jellyfish' | 'starfish' // 第 3 區
  | 'oldchef' | 'baker' | 'pizzachef' | 'sweetchef' | 'cat'; // 第 4 區「美食料理街」的人物與小花貓

// 所有已登記的角色 id（legend 只能對應到這裡的 id，打錯字會被擋下來）
export const ANIMAL_IDS: Animal[] = [
  'monkey', 'bird', 'elephant', 'lion', 'deer',
  'turtle', 'clownfish', 'dolphin', 'jellyfish', 'starfish',
  'oldchef', 'baker', 'pizzachef', 'sweetchef', 'cat',
];

// 食材（第 4 區）：食材箱裡有拿不完的食材。拿（grab）要選食材，放（drop）放在料理台。
export type Ingredient = 'tomato' | 'pepper' | 'flour' | 'cheese' | 'bread' | 'strawberry';
export const INGREDIENT_IDS: Ingredient[] = ['tomato', 'pepper', 'flour', 'cheese', 'bread', 'strawberry'];
// 料理台的種類（只影響外觀，規則都一樣）：盤子、攪拌盆、烤窯、餐桌
export type StationKind = 'plate' | 'mixer' | 'oven' | 'table';
export const STATION_KINDS: StationKind[] = ['plate', 'mixer', 'oven', 'table'];

// 方塊下面的小標籤可以選的對象：說話選動物或人物，拿選食材
export type Target = Animal | Ingredient;
export const isIngredient = (t: string | null | undefined): t is Ingredient => INGREDIENT_IDS.includes(t as Ingredient);

// 程式版面：由「空格」「重複區塊」「重複直到區塊」組成。區塊裡面也有空格。
// preset：一開始就放好的指令（找錯誤關卡用）；target：preset 是 talk 時，預先選好的說話對象。
export type SlotNode = { type: 'slot'; preset?: Command; target?: Target };
// choose = true：重複次數由小朋友在 2 ~ 4 次之間選（times 是一開始顯示的次數）。沒有設定時次數固定。
export type RepeatNode = { type: 'repeat'; times: number; body: SlotNode[]; choose?: boolean };
// 重複直到到達旗子：一直重複裡面的指令，直到角色站在旗子上才停（有安全上限，不會無限執行）。
export type UntilNode = { type: 'until'; body: SlotNode[] };
export type LayoutNode = SlotNode | RepeatNode | UntilNode;

export const REPEAT_CHOICES = [2, 3, 4]; // 小朋友可以選的重複次數
const UNTIL_MAX_ROUNDS = 30; // 「重複直到」最多重複幾輪
const MAX_FRAMES = 300; // 一次執行最多幾個動作

export type LevelDef = {
  id: number; // 從 1 開始；每一區的關卡數由 world-0X-levels.ts 陣列長度決定（第 1、2 區是 12 關）
  rows: number;
  cols: number;
  // 棋盤，每個字元代表一格：
  //   【全域保留字，所有區域意義相同，外觀由 world-themes.ts 決定，legend 不可覆寫】
  //   . 地面　# 障礙（第 1 區石頭、第 2 區灌木、第 3 區珊瑚）　S 起點　F 旗子（終點）
  //   G 收集物（第 1 區寶石、第 2 區香蕉、第 3 區小珍珠）　~ 水（第 2 區小溪、第 3 區水道）
  //   【預設角色字元（沒寫 legend 時使用）】M 猴子　B 小鳥　E 小象　L 獅子　D 小鹿
  //   角色也是障礙，只能站在旁邊、面向牠說話。
  grid: string[];
  // 字元對照表（選填，區域或關卡局部使用）：{ T: 'turtle' } 代表這一關的 T 是海龜。
  // 會疊加在預設角色字元之上；不能覆寫全域保留字；值必須是 ANIMAL_IDS 裡的角色 id。
  legend?: Record<string, string>;
  startDir: Dir;
  allowed: Command[]; // 指令區提供的指令
  layout: LayoutNode[];
  par: number; // 最少需要幾個指令方塊（由解題程式驗證）
  talkOptions?: Animal[]; // 說話對象的選單（可以放這一關沒有出現的動物當干擾選項）
  talks?: Animal[]; // 這一關必須依序說話的對象；沒有設定代表不限
  // ----- 第 4 區新增（都是選填，沒有設定的關卡完全不受影響）-----
  grabOptions?: Ingredient[]; // 「拿」方塊的食材選單（可以放這一關沒有出現的食材當干擾選項）
  // 訂單：必須依序送出的料理。item 是食材，at 是要放進的料理台（棋盤上料理台的字元）。沒有設定代表不限
  serves?: Serve[];
  // 「我的食譜」：自己組一段可以重複使用的方塊。格子數就是陣列長度，可以預先放好方塊（找錯誤用）。
  // 食譜的格子編號接在主程式後面。要使用的關卡，allowed 要加上 'recipe'。
  recipe?: SlotNode[];
};

export type Serve = { item: Ingredient; at: string };

export type Pos = { row: number; col: number };
export type AnimalSpot = { animal: Animal; row: number; col: number };
export type CrateSpot = { ingredient: Ingredient; row: number; col: number }; // 食材箱
export type StationSpot = { kind: StationKind; ch: string; row: number; col: number }; // 料理台，ch 是棋盤上的字元

export type ParsedLevel = {
  start: Pos;
  goal: Pos;
  gems: Pos[];
  rocks: boolean[][]; // 只有 # 石頭（畫面畫石頭或灌木用）
  water: boolean[][]; // 小溪
  animals: AnimalSpot[];
  crates: CrateSpot[];
  stations: StationSpot[];
  blocked: boolean[][]; // 不能走的格子：石頭、小溪、動物、食材箱、料理台
};

const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

// 全域保留字：legend 不可以覆寫這些字元
export const RESERVED_CHARS = '.#~SFG';

// 預設角色字元（第 1、2 區沒有寫 legend，繼續使用這一組）
const DEFAULT_ANIMAL_CHARS: Record<string, Animal> = { M: 'monkey', B: 'bird', E: 'elephant', L: 'lion', D: 'deer' };

// 這一關實際使用的「字元 → 角色」對照：預設值 + legend。
// legend 寫了的字元，會先把預設角色拿掉（所以可以放心重複使用 M B E L D 這些字母）。
// 不合法的項目會被忽略，checkLegend / checkLevel 可以列出問題。
export function charMapOf(level: LevelDef): Record<string, Animal> {
  const map: Record<string, Animal> = { ...DEFAULT_ANIMAL_CHARS };
  for (const [ch, id] of Object.entries(level.legend ?? {})) {
    if (ch.length !== 1 || RESERVED_CHARS.includes(ch)) continue;
    delete map[ch];
    if (ANIMAL_IDS.includes(id as Animal)) map[ch] = id as Animal;
  }
  return map;
}

// legend 值的寫法：'turtle'（角色）、'crate:tomato'（食材箱）、'station:table'（料理台）
export function thingMapOf(level: LevelDef): { crates: Record<string, Ingredient>; stations: Record<string, StationKind> } {
  const crates: Record<string, Ingredient> = {};
  const stations: Record<string, StationKind> = {};
  for (const [ch, id] of Object.entries(level.legend ?? {})) {
    if (ch.length !== 1 || RESERVED_CHARS.includes(ch)) continue;
    if (id.startsWith('crate:') && isIngredient(id.slice(6))) crates[ch] = id.slice(6) as Ingredient;
    else if (id.startsWith('station:') && STATION_KINDS.includes(id.slice(8) as StationKind)) stations[ch] = id.slice(8) as StationKind;
  }
  return { crates, stations };
}

// 開發檢查：列出 legend 的錯誤（覆寫保留字、字元不是單一字、角色或食材或料理台 id 未登記）。沒有問題回傳空陣列。
export function checkLegend(level: LevelDef): string[] {
  const problems: string[] = [];
  for (const [ch, id] of Object.entries(level.legend ?? {})) {
    if (ch.length !== 1) problems.push(`「${ch}」必須是單一字元`);
    else if (RESERVED_CHARS.includes(ch)) problems.push(`「${ch}」是全域保留字，不能放進 legend`);
    if (id.startsWith('crate:')) {
      if (!isIngredient(id.slice(6))) problems.push(`「${ch}」的食材 id「${id.slice(6)}」尚未登記`);
    } else if (id.startsWith('station:')) {
      if (!STATION_KINDS.includes(id.slice(8) as StationKind)) problems.push(`「${ch}」的料理台種類「${id.slice(8)}」尚未登記`);
    } else if (!ANIMAL_IDS.includes(id as Animal)) {
      problems.push(`「${ch}」對應的角色 id「${id}」尚未登記`);
    }
  }
  return problems;
}

// 開發檢查（整關）：棋盤大小、起點與旗子、legend、訂單的料理台、食材選單。沒有問題回傳空陣列。
export function checkLevel(level: LevelDef): string[] {
  const problems = checkLegend(level);
  if (level.grid.length !== level.rows) problems.push(`grid 有 ${level.grid.length} 列，但 rows 是 ${level.rows}`);
  level.grid.forEach((line, i) => {
    if (line.length !== level.cols) problems.push(`第 ${i + 1} 列有 ${line.length} 個字元，但 cols 是 ${level.cols}`);
  });
  const flat = level.grid.join('');
  if ((flat.match(/S/g) ?? []).length !== 1) problems.push('起點 S 必須剛好一個');
  if ((flat.match(/F/g) ?? []).length !== 1) problems.push('旗子 F 必須剛好一個');
  const { crates, stations } = thingMapOf(level);
  for (const sv of level.serves ?? []) {
    if (!(sv.at in stations) || !flat.includes(sv.at)) problems.push(`訂單的料理台「${sv.at}」不在棋盤上`);
    if (!Object.values(crates).includes(sv.item)) problems.push(`訂單的食材「${sv.item}」沒有食材箱`);
  }
  if (level.allowed.includes('recipe') && !level.recipe) problems.push('allowed 有 recipe，但沒有設定 recipe 格子');
  if (!level.allowed.includes('recipe') && level.recipe) problems.push('有 recipe 格子，但 allowed 沒有 recipe');
  return problems;
}

// ---------- 方便寫關卡資料的小工具 ----------
export const slot = (preset?: Command, target?: Target): SlotNode => ({ type: 'slot', preset, target });
export const slots = (n: number): SlotNode[] => Array.from({ length: n }, () => slot());
export const rep = (times: number, n: number): RepeatNode => ({ type: 'repeat', times, body: slots(n) });
export const repChoose = (times: number, n: number): RepeatNode => ({ type: 'repeat', times, body: slots(n), choose: true });
export const until = (n: number): UntilNode => ({ type: 'until', body: slots(n) });

// ---------- 棋盤 ----------
export function parseLevel(level: LevelDef): ParsedLevel {
  let start: Pos = { row: 0, col: 0 };
  let goal: Pos = { row: 0, col: 0 };
  const gems: Pos[] = [];
  const animals: AnimalSpot[] = [];
  const crates: CrateSpot[] = [];
  const stations: StationSpot[] = [];
  const rocks: boolean[][] = [];
  const water: boolean[][] = [];
  const blocked: boolean[][] = [];
  const charMap = charMapOf(level);
  const things = thingMapOf(level);
  level.grid.forEach((line, row) => {
    rocks.push([]);
    water.push([]);
    blocked.push([]);
    for (let col = 0; col < level.cols; col++) {
      const ch = line[col] ?? '.';
      const isRock = ch === '#';
      const isWater = ch === '~';
      const animal = charMap[ch];
      const crate = things.crates[ch];
      const station = things.stations[ch];
      rocks[row].push(isRock);
      water[row].push(isWater);
      blocked[row].push(isRock || isWater || animal !== undefined || crate !== undefined || station !== undefined);
      if (animal) animals.push({ animal, row, col });
      if (crate) crates.push({ ingredient: crate, row, col });
      if (station) stations.push({ kind: station, ch, row, col });
      if (ch === 'S') start = { row, col };
      if (ch === 'F') goal = { row, col };
      if (ch === 'G') gems.push({ row, col });
    }
  });
  return { start, goal, gems, rocks, water, animals, crates, stations, blocked };
}

// ---------- 程式版面 ----------
export function slotCount(layout: LayoutNode[]): number {
  return layout.reduce((n, node) => n + (node.type === 'slot' ? 1 : node.body.length), 0);
}

// 這一關所有空格的數量：主程式的空格 + 「我的食譜」的空格（食譜的格子編號接在主程式後面）
export function totalSlots(level: LevelDef): number {
  return slotCount(level.layout) + (level.recipe?.length ?? 0);
}

export function presetValues(level: LevelDef): (Command | null)[] {
  const values: (Command | null)[] = [];
  for (const node of level.layout) {
    if (node.type === 'slot') values.push(node.preset ?? null);
    else node.body.forEach((s) => values.push(s.preset ?? null));
  }
  (level.recipe ?? []).forEach((s) => values.push(s.preset ?? null));
  return values;
}

// 預先放好的說話對象（和 presetValues 一樣依空格順序排列）
export function presetTargets(level: LevelDef): (Target | null)[] {
  const targets: (Target | null)[] = [];
  for (const node of level.layout) {
    if (node.type === 'slot') targets.push(node.target ?? null);
    else node.body.forEach((s) => targets.push(s.target ?? null));
  }
  (level.recipe ?? []).forEach((s) => targets.push(s.target ?? null));
  return targets;
}

// 每個「重複」區塊一開始顯示的次數（依出現順序）。只算 repeat，不含 until。
export function initialTimes(layout: LayoutNode[]): number[] {
  return layout.filter((n): n is RepeatNode => n.type === 'repeat').map((n) => n.times);
}

export type Step = { slot: number; cmd: Command };

// 把「空格 + 重複區塊」展開成依序執行的指令清單（空的空格會被略過）。
// 注意：「重複直到」要在執行時才知道會跑幾輪，所以這裡只展開一輪；實際執行請用 simulate()。
export function expandSteps(layout: LayoutNode[], values: (Command | null)[], times?: number[]): Step[] {
  const steps: Step[] = [];
  let index = 0;
  let repeatIndex = 0;
  for (const node of layout) {
    if (node.type === 'slot') {
      const cmd = values[index];
      if (cmd) steps.push({ slot: index, cmd });
      index += 1;
    } else {
      const base = index;
      const count = node.type === 'repeat' ? (times?.[repeatIndex++] ?? node.times) : 1;
      for (let t = 0; t < count; t++) {
        node.body.forEach((_, i) => {
          const cmd = values[base + i];
          if (cmd) steps.push({ slot: base + i, cmd });
        });
      }
      index += node.body.length;
    }
  }
  return steps;
}

// ---------- 單一步驟的規則（simulate 與 solveMin 共用） ----------
type State = {
  row: number;
  col: number;
  dir: Dir;
  collected: number[];
  talkIdx: number;
  held: Ingredient | null; // 手上拿著的食材（一次只能拿一樣）
  serveIdx: number; // 訂單已經送出幾份
};

// win 過關　bump 撞到了　empty 沒有放指令　short 沒走到旗子　gems 到了旗子但還有寶石沒收集
// 以下是第 2 區新增：
// talkPick 沒選說話對象　talkNear 旁邊沒有那隻動物　talkFace 沒有面向那隻動物　talkWho 面前是別的動物
// talkOrder 說話順序不對　talks 還有動物沒說到話　loop 「重複直到」一直走不到旗子
// 以下是第 4 區新增：
// grabPick 沒選食材　grabNear 旁邊沒有那種食材箱　grabFace 沒有面向食材箱　grabWho 面前是別種食材箱
// handsFull 手上已經有食材　dropEmpty 手上沒有東西可以放　dropNear 旁邊沒有料理台　dropFace 沒有面向料理台
// dropOrder 這份料理不是送到這個料理台　dropWrong 食材不對　serves 還有訂單沒送完　recipeEmpty 食譜裡還沒放方塊
export type Outcome =
  | 'win'
  | 'bump'
  | 'empty'
  | 'short'
  | 'gems'
  | 'talkPick'
  | 'talkNear'
  | 'talkFace'
  | 'talkWho'
  | 'talkOrder'
  | 'talks'
  | 'loop'
  | 'grabPick'
  | 'grabNear'
  | 'grabFace'
  | 'grabWho'
  | 'handsFull'
  | 'dropEmpty'
  | 'dropNear'
  | 'dropFace'
  | 'dropOrder'
  | 'dropWrong'
  | 'serves'
  | 'recipeEmpty';

// 失敗時畫面要顯示的名稱：
// target / actual / expected 是說話的對象；item 小朋友選的食材、actualItem 面前的食材箱、expectedItem 訂單要的食材、held 手上的食材
export type FailInfo = {
  target?: Animal;
  actual?: Animal;
  expected?: Animal;
  item?: Ingredient;
  actualItem?: Ingredient;
  expectedItem?: Ingredient;
  held?: Ingredient;
};

type StepFail =
  | 'bump' | 'talkPick' | 'talkNear' | 'talkFace' | 'talkWho' | 'talkOrder'
  | 'grabPick' | 'grabNear' | 'grabFace' | 'grabWho' | 'handsFull'
  | 'dropEmpty' | 'dropNear' | 'dropFace' | 'dropOrder' | 'dropWrong';
type Dropped = { item: Ingredient; row: number; col: number };
type StepResult =
  | { ok: true; state: State; talked?: Animal; grabbed?: Ingredient; dropped?: Dropped }
  | { ok: false; state: State; outcome: StepFail; info?: FailInfo };

function animalAt(p: ParsedLevel, row: number, col: number): Animal | undefined {
  return p.animals.find((a) => a.row === row && a.col === col)?.animal;
}
function crateAt(p: ParsedLevel, row: number, col: number): Ingredient | undefined {
  return p.crates.find((c) => c.row === row && c.col === col)?.ingredient;
}
function stationAt(p: ParsedLevel, row: number, col: number): StationSpot | undefined {
  return p.stations.find((c) => c.row === row && c.col === col);
}

function applyCommand(level: LevelDef, p: ParsedLevel, st: State, cmd: Command, target: Target | null): StepResult {
  if (cmd === 'left') return { ok: true, state: { ...st, dir: ((st.dir + 3) % 4) as Dir } };
  if (cmd === 'right') return { ok: true, state: { ...st, dir: ((st.dir + 1) % 4) as Dir } };
  if (cmd === 'recipe') return { ok: true, state: st }; // 食譜在 simulate / solveMin 裡展開，這裡不會執行到

  if (cmd === 'forward') {
    const nr = st.row + DR[st.dir];
    const nc = st.col + DC[st.dir];
    if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols || p.blocked[nr][nc]) {
      return { ok: false, state: st, outcome: 'bump' };
    }
    const gemIndex = p.gems.findIndex((g) => g.row === nr && g.col === nc);
    const collected = gemIndex >= 0 && !st.collected.includes(gemIndex) ? [...st.collected, gemIndex] : st.collected;
    return { ok: true, state: { ...st, row: nr, col: nc, collected } };
  }

  const fr = st.row + DR[st.dir];
  const fc = st.col + DC[st.dir];

  // grab：先判斷有沒有選食材、手上有沒有空，再判斷面前、旁邊有沒有那種食材箱
  if (cmd === 'grab') {
    if (!target || !isIngredient(target)) return { ok: false, state: st, outcome: 'grabPick' };
    if (st.held) return { ok: false, state: st, outcome: 'handsFull', info: { held: st.held } };
    const front = crateAt(p, fr, fc);
    if (front && front !== target) return { ok: false, state: st, outcome: 'grabWho', info: { item: target, actualItem: front } };
    if (!front) {
      const nearby = [0, 1, 2, 3].some((d) => crateAt(p, st.row + DR[d], st.col + DC[d]) === target);
      return { ok: false, state: st, outcome: nearby ? 'grabFace' : 'grabNear', info: { item: target } };
    }
    return { ok: true, state: { ...st, held: target }, grabbed: target };
  }

  // drop：手上要有食材，面前要是料理台；有訂單時，料理台和食材都要和訂單一樣
  if (cmd === 'drop') {
    if (!st.held) return { ok: false, state: st, outcome: 'dropEmpty' };
    const station = stationAt(p, fr, fc);
    if (!station) {
      const nearby = [0, 1, 2, 3].some((d) => stationAt(p, st.row + DR[d], st.col + DC[d]) !== undefined);
      return { ok: false, state: st, outcome: nearby ? 'dropFace' : 'dropNear' };
    }
    const dropped: Dropped = { item: st.held, row: station.row, col: station.col };
    if (level.serves) {
      const need = level.serves[st.serveIdx];
      if (need) {
        if (need.at !== station.ch) return { ok: false, state: st, outcome: 'dropOrder', info: { held: st.held, expectedItem: need.item } };
        if (need.item !== st.held) return { ok: false, state: st, outcome: 'dropWrong', info: { held: st.held, expectedItem: need.item } };
        return { ok: true, state: { ...st, held: null, serveIdx: st.serveIdx + 1 }, dropped };
      }
    }
    return { ok: true, state: { ...st, held: null }, dropped };
  }

  // talk：先判斷有沒有選對象，再判斷面前、旁邊有沒有那隻動物
  if (!target || isIngredient(target)) return { ok: false, state: st, outcome: 'talkPick' };
  const who = target as Animal;
  const front = animalAt(p, fr, fc);
  if (front && front !== who) return { ok: false, state: st, outcome: 'talkWho', info: { target: who, actual: front } };
  if (!front) {
    const nearby = [0, 1, 2, 3].some((d) => animalAt(p, st.row + DR[d], st.col + DC[d]) === who);
    return { ok: false, state: st, outcome: nearby ? 'talkFace' : 'talkNear', info: { target: who } };
  }
  // 面前就是那隻動物。這一關有規定說話順序時，順序不對也算失敗
  const expected = level.talks?.[st.talkIdx];
  if (level.talks && expected !== undefined && expected !== front) {
    return { ok: false, state: st, outcome: 'talkOrder', info: { target: who, expected } };
  }
  return { ok: true, state: { ...st, talkIdx: st.talkIdx + 1 }, talked: front };
}

function isFinished(level: LevelDef, p: ParsedLevel, st: State): boolean {
  return (
    st.row === p.goal.row &&
    st.col === p.goal.col &&
    st.collected.length === p.gems.length &&
    (!level.talks || st.talkIdx >= level.talks.length) &&
    (!level.serves || st.serveIdx >= level.serves.length)
  );
}

const startState = (level: LevelDef, p: ParsedLevel): State => ({
  row: p.start.row,
  col: p.start.col,
  dir: level.startDir,
  collected: [],
  talkIdx: 0,
  held: null,
  serveIdx: 0,
});

// ---------- 執行 ----------
export type Frame = {
  slot: number; // 正在執行的空格（畫面上用來標示；食譜裡的方塊是食譜的空格編號）
  cmd: Command; // cmd 是 recipe 的畫面：只是「呼叫食譜」，角色不動，接著會逐格執行食譜裡的方塊
  row: number;
  col: number;
  dir: Dir;
  bumped: boolean; // 前進時撞到石頭、小溪、動物、食材箱、料理台或邊界
  collected: number[]; // 到目前為止收集到的寶石編號
  held: Ingredient | null; // 這一步之後，手上拿著的食材
  talked?: Animal; // talk 成功時，說話的對象
  grabbed?: Ingredient; // grab 成功時，拿到的食材
  dropped?: Dropped; // drop 成功時，放下的食材與料理台的位置
  failed?: boolean; // talk、grab、drop 失敗
};

export type SimResult = { frames: Frame[]; outcome: Outcome; endPos: Pos; failInfo?: FailInfo };

export type SimOptions = {
  targets?: (Target | null)[]; // 每個空格選的說話對象或食材
  times?: number[]; // 每個「重複」區塊小朋友選的次數（依出現順序）
};

export function simulate(level: LevelDef, values: (Command | null)[], parsed?: ParsedLevel, options: SimOptions = {}): SimResult {
  const p = parsed ?? parseLevel(level);
  const frames: Frame[] = [];
  let st: State = startState(level, p);

  if (values.every((v) => v === null)) return { frames, outcome: 'empty', endPos: { row: st.row, col: st.col } };

  let failOutcome: Outcome | null = null;
  let failInfo: FailInfo | undefined;

  const recipeBase = slotCount(level.layout);
  const recipeLen = level.recipe?.length ?? 0;

  const pushBase = (index: number, cmd: Command) => ({
    slot: index,
    cmd,
    row: st.row,
    col: st.col,
    dir: st.dir,
    collected: [...st.collected],
    held: st.held,
  });

  // 執行一個空格。回傳 false 代表要停止
  const exec = (index: number): boolean => {
    const cmd = values[index];
    if (!cmd) return true;
    if (frames.length >= MAX_FRAMES) {
      failOutcome = 'loop';
      return false;
    }

    // 做食譜：先顯示「呼叫食譜」，再依序執行食譜裡的方塊（食譜裡面不能再放食譜）
    if (cmd === 'recipe') {
      if (index >= recipeBase) return true;
      frames.push({ ...pushBase(index, 'recipe'), bumped: false });
      const body = Array.from({ length: recipeLen }, (_, j) => recipeBase + j);
      if (!body.some((i) => values[i] && values[i] !== 'recipe')) {
        failOutcome = 'recipeEmpty';
        return false;
      }
      for (const i of body) if (!exec(i)) return false;
      return true;
    }

    const r = applyCommand(level, p, st, cmd, options.targets?.[index] ?? null);
    st = r.state;
    const base = pushBase(index, cmd);
    if (r.ok) {
      frames.push({
        ...base,
        bumped: false,
        ...(r.talked ? { talked: r.talked } : {}),
        ...(r.grabbed ? { grabbed: r.grabbed } : {}),
        ...(r.dropped ? { dropped: r.dropped } : {}),
      });
      return true;
    }
    frames.push({ ...base, bumped: r.outcome === 'bump', ...(cmd === 'talk' || cmd === 'grab' || cmd === 'drop' ? { failed: true } : {}) });
    failOutcome = r.outcome;
    failInfo = r.info;
    return false;
  };

  const atGoal = () => st.row === p.goal.row && st.col === p.goal.col;

  let index = 0;
  let repeatIndex = 0;
  let stopped = false;
  for (const node of level.layout) {
    if (stopped) break;
    if (node.type === 'slot') {
      if (!exec(index)) stopped = true;
      index += 1;
    } else if (node.type === 'repeat') {
      const count = options.times?.[repeatIndex] ?? node.times;
      repeatIndex += 1;
      for (let t = 0; t < count && !stopped; t++) {
        for (let i = 0; i < node.body.length && !stopped; i++) if (!exec(index + i)) stopped = true;
      }
      index += node.body.length;
    } else {
      // until：還沒站上旗子就繼續重複
      let rounds = 0;
      while (!stopped && !atGoal()) {
        if (rounds++ >= UNTIL_MAX_ROUNDS) {
          failOutcome = 'loop';
          stopped = true;
          break;
        }
        for (let i = 0; i < node.body.length && !stopped; i++) if (!exec(index + i)) stopped = true;
      }
      index += node.body.length;
    }
  }

  const endPos = { row: st.row, col: st.col };
  if (failOutcome) return { frames, outcome: failOutcome, endPos, failInfo };

  let outcome: Outcome = 'short';
  if (atGoal()) {
    if (st.collected.length < p.gems.length) outcome = 'gems';
    else if (level.talks && st.talkIdx < level.talks.length) outcome = 'talks';
    else if (level.serves && st.serveIdx < level.serves.length) outcome = 'serves';
    else outcome = 'win';
  }
  return { frames, outcome, endPos };
}

// ---------- 星星 ----------
// 食譜裡的方塊和「做食譜」方塊都算在內，所以把重複的動作寫成食譜、反覆使用，才拿得到 3 顆星。
export function usedBlocks(values: (Command | null)[]): number {
  return values.filter((v) => v !== null).length;
}

// 過關得 1 顆；指令數不超過最少數量 + 2 得 2 顆；剛好是最少數量得 3 顆；使用過提示最多 2 顆。
export function starsFor(level: LevelDef, used: number, hintUsed: boolean): number {
  let stars = 1;
  if (used <= level.par + 2) stars = 2;
  if (used <= level.par) stars = 3;
  return hintUsed ? Math.min(stars, 2) : stars;
}

// ---------- 驗證用：找出過關所需的最少指令數 ----------
// 依序處理程式版面的每個區塊，並記住「走到這個區塊時的狀態」，所以空格再多也算得很快。
// 說話對象只嘗試棋盤上有出現的角色；食材只嘗試棋盤上有食材箱的種類（選別的一定失敗，不影響最少指令數）。
// 有「我的食譜」的關卡：先窮舉食譜裡的方塊，再算主程式，總數 = 主程式的方塊 + 食譜的方塊。
type Option = { cmd: Command; target: Target | null };
export type RecipeStep = Option;

// recipeHint：有「我的食譜」的關卡，食譜的排法很多，完整窮舉很慢。
// 給了 recipeHint（標準答案的食譜）時，只在這份食譜下找主程式最少要幾個方塊，答案 = 主程式 + 食譜的方塊數。
export function solveMin(level: LevelDef, recipeHint?: (RecipeStep | null)[]): number | null {
  const p = parseLevel(level);
  const onBoard = [...new Set(p.animals.map((a) => a.animal))];
  const crateItems = [...new Set(p.crates.map((c) => c.ingredient))];
  const baseOptions: Option[] = [
    ...level.allowed.filter((c) => c === 'forward' || c === 'left' || c === 'right').map((cmd) => ({ cmd, target: null })),
    ...(level.allowed.includes('talk') ? onBoard.map((a) => ({ cmd: 'talk' as Command, target: a as Target })) : []),
    ...(level.allowed.includes('grab') ? crateItems.map((i) => ({ cmd: 'grab' as Command, target: i as Target })) : []),
    ...(level.allowed.includes('drop') ? [{ cmd: 'drop' as Command, target: null }] : []),
  ];
  const INF = Infinity;
  const goalReached = (s: State) => s.row === p.goal.row && s.col === p.goal.col;

  // 一個區塊裡所有可能的排法：每個空格可以空著，或放一個選項
  const assignments = (n: number, opts: Option[]): (Option | null)[][] => {
    let all: (Option | null)[][] = [[]];
    for (let i = 0; i < n; i++) {
      const next: (Option | null)[][] = [];
      for (const a of all) for (const o of [null, ...opts]) next.push([...a, o]);
      all = next;
    }
    return all;
  };

  // recipeBody 是這一輪假設的食譜內容（沒有食譜的關卡是 null）。回傳主程式最少要幾個方塊。
  const solveMain = (recipeBody: (Option | null)[] | null): number => {
    const memo = new Map<string, number>();
    const key = (i: number, s: State) =>
      `${i}|${s.row},${s.col},${s.dir},${[...s.collected].sort().join('.')},${s.talkIdx},${s.held ?? '-'},${s.serveIdx}`;
    const useRecipe = recipeBody !== null && recipeBody.some((o) => o !== null);
    const options: Option[] = useRecipe ? [...baseOptions, { cmd: 'recipe', target: null }] : baseOptions;

    const stepOption = (s: State, o: Option): State | null => {
      if (o.cmd === 'recipe') {
        let cur: State | null = s;
        for (const b of recipeBody ?? []) {
          if (!b || !cur) continue;
          cur = stepOption(cur, b);
        }
        return cur;
      }
      const r = applyCommand(level, p, s, o.cmd, o.target);
      return r.ok ? r.state : null;
    };

    const runBody = (s: State, body: (Option | null)[]): State | null => {
      let cur: State | null = s;
      for (const o of body) {
        if (!o) continue;
        if (!cur) return null;
        cur = stepOption(cur, o);
      }
      return cur;
    };

    const best = (i: number, s: State): number => {
      if (i === level.layout.length) return isFinished(level, p, s) ? 0 : INF;
      const k = key(i, s);
      const hit = memo.get(k);
      if (hit !== undefined) return hit;
      const node = level.layout[i];
      let result = INF;

      if (node.type === 'slot') {
        result = best(i + 1, s);
        for (const o of options) {
          const r = stepOption(s, o);
          if (r) result = Math.min(result, 1 + best(i + 1, r));
        }
      } else {
        for (const body of assignments(node.body.length, options)) {
          const used = body.filter((b) => b !== null).length;
          if (used === 0) {
            result = Math.min(result, best(i + 1, s));
            continue;
          }
          if (node.type === 'repeat') {
            for (const count of node.choose ? REPEAT_CHOICES : [node.times]) {
              let cur: State | null = s;
              for (let t = 0; t < count && cur; t++) cur = runBody(cur, body);
              if (cur) result = Math.min(result, used + best(i + 1, cur));
            }
          } else {
            let cur: State | null = s;
            let rounds = 0;
            while (cur && !goalReached(cur) && rounds++ < UNTIL_MAX_ROUNDS) cur = runBody(cur, body);
            if (cur && goalReached(cur)) result = Math.min(result, used + best(i + 1, cur));
          }
        }
      }
      memo.set(k, result);
      return result;
    };

    return best(0, startState(level, p));
  };

  let answer: number;
  if (!level.recipe) {
    answer = solveMain(null);
  } else if (recipeHint) {
    const used = recipeHint.filter((b) => b !== null).length;
    const main = solveMain(recipeHint);
    answer = main === INF ? INF : main + used;
  } else {
    answer = solveMain(null);
    for (const body of assignments(level.recipe.length, baseOptions)) {
      const used = body.filter((b) => b !== null).length;
      if (used === 0) continue;
      const main = solveMain(body);
      if (main !== INF) answer = Math.min(answer, main + used);
    }
  }
  return answer === INF || answer === 0 ? null : answer;
}
