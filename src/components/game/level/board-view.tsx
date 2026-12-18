import type { ReactNode } from 'react';
import { Image, View } from 'react-native';

import { FEED_NEED, type Ingredient, type LevelDef, type ParsedLevel } from '../../../game/engine';
import { PROP_IMAGES, type WorldTheme, getTheme } from '../../../data/world-themes';
import { AnimalIcon } from './animal-icon';
import { Text } from '../app-text';
import { CrateTile, PatchTile, StationTile } from './kitchen-props';

type Props = {
  level: LevelDef;
  parsed: ParsedLevel;
  cell: number;
  collected: number[]; // 已收集的寶石（香蕉、小珍珠）編號
  placed?: { item: Ingredient; row: number; col: number }[]; // 已經放到料理台上的食材（第 4 區起）
  takenCells?: { row: number; col: number }[]; // 已經被拿光的雞窩、菜畦（第 6 區）
  fed?: Record<number, number>; // 每個飼料槽已經倒進幾勺（第 6 區，key 是飼料槽的編號）
  theme?: WorldTheme; // 這一區的外觀；沒給就用第 1 區
  children?: ReactNode; // 角色
};

// 棋盤：地面、障礙、小溪、動物、收集物、旗子都由程式畫出來。
// 外觀（顏色、石頭或灌木、寶石或香蕉、圖片）由 src/data/world-themes.ts 的主題決定，換圖片請改那個檔案。
export function BoardView({ level, parsed, cell, collected, placed = [], takenCells = [], fed = {}, theme = getTheme('01'), children }: Props) {
  const cells: ReactNode[] = [];
  const img = theme.images;

  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const even = (r + c) % 2 === 0;
      const floorImage = even ? img.floorA : (img.floorB ?? img.floorA);
      cells.push(
        <View
          key={`${r}-${c}`}
          style={{
            position: 'absolute',
            left: c * cell,
            top: r * cell,
            width: cell,
            height: cell,
            backgroundColor: even ? theme.floorA : theme.floorB,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {floorImage && <Image source={floorImage} style={{ position: 'absolute', width: cell, height: cell }} />}
          {parsed.rocks[r][c] && <Obstacle cell={cell} theme={theme} />}
          {parsed.obstacleKinds[r][c] && <KindObstacle kind={parsed.obstacleKinds[r][c] as string} cell={cell} theme={theme} />}
          {parsed.water[r][c] && <Water cell={cell} theme={theme} />}
        </View>,
      );
    }
  }

  // 料理台上的食材：同一個料理台放了好幾份時，顯示最後一份和份數
  const placedAt = (row: number, col: number) => {
    const here = placed.filter((p) => p.row === row && p.col === col);
    return here.length ? { item: here[here.length - 1].item, count: here.length } : undefined;
  };
  // 這一關有好幾個料理台要送餐時，在料理台上顯示號碼，方便和訂單對照
  const showStationLabels = new Set((level.serves ?? []).map((sv) => sv.at)).size > 1;

  // 第 6 區：飼料槽的狀態（have 已倒幾勺、need 要幾勺）、動物旁邊的槽滿了沒有、雞窩（菜畦）拿光了沒有
  const troughState = (row: number, col: number) => {
    const i = parsed.troughs.findIndex((t) => t.row === row && t.col === col);
    if (i < 0) return undefined;
    const have = fed[i] ?? 0;
    return { have, need: parsed.troughs[i].need, full: have >= parsed.troughs[i].need };
  };
  const animalFull = (row: number, col: number) =>
    parsed.troughs.some((t, i) => Math.max(Math.abs(t.row - row), Math.abs(t.col - col)) === 1 && (fed[i] ?? 0) >= t.need);
  const isTaken = (row: number, col: number) => takenCells.some((t) => t.row === row && t.col === col);

  const radius = Math.min(16, cell * 0.2);
  return (
    <View
      style={{
        width: level.cols * cell,
        height: level.rows * cell,
        borderRadius: radius,
        overflow: 'hidden',
      }}>
      {cells}

      <Marker cell={cell} pos={parsed.start} />
      <Flag cell={cell} row={parsed.goal.row} col={parsed.goal.col} theme={theme} kind={level.goalKind} />
      {parsed.animals.map((a) => (
        <Animal key={`${a.animal}-${a.row}-${a.col}`} cell={cell} row={a.row} col={a.col} animal={a.animal} full={animalFull(a.row, a.col)} />
      ))}
      {parsed.props.map((p) => (
        <PropTile key={`prop-${p.row}-${p.col}`} cell={cell} row={p.row} col={p.col} id={p.id} theme={theme} />
      ))}
      {parsed.crates.map((c) => (
        c.once ? (
          <PatchTile key={`crate-${c.row}-${c.col}`} cell={cell} row={c.row} col={c.col} ingredient={c.ingredient} empty={isTaken(c.row, c.col)} theme={theme} />
        ) : (
          <CrateTile key={`crate-${c.row}-${c.col}`} cell={cell} row={c.row} col={c.col} ingredient={c.ingredient} theme={theme} />
        )
      ))}
      {parsed.stations.map((st) => (
        <StationTile
          key={`station-${st.row}-${st.col}`}
          cell={cell}
          row={st.row}
          col={st.col}
          kind={st.kind}
          label={showStationLabels ? st.ch : undefined}
          placed={placedAt(st.row, st.col)}
          trough={troughState(st.row, st.col)}
        />
      ))}
      {parsed.gems.map((g, i) =>
        collected.includes(i) ? null : <Collectible key={i} cell={cell} row={g.row} col={g.col} theme={theme} />,
      )}

      {children}

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          borderRadius: radius,
          borderWidth: 4,
          borderColor: theme.border,
        }}
      />
    </View>
  );
}

