// 第 6 區引擎自我檢查（小棋盤）：每勺需求表、飼料槽（需求加總、多餵不失敗、食材不對）、單次取用箱（雞窩只能拿一次）、
// 巢狀重複（展開順序、次數編號、執行、solveMin）、新的 checkLevel 規則。
import {
  simulate, simulateAll, solveMin, checkLevel, checkLegend, slots, slot, until, untilOf, repOf, repChoose,
  expandSteps, initialTimes, slotCount, flatSlots, FEED_NEED, parseLevel, type Command, type Target, type LevelDef,
} from './src/game/engine';

type B = [Command | null, Target | null];
const f: B = ['forward', null], l: B = ['left', null], r: B = ['right', null], d: B = ['drop', null];
const g = (t: Target): B => ['grab', t];
const IF = (c: Target): B => ['if', c];

let bad = 0;
const expect = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(ok ? '  ✔' : '  ❌', label, ok ? '' : `預期 ${JSON.stringify(want)} 實際 ${JSON.stringify(got)}`);
  if (!ok) bad++;
};
const run = (lv: LevelDef, prog: B[], times?: number[]) =>
  simulateAll(lv, prog.map((p) => p[0]), { targets: prog.map((p) => p[1]), times }).map((x) => x.outcome);

// 棋盤字元（第 6 區的 legend 範例）：b 飼料桶、T 飼料槽、c 雞、k 鴨、p 豬、s 羊、e 雞窩（單次取用）、n 蛋箱（無限）、B 收蛋籃
const FARM = {
  b: 'crate:feed', T: 'station:trough', c: 'chicken', k: 'duck', p: 'pig', s: 'sheep',
  e: 'patch:egg', n: 'crate:egg', B: 'station:basket',
};
const mk = (grid: string[], extra: Partial<LevelDef> = {}): LevelDef => ({
  id: 1, rows: grid.length, cols: grid[0].length, legend: FARM, startDir: 0,
  allowed: ['forward', 'left', 'right', 'grab', 'drop', 'if', 'else'], condOptions: ['shelf', 'holding', 'empty'], grabOptions: ['feed'],
  grid, layout: slots(12), par: 6, ...extra,
});

console.log('1. 每隻動物要吃的勺數');
expect('雞 1、鴨 2、羊 3、豬 4', [FEED_NEED.chicken, FEED_NEED.duck, FEED_NEED.sheep, FEED_NEED.pig], [1, 2, 3, 4]);

console.log('2. 飼料槽');
// 站在 (2,1) 面向上：左邊 (2,0) 是飼料桶，前面 (1,1) 是飼料槽，槽上方 (0,1) 一隻雞，旗子在 (3,1)
const one = mk(['.c.', '.T.', 'bS.', '.F.']);
console.log('  checkLevel:', checkLevel(one).length ? checkLevel(one) : 'OK', '| checkLegend:', checkLegend(one).length ? checkLegend(one) : 'OK');
expect('一隻雞：槽的需求 = 1 勺', parseLevel(one).troughs.map((t) => t.need), [1]);
const feedOnce: B[] = [l, g('feed'), r, d, r, r, f]; // 左轉對飼料桶、拿、右轉對飼料槽、放、轉身朝下、前進到旗子
expect('餵 1 勺 → 過關', run(one, feedOnce), ['win']);
expect('沒餵就走到旗子 → 動物還餓著', run(one, [r, r, f]), ['hungry']);
expect('多餵 1 勺（浪費）→ 還是過關', run(one, [l, g('feed'), r, d, l, g('feed'), r, d, r, r, f]), ['win']);
const fr = simulate(one, feedOnce.map((x) => x[0]), undefined, { targets: feedOnce.map((x) => x[1]) }).frames;
expect('放進槽時，畫面資料：裝滿了、剛好裝滿', fr.find((x) => x.cmd === 'drop')?.dropped?.trough, { index: 0, fed: 1, need: 1, full: true, justFull: true });
const fr2 = simulate(one, [l, g('feed'), r, d, l, g('feed'), r, d].map((c) => c[0]), undefined, { targets: [null, 'feed', null, null, null, 'feed', null, null] }).frames;
expect('第二次放（多餵）不是「剛好裝滿」', fr2.filter((x) => x.cmd === 'drop')[1]?.dropped?.trough?.justFull, false);

