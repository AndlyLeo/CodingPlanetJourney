// 第 5 區關卡驗證（12 關）：版面檢查、標準解法實際過關、solveMin 等於 par、「不用條件的程式」必須失敗，
// 以及各關自己的設計目的（數步數會失敗、找錯誤／補程式的預設程式不能過關、不用條件的食譜會失敗……）。
import {
  simulateAll, solveMin, usedBlocks, checkLevel, checkLegend, until, repChoose, slot, slots, presetValues, presetTargets, initialTimes, slotCount,
  type Command, type Target, type LevelDef,
} from './src/game/engine';
import { world05Levels } from './src/data/world-05-levels';

type B = [Command | null, Target | null];
const f: B = ['forward', null], l: B = ['left', null], r: B = ['right', null], E: B = ['else', null], d: B = ['drop', null], R: B = ['recipe', null];
const IF = (c: Target): B => ['if', c];
const g = (t: Target): B => ['grab', t];
const T = (t: Target): B => ['talk', t];
const N: B = [null, null];

// 食譜（第 10、12 關）：左轉、如果前面是貨架就拿、右轉、右轉、如果手上有東西就放、左轉（共 8 個方塊）
const stopRecipe: B[] = [l, IF('shelf'), g('milk'), r, r, IF('holding'), d, l];

// 標準解法：主程式（依序填進關卡的格子）＋ 食譜
type Sol = { main: B[]; recipe?: B[] };
const sols: Record<number, Sol> = {
  1: { main: [r, N, N, f, N] },
  2: { main: [IF('blocked'), r, f] },
  3: { main: [IF('rightFree'), r, f] },
  4: { main: [IF('blocked'), r, f] }, // 預先放好的是「右邊有路」，這是改對之後的答案
  5: { main: [IF('blocked'), r, f] },
  6: { main: [f, l, IF('shelf'), g('milk'), E, d, r] },
  7: { main: [f, l, IF('holding'), d, IF('shelf'), g('milk'), r] },
  8: { main: [f, l, IF('person'), T('robot'), r] },
  9: { main: [IF('free'), f, E, r] },
  10: { main: [f, R], recipe: stopRecipe },
  11: { main: [IF('rightFree'), r, IF('free'), f, E, l] },
  12: { main: [IF('blocked'), r, f, R, T('cat')], recipe: stopRecipe },
};
// 驗證 par 用的版本：格子剛好 par 格（再多的格子不會讓最少方塊變少，只會讓求解變慢）
const exactLayout = (lv: LevelDef) => (lv.id === 1 ? [slot(), repChoose(2, 2), until(1)] : lv.recipe ? lv.layout : [until(lv.par)]);
const exact = (lv: LevelDef): LevelDef => ({ ...lv, layout: exactLayout(lv) });
const hintOf = (b?: B[]) => b?.map(([cmd, target]) => ({ cmd: cmd as Command, target }));
const play = (lv: LevelDef, main: B[], recipe?: B[], times?: number[]) => {
  const all = [...main, ...(recipe ?? [])];
  const values = all.map((x) => x[0]); const targets = all.map((x) => x[1]);
  return { res: simulateAll(lv, values, { targets, times }), used: usedBlocks(values) };
};
const slotsGiven = (lv: LevelDef) => lv.layout.reduce((a, n) => a + (n.type === 'slot' ? 1 : n.body.length), 0);

