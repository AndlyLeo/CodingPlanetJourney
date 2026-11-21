// 關卡的遊戲規則（純邏輯，不含畫面）。
// 小朋友排好指令後，用 simulate() 一步一步算出角色的位置，畫面再依照結果播放動畫。

export type Dir = 0 | 1 | 2 | 3; // 0 = 上、1 = 右、2 = 下、3 = 左（順時針）
export type Command = 'forward' | 'left' | 'right' | 'talk'; // 前進、左轉、右轉、說話

// 動物（說話的對象）。第 2 區「動物歡樂島」開始使用；第 3 區「海底珊瑚王國」新增海底夥伴。
export type Animal =
  | 'monkey' | 'bird' | 'elephant' | 'lion' | 'deer' // 第 2 區
  | 'turtle' | 'clownfish' | 'dolphin' | 'jellyfish' | 'starfish'; // 第 3 區

// 所有已登記的角色 id（legend 只能對應到這裡的 id，打錯字會被擋下來）
export const ANIMAL_IDS: Animal[] = [
  'monkey', 'bird', 'elephant', 'lion', 'deer',
  'turtle', 'clownfish', 'dolphin', 'jellyfish', 'starfish',
];

// 程式版面：由「空格」「重複區塊」「重複直到區塊」組成。區塊裡面也有空格。
// preset：一開始就放好的指令（找錯誤關卡用）；target：preset 是 talk 時，預先選好的說話對象。
export type SlotNode = { type: 'slot'; preset?: Command; target?: Animal };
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
};

export type Pos = { row: number; col: number };
export type AnimalSpot = { animal: Animal; row: number; col: number };

export type ParsedLevel = {
  start: Pos;
  goal: Pos;
  gems: Pos[];
  rocks: boolean[][]; // 只有 # 石頭（畫面畫石頭或灌木用）
  water: boolean[][]; // 小溪
  animals: AnimalSpot[];
  blocked: boolean[][]; // 不能走的格子：石頭、小溪、動物
};

const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

// 全域保留字：legend 不可以覆寫這些字元
export const RESERVED_CHARS = '.#~SFG';

// 預設角色字元（第 1、2 區沒有寫 legend，繼續使用這一組）
const DEFAULT_ANIMAL_CHARS: Record<string, Animal> = { M: 'monkey', B: 'bird', E: 'elephant', L: 'lion', D: 'deer' };

// 這一關實際使用的「字元 → 角色」對照：預設值 + legend（不合法的項目會被忽略，checkLegend 可以列出問題）
export function charMapOf(level: LevelDef): Record<string, Animal> {
  const map: Record<string, Animal> = { ...DEFAULT_ANIMAL_CHARS };
  for (const [ch, id] of Object.entries(level.legend ?? {})) {
    if (ch.length !== 1 || RESERVED_CHARS.includes(ch)) continue;
    if (!ANIMAL_IDS.includes(id as Animal)) continue;
    map[ch] = id as Animal;
  }
  return map;
}

// 開發檢查：列出 legend 的錯誤（覆寫保留字、字元不是單一字、角色 id 未登記）。沒有問題回傳空陣列。
export function checkLegend(level: LevelDef): string[] {
  const problems: string[] = [];
  for (const [ch, id] of Object.entries(level.legend ?? {})) {
    if (ch.length !== 1) problems.push(`「${ch}」必須是單一字元`);
    else if (RESERVED_CHARS.includes(ch)) problems.push(`「${ch}」是全域保留字，不能放進 legend`);
    if (!ANIMAL_IDS.includes(id as Animal)) problems.push(`「${ch}」對應的角色 id「${id}」尚未登記`);
  }
  return problems;
}

// ---------- 方便寫關卡資料的小工具 ----------
export const slot = (preset?: Command, target?: Animal): SlotNode => ({ type: 'slot', preset, target });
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
  const rocks: boolean[][] = [];
  const water: boolean[][] = [];
  const blocked: boolean[][] = [];
  const charMap = charMapOf(level);
  level.grid.forEach((line, row) => {
    rocks.push([]);
    water.push([]);
    blocked.push([]);
    for (let col = 0; col < level.cols; col++) {
      const ch = line[col] ?? '.';
      const isRock = ch === '#';
      const isWater = ch === '~';
      const animal = charMap[ch];
      rocks[row].push(isRock);
      water[row].push(isWater);
      blocked[row].push(isRock || isWater || animal !== undefined);
      if (animal) animals.push({ animal, row, col });
      if (ch === 'S') start = { row, col };
      if (ch === 'F') goal = { row, col };
      if (ch === 'G') gems.push({ row, col });
    }
  });
  return { start, goal, gems, rocks, water, animals, blocked };
}

