// 第 6 區關卡驗證（12 關）：版面檢查、標準解法實際過關、solveMin 等於 par、「只會前進」必須失敗，
// 以及各關自己的設計目的（預設次數不夠會餓肚子、多餵不失敗但用不到最少方塊、算錯隻數×勺數會失敗……）。
import {
  simulateAll, solveMin, usedBlocks, checkLevel, checkLegend, initialTimes, totalSlots, parseLevel, slots,
  type Command, type Target, type LevelDef,
} from './src/game/engine';
import { world06Levels } from './src/data/world-06-levels';

type B = [Command | null, Target | null];
const f: B = ['forward', null], l: B = ['left', null], r: B = ['right', null], d: B = ['drop', null], R: B = ['recipe', null];
const g = (t: Target): B => ['grab', t];
const T = (t: Target): B => ['talk', t];
const N: B = [null, null];

// 餵一勺（飼料桶在左、槽在前面）：左轉、拿飼料、右轉、放
const FEED: B[] = [l, g('feed'), r, d];
// 收一窩（雞窩在左前方、籃子在對面）：左轉、拿、右轉、右轉、放、左轉
const eggCycle = (item: Target): B[] => [l, g(item), r, r, d, l];

// 標準解法：main 依序填進所有空格（由外到內），recipe 接在後面；times 是「重複」的次數（由外到內）
type Sol = { main: B[]; recipe?: B[]; times?: number[] };
const sols: Record<number, Sol> = {
  1: { main: [...FEED, r, f, N] },
  2: { main: [...FEED, r, f], times: [3] },
  3: { main: [...FEED, r, f], times: [4] },
  4: { main: [...FEED, r, f, ...FEED, r, f], times: [2, 4] },
  5: { main: [l, g('egg'), r, r, d, l, f], times: [3] },
  6: { main: [R, f, r, f, l, f], recipe: eggCycle('egg'), times: [2, 2] },
  7: { main: [R, f, r, f, l, f], recipe: eggCycle('carrot'), times: [2, 3] },
  8: { main: [f, r, f, l], times: [3, 2] },
  9: { main: [...FEED, r, f], times: [3, 3] },
  10: { main: [...FEED, r, f], times: [2, 4] },
  11: { main: [...FEED, r, f, ...FEED, r, f], times: [2, 4, 3, 2] },
  12: { main: [...FEED, r, f, R, f, T('farmer')], recipe: eggCycle('egg'), times: [2, 4, 2, 2] },
};
const hintOf = (b?: B[]) => b?.map(([cmd, target]) => ({ cmd: cmd as Command, target }));
const play = (lv: LevelDef, main: B[], recipe?: B[], times?: number[]) => {
  const all = [...main, ...(recipe ?? [])];
  const values = all.map((x) => x[0]); const targets = all.map((x) => x[1]);
  return { res: simulateAll(lv, values, { targets, times }), used: usedBlocks(values) };
};
const outs = (lv: LevelDef, main: B[], recipe?: B[], times?: number[]) => play(lv, main, recipe, times).res.map((x) => x.outcome);

let bad = 0;
const fail = (msg: string) => { bad++; console.log('   ❌', msg); };