let bad = 0;
const fail = (msg: string) => { bad++; console.log('   ❌', msg); };
for (const lv of world05Levels) {
  const issues = [...checkLevel(lv), ...checkLegend(lv)];
  const sol = sols[lv.id];
  const std = play(lv, sol.main, sol.recipe);
  const outs = std.res.map((x) => x.outcome);
  const t0 = Date.now();
  const m = solveMin(exact(lv), hintOf(sol.recipe));
  const ms = Date.now() - t0;
  const extra: string[] = [];

  if (lv.allowed.includes('if') && !lv.recipe) {
    // 沒有條件方塊的程式必須失敗：用這一關實際給的格子數，把 if／else 拿掉再解，應該找不到解
    const noCond = solveMin({ ...exact({ ...lv, par: slotsGiven(lv) }), allowed: lv.allowed.filter((c) => c !== 'if' && c !== 'else') });
    extra.push(`不用條件=${noCond === null ? '無解(對)' : noCond + '個(錯)'}`);
    if (noCond !== null) fail('不用條件也能過關，條件就沒有存在的理由');
  }
  // 只會前進：在每一種擺法都不能過關
  const onlyF = play(lv, [f]).res.map((x) => x.outcome);
  extra.push(`只會前進=${onlyF.join(',')}`);
  if (onlyF.some((o) => o === 'win')) fail('只會前進就能過關');

  if (lv.id === 1) {
    const count = play(lv, [r, f, f, N, N], undefined, [4]).res.map((x) => x.outcome);
    extra.push(`數步數=${count.join(',')}`);
    if (count[0] !== 'win' || count[1] === 'win') fail('「數步數」應該只有第 1 種擺法過關');
  }
  if (lv.id === 4) {
    const pv = presetValues(lv), pt = presetTargets(lv);
    const bug = simulateAll(lv, pv, { targets: pt, times: initialTimes(lv.layout) }).map((x) => x.outcome);
    const fixedT = [...pt]; fixedT[0] = 'blocked';
    const fixed = simulateAll(lv, pv, { targets: fixedT, times: initialTimes(lv.layout) }).map((x) => x.outcome);
    extra.push(`有錯的預設程式=${bug.join(',')}`, `改成「擋住」=${fixed.join(',')}`);
    if (bug[0] !== 'win' || bug[1] === 'win' || bug[2] === 'win') fail('預設的錯誤程式應該「第 1 種過關、第 2、3 種失敗」');
    if (fixed.some((o) => o !== 'win')) fail('改成「前面被擋住」後三種擺法都要過關');
  }
  if (lv.id === 8) {
    // 對著貨架也說話（沒有「如果」）、或對小花貓說話，都不能過關
    const noIf = play(lv, [f, l, T('robot'), r, N]).res.map((x) => x.outcome);
    const wrong = play(lv, [f, l, IF('person'), T('cat'), r]).res.map((x) => x.outcome);
    extra.push(`沒有如果=${noIf.join(',')}`, `對小花貓說話=${wrong.join(',')}`);
    if (noIf.some((o) => o === 'win') || wrong.some((o) => o === 'win')) fail('沒有「如果」或說話對象選錯，不該過關');
  }
  if (lv.id === 9) {
    // 老程式（前面有路就前進，後面兩格是空的）不能過關；補上「否則」「右轉」才過關
    const pv = presetValues(lv), pt = presetTargets(lv);
    const old = simulateAll(lv, pv, { targets: pt, times: initialTimes(lv.layout) }).map((x) => x.outcome);
    extra.push(`搬搬的老程式=${old.join(',')}`);
    if (old.some((o) => o === 'win')) fail('預先放好的老程式不該過關');
    // 「前面被擋住就右轉再前進」在轉彎處會撞牆（要連轉兩次才能掉頭）
    const blk = play(lv, [IF('blocked'), r, f, N]).res.map((x) => x.outcome);
    extra.push(`擋住就右轉=${blk.join(',')}`);
    if (blk.every((o) => o === 'win')) fail('「擋住就右轉再前進」不該三種擺法都過關');
  }
  if (lv.id === 10 || lv.id === 12) {
    // 不用條件的食譜（每一站都拿、都放）在有空檔的地方會失敗
    const plain: B[] = [l, g('milk'), r, r, d, l, N, N];
    const main = lv.id === 10 ? [f, R] : [IF('blocked'), r, f, R, T('cat')];
    const p = play(lv, main, plain).res.map((x) => x.outcome);
    extra.push(`不用條件的食譜=${p.join(',')}`);
    if (p.every((o) => o === 'win')) fail('不用條件的食譜不該全部過關');
  }

  const ok = issues.length === 0 && outs.every((o) => o === 'win') && std.used === lv.par && m === lv.par;
  if (!ok) { bad++; }
  console.log(
    `5-${lv.id} 擺法${outs.length} par=${lv.par} solve=${m} (${ms}ms) 標準解=${outs.join(',')} 用了${std.used}個 | ${extra.join(' | ')} | 檢查=${issues.length ? issues : 'OK'} ${ok ? 'OK' : '❌'}`,
  );
}
console.log(bad ? `有 ${bad} 項需要調整` : '第 5 區 12 關全部通過');