// ---------- 程式版面 ----------
export function slotCount(layout: LayoutNode[]): number {
  return layout.reduce((n, node) => n + (node.type === 'slot' ? 1 : node.body.length), 0);
}

export function presetValues(level: LevelDef): (Command | null)[] {
  const values: (Command | null)[] = [];
  for (const node of level.layout) {
    if (node.type === 'slot') values.push(node.preset ?? null);
    else node.body.forEach((s) => values.push(s.preset ?? null));
  }
  return values;
}

// 預先放好的說話對象（和 presetValues 一樣依空格順序排列）
export function presetTargets(level: LevelDef): (Animal | null)[] {
  const targets: (Animal | null)[] = [];
  for (const node of level.layout) {
    if (node.type === 'slot') targets.push(node.target ?? null);
    else node.body.forEach((s) => targets.push(s.target ?? null));
  }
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
type State = { row: number; col: number; dir: Dir; collected: number[]; talkIdx: number };

// win 過關　bump 撞到了　empty 沒有放指令　short 沒走到旗子　gems 到了旗子但還有寶石沒收集
// 以下是第 2 區新增：
// talkPick 沒選說話對象　talkNear 旁邊沒有那隻動物　talkFace 沒有面向那隻動物　talkWho 面前是別的動物
// talkOrder 說話順序不對　talks 還有動物沒說到話　loop 「重複直到」一直走不到旗子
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
  | 'loop';

// 失敗時畫面要顯示的動物：target 小朋友選的對象、actual 實際面前的動物、expected 這一步該說話的對象
export type FailInfo = { target?: Animal; actual?: Animal; expected?: Animal };

type StepFail = 'bump' | 'talkPick' | 'talkNear' | 'talkFace' | 'talkWho' | 'talkOrder';
type StepResult =
  | { ok: true; state: State; talked?: Animal }
  | { ok: false; state: State; outcome: StepFail; info?: FailInfo };

function animalAt(p: ParsedLevel, row: number, col: number): Animal | undefined {
  return p.animals.find((a) => a.row === row && a.col === col)?.animal;
}

function applyCommand(level: LevelDef, p: ParsedLevel, st: State, cmd: Command, target: Animal | null): StepResult {
  if (cmd === 'left') return { ok: true, state: { ...st, dir: ((st.dir + 3) % 4) as Dir } };
  if (cmd === 'right') return { ok: true, state: { ...st, dir: ((st.dir + 1) % 4) as Dir } };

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

  // talk：先判斷有沒有選對象，再判斷面前、旁邊有沒有那隻動物
  if (!target) return { ok: false, state: st, outcome: 'talkPick' };
  const front = animalAt(p, st.row + DR[st.dir], st.col + DC[st.dir]);
  if (front && front !== target) return { ok: false, state: st, outcome: 'talkWho', info: { target, actual: front } };
  if (!front) {
    const nearby = [0, 1, 2, 3].some((d) => animalAt(p, st.row + DR[d], st.col + DC[d]) === target);
    return { ok: false, state: st, outcome: nearby ? 'talkFace' : 'talkNear', info: { target } };
  }
  // 面前就是那隻動物。這一關有規定說話順序時，順序不對也算失敗
  const expected = level.talks?.[st.talkIdx];
  if (level.talks && expected !== undefined && expected !== front) {
    return { ok: false, state: st, outcome: 'talkOrder', info: { target, expected } };
  }
  return { ok: true, state: { ...st, talkIdx: st.talkIdx + 1 }, talked: front };
}

function isFinished(level: LevelDef, p: ParsedLevel, st: State): boolean {
  return (
    st.row === p.goal.row &&
    st.col === p.goal.col &&
    st.collected.length === p.gems.length &&
    (!level.talks || st.talkIdx >= level.talks.length)
  );
}

// ---------- 執行 ----------
export type Frame = {
  slot: number; // 正在執行的空格（畫面上用來標示）
  cmd: Command;
  row: number;
  col: number;
  dir: Dir;
  bumped: boolean; // 前進時撞到石頭、小溪、動物或邊界
  collected: number[]; // 到目前為止收集到的寶石編號
  talked?: Animal; // talk 成功時，說話的對象
  failed?: boolean; // talk 失敗
};

export type SimResult = { frames: Frame[]; outcome: Outcome; endPos: Pos; failInfo?: FailInfo };

export type SimOptions = {
  targets?: (Animal | null)[]; // 每個空格選的說話對象
  times?: number[]; // 每個「重複」區塊小朋友選的次數（依出現順序）
};

export function simulate(level: LevelDef, values: (Command | null)[], parsed?: ParsedLevel, options: SimOptions = {}): SimResult {
  const p = parsed ?? parseLevel(level);
  const frames: Frame[] = [];
  let st: State = { row: p.start.row, col: p.start.col, dir: level.startDir, collected: [], talkIdx: 0 };

  if (values.every((v) => v === null)) return { frames, outcome: 'empty', endPos: { row: st.row, col: st.col } };

  let failOutcome: Outcome | null = null;
  let failInfo: FailInfo | undefined;

  // 執行一個空格。回傳 false 代表要停止
  const exec = (index: number): boolean => {
    const cmd = values[index];
    if (!cmd) return true;
    if (frames.length >= MAX_FRAMES) {
      failOutcome = 'loop';
      return false;
    }
    const r = applyCommand(level, p, st, cmd, options.targets?.[index] ?? null);
    st = r.state;
    const base = { slot: index, cmd, row: st.row, col: st.col, dir: st.dir, collected: [...st.collected] };
    if (r.ok) {
      frames.push({ ...base, bumped: false, ...(r.talked ? { talked: r.talked } : {}) });
      return true;
    }
    frames.push({ ...base, bumped: r.outcome === 'bump', ...(cmd === 'talk' ? { failed: true } : {}) });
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
    else outcome = 'win';
  }
  return { frames, outcome, endPos };
}

// ---------- 星星 ----------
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
// 說話對象只嘗試棋盤上有出現的動物（選別的動物一定失敗，不影響最少指令數）。
type Option = { cmd: Command; target: Animal | null };

export function solveMin(level: LevelDef): number | null {
  const p = parseLevel(level);
  const onBoard = [...new Set(p.animals.map((a) => a.animal))];
  const options: Option[] = [
    ...level.allowed.filter((c) => c !== 'talk').map((cmd) => ({ cmd, target: null })),
    ...(level.allowed.includes('talk') ? onBoard.map((a) => ({ cmd: 'talk' as Command, target: a })) : []),
  ];
  const INF = Infinity;
  const memo = new Map<string, number>();
  const key = (i: number, s: State) => `${i}|${s.row},${s.col},${s.dir},${[...s.collected].sort().join('.')},${s.talkIdx}`;
  const goalReached = (s: State) => s.row === p.goal.row && s.col === p.goal.col;

  // 一個區塊裡所有可能的排法：每個空格可以空著，或放一個選項
  const assignments = (n: number): (Option | null)[][] => {
    let all: (Option | null)[][] = [[]];
    for (let i = 0; i < n; i++) {
      const next: (Option | null)[][] = [];
      for (const a of all) for (const o of [null, ...options]) next.push([...a, o]);
      all = next;
    }
    return all;
  };

  const runBody = (s: State, body: (Option | null)[]): State | null => {
    let cur = s;
    for (const o of body) {
      if (!o) continue;
      const r = applyCommand(level, p, cur, o.cmd, o.target);
      if (!r.ok) return null;
      cur = r.state;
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
        const r = applyCommand(level, p, s, o.cmd, o.target);
        if (r.ok) result = Math.min(result, 1 + best(i + 1, r.state));
      }
    } else {
      for (const body of assignments(node.body.length)) {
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

  const answer = best(0, { row: p.start.row, col: p.start.col, dir: level.startDir, collected: [], talkIdx: 0 });
  return answer === INF || answer === 0 ? null : answer;
}
