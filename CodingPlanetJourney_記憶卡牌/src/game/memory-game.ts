// 記憶卡牌的遊戲規則（純邏輯，不含畫面）。

export type Card = { uid: number; pairId: string; image: unknown };
export type PoolCard = { id: string; image: unknown };

// 依牌數決定記憶時間：4 張約 3 秒，28 張約 10 秒，中間依牌數增加。
export function memorizeSeconds(cardCount: number): number {
  const t = 3 + ((cardCount - 4) * 7) / 24;
  return Math.min(10, Math.max(3, Math.round(t)));
}

export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function shuffle<T>(list: T[], rng: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 從可用的圖片裡隨機抽出 pairs 種，每種做 2 張，再洗牌。牌數一定是偶數，每種圖案剛好 2 張。
// 如果可用圖片比需要的少（例如新的一區圖片還沒補齊），會重複使用圖片，但每一對仍然是各自獨立的一對。
export function buildDeck(pool: PoolCard[], pairs: number, rng: () => number = Math.random): Card[] {
  if (pool.length === 0 || pairs <= 0) return [];
  const picked = shuffle(pool, rng);
  const cards: Card[] = [];
  for (let k = 0; k < pairs; k++) {
    const src = picked[k % picked.length];
    const pairId = k < picked.length ? src.id : `${src.id}#${Math.floor(k / picked.length)}`;
    cards.push({ uid: 0, pairId, image: src.image }, { uid: 0, pairId, image: src.image });
  }
  return shuffle(cards, rng).map((c, i) => ({ ...c, uid: i }));
}

// ---------- 翻牌 ----------
export type Pending = { a: number; b: number; match: boolean };
export type GameState = {
  up: boolean[]; // 翻開中的牌
  gone: boolean[]; // 已配對消失的牌
  first: number | null; // 目前翻開的第一張
  pending: Pending | null; // 已翻開兩張，等畫面播完動畫後再處理
  mistakes: number; // 翻錯次數
};

export type TapEvent = 'ignore' | 'flip' | 'match' | 'mismatch';

export function initialState(count: number): GameState {
  return { up: Array(count).fill(false), gone: Array(count).fill(false), first: null, pending: null, mistakes: 0 };
}

export function tapCard(deck: Card[], st: GameState, i: number): { state: GameState; event: TapEvent } {
  if (st.pending || i < 0 || i >= deck.length || st.gone[i] || st.up[i]) return { state: st, event: 'ignore' };
  const up = st.up.slice();
  up[i] = true;
  if (st.first === null) return { state: { ...st, up, first: i }, event: 'flip' };
  const match = deck[st.first].pairId === deck[i].pairId;
  return {
    state: { ...st, up, first: null, pending: { a: st.first, b: i, match }, mistakes: st.mistakes + (match ? 0 : 1) },
    event: match ? 'match' : 'mismatch',
  };
}

// 動畫播完後：配對成功的兩張消失，配錯的兩張翻回牌背。回傳是否全部配完（沒有牌可以點了）。
export function resolvePending(st: GameState): { state: GameState; finished: boolean } {
  if (!st.pending) return { state: st, finished: st.gone.every(Boolean) };
  const { a, b, match } = st.pending;
  const up = st.up.slice();
  const gone = st.gone.slice();
  up[a] = false;
  up[b] = false;
  if (match) {
    gone[a] = true;
    gone[b] = true;
  }
  return { state: { ...st, up, gone, pending: null }, finished: gone.every(Boolean) };
}

// ---------- 成績比較 ----------
export type Score = { mistakes: number; ms: number };

// 翻錯次數少的比較好；次數一樣，時間短的比較好
export function isBetter(a: Score, b: Score | undefined): boolean {
  if (!b) return true;
  if (a.mistakes !== b.mistakes) return a.mistakes < b.mistakes;
  return a.ms < b.ms;
}
