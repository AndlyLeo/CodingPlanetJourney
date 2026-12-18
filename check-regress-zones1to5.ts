// 第 1～5 區回歸檢查：對每一關用固定亂數產生 250 個隨機程式，把「每一步的位置、手上拿的東西、結果、展開順序」全部算出來，
// 轉成一個指紋。指紋要和「第 6 區之前的引擎」算出來的一樣，才代表第 1～5 區的行為完全沒變。
// （新引擎在「拿」成功時多了 grabbedAt 這個畫面用的欄位，比對時會忽略它。）
import * as E from './src/game/engine';
import { world01Levels } from './src/data/world-01-levels';
import { world02Levels } from './src/data/world-02-levels';
import { world03Levels } from './src/data/world-03-levels';
import { world04Levels } from './src/data/world-04-levels';
import { world05Levels } from './src/data/world-05-levels';

const EXPECTED = '04bc74742f8cc907139284ebec6e';
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];
const worlds: [string, E.LevelDef[]][] = [['1', world01Levels], ['2', world02Levels], ['3', world03Levels], ['4', world04Levels], ['5', world05Levels]];
// 不依賴 Node 的雜湊（cyrb53 變形，兩組種子合成 106 位元）：只用來比對「有沒有任何一個字不同」
const mix = (seed: number) => {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  return {
    add(str: string) {
      for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
      }
    },
    digest() {
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
    },
  };
};
const hashA = mix(1), hashB = mix(7919);
const put = (line: string) => { hashA.add(line + '\n'); hashB.add(line + '\n'); };
const json = (v: unknown) => JSON.stringify(v, (k, x) => (k === 'grabbedAt' ? undefined : x));
let programs = 0;

for (const [w, levels] of worlds) {
  for (const lv of levels) {
    const tag = `${w}-${lv.id}`;
    put(`${tag} ${json(E.checkLevel(lv))} ${json(E.checkLegend(lv))}`);
    put(`${tag} ${E.slotCount(lv.layout)} ${E.totalSlots(lv)} ${json(E.presetValues(lv))} ${json(E.presetTargets(lv))} ${json(E.initialTimes(lv.layout))}`);
    const n = E.totalSlots(lv);
    const cmds: (E.Command | null)[] = [null, ...lv.allowed];
    for (let k = 0; k < 250; k++) {
      const values = Array.from({ length: n }, () => pick(cmds));
      const targets = values.map((c) => {
        if (c === 'if') return pick([...(lv.condOptions ?? ['free', 'blocked']), null as any]);
        if (c === 'grab') return pick([...(lv.grabOptions ?? []), null as any]);
        if (c === 'talk') return pick([...(lv.talkOptions ?? []), null as any]);
        return null;
      });
      const times = E.initialTimes(lv.layout).map((t) => (rnd() < 0.5 ? t : 1 + Math.floor(rnd() * 5)));
      put(json(E.simulateAll(lv, values, { targets, times })));
      put(json(E.expandSteps(lv.layout, values, times)));
      programs++;
    }
  }
}
const got = hashA.digest() + hashB.digest();
console.log(`第 1～5 區（${worlds.reduce((a, [, l]) => a + l.length, 0)} 關、${programs} 個隨機程式）指紋 = ${got}`);
if (got === EXPECTED) console.log('✔ 和第 6 區之前的引擎完全一致，第 1～5 區行為沒有改變');
else console.log('❌ 指紋不同：第 1～5 區的行為和第 6 區之前的引擎不一樣');