// 障礙：石頭或灌木（由主題決定）
function Obstacle({ cell, theme }: { cell: number; theme: WorldTheme }) {
  if (theme.images.obstacle) {
    return <Image source={theme.images.obstacle} style={{ width: cell * 0.92, height: cell * 0.92 }} resizeMode="contain" />;
  }
  if (theme.obstacle === 'bush') return <Bush cell={cell} />;
  if (theme.obstacle === 'coral') return <Coral cell={cell} />;
  if (theme.obstacle === 'planter') return <Planter cell={cell} />;
  if (theme.obstacle === 'shelf') return <Shelf cell={cell} />;
  if (theme.obstacle === 'fence') return <Fence cell={cell} />;
  return <Rock cell={cell} />;
}

// 特殊障礙：依關卡 legend 指定的種類（obstacle:tree）到主題 images.obstacles 找圖片；
// 沒有登記圖片時，用這一區原本的障礙畫法
function KindObstacle({ kind, cell, theme }: { kind: string; cell: number; theme: WorldTheme }) {
  const image = theme.images.obstacles?.[kind];
  if (image) return <Image source={image} style={{ width: cell * 0.92, height: cell * 0.92 }} resizeMode="contain" />;
  return <Obstacle cell={cell} theme={theme} />;
}
// 裝飾障礙（legend 寫 'prop:名字'）:有在 world-themes.ts 的 PROP_IMAGES 登記圖片就顯示圖片,
// 沒有就畫成這一區原本的障礙,不會出錯。
function PropTile({ cell, row, col, id, theme }: { cell: number; row: number; col: number; id: string; theme: WorldTheme }) {
  const image = PROP_IMAGES[id];
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: col * cell, top: row * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      {image ? <Image source={image} style={{ width: cell * 0.96, height: cell * 0.96 }} resizeMode="contain" /> : <Obstacle cell={cell} theme={theme} />}
    </View>
  );
}

// 圍欄（第 6 區）：木頭柵欄，三根直立的木樁、兩條橫木
function Fence({ cell }: { cell: number }) {
  const s = cell * 0.9;
  const post = (cx: number, key: string) => (
    <View key={key} style={{ position: 'absolute', left: (cx - 0.07) * s, top: s * 0.18, width: s * 0.14, height: s * 0.7, borderTopLeftRadius: s * 0.07, borderTopRightRadius: s * 0.07, backgroundColor: '#B9814B' }} />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.06, top: s * 0.84, width: s * 0.88, height: s * 0.1, borderRadius: s * 0.05, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      {[0.2, 0.5, 0.8].map((x, i) => post(x, `p${i}`))}
      <View style={{ position: 'absolute', left: s * 0.04, top: s * 0.34, width: s * 0.92, height: s * 0.12, borderRadius: s * 0.04, backgroundColor: '#D9A566' }} />
      <View style={{ position: 'absolute', left: s * 0.04, top: s * 0.6, width: s * 0.92, height: s * 0.12, borderRadius: s * 0.04, backgroundColor: '#D9A566' }} />
    </View>
  );
}