const mixed = mk(['pkc', '.T.', 'bS.', '.F.'], { layout: slots(40) }); // 豬 4 + 鴨 2 + 雞 1（格子放寬到 40 格，餵得多也放得下）
expect('豬＋鴨＋雞：需求 = 7 勺', parseLevel(mixed).troughs.map((t) => t.need), [7]);
const feedN = (n: number): B[] => [...Array.from({ length: n }, () => [l, g('feed'), r, d] as B[]).flat(), r, r, f];
expect('餵 6 勺（少 1 勺）→ 還餓著', run(mixed, feedN(6)), ['hungry']);
expect('餵 7 勺 → 過關', run(mixed, feedN(7)), ['win']);
expect('餵 9 勺（多餵）→ 過關', run(mixed, feedN(9)), ['win']);
const eggBox = mk(['.c.', '.T.', 'nS.', '.F.'], { grabOptions: ['egg'] });
expect('把蛋放進飼料槽 → 食材不對', run(eggBox, [l, g('egg'), r, d]), ['dropWrong']);
expect('手上有飼料還想再拿 → 手已經滿了', run(one, [l, g('feed'), g('feed')]), ['handsFull']);
const hens3 = mk(['ccc', '.T.', 'bS.', '.F.'], { layout: [repChoose(3, 4), slot(), slot(), slot()] });
expect('3 隻雞 = 3 勺：重複 3 次（左轉、拿、右轉、放）→ 過關', run(hens3, [l, g('feed'), r, d, r, r, f]), ['win']);
expect('重複只選 2 次 → 還餓著', run(hens3, [l, g('feed'), r, d, r, r, f], [2]), ['hungry']);
expect('一隻雞最少 7 個方塊（solveMin）', solveMin({ ...one, layout: slots(7) }), 7);
expect('3 隻雞：重複 3 次的程式最少 4 + 3 = 7 個方塊（solveMin）', solveMin(hens3), 7);
const twoVariants = mk(['.c.', '.T.', 'bS.', '.F.'], { variants: [['kck', '.T.', 'bS.', '.F.']], layout: slots(40) }); // 第 2 種擺法需要 5 勺
expect('兩種擺法：餵 1 勺只有第 1 種過關', run(twoVariants, feedOnce), ['win', 'hungry']);
expect('兩種擺法：餵 5 勺兩種都過關', run(twoVariants, feedN(5)), ['win', 'win']);

console.log('3. checkLevel 新規則');
const msgs = (lv: LevelDef) => checkLevel(lv).join('｜');
expect('槽旁邊沒有動物 → 提醒', msgs(mk(['...', '.T.', 'bS.', '.F.'])).includes('旁邊沒有需要吃飼料的動物'), true);
expect('有槽沒有飼料桶 → 提醒', msgs(mk(['.c.', '.T.', '.S.', '.F.'])).includes('沒有飼料桶'), true);
expect('三層重複 → 提醒', msgs(mk(['.c.', '.T.', 'bS.', '.F.'], { layout: [repOf(2, [repOf(2, [repOf(2, [slot()])])])] })).includes('兩層'), true);
expect('兩層巢狀 → 不提醒', msgs(mk(['.c.', '.T.', 'bS.', '.F.'], { layout: [repOf(2, [slot(), repOf(3, [slot()])])] })).includes('兩層'), false);
expect('重複直到裡面放一層重複 → 不提醒', msgs(mk(['.c.', '.T.', 'bS.', '.F.'], { layout: [untilOf([slot(), repOf(2, [slot()])])] })).includes('兩層'), false);

