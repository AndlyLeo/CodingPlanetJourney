import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMusic } from '../../../audio/use-music';
import { Text } from '../app-text';
import { speak, stopSpeaking } from '../../../audio/speech';
import { playSfx } from '../../../audio/sound';
import { characters } from '../../../data/characters';
import { levelCountOf } from '../../../data/level-defs';
import { getTheme } from '../../../data/world-themes';
import {
  type Animal,
  type Command,
  type FailInfo,
  type Ingredient,
  type LevelDef,
  type Outcome,
  REPEAT_CHOICES,
  type Target,
  initialTimes,
  isIngredient,
  parseLevel,
  presetTargets,
  presetValues,
  simulate,
  slotCount,
  starsFor,
  usedBlocks,
} from '../../../game/engine';
import { strings } from '../../../i18n';
import { loadSelectedCharacterId } from '../../../storage/character-storage';
import { recordLevelResult } from '../../../storage/progress-storage';
import { hasSeenHowTo, loadVoiceEnabled, markHowToSeen } from '../../../storage/settings-storage';
import { candy } from '../../../theme/candy';
import { BackIconButton } from '../back-icon-button';
import { CandyButton } from '../candy-button';
import { OutlinedStar } from '../outlined-star';
import { AnimalIcon } from './animal-icon';
import { BoardView } from './board-view';
import { CommandBlock } from './command-block';
import { HeroView } from './hero-view';
import { HeldItem, IngredientIcon, targetName } from './ingredient-icon';
import { OrderStrip } from './order-strip';
import { PaletteBlock } from './palette-block';
import { SpeakerIcon } from './speaker-icon';
import { ProgramView } from './program-view';

const background: any = require('../../../../assets/images/worlds/world-select-bg.png');
const bgSize = Image.resolveAssetSource(background);

const MARGIN = 12;
const STEP_MS = 320; // 角色走一格的時間420
const TURN_MS = 320; // 轉彎的停留時間
const FAIL_MS = 1500; // 失敗提示顯示的時間

type Phase = 'edit' | 'running' | 'won';
type Rect = { x: number; y: number; w: number; h: number };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// 各區關卡的文字（標題、故事、提示、過關後的一句話）與動物對話，依區域編號讀取
type LevelText = { title: string; story: string; hint: string; win?: string };
type Dialogue = Partial<Record<Animal, string>>;
const levelTextOf = (worldId: string, level: number): LevelText | undefined =>
  (strings.worldLevels as unknown as Record<string, readonly LevelText[] | undefined>)[worldId]?.[level - 1];
const dialogueOf = (worldId: string, level: number, animal: Animal): string =>
  (strings.worldDialogues as unknown as Record<string, readonly Dialogue[] | undefined>)[worldId]?.[level - 1]?.[animal] ?? '';

// 失敗提示：說話相關的提示要帶入動物名稱
function failMessage(outcome: Exclude<Outcome, 'win'>, info?: FailInfo): string {
  const f = strings.game.fail;
  const name = (a?: Animal) => (a ? strings.animals[a] : '');
  const item = (i?: Ingredient) => (i ? strings.ingredients[i] : '');
  switch (outcome) {
    case 'grabNear':
      return f.grabNear(item(info?.item));
    case 'grabFace':
      return f.grabFace(item(info?.item));
    case 'grabWho':
      return f.grabWho(item(info?.item), item(info?.actualItem));
    case 'handsFull':
      return f.handsFull(item(info?.held));
    case 'dropWrong':
      return f.dropWrong(item(info?.held), item(info?.expectedItem));
    case 'talkNear':
      return f.talkNear(name(info?.target));
    case 'talkFace':
      return f.talkFace(name(info?.target));
    case 'talkWho':
      return f.talkWho(name(info?.target), name(info?.actual));
    case 'talkOrder':
      return f.talkOrder(name(info?.expected));
    default:
      return f[outcome];
  }
}