// 貨架（第 5 區）：木頭架子，上下兩層擺著牛奶、蘋果、餅乾等彩色商品
function Shelf({ cell }: { cell: number }) {
  const s = cell * 0.9;
  const item = (cx: number, cy: number, w: number, h: number, color: string, key: string, radius = 0.06) => (
    <View key={key} style={{ position: 'absolute', left: (cx - w / 2) * s, top: (cy - h / 2) * s, width: w * s, height: h * s, borderRadius: radius * s, backgroundColor: color }} />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.08, top: s * 0.88, width: s * 0.84, height: s * 0.08, borderRadius: s * 0.04, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      {/* 架子的框 */}
      <View style={{ position: 'absolute', left: s * 0.06, top: s * 0.06, width: s * 0.88, height: s * 0.82, borderRadius: s * 0.08, backgroundColor: '#B9814B' }} />
      <View style={{ position: 'absolute', left: s * 0.12, top: s * 0.12, width: s * 0.76, height: s * 0.7, borderRadius: s * 0.05, backgroundColor: '#8A5A2B' }} />
      {/* 上層：牛奶、蘋果、果汁 */}
      {item(0.27, 0.3, 0.16, 0.26, '#FFFFFF', 'm1')}
      {item(0.27, 0.22, 0.16, 0.08, '#5AA9F0', 'm1t')}
      {item(0.5, 0.34, 0.2, 0.2, '#E5383B', 'a1', 0.1)}
      {item(0.73, 0.3, 0.16, 0.26, '#FF9F1C', 'j1')}
      <View style={{ position: 'absolute', left: s * 0.12, top: s * 0.45, width: s * 0.76, height: s * 0.05, backgroundColor: '#D9A566' }} />
      {/* 下層：餅乾、麵條、雞蛋 */}
      {item(0.27, 0.64, 0.2, 0.2, '#E0A458', 'k1', 0.1)}
      {item(0.5, 0.66, 0.16, 0.22, '#F5C84C', 'n1')}
      {item(0.73, 0.68, 0.18, 0.16, '#FFF1D6', 'e1', 0.08)}
      <View style={{ position: 'absolute', left: s * 0.12, top: s * 0.78, width: s * 0.76, height: s * 0.05, backgroundColor: '#D9A566' }} />
    </View>
  );
}

function Rock({ cell }: { cell: number }) {
  const s = cell * 0.84;
  return (
    <View
      style={{
        width: s,
        height: s,
        borderRadius: s * 0.28,
        backgroundColor: '#8D939E',
        borderBottomWidth: Math.max(3, cell * 0.08),
        borderBottomColor: '#5E636D',
        alignItems: 'center',
      }}>
      <View
        style={{
          marginTop: s * 0.12,
          width: s * 0.5,
          height: s * 0.16,
          borderRadius: s * 0.1,
          backgroundColor: 'rgba(255,255,255,0.35)',
        }}
      />
    </View>
  );
}

// 灌木：三團深綠色的圓，加上幾個小花點
function Bush({ cell }: { cell: number }) {
  const s = cell * 0.9;
  const puff = (left: number, top: number, d: number, color: string, key: string) => (
    <View key={key} style={{ position: 'absolute', left: left * s, top: top * s, width: d * s, height: d * s, borderRadius: (d * s) / 2, backgroundColor: color }} />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.08, top: s * 0.78, width: s * 0.84, height: s * 0.14, borderRadius: s * 0.07, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      {puff(0.04, 0.34, 0.48, '#2F9E44', 'a')}
      {puff(0.48, 0.34, 0.48, '#2F9E44', 'b')}
      {puff(0.22, 0.1, 0.56, '#3DB554', 'c')}
      {puff(0.3, 0.18, 0.18, '#7BE08F', 'h')}
      {puff(0.62, 0.5, 0.1, '#FF8FB1', 'f1')}
      {puff(0.2, 0.55, 0.1, '#FFE066', 'f2')}
    </View>
  );
}

