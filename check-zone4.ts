// 第 4 區回歸檢查：新引擎的 solveMin 必須等於原本的 par，標準解法必須實際過關。
import { simulate, solveMin, usedBlocks, checkLevel, type Command, type Target } from './src/game/engine';
import { world04Levels } from './src/data/world-04-levels';

type B = [Command | null, Target | null];
const f: B = ['forward', null], l: B = ['left', null], r: B = ['right', null], R: B = ['recipe', null], d: B = ['drop', null], N: B = [null, null];
const g = (t: Target): B => ['grab', t];
const T = (t: Target): B => ['talk', t];

const recA: B[] = [l, g('tomato'), r, r, d];
type Sol = { main: B[]; recipe?: B[]; times?: number[] };
const sols: Record<number, Sol> = {
  1: { main: [f, f, g('tomato'), l, d] },
  2: { main: [f, f, l, g('pepper'), r, d] },
  3: { main: [f, f, l, g('flour'), r, d, r, g('tomato'), l, d] },
  4: { main: [f, f, g('tomato'), l, d, r, r, T('cat')] },
  5: { main: [f, R, l, f, f, R], recipe: recA },
  6: { main: [f, R, l, f, f, R], recipe: [l, g('bread'), r, r, d], times: [2] }, // 主程式：前進、重複2（食譜、左轉、前進、前進）、食譜
  7: { main: [f, R, r, f, r, f, R], recipe: [r, g('strawberry'), l, l, d], times: [3] },
  8: { main: [f, R, l, f, f, R], recipe: recA, times: [2] },
  9: { main: [f, R, l, f, r, f, R], recipe: recA },
  10: { main: [f, R], recipe: [r, g('pepper'), l, l, d, r, f, f], times: [3] },
  11: { main: [f, R, r, f, l, f, f, R], recipe: [l, g('tomato'), r, d], times: [2] },
  12: { main: [f, R, r, f, l, f, f, R, r, T('cat')], recipe: [l, g('tomato'), r, d] },
};
// 主程式的平面格子（空格、重複、until 的格子）要和關卡 layout 對齊，缺的補空
const fit = (lv: (typeof world04Levels)[number], main: B[]) => {
  const n = lv.layout.reduce((a, x) => a + (x.type === 'slot' ? 1 : x.body.length), 0);
  const out = [...main];
  // 依 layout 形狀把標準解的方塊放進去：slot 依序放；repeat/until 的 body 依序放
  return out.concat(Array(Math.max(0, n - out.length)).fill(N));
};

let bad = 0;
for (const lv of world04Levels) {
  const s = sols[lv.id];
  const issues = checkLevel(lv);
  const main = fit(lv, s.main);
  const all = [...main, ...(s.recipe ?? [])];
  const values = all.map((x) => x[0]);
  const targets = all.map((x) => x[1]);
  const t0 = Date.now();
  const sim = simulate(lv, values, undefined, { targets, times: s.times });
  const hint = s.recipe?.map(([cmd, target]) => ({ cmd: cmd as Command, target }));
  const m = solveMin(lv, hint);
  const used = usedBlocks(values);
  const ok = sim.outcome === 'win' && m === lv.par && used === lv.par && issues.length === 0;
  if (!ok) bad++;
  console.log(`4-${lv.id} par=${lv.par} solve=${m} 標準解=${sim.outcome} 用了${used}個 檢查=${issues.length ? issues : 'OK'} ${ok ? 'OK' : '❌'} (${Date.now() - t0}ms)`);
}
console.log(bad ? `有 ${bad} 關不一致` : '第 4 區全部通過');