export function LevelScreen({ worldId, level, def }: { worldId: string; level: number; def: LevelDef }) {
  const router = useRouter();
  useMusic('level');
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  const parsed = useMemo(() => parseLevel(def), [def]);
  const text = levelTextOf(worldId, level);
  const storyLine = text ? `${strings.game.levelLabel(level)}，${text.title}。${text.story}` : '';
  const theme = useMemo(() => getTheme(worldId), [worldId]);
  const maxLevel = levelCountOf(worldId); // 這一區的關卡數（第 1、2 區 12 關，第 3 區 10 關）
  // 玩法說明：這一關有用到的新功能，才多顯示對應的一行
  const howToLines: string[] = [
    ...strings.game.howTo,
    ...(def.allowed.includes('talk') ? [strings.game.howToTalk] : []),
    ...(def.layout.some((n) => n.type === 'repeat' && n.choose) ? [strings.game.howToRepeat] : []),
    ...(def.layout.some((n) => n.type === 'until') ? [strings.game.howToUntil] : []),
    ...(def.allowed.includes('grab') ? [strings.game.howToGrab] : []),
    ...(def.allowed.includes('drop') ? [strings.game.howToDrop] : []),
    ...(def.allowed.includes('recipe') ? [strings.game.howToRecipe] : []),
  ];
  const recipeBase = slotCount(def.layout); // 「我的食譜」的格子編號從這裡開始

  const [values, setValues] = useState<(Command | null)[]>(() => presetValues(def));
  const [phase, setPhase] = useState<Phase>('edit');
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [collected, setCollected] = useState<number[]>([]);
  const [heroDir, setHeroDir] = useState<0 | 1 | 2 | 3>(def.startDir);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [charImage, setCharImage] = useState<ImageSourcePropType | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true); // 設定中是否開啟語音說明（預設開啟）
  const [hintRevealed, setHintRevealed] = useState(false); // 是否已看了「這一關的提示」
  const [hintUsed, setHintUsed] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const [dragging, setDragging] = useState<Command | null>(null);
  const [targets, setTargets] = useState<(Target | null)[]>(() => presetTargets(def)); // 每個空格選的說話對象或食材
  const [times, setTimes] = useState<number[]>(() => initialTimes(def.layout)); // 每個「重複」區塊選的次數
  const [speech, setSpeech] = useState<{ animal: Animal; text: string } | null>(null); // 動物正在說的話
  const [pickSlot, setPickSlot] = useState<number | null>(null); // 正在為哪個說話（或拿）方塊選對象
  const [pickKind, setPickKind] = useState<'talk' | 'grab'>('talk'); // 選單要列出說話對象，還是食材
  const [held, setHeld] = useState<Ingredient | null>(null); // 角色手上拿著的食材（第 4 區起）
  const [placed, setPlaced] = useState<{ item: Ingredient; row: number; col: number }[]>([]); // 已經放到料理台上的食材

  const mountedRef = useRef(true);
  const phaseRef = useRef<Phase>('edit');
  const valuesRef = useRef(values);
  const slotRefs = useRef<(View | null)[]>([]);
  const rootRef = useRef<View>(null);
  const origin = useRef({ x: 0, y: 0 });
  const ghost = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const shake = useRef(new Animated.Value(0)).current;

  phaseRef.current = phase;
  valuesRef.current = values;

  useEffect(() => {
    mountedRef.current = true;
    loadSelectedCharacterId().then((id) => {
      if (mountedRef.current) setCharImage(characters.find((c) => c.id === id)?.image);
    });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 進入關卡時唸出關卡說明；第一次進入第 1 關時，自動打開玩法說明並一起唸出來
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [seen, voice] = await Promise.all([
        level === 1 ? hasSeenHowTo() : Promise.resolve(true),
        loadVoiceEnabled(),
      ]);
      if (cancelled) return;
      setVoiceOn(voice);
      if (!seen) {
        setHintOpen(true);
        markHowToSeen();
        speak(`${storyLine} ${howToLines.join(' ')}`);
      } else {
        speak(storyLine);
      }
    })();
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, []);

  // ---------- 版面尺寸 ----------
  // 左右、上下各自取兩側安全區較大的一邊，讓內容在畫面上左右對稱、上下對稱（置中）。
  // （手機常見：一側有鏡頭挖孔、下方有手勢列，只算單邊會讓畫面偏向一邊）
  const edgeX = Math.max(insets.left, insets.right) + MARGIN;
  const edgeV = Math.max(insets.top, insets.bottom) + 4;
  const topBarH = Math.round(Math.min(84, Math.max(64, H * 0.19)));
  const contentW = W - edgeX * 2;
  const contentH = H - edgeV * 2 - topBarH + 25;  //const contentH = H - edgeV * 2 - topBarH;
  const boardCol = contentW * 0.47;
  // 有訂單的關卡，棋盤上方要留一條訂單條的高度
  const orderH = def.serves ? Math.round(Math.min(54, Math.max(36, topBarH * 0.58))) : 0;
  const orderGap = def.serves ?3 : 0;
  const cell = Math.floor(Math.min(boardCol / def.cols, (contentH - orderH - orderGap) / def.rows, H * 0.2));
  const rightW = contentW - boardCol - MARGIN;
  const slotSize = Math.round(Math.min(50, Math.max(36, (rightW - 16) / 7.6)));
  const palSize = Math.round(Math.min(86, Math.max(58, slotSize * 1.2)));
  const backSize = Math.round(Math.min(56, Math.max(54, topBarH * 0.7)));
  const titleFont = Math.round(topBarH * 0.3);
  const storyFont = Math.round(topBarH * 0.2);

  // 角色回到起點
  const resetHero = () => {
    pos.setValue({ x: parsed.start.col * cell, y: parsed.start.row * cell });
    setHeroDir(def.startDir);
    setFacing(1);
    setCollected([]);
    setHeld(null);
    setPlaced([]);
    setActiveSlot(null);
  };

  useEffect(() => {
    resetHero();
  }, [cell]);

  // ---------- 拖曳 ----------
  const measureSlot = (view: View | null) =>
    new Promise<Rect | null>((resolve) => {
      if (!view) return resolve(null);
      view.measure((_x, _y, w, h, pageX, pageY) => resolve({ x: pageX, y: pageY, w, h }));
    });

  // 簡短的提示（不是失敗，例如「食譜裡不能再放食譜」）
  const flash = async (message: string) => {
    setNotice(message);
    speak(message);
    await sleep(FAIL_MS);
    if (mountedRef.current) setNotice(null);
  };

  const placeBlock = (index: number, cmd: Command) => {
    // 食譜裡面不能再放「食譜」方塊
    if (cmd === 'recipe' && index >= recipeBase) {
      playSfx('bump');
      flash(strings.game.recipeNested);
      return;
    }
    setValues((prev) => {
      const next = [...prev];
      next[index] = cmd;
      return next;
    });
    playSfx('drop');
    // 放進說話（或拿）方塊：只有一個選項就直接選好；有多個選項就跳出選單讓小朋友選
    const talkOptions = def.talkOptions ?? [];
    const grabOptions = def.grabOptions ?? [];
    setTargets((prev) => {
      const next = [...prev];
      next[index] =
        cmd === 'talk' && talkOptions.length === 1 ? talkOptions[0] : cmd === 'grab' && grabOptions.length === 1 ? grabOptions[0] : null;
      return next;
    });
    if (cmd === 'talk' && talkOptions.length > 1) {
      setPickKind('talk');
      setPickSlot(index);
    }
    if (cmd === 'grab' && grabOptions.length > 1) {
      setPickKind('grab');
      setPickSlot(index);
    }
  };

  const pickTarget = (target: Target) => {
    if (pickSlot === null) return;
    const index = pickSlot;
    setTargets((prev) => {
      const next = [...prev];
      next[index] = target;
      return next;
    });
    setPickSlot(null);
    playSfx('tap');
  };

  const openPicker = (index: number) => {
    if (phaseRef.current !== 'edit') return;
    const kind = valuesRef.current[index] === 'grab' ? 'grab' : 'talk';
    const options = kind === 'grab' ? def.grabOptions : def.talkOptions;
    if ((options?.length ?? 0) > 1) {
      setPickKind(kind);
      setPickSlot(index);
    }
  };

  const cycleTimes = (repeatIndex: number) => {
    if (phaseRef.current !== 'edit') return;
    setTimes((prev) => {
      const next = [...prev];
      const at = REPEAT_CHOICES.indexOf(next[repeatIndex]);
      next[repeatIndex] = REPEAT_CHOICES[(at + 1) % REPEAT_CHOICES.length];
      return next;
    });
    playSfx('tap');
  };

  const onDragStart = (cmd: Command, pageX: number, pageY: number) => {
    if (phaseRef.current !== 'edit') return;
    ghost.setValue({ x: pageX - origin.current.x - palSize / 2, y: pageY - origin.current.y - palSize / 2 });
    setDragging(cmd);
  };

  const onDragMove = (pageX: number, pageY: number) => {
    ghost.setValue({ x: pageX - origin.current.x - palSize / 2, y: pageY - origin.current.y - palSize / 2 });
  };

  const onDragEnd = async (cmd: Command, pageX: number, pageY: number, moved: boolean) => {
    setDragging(null);
    if (phaseRef.current !== 'edit') return;

    // 輕點：放到第一個空格
    if (!moved) {
      const limit = cmd === 'recipe' ? recipeBase : valuesRef.current.length;
      const empty = valuesRef.current.findIndex((v, i) => v === null && i < limit);
      if (empty >= 0) placeBlock(empty, cmd);
      return;
    }

    // 拖曳：放到手指放開位置最近的格子
    const rects = await Promise.all(slotRefs.current.slice(0, values.length).map(measureSlot));
    const tolerance = 12;
    let best = -1;
    let bestDist = Infinity;
    rects.forEach((r, i) => {
      if (!r) return;
      const inside =
        pageX >= r.x - tolerance && pageX <= r.x + r.w + tolerance && pageY >= r.y - tolerance && pageY <= r.y + r.h + tolerance;
      if (!inside) return;
      const dist = Math.hypot(pageX - (r.x + r.w / 2), pageY - (r.y + r.h / 2));
      if (dist < bestDist) {
        best = i;
        bestDist = dist;
      }
    });
    if (best >= 0 && phaseRef.current === 'edit') placeBlock(best, cmd);
  };

  const clearSlot = (index: number) => {
    if (phaseRef.current !== 'edit') return;
    setValues((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setTargets((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    playSfx('tap');
  };

  // ---------- 執行 ----------
  const animateTo = (row: number, col: number) =>
    new Promise<void>((resolve) => {
      Animated.timing(pos, {
        toValue: { x: col * cell, y: row * cell },
        duration: STEP_MS,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }).start(() => resolve());
    });

  const shakeHero = () =>
    new Promise<void>((resolve) => {
      const t = (v: number) => Animated.timing(shake, { toValue: v, duration: 60, useNativeDriver: true });
      Animated.sequence([t(cell * 0.12), t(-cell * 0.12), t(cell * 0.08), t(0)]).start(() => resolve());
    });

  const showNotice = async (outcome: Exclude<Outcome, 'win'>, info?: FailInfo) => {
    const message = failMessage(outcome, info);
    setNotice(message);
    speak(message);
    await sleep(FAIL_MS);
    if (mountedRef.current) setNotice(null);
  };

  const run = async () => {
    if (phaseRef.current !== 'edit') return;
    const sim = simulate(def, values, parsed, { targets, times });
    if (sim.outcome === 'empty') {
      showNotice('empty');
      return;
    }

    setPhase('running');
    phaseRef.current = 'running';
    setHintOpen(false);
    stopSpeaking();
    resetHero();
    await sleep(250);

    let gemCount = 0;
    for (const f of sim.frames) {
      if (!mountedRef.current) return;
      setActiveSlot(f.slot);
      setHeroDir(f.dir);
      if (f.dir === 1) setFacing(1);
      else if (f.dir === 3) setFacing(-1);

      if (f.cmd === 'forward') {
        if (f.bumped) {
          playSfx('bump');
          await shakeHero();
          break;
        }
        await animateTo(f.row, f.col);
        setCollected(f.collected);
        if (f.collected.length > gemCount) {
          gemCount = f.collected.length;
          playSfx('gem');
        }
      } else if (f.cmd === 'talk') {
        if (f.failed) {
          playSfx('bump');
          await shakeHero();
          break;
        }
        if (f.talked) {
          // 動物回話：顯示對話框並唸出來，唸完再繼續下一步
          const line = dialogueOf(worldId, level, f.talked);
          setSpeech({ animal: f.talked, text: line });
          playSfx('tap');
          if (line) speak(line);
          await sleep(Math.max(1600, line.length * 300));
          if (mountedRef.current) setSpeech(null);
        }
      } else if (f.cmd === 'grab') {
        if (f.failed) {
          playSfx('bump');
          await shakeHero();
          break;
        }
        setHeld(f.held);
        playSfx('gem');
        await sleep(450);
      } else if (f.cmd === 'drop') {
        if (f.failed) {
          playSfx('bump');
          await shakeHero();
          break;
        }
        const dropped = f.dropped;
        if (dropped) setPlaced((prev) => [...prev, dropped]);
        setHeld(f.held);
        playSfx('drop');
        await sleep(450);
      } else {
        // 轉彎，以及「呼叫食譜」（角色不動，只是讓小朋友看到食譜被執行了）
        await sleep(TURN_MS);
      }
      await sleep(60);
    }
    if (!mountedRef.current) return;
    setActiveSlot(null);

    if (sim.outcome === 'win') {
      const stars = starsFor(def, usedBlocks(values), hintUsed);
      setEarnedStars(stars);
      try {
        await recordLevelResult(worldId, level, stars);
      } catch {
        // 儲存失敗時仍讓小朋友看到過關畫面
      }
      if (!mountedRef.current) return;
      playSfx('win');
      speak(`${strings.game.winSpoken(stars)} ${text?.win ?? ''}`);
      setPhase('won');
      return;
    }

    playSfx('fail');
    await showNotice(sim.outcome, sim.failInfo);
    if (!mountedRef.current) return;
    resetHero();
    setPhase('edit');
  };

  const resetAll = () => {
    if (phaseRef.current === 'running') return;
    setValues(presetValues(def));
    setTargets(presetTargets(def));
    setTimes(initialTimes(def.layout));
    setSpeech(null);
    setPickSlot(null);
    resetHero();
    setPhase('edit');
  };

  // 打開提示視窗：先顯示「玩法說明」（不影響星星）；
  // 要再按「看這一關的提示」才會看到關卡提示，這時最多只能得 2 顆星。
  const closeHint = () => {
    setHintOpen(false);
    stopSpeaking();
  };

  const toggleHint = () => {
    playSfx('tap');
    if (hintOpen) {
      closeHint();
    } else {
      setHintOpen(true);
      speak(`${howToLines.join(' ')} ${strings.game.hintWarning}`);
    }
  };

  const revealHint = () => {
    playSfx('tap');
    setHintRevealed(true);
    setHintUsed(true);
    speak(text?.hint ?? '');
  };

  const listenAgain = () => {
    playSfx('tap');
    speak(storyLine);
  };

  // ---------- 過關後 ----------
  const goMap = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/worlds');
  };
  const goNext = () => {
    if (level >= maxLevel) goMap();
    else router.replace(`/level/${worldId}-${level + 1}`);
  };
  const playAgain = () => {
    setValues(presetValues(def));
    setTargets(presetTargets(def));
    setTimes(initialTimes(def.layout));
    setSpeech(null);
    resetHero();
    setHintUsed(false);
    setHintRevealed(false);
    setPhase('edit');
  };

  // ---------- 畫面 ----------
  const bgScale = Math.max(W / bgSize.width, H / bgSize.height);
  const running = phase === 'running';

  return (
    <View
      ref={rootRef}
      collapsable={false}
      onLayout={() => {
        rootRef.current?.measure((_x, _y, _w, _h, pageX, pageY) => {
          origin.current = { x: pageX, y: pageY };
        });
      }}
      style={styles.root}>
      <StatusBar hidden />
      <Image
        source={background}
        style={{
          position: 'absolute',
          left: (W - bgSize.width * bgScale) / 2,
          top: (H - bgSize.height * bgScale) / 2,
          width: bgSize.width * bgScale,
          height: bgSize.height * bgScale,
        }}
      />

      {/* 上方：返回、關卡名稱與說明、提示 */}
      <View
        style={{
          position: 'absolute',
          left: edgeX,
          right: edgeX,
          top:  Math.max(0, edgeV - 18),  //原本為top: edgeV
          height: topBarH,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}>
        <BackIconButton size={backSize} accessibilityLabel={strings.common.back} onPress={goMap} />
        <View style={styles.titleBox}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.title, { fontSize: titleFont }]}>
            {strings.game.levelLabel(level)}　{text?.title}
          </Text>
          <Text allowFontScaling={false} numberOfLines={2} style={[styles.story, { fontSize: storyFont }]}>
            {text?.story}
          </Text>
        </View>
        {voiceOn && (
          <Pressable
            onPress={listenAgain}
            accessibilityRole="button"
            accessibilityLabel={strings.game.listen}
            style={[
              styles.hintBtn,
              {
                width: Math.round(topBarH * 0.62),
                height: Math.round(topBarH * 0.62),
                borderRadius: topBarH * 0.31,
                minWidth: 0,
                paddingHorizontal: 0,
              },
            ]}>
            <SpeakerIcon size={Math.round(topBarH * 0.4)} color={candy.ink} />
          </Pressable>
        )}
        <Pressable
          onPress={toggleHint}
          accessibilityRole="button"
          accessibilityLabel={strings.game.hint}
          style={[styles.hintBtn, { height: Math.round(topBarH * 0.62), borderRadius: topBarH * 0.31 }]}>
          <Text allowFontScaling={false} style={[styles.hintText, { fontSize: Math.round(topBarH * 0.28) }]}>
            {strings.game.hint}
          </Text>
          <View
            pointerEvents="none"
            style={[
              styles.hintBadge,
              { width: topBarH * 0.3, height: topBarH * 0.3, borderRadius: topBarH * 0.15, top: -topBarH * 0.1, right: -topBarH * 0.1 },
            ]}>
            <Text allowFontScaling={false} style={[styles.warnBang, { fontSize: topBarH * 0.22 }]}>
              !
            </Text>
          </View>
        </Pressable>
      </View>

      <View
        style={{
          position: 'absolute',
          left: edgeX,
          right: edgeX,
          top: edgeV + topBarH,
          bottom: edgeV,
          flexDirection: 'row',
          gap: MARGIN,
        }}>
        {/* 左：棋盤 */}
        <View style={{ width: boardCol, alignItems: 'center', justifyContent: 'center', gap: orderGap }}>
          {def.serves && (
            <OrderStrip
              serves={def.serves}
              done={placed.length}
              height={orderH}
              width={Math.min(boardCol, Math.max(def.cols * cell, 190))}
              showStation={new Set(def.serves.map((sv) => sv.at)).size > 1}
            />
          )}
          <BoardView level={def} parsed={parsed} cell={cell} collected={collected} placed={placed} theme={theme}>
            <HeroView cell={cell} image={charImage} pos={pos} shake={shake} dir={heroDir} facing={facing} />
            <HeldItem cell={cell} pos={pos} item={held} />
          </BoardView>
          {speech && (
            // 動物說話的對話框（顯示在棋盤上方）
            <View pointerEvents="none" style={[styles.speech, { width: Math.min(boardCol - 8, 320) }]}>
              <AnimalIcon animal={speech.animal} size={Math.round(topBarH * 0.55)} />
              <View style={{ flex: 1 }}>
                <Text allowFontScaling={false} style={[styles.speechName, { fontSize: storyFont }]}>
                  {strings.animals[speech.animal]}
                </Text>
                <Text allowFontScaling={false} style={[styles.speechText, { fontSize: storyFont + 1 }]}>
                  {speech.text}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* 右：程式區、指令區、按鈕 */}
        <View style={{ flex: 1, gap:5 }}>
          {/* 程式區的框 */}
          <View style={[styles.card, { flex: 1, padding: 4, marginLeft: -8  }]}>
            <ScrollView
              style={{ alignSelf: 'stretch' }}
              showsVerticalScrollIndicator
              nestedScrollEnabled>
              <ProgramView
                layout={def.layout}
                values={values}
                targets={targets}
                times={times}
                size={slotSize}
                activeSlot={activeSlot}
                editable={!running}
                slotRefs={slotRefs}
                onClear={clearSlot}
                onPickTarget={openPicker}
                onCycleTimes={cycleTimes}
                recipeLength={def.recipe?.length ?? 0}
              />
            </ScrollView> 
          </View>
          {/* 指令區的框 */}
          <View style={[styles.card, { flexDirection: 'row', justifyContent: 'center', gap: 6 , padding: 4 , marginLeft: -8  }]}>
            {def.allowed.map((cmd) => (
              <PaletteBlock
                key={cmd}
                cmd={cmd}
                size={palSize}
                label={strings.game.commands[cmd]}
                disabled={phase !== 'edit'}
                onDragStart={onDragStart}
                onDragMove={onDragMove}
                onDragEnd={onDragEnd}
                onDragCancel={() => setDragging(null)}
              />
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 3 }}>
              <CandyButton label={strings.game.run} onPress={run} />
            </View>
            <View style={{ flex: 2 }}>
              <CandyButton label={strings.game.reset} variant="secondary" onPress={resetAll} />
            </View>
          </View>
        </View>
      </View>

      {hintOpen && (
        <View style={[styles.hint, { top: edgeV + topBarH + 4, right: edgeX }]}>
          <Text allowFontScaling={false} style={[styles.hintHeading, { fontSize: storyFont + 1 }]}>
            {strings.game.howToTitle}
          </Text>
          {howToLines.map((line, i) => (
            <Text key={i} allowFontScaling={false} style={[styles.hintBubbleText, { fontSize: storyFont + 1 }]}>
              {line}
            </Text>
          ))}
          {hintRevealed ? (
            <Text allowFontScaling={false} style={[styles.hintLevelText, { fontSize: storyFont + 1 }]}>
              {text?.hint}
            </Text>
          ) : (
            <>
              <Pressable onPress={revealHint} accessibilityRole="button" style={styles.showHintBtn}>
                <Text allowFontScaling={false} style={[styles.showHintText, { fontSize: storyFont }]}>
                  {strings.game.showHint}
                </Text>
              </Pressable>
              <View style={styles.warnRow}>
                <View
                  style={[
                    styles.warnBadge,
                    { width: storyFont * 1.5, height: storyFont * 1.5, borderRadius: storyFont * 0.75 },
                  ]}>
                  <Text allowFontScaling={false} style={[styles.warnBang, { fontSize: storyFont * 1.1 }]}>
                    !
                  </Text>
                </View>
                <Text allowFontScaling={false} style={[styles.hintWarning, { fontSize: storyFont, flex: 1 }]}>
                  {strings.game.hintWarning}
                </Text>
              </View>
            </>
          )}
          <Pressable onPress={closeHint} accessibilityRole="button" style={styles.gotItBtn}>
            <Text allowFontScaling={false} style={[styles.showHintText, { fontSize: storyFont }]}>
              {strings.game.gotIt}
            </Text>
          </Pressable>
        </View>
      )}

      {/* 拖曳中的方塊 */}
      {dragging && (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, opacity: 0.92, transform: ghost.getTranslateTransform() }}>
          <CommandBlock cmd={dragging} size={palSize} />
        </Animated.View>
      )}

      {pickSlot !== null && (
        // 選說話對象（或要拿的食材）：點背景取消，點選項選定
        <Pressable style={styles.pickWrap} onPress={() => setPickSlot(null)}>
          <View style={styles.pickCard}>
            <Text allowFontScaling={false} style={styles.pickTitle}>
              {pickKind === 'grab' ? strings.game.pickIngredient : strings.game.pickTarget}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              {((pickKind === 'grab' ? def.grabOptions : def.talkOptions) as Target[] | undefined ?? []).map((option) => (
                <Pressable key={option} onPress={() => pickTarget(option)} accessibilityRole="button" accessibilityLabel={targetName(option)} style={styles.pickItem}>
                  {isIngredient(option) ? (
                    <IngredientIcon item={option} size={Math.min(64, H * 0.16)} />
                  ) : (
                    <AnimalIcon animal={option} size={Math.min(64, H * 0.16)} />
                  )}
                  <Text allowFontScaling={false} style={styles.pickName}>
                    {targetName(option)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Pressable>
      )}

      {notice && (
        <View pointerEvents="none" style={styles.noticeWrap}>
          <View style={styles.notice}>
            <Text allowFontScaling={false} style={styles.noticeText}>
              {notice}
            </Text>
          </View>
        </View>
      )}

      {phase === 'won' && (
        <View style={styles.winWrap}>
          <View style={styles.winCard}>
            <Text allowFontScaling={false} style={styles.winTitle}>
              {strings.game.win}
            </Text>
            {text?.win ? (
              <Text allowFontScaling={false} style={styles.winLine}>
                {text.win}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[0, 1, 2].map((i) => (
                <OutlinedStar
                  key={i}
                  size={Math.min(56, H * 0.12)}
                  face={i < earnedStars ? candy.star : candy.starEmpty}
                  outline={i < earnedStars ? candy.starOutline : candy.starEmptyOutline}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
              <View style={{ flex: 1 }}>
                <CandyButton label={level >= maxLevel ? strings.game.toMap : strings.game.next} onPress={goNext} />
              </View>
              <View style={{ flex: 1 }}>
                <CandyButton label={strings.game.again} variant="secondary" onPress={playAgain} />
              </View>
            </View>
            {level < maxLevel && (
              <Pressable onPress={goMap} accessibilityRole="button" style={{ paddingVertical: 4 }}>
                <Text allowFontScaling={false} style={styles.mapLink}>
                  {strings.game.toMap}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#8FD4F8', overflow: 'hidden' },
  titleBox: {
    flex: 1,
    backgroundColor: 'rgba(75,42,123,0.72)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    justifyContent: 'center',
  },
  title: { color: candy.gold, fontWeight: '900', includeFontPadding: false },
  story: { color: candy.white, fontWeight: '700', includeFontPadding: false },
  hintBtn: {
    minWidth: 64,
    paddingHorizontal: 34,//14
    backgroundColor: candy.secondary.face,
    borderBottomWidth: 4,
    borderBottomColor: candy.secondary.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: { color: candy.ink, fontWeight: '900', includeFontPadding: false },
  card: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.95)',
    padding: 8,
    overflow: 'hidden',
    alignItems: 'flex-start',
  },
  hint: {
    position: 'absolute',
    maxWidth: 380,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderColor: candy.ink,
    borderWidth: 3,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  hintHeading: { color: '#B35A00', fontWeight: '900', marginBottom: 2 },
  hintBubbleText: { color: candy.ink, fontWeight: '800', marginBottom: 2 },
  hintLevelText: {
    color: candy.ink,
    fontWeight: '800',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 2,
    borderTopColor: 'rgba(75,42,123,0.25)',
  },
  showHintBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: candy.secondary.face,
    borderBottomWidth: 3,
    borderBottomColor: candy.secondary.edge,
  },
  showHintText: { color: candy.ink, fontWeight: '900' },
  hintWarning: { color: '#C2410C', fontWeight: '800' },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  warnBadge: { backgroundColor: '#E11D1D', alignItems: 'center', justifyContent: 'center' },
  hintBadge: {
    position: 'absolute',
    backgroundColor: '#E11D1D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warnBang: { color: '#FFFFFF', fontWeight: '900', includeFontPadding: false },
  gotItBtn: {
    marginTop: 8,
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#DDEBFF',
    borderBottomWidth: 3,
    borderBottomColor: '#9BBCEB',
  },
  noticeWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  notice: {
    backgroundColor: 'rgba(75,42,123,0.94)',
    borderColor: candy.white,
    borderWidth: 3,
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  noticeText: { color: candy.white, fontSize: 24, fontWeight: '800' },
  winWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  winCard: {
    width: 340,
    maxWidth: '86%',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 28,
    borderWidth: 4,
    borderColor: candy.gold,
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 10,
  },
  winLine: { color: '#B35A00', fontSize: 17, fontWeight: '800', textAlign: 'center' },
  speech: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderColor: candy.ink,
    borderWidth: 3,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  speechName: { color: '#B35A00', fontWeight: '900' },
  speechText: { color: candy.ink, fontWeight: '800' },
  pickWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickCard: {
    maxWidth: '86%',
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderRadius: 22,
    borderWidth: 4,
    borderColor: candy.gold,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 8,
  },
  pickTitle: { color: candy.ink, fontSize: 22, fontWeight: '900', includeFontPadding: false },
  pickItem: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 16,
    backgroundColor: '#FFF3C4',
    borderBottomWidth: 4,
    borderBottomColor: '#E0A526',
  },
  pickName: { color: candy.ink, fontSize: 16, fontWeight: '900', marginTop: 4 },
  winTitle: { color: candy.ink, fontSize: 30, fontWeight: '900', includeFontPadding: false },
  mapLink: { color: candy.ink, fontSize: 15, fontWeight: '800', textDecorationLine: 'underline' },
});