// 珊瑚（第 3 區）：一根粗樹幹分出三根枝，粉紅與橘色，底下有一小塊礁石和影子
function Coral({ cell }: { cell: number }) {
  const s = cell * 0.9;
  const bar = (cx: number, cy: number, w: number, h: number, color: string, key: string, rotate = '0deg') => (
    <View
      key={key}
      style={{
        position: 'absolute',
        left: (cx - w / 2) * s,
        top: (cy - h / 2) * s,
        width: w * s,
        height: h * s,
        borderRadius: (Math.min(w, h) * s) / 2,
        backgroundColor: color,
        transform: [{ rotate }],
      }}
    />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.1, top: s * 0.82, width: s * 0.8, height: s * 0.12, borderRadius: s * 0.06, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      {bar(0.5, 0.82, 0.62, 0.16, '#8E8FA8', 'base')}
      {bar(0.5, 0.52, 0.18, 0.6, '#FF6F7F', 'trunk')}
      {bar(0.3, 0.38, 0.15, 0.42, '#FF8C6B', 'left', '-28deg')}
      {bar(0.7, 0.38, 0.15, 0.42, '#FF8C6B', 'right', '28deg')}
      {bar(0.5, 0.2, 0.15, 0.3, '#FFA3B5', 'top')}
      {bar(0.2, 0.18, 0.1, 0.1, '#FFD6DE', 'tipL')}
      {bar(0.8, 0.18, 0.1, 0.1, '#FFD6DE', 'tipR')}
      {bar(0.5, 0.06, 0.1, 0.1, '#FFD6DE', 'tipT')}
    </View>
  );
}

// 花箱（第 4 區）：木頭箱子，裡面開著三朵花
function Planter({ cell }: { cell: number }) {
  const s = cell * 0.9;
  const dot = (cx: number, cy: number, d: number, color: string, key: string) => (
    <View key={key} style={{ position: 'absolute', left: (cx - d / 2) * s, top: (cy - d / 2) * s, width: d * s, height: d * s, borderRadius: (d * s) / 2, backgroundColor: color }} />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.08, top: s * 0.8, width: s * 0.84, height: s * 0.12, borderRadius: s * 0.06, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      <View style={{ position: 'absolute', left: s * 0.18, top: s * 0.12, width: s * 0.16, height: s * 0.4, borderRadius: s * 0.08, backgroundColor: '#3DB554' }} />
      <View style={{ position: 'absolute', left: s * 0.66, top: s * 0.16, width: s * 0.16, height: s * 0.36, borderRadius: s * 0.08, backgroundColor: '#3DB554' }} />
      {dot(0.26, 0.2, 0.3, '#FF8FB1', 'f1')}
      {dot(0.5, 0.12, 0.3, '#FFE066', 'f2')}
      {dot(0.74, 0.22, 0.3, '#C58CF0', 'f3')}
      {dot(0.26, 0.2, 0.1, '#FFFFFF', 'c1')}
      {dot(0.5, 0.12, 0.1, '#FF9F1C', 'c2')}
      {dot(0.74, 0.22, 0.1, '#FFFFFF', 'c3')}
      <View style={{ position: 'absolute', left: s * 0.06, top: s * 0.4, width: s * 0.88, height: s * 0.46, borderRadius: s * 0.1, backgroundColor: '#B9814B' }} />
      <View style={{ position: 'absolute', left: s * 0.06, top: s * 0.4, width: s * 0.88, height: s * 0.1, borderTopLeftRadius: s * 0.1, borderTopRightRadius: s * 0.1, backgroundColor: '#D9A566' }} />
      <View style={{ position: 'absolute', left: s * 0.06, top: s * 0.64, width: s * 0.88, height: s * 0.05, backgroundColor: '#8A5A2B' }} />
    </View>
  );
}

// 小溪：藍色格子加上淡色水波紋
function Water({ cell, theme }: { cell: number; theme: WorldTheme }) {
  if (theme.images.water) {
    return <Image source={theme.images.water} style={{ position: 'absolute', width: cell, height: cell }} />;
  }
  const wave = (top: number, left: number, w: number, key: string) => (
    <View key={key} style={{ position: 'absolute', left: left * cell, top: top * cell, width: w * cell, height: cell * 0.07, borderRadius: cell * 0.035, backgroundColor: theme.waterLight }} />
  );
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: cell, height: cell, backgroundColor: theme.water }}>
      {wave(0.25, 0.12, 0.4, 'w1')}
      {wave(0.5, 0.45, 0.4, 'w2')}
      {wave(0.75, 0.15, 0.35, 'w3')}
    </View>
  );
}