console.log('4. 單次取用箱（雞窩）');
// (0,0) 雞窩、(0,1) 收蛋籃、(0,2) 旗子；站在 (1,1) 面向左 = 雞窩。右轉 = 面向上 = 籃子。
const nest = mk(['.BF', 'eS.'], { grabOptions: ['egg'], startDir: 3, serves: [{ item: 'egg', at: 'B' }, { item: 'egg', at: 'B' }] });
console.log('  checkLevel:', checkLevel(nest).length ? checkLevel(nest) : 'OK', '| checkLegend:', checkLegend(nest).length ? checkLegend(nest) : 'OK');
expect('拿 → 放 → 再拿同一個窩：已經空了', run(nest, [g('egg'), r, d, l, g('egg')]), ['grabEmpty']);
const frNest = simulate(nest, ['grab', 'right', 'drop'], undefined, { targets: ['egg', null, null] }).frames;
expect('拿蛋時，畫面資料有「被拿的那一格」', frNest[0].grabbedAt, { row: 1, col: 0 });
const condOf = (prog: B[]) => simulate(nest, prog.map((p) => p[0]), undefined, { targets: prog.map((p) => p[1]) }).frames.find((x) => x.cmd === 'if')?.cond;
expect('窩裡還有蛋：「前面有貨架」成立', condOf([IF('shelf'), g('egg')]), true);
expect('蛋拿光了：「前面有貨架」不成立', condOf([g('egg'), r, d, l, IF('shelf'), g('egg')]), false);
expect('拿光後用「如果」避開，就不會失敗', run(nest, [g('egg'), r, d, l, IF('shelf'), g('egg')]), ['short']);
expect('蛋箱（無限）可以一直拿：拿放兩次、走到旗子 → 過關', run(mk(['.BF', 'nS.'], { grabOptions: ['egg'], startDir: 3, serves: [{ item: 'egg', at: 'B' }, { item: 'egg', at: 'B' }], layout: slots(14) }), [g('egg'), r, d, l, g('egg'), r, d, r, f, l, f]), ['win']);

console.log('5. 巢狀重複');
const nested = [repOf(2, [slot(), repOf(3, [slot(), slot()]), slot()])];
expect('攤平的空格數 = 4', [slotCount(nested), flatSlots(nested).length], [4, 4]);
expect('次數編號：先外層再內層', initialTimes(nested), [2, 3]);
const ev: (Command | null)[] = ['forward', 'left', 'right', 'drop'];
const order = (times?: number[]) => expandSteps(nested, ev, times).map((x) => x.slot).join('');
expect('展開順序：外 (內 內)×3 外，整個×2', order(), '0121212301212123');
expect('小朋友改次數 [1, 2]', order([1, 2]), '012123');
// 直線走道：外層 2 次 ×（內層 3 次前進 + 1 步前進）= 8 步
const hall = (n: number): LevelDef => ({ id: 1, rows: 1, cols: n, startDir: 1, allowed: ['forward', 'left', 'right'], grid: ['S' + '.'.repeat(n - 2) + 'F'], layout: [repOf(2, [repOf(3, [slot()]), slot()])], par: 2 });
const hall9 = hall(9);
expect('走道 9 格：巢狀走 8 步 → 過關', run(hall9, [f, f]), ['win']);
expect('走道 9 格：內層改 2 次 → 只走 6 步，沒到', run(hall9, [f, f], [2, 2]), ['short']);
expect('走道 9 格：solveMin = 2', solveMin(hall9), 2);
const hallUntil: LevelDef = { ...hall(7), layout: [untilOf([slot(), repOf(2, [slot()])])] };
expect('重複直到裡面放重複：每輪 3 步，兩輪到旗子', run(hallUntil, [f, f]), ['win']);
expect('重複直到裡面放重複：一個前進就夠（solveMin = 1）', solveMin(hallUntil), 1);
// 內層的次數可以讓小朋友選
const hallChoose: LevelDef = { ...hall(9), layout: [repOf(2, [repChoose(3, 1), slot()])] };
expect('內層選次數：內層選 4 次 × 外層 2 次 = 8 步，一個前進就夠（solveMin = 1）', solveMin(hallChoose), 1);
console.log('  （solveMin 以外：until(n) 與 slot() 仍可用）', until(2).body.length === 2);

console.log(bad ? `有 ${bad} 項不符` : '第 6 區引擎自我檢查全部通過');