for (const lv of world06Levels) {
  const issues = [...checkLevel(lv), ...checkLegend(lv)];
  const sol = sols[lv.id];
  const std = play(lv, sol.main, sol.recipe, sol.times);
  const o = std.res.map((x) => x.outcome);
  const t0 = Date.now();
  const m = solveMin(lv, hintOf(sol.recipe));
  const ms = Date.now() - t0;
  const extra: string[] = [];
  const need = parseLevel(lv).troughs.map((t) => t.need);
  if (need.length) extra.push(`槽需求=${need.join('+')}勺`);

  // 畫面的記錄（和 level-screen.tsx 一樣的算法）：標準解跑完後，雞窩都拿光了、飼料槽都有倒滿、放上料理台的份數等於訂單
  {
    const parsed = parseLevel(lv);
    const taken = new Set<string>();
    const fedBy: Record<number, number> = {};
    let placedN = 0;
    for (const fr of std.res[0].frames) {
      if (fr.grabbedAt) taken.add(`${fr.grabbedAt.row},${fr.grabbedAt.col}`);
      if (fr.dropped?.trough) fedBy[fr.dropped.trough.index] = fr.dropped.trough.fed;
      else if (fr.dropped) placedN++;
    }
    const patches = parsed.crates.filter((c) => c.once);
    if (patches.some((c) => !taken.has(`${c.row},${c.col}`))) fail('標準解跑完，還有雞窩（菜畦）沒被拿光');
    if (parsed.troughs.some((t, i) => (fedBy[i] ?? 0) < t.need)) fail('標準解跑完，畫面記錄的飼料槽沒有裝滿');
    if (placedN !== (lv.serves?.length ?? 0)) fail(`放上料理台的份數 ${placedN} 和訂單 ${lv.serves?.length ?? 0} 不一樣`);
    extra.push(`畫面記錄：槽=${parsed.troughs.map((t, i) => `${fedBy[i] ?? 0}/${t.need}`).join(',') || '無'} 空窩=${patches.length} 訂單=${placedN}`);
  }

  // 只會前進：任何一種擺法都不能過關
  const onlyF = outs(lv, [f]);
  extra.push(`只會前進=${onlyF.join(',')}`);
  if (onlyF.some((x) => x === 'win')) fail('只會前進就能過關');

  // 一開始顯示的次數（小朋友沒改）不能直接過關：每一關的次數都要自己數、自己選
  if (initialTimes(lv.layout).length && lv.id !== 8) {
    const shown = outs(lv, sol.main, sol.recipe, undefined);
    extra.push(`沒改次數=${shown.join(',')}`);
    if (shown.every((x) => x === 'win') && lv.id !== 7) fail('不改次數就過關了，這一關沒有「數一數」的意義');
  }
  // 餵食關：少餵 1 勺會餓肚子、多餵不失敗
  if (need.length === 1 && [2, 3, 9, 10].includes(lv.id)) {
    const total = need[0];
    const feedN = (n: number) => outs(lv, [...Array.from({ length: n }, () => FEED).flat(), r, f]);
    // 這幾關的格子只夠放「一次重複」，所以用 times 控制
    const withTimes = (n: number) => outs(lv, sol.main, undefined, lv.id >= 9 ? [n, 1] : [n]);
    if (lv.id === 2 || lv.id === 3) {
      const less = withTimes(total - 1), exact = withTimes(total), more = withTimes(Math.min(4, total + 1));
      extra.push(`少餵=${less.join(',')} 剛好=${exact.join(',')} 多餵=${more.join(',')}`);
      if (less[0] !== 'hungry') fail('少餵 1 勺應該還餓著');
      if (exact[0] !== 'win') fail('剛好的勺數應該過關');
    } else {
      void feedN;
      const less = outs(lv, sol.main, undefined, [2, need[0] % 2 === 0 ? need[0] / 2 - 1 : 2]);
      extra.push(`算少=${less.join(',')}`);
      if (less.every((x) => x === 'win')) fail('勺數算少了還能過關');
    }
  }
  if (lv.id === 9) {
    const over = outs(lv, sol.main, undefined, [4, 4]); // 16 勺：多餵很多，仍然過關（只是浪費）
    const sheepOnly = outs(lv, sol.main, undefined, [3, 1]); // 只想到「3 隻羊 × 1 勺」
    extra.push(`多餵(4×4)=${over.join(',')}`, `忘了每隻要 3 勺(3×1)=${sheepOnly.join(',')}`);
    if (over[0] !== 'win') fail('多餵不該失敗');
    if (sheepOnly[0] === 'win') fail('只餵 3 勺不該過關');
  }
  if (lv.id === 10) {
    const sum = outs(lv, sol.main, undefined, [2, 3]); // 6 勺（少 2 勺）
    extra.push(`算成 6 勺=${sum.join(',')}`);
    if (sum[0] === 'win') fail('勺數不夠不該過關');
  }
  if (lv.id === 4) {
    const skipB = outs(lv, [...FEED, r, f, N, N, N, N, r, f], undefined, [2, 1]);
    extra.push(`只餵第一個畜欄=${skipB.join(',')}`);
    if (skipB[0] !== 'hungry') fail('只餵第一個畜欄，到了旗子應該還有動物餓著');
  }
  if (lv.id === 5) {
    // 雞窩每格只能拿一次：收完蛋、轉回來再拿同一個窩，窩已經空了
    const again = outs({ ...lv, layout: slots(10) }, [l, g('egg'), r, r, d, r, r, g('egg')]);
    extra.push(`同一個窩拿兩次=${again.join(',')}`);
    if (again[0] !== 'grabEmpty') fail('同一個雞窩拿第二次應該是「已經空了」');
  }
  if (lv.id === 6 || lv.id === 7) {
    const noRecipe = outs(lv, [N, f, r, f, l, f], undefined, sol.times);
    extra.push(`沒做食譜=${noRecipe.join(',')}`);
    if (noRecipe.some((x) => x === 'win')) fail('沒做食譜不該過關');
  }
  if (lv.id === 8) {
    const miss = outs(lv, sol.main, undefined, [3, 1]); // 每一階只走 1 格：沒有走過蟲
    extra.push(`每階只走 1 格=${miss.join(',')}`);
    if (miss.some((x) => x === 'win')) fail('少走了不該過關（蟲沒抓完）');
  }
  if (lv.id === 12) {
    const noTalk = outs(lv, [...FEED, r, f, R, f, N], eggCycle('egg'), sol.times);
    extra.push(`沒跟爺爺說話=${noTalk.join(',')}`);
    if (noTalk.some((x) => x === 'win')) fail('沒跟爺爺說話不該過關');
  }

  const ok = issues.length === 0 && o.every((x) => x === 'win') && std.used === lv.par && m === lv.par && totalSlots(lv) >= lv.par;
  if (!ok) bad++;
  console.log(`6-${lv.id} 擺法${o.length} par=${lv.par} solve=${m} (${ms}ms) 標準解=${o.join(',')} 用了${std.used}個 | ${extra.join(' | ')} | 檢查=${issues.length ? issues : 'OK'} ${ok ? 'OK' : '❌'}`);
}
console.log(bad ? `有 ${bad} 項需要調整` : '第 6 區 12 關全部通過');
