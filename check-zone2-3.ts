import { parseLevel, simulate, solveMin, usedBlocks, starsFor, checkLegend, checkLevel, presetValues, presetTargets, initialTimes, slotCount, type Command, type Animal, type LevelDef } from './src/game/engine';
import { world02Levels } from './src/data/world-02-levels';
import { world03Levels } from './src/data/world-03-levels';

const C: Record<string, Command> = { f: 'forward', l: 'left', r: 'right', t: 'talk' };
// 標準解法：每個空格一個代號（f l r t 或 . 代表空）；targets 依空格；times 依重複區塊
type Sol = { v: string; targets?: Record<number, Animal>; times?: number[] };
const sols: Record<number, Sol> = {
  1: { v: 'fffft'.slice(0, 3) + 't.', targets: { 3: 'turtle' } },
  2: { v: 'ffl' + 'ft..', targets: { 4: 'clownfish' } },
  3: { v: 'ffff' + 'lff' + '..' },
  4: { v: 'ffl' + 'ff' + 'rt..', targets: { 6: 'dolphin' } },
  5: { v: 'frfl', times: [3] },
  6: { v: 'ft', targets: { 1: 'jellyfish' } },
  7: { v: 'frtl', targets: { 2: 'clownfish' }, times: [3] },
  8: { v: 'frfl' + 't', targets: { 4: 'dolphin' } },
  9: { v: 'ffl' + 't' + 'r' + 't' + 'r' + 't' + '..', targets: { 3: 'jellyfish', 5: 'dolphin', 7: 'starfish' } },
  10: { v: 'frfl' + 'r' + 'f' + 't', targets: { 6: 'turtle' }, times: [3] },
};

function run(level: LevelDef, sol: Sol) {
  const values = sol.v.split('').map((c) => (c === '.' ? null : C[c]));
  while (values.length < slotCount(level.layout)) values.push(null);
  const targets: (Animal | null)[] = values.map((_, i) => sol.targets?.[i] ?? null);
  return { values, ...simulate(level, values, undefined, { targets, times: sol.times }) };
}

console.log('--- 第 2 區相容性檢查（新引擎 solveMin 必須等於原本寫的 par）---');
for (const lv of world02Levels) {
  const m = solveMin(lv);
  console.log(`2-${lv.id} par=${lv.par} solve=${m} ${m === lv.par ? 'OK' : '❌ 不一致'}`);
}

console.log('--- 第 3 區 ---');
let bad = 0;
for (const lv of world03Levels) {
  const p = checkLegend(lv);
  const m = solveMin(lv);
  const r = run(lv, sols[lv.id]);
  const used = usedBlocks(r.values);
  const ok = r.outcome === 'win' && used === lv.par && m === lv.par;
  if (!ok) bad++;
  console.log(`3-${lv.id} par=${lv.par} solve=${m} 標準解outcome=${r.outcome} 用了${used}個 星=${starsFor(lv, used, false)} legend=${p.length ? p : 'OK'} ${ok ? 'OK' : '❌'}`);
}
// 第 8 關一開始的錯誤程式必須失敗
const l8 = world03Levels[7];
const pv = presetValues(l8), pt = presetTargets(l8);
console.log('8 初始（有錯）結果:', simulate(l8, pv, undefined, { targets: pt, times: initialTimes(l8.layout) }).outcome);
console.log(bad ? `有 ${bad} 關需要調整` : '全部通過');
