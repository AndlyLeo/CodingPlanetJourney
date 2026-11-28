// 第 5 區引擎自我檢查（小棋盤）：如果／否則、跳過規則、今日貨架（多種擺法）、求解器。
import { simulate, simulateAll, solveMin, usedBlocks, checkLevel, until, slots, type Command, type Target, type LevelDef } from './src/game/engine';

type B = [Command | null, Target | null];
const f: B = ['forward', null], l: B = ['left', null], r: B = ['right', null], E: B = ['else', null], d: B = ['drop', null];
const IF = (c: Target): B => ['if', c];
const g = (t: Target): B => ['grab', t];
const N: B = [null, null];

function runAll(name: string, lv: LevelDef, prog: B[], times?: number[]) {
  const values = prog.map((p) => p[0]); const targets = prog.map((p) => p[1]);
  const res = simulateAll(lv, values, { targets, times });
  console.log(name.padEnd(22), res.map((x) => x.outcome).join(','), '| 用了', usedBlocks(values), '個方塊');
  return res.map((x) => x.outcome);
}
let bad = 0;
const expect = (label: string, got: string[], want: string[]) => {
  const ok = got.join() === want.join();
  if (!ok) { bad++; console.log('  ❌', label, '預期', want.join(), '實際', got.join()); }
};

// ---- D：L 型走道，2 種擺法（一轉彎的位置不同）----
const corner: LevelDef = {
  id: 1, rows: 3, cols: 4, startDir: 1, allowed: ['forward', 'left', 'right', 'if'], condOptions: ['blocked', 'free', 'rightFree'],
  grid: ['S..#', '##.#', '##F#'], variants: [['S.##', '#.##', '#F##']],
  layout: [until(3)], par: 3,
};
console.log('checkLevel(corner):', checkLevel(corner).length ? checkLevel(corner) : 'OK');
expect('D 標準解', runAll('D 如果擋住→右轉；前進', corner, [IF('blocked'), r, f]), ['win', 'win']);
expect('D 只會前進', runAll('D 只會前進', corner, [f, N, N]), ['bump', 'bump']);
expect('D 沒選條件', runAll('D 沒選條件', corner, [['if', null], r, f]), ['condPick', 'condPick']);
console.log('D 最少方塊 =', solveMin(corner));
if (solveMin(corner) !== 3) { bad++; console.log('  ❌ D 最少應為 3'); }

// ---- C：貨架與收銀台輪流排（否則）----
const COOK = { t: 'crate:tomato', P: 'station:plate' };
const shelf: LevelDef = {
  id: 2, rows: 2, cols: 5, legend: COOK, startDir: 1, allowed: ['forward', 'left', 'right', 'grab', 'drop', 'if', 'else'],
  condOptions: ['shelf', 'holding'], grabOptions: ['tomato'],
  grid: ['.tPtP', 'S...F'], serves: [{ item: 'tomato', at: 'P' }, { item: 'tomato', at: 'P' }],
  layout: [until(7)], par: 7,
};
console.log('checkLevel(shelf):', checkLevel(shelf).length ? checkLevel(shelf) : 'OK');
expect('C 標準解', runAll('C 貨架拿、否則放', shelf, [f, l, IF('shelf'), g('tomato'), E, d, r]), ['win']);
expect('C 少了否則', runAll('C 少了否則', shelf, [f, l, IF('shelf'), g('tomato'), N, d, r]), ['dropNear']); // 拿完緊接著放，旁邊沒有收銀台
console.log('C 最少方塊 =', solveMin(shelf));
if (solveMin(shelf) !== 7) { bad++; console.log('  ❌ C 最少應為 7'); }

// ---- 跳過規則：連續條件（巢狀）、不成立時跳過整個「如果」鏈、每輪結束清掉 skip ----
const line: LevelDef = {
  id: 3, rows: 1, cols: 5, startDir: 1, allowed: ['forward', 'left', 'right', 'if', 'else'], condOptions: ['blocked', 'free'],
  grid: ['S...F'], layout: slots(4), par: 1,
};
// [如果 擋住][如果 有路][右轉][前進]：擋住不成立 → 跳過「如果有路」連同它的下一格（右轉），前進照做
const chain = simulate(line, ['if', 'if', 'right', 'forward'], undefined, { targets: ['blocked', 'free', null, null] });
console.log('連續條件', chain.outcome, '最後位置', JSON.stringify(chain.endPos), chain.frames.map((x) => (x.skipped ? '跳' : x.cmd)).join('/'));
if (chain.frames.length !== 4 || chain.endPos.col !== 1) { bad++; console.log('  ❌ 連續條件跳過規則不對'); }
// 最後一格是「如果」：不可影響下一輪（重複直到每輪清除）
const tail = simulate({ ...line, layout: [until(2)] }, ['forward', 'if'], undefined, { targets: [null, 'blocked'] });
console.log('尾端如果', tail.outcome);
if (tail.outcome !== 'win') { bad++; console.log('  ❌ 尾端「如果」不該影響下一輪'); }

console.log(bad ? `有 ${bad} 項不符` : '第 5 區引擎自我檢查全部通過');