// 動物：站在格子上，下面有一圈影子。動物和石頭一樣不能走進去。
function Animal({ cell, row, col, animal, full = false }: { cell: number; row: number; col: number; animal: Parameters<typeof AnimalIcon>[0]['animal']; full?: boolean }) {
  const need = FEED_NEED[animal]; // 第 6 區：這種動物每隻要吃幾勺（沒有列在表裡的角色不用吃飼料）
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: col * cell, top: row * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: cell * 0.18, top: cell * 0.76, width: cell * 0.64, height: cell * 0.14, borderRadius: cell * 0.07, backgroundColor: 'rgba(0,0,0,0.2)' }} />
      <AnimalIcon animal={animal} size={cell * 0.86} />
      {need !== undefined && (
        // 數字氣泡：這種動物「每隻要吃幾勺」。數字是固定的提示，不會減少；旁邊的飼料槽裝滿了，就變成綠色的 ✓
        <View
          style={{
            position: 'absolute',
            right: cell * 0.0,
            top: cell * 0.0,
            minWidth: cell * 0.42,
            height: cell * 0.28,
            paddingHorizontal: cell * 0.04,
            borderRadius: cell * 0.14,
            backgroundColor: full ? '#2E9A3B' : '#FFFFFF',
            borderWidth: Math.max(2, cell * 0.03),
            borderColor: full ? '#FFFFFF' : '#4B2A7B',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text allowFontScaling={false} style={{ fontSize: cell * 0.18, fontWeight: '900', color: full ? '#FFFFFF' : '#4B2A7B', includeFontPadding: false }}>
            {full ? '✓' : `${need}勺`}
          </Text>
        </View>
      )}
    </View>
  );
}

function Marker({ cell, pos }: { cell: number; pos: { row: number; col: number } }) {
  const s = cell * 0.78;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: pos.col * cell + (cell - s) / 2,
        top: pos.row * cell + (cell - s) / 2,
        width: s,
        height: s,
        borderRadius: s / 2,
        borderWidth: Math.max(2, cell * 0.04),
        borderColor: 'rgba(255,255,255,0.8)',
      }}
    />
  );
}

// 收集物：寶石、香蕉或小珍珠（由主題決定）
function Collectible({ cell, row, col, theme }: { cell: number; row: number; col: number; theme: WorldTheme }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: col * cell, top: row * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      {theme.images.collectible ? (
        <Image source={theme.images.collectible} style={{ width: cell * 0.62, height: cell * 0.62 }} resizeMode="contain" />
      ) : theme.collectible === 'banana' ? (
        <Banana cell={cell} />
      ) : theme.collectible === 'bug' ? (
        <Bug cell={cell} />
      ) : theme.collectible === 'pearl' ? (
        <Pearl cell={cell} />
      ) : (
        <Gem cell={cell} />
      )}
    </View>
  );
}

// 小蟲（第 6 區）：紅色的瓢蟲，黑色的頭和點點。走過去就會被抓到
function Bug({ cell }: { cell: number }) {
  const s = cell * 0.42;
  const dot = (left: number, top: number, d: number, key: string) => (
    <View key={key} style={{ position: 'absolute', left: left * s, top: top * s, width: d * s, height: d * s, borderRadius: (d * s) / 2, backgroundColor: '#2B1B12' }} />
  );
  return (
    <View style={{ width: s, height: s }}>
      <View style={{ position: 'absolute', left: s * 0.3, top: 0, width: s * 0.4, height: s * 0.3, borderRadius: s * 0.15, backgroundColor: '#2B1B12' }} />
      <View style={{ position: 'absolute', left: s * 0.04, top: s * 0.16, width: s * 0.92, height: s * 0.84, borderRadius: s * 0.46, backgroundColor: '#E8402E', borderWidth: Math.max(2, cell * 0.03), borderColor: '#B9332B' }} />
      <View style={{ position: 'absolute', left: s * 0.48, top: s * 0.22, width: Math.max(2, s * 0.04), height: s * 0.72, backgroundColor: '#2B1B12' }} />
      {dot(0.22, 0.4, 0.16, 'd1')}
      {dot(0.64, 0.4, 0.16, 'd2')}
      {dot(0.28, 0.66, 0.14, 'd3')}
      {dot(0.6, 0.66, 0.14, 'd4')}
    </View>
  );
}

// 小珍珠（第 3 區）：乳白色圓球，外面一圈淡淡的光，左上角有一點反光
function Pearl({ cell }: { cell: number }) {
  const s = cell * 0.4;
  const glow = s * 1.5;
  return (
    <View style={{ width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: glow, height: glow, borderRadius: glow / 2, backgroundColor: 'rgba(255,255,255,0.45)' }} />
      <View
        style={{
          width: s,
          height: s,
          borderRadius: s / 2,
          backgroundColor: '#FFF4FA',
          borderWidth: Math.max(2, cell * 0.04),
          borderColor: '#E7B8DA',
        }}
      />
      <View style={{ position: 'absolute', left: glow / 2 - s * 0.3, top: glow / 2 - s * 0.34, width: s * 0.22, height: s * 0.22, borderRadius: s * 0.11, backgroundColor: '#FFFFFF' }} />
    </View>
  );
}

function Gem({ cell }: { cell: number }) {
  const s = cell * 0.34;
  return (
    <View
      style={{
        width: s,
        height: s,
        backgroundColor: '#4DD9F5',
        borderWidth: Math.max(2, cell * 0.05),
        borderColor: '#FFFFFF',
        borderRadius: s * 0.15,
        transform: [{ rotate: '45deg' }],
      }}
    />
  );
}

// 香蕉：一條彎彎的黃色長條，兩端有深色的蒂頭
function Banana({ cell }: { cell: number }) {
  const w = cell * 0.56;
  const h = cell * 0.24;
  return (
    <View style={{ width: w, height: w, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-35deg' }] }}>
      <View
        style={{
          width: w,
          height: h,
          borderRadius: h / 2,
          backgroundColor: '#FFE135',
          borderWidth: Math.max(2, cell * 0.035),
          borderColor: '#C79A00',
        }}
      />
      <View style={{ position: 'absolute', left: 0, top: w / 2 - cell * 0.05, width: cell * 0.07, height: cell * 0.1, borderRadius: cell * 0.03, backgroundColor: '#6B4A12' }} />
      <View style={{ position: 'absolute', right: 0, top: w / 2 - cell * 0.04, width: cell * 0.06, height: cell * 0.08, borderRadius: cell * 0.03, backgroundColor: '#6B4A12' }} />
    </View>
  );
}

function Flag({ cell, row, col, theme, kind }: { cell: number; row: number; col: number; theme: WorldTheme; kind?: string }) {
  // 這一關有指定終點種類（goalKind）就用那一種的圖片；沒有就用主題原本的 goal 圖片或一般旗子
  const goalImage = (kind ? theme.images.goals?.[kind] : undefined) ?? theme.images.goal;
  const poleW = Math.max(3, cell * 0.07);
  const poleH = cell * 0.58;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: col * cell, top: row * cell, width: cell, height: cell }}>
      {goalImage ? (
        <Image source={goalImage} style={{ width: cell, height: cell }} resizeMode="contain" />
      ) : (
        <>
          <View
            style={{
              position: 'absolute',
              left: cell * 0.3,
              top: cell * 0.76,
              width: cell * 0.4,
              height: cell * 0.12,
              borderRadius: cell * 0.06,
              backgroundColor: 'rgba(0,0,0,0.22)',
            }}
          />
          <View style={{ position: 'absolute', left: cell * 0.38, top: cell * 0.2, width: poleW, height: poleH, backgroundColor: '#7A4318' }} />
          <View
            style={{
              position: 'absolute',
              left: cell * 0.38 + poleW,
              top: cell * 0.2,
              width: 0,
              height: 0,
              borderTopWidth: cell * 0.14,
              borderBottomWidth: cell * 0.14,
              borderLeftWidth: cell * 0.3,
              borderTopColor: 'transparent',
              borderBottomColor: 'transparent',
              borderLeftColor: '#FF4D4D',
            }}
          />
        </>
      )}
    </View>
  );
}
