# 設計書：点図形のまね（`dot-copy`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/dot-copy.md`
- 状態：確定（確認事項への回答は 0 章）

## 0. 前提（確認事項への回答）

| # | 内容 | 回答 |
|---|---|---|
| 要件 #9〜#16 | 要件書の仮の内容 | すべて仮のとおりに決める（2026-12-22） |
| 設計 #1 | 小さい画面で 2 つの盤を同じ大きさにすると、描く盤の点の間かくが 48px を下回る場合（360×640 の縦向き・5×5 で約 42px） | **描く盤を優先して 48px 以上にし、お手本の盤だけ小さくしてよい**。基準の端末・タブレットでは同じ大きさ（要件書 3.1 を変更。1.2） |
| 設計 #2 | 低い画面（スマホの横向きなど）で、盤の上に「おてほん」「ここに かく」を置くと、描く盤の点の間かくが 48px を下回る（800×360 で約 41px） | **低い画面だけ、盤の左に縦書きで置く** |

## 1. 作成・変更するファイル一覧

### 1.1 プログラム

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/dot-copy/types.ts` | 新規 | 点・線・お手本・問題・レベルの型（3 章） |
| `src/games/dot-copy/constants.ts` | 新規 | レベルの設定・出題数・盤の見た目（点の大きさ・当たり判定など）・文言 |
| `src/games/dot-copy/logic.ts` | 新規 | お手本の生成・線の追加と取り消し・同じ形かの判定・タップとスワイプの処理（4 章）。純粋関数 |
| `src/games/dot-copy/logic.test.ts` | 新規 | `logic.ts` のテスト（**先に書く**） |
| `src/games/dot-copy/index.ts` | 新規 | ゲームの定義（`dotCopyGame`） |
| `src/games/dot-copy/DotCopyPlay.vue` | 新規 | 問題画面。描いた線・選んだ点・できたかどうかを持つ |
| `src/games/dot-copy/DotCopyPlay.test.ts` | 新規 | 問題画面のテスト（できたときの通知・「1つ もどす」「ぜんぶ けす」） |
| `src/games/dot-copy/components/DotCopyBoards.vue` | 新規 | お手本の盤と描く盤を並べる。2 つの盤の大きさを画面に合わせて決める（6 章） |
| `src/games/dot-copy/components/DotGridFigure.vue` | 新規 | 点と線を SVG で描く（表示だけ）。お手本の盤と描く盤の両方で使う |
| `src/games/dot-copy/components/DotCopyDrawBoard.vue` | 新規 | 描く盤。タップとスワイプを受けて親に伝える。選んだ点・スワイプ中の仮の線を描く |
| `src/games/dot-copy/components/DotCopyDrawBoard.test.ts` | 新規 | 描く盤の操作のテスト（スワイプ・タップ・点の中の小さな動き） |
| `src/games/index.ts` | 変更 | `dotCopyGame` を `orderMemoryGame` の次（`sampleGame` の前）に追加 |
| `src/assets/styles/tokens.css` | 変更 | 「点図形のまね」の節を追加（6.4） |

共通部品（`src/components/`）・composable・共通画面は変更しない。新しい共通部品も作らない（8.2）。

### 1.2 文書（実装のときに直す）

| ファイル | 直す内容 |
|---|---|
| `docs/requirements/dot-copy.md` | 状態を「確定」にする。確認事項 #9〜#16 の回答を「仮のとおり」にする。3.1 に「描く盤の点の間かくが 48px を下回るときだけ、お手本の盤を小さくする」「低い画面では盤の名前を盤の左に縦書きで置く」を足し、確認事項に設計 #1・#2 を加える |
| `docs/requirements/responsive-layout.md` | 3.5 の対象（ゲームの盤）に「点図形のまね（お手本の盤と描く盤）」を足す |
| `.claude/rules/elderly-ui.md` | 「ゲームの盤（めいろ・ことばにする・すうじタッチ・順番おぼえ）」に点図形のまねを足す |

## 2. コンポーネント構成

```
DotCopyPlay.vue（問題画面。状態を持つ）
└── QuestionFrame（共通。上：問題番号・指示文・やめる）
    ├── default スロット
    │   └── DotCopyBoards（2 つの盤を並べ、大きさを決める）
    │       ├── .panel--model
    │       │   ├── 盤の名前「おてほん」
    │       │   └── DotGridFigure（お手本の線。表示だけ）
    │       └── .panel--draw
    │           ├── 盤の名前「ここに かく」
    │           └── DotCopyDrawBoard（操作を受ける）
    │               └── DotGridFigure（描いた線）
    │                   └── スロット：選んだ点の印・スワイプ中の仮の線・点の当たり判定
    └── answer スロット（.answer-row）
        ├── 描いている間：BigButton「1つ もどす」・BigButton「ぜんぶ けす」（secondary。線がないときは disabled）
        └── できたあと：AnswerFeedback（○ できました！）・BigButton「次へ」／「結果を見る」
```

| コンポーネント | 役割 |
|---|---|
| `DotCopyPlay` | 問題の生成、描いた線・選んだ点・段階（描いている／できた）の管理、`answer`・`finish` の通知。判定は `logic.ts` の関数を呼ぶ |
| `DotCopyBoards` | 2 つの盤と名前の並び（横・縦・低い画面）と、盤の大きさの式（6.2）。状態は持たず、描く盤のイベントを親へそのまま渡す |
| `DotGridFigure` | 点と線を SVG で描く。`viewBox` は点の座標（4.1）。スロットの中身は SVG の上に重ねて描く |
| `DotCopyDrawBoard` | `usePointerDrag` でタップとスワイプを見分け、指の位置を点の座標に直して `traceSwipe` で線を求め、`draw`・`tapDot` で伝える。線そのものは持たない（親が持つ） |

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `DotCopyPlay` | `GamePlayProps`（`level`・`questionCount`） | `GamePlayEmits`（`answer`・`finish`） |
| `DotCopyBoards` | `size: number`（1 辺の点の数）／`model: Figure`（お手本）／`lines: Figure`（描いた線）／`selected: Dot \| null`／`disabled: boolean`／`done: boolean` | `draw: [segments: readonly Segment[]]`／`tapDot: [dot: Dot]` |
| `DotGridFigure` | `size: number`／`lines: Figure`／`tone: 'model' \| 'drawn'`（線の色）／`label: string`（`aria-label`） | なし（default スロットを SVG の中に描く） |
| `DotCopyDrawBoard` | `size: number`／`lines: Figure`／`selected: Dot \| null`／`disabled: boolean`／`done: boolean`（できたあとは線をお手本の色で描く） | `draw: [segments: readonly Segment[]]`（スワイプで新しく引いた線。1 回の指の動きで複数のことがある）／`tapDot: [dot: Dot]` |

## 3. 型定義

`src/games/dot-copy/types.ts`

```ts
export type DotCopyLevelId = 'easy' | 'normal' | 'hard'

/** 点（左上が col 0・row 0） */
export interface Dot {
  readonly col: number
  readonly row: number
}

/**
 * となりどうし（上下左右・ななめ）の 2 つの点を結ぶ線 1 本。
 * 向きを問わないため、必ず from が先（row → col の順で小さいほう）になるように作る（normalizeSegment）
 */
export interface Segment {
  readonly from: Dot
  readonly to: Dot
}

/** 線の集まり（お手本・描いた線）。描いた線は引いた順に並べる（「1つ もどす」のため） */
export type Figure = readonly Segment[]

/** 盤の上の位置（点の座標。点 (col, row) が (col, row)。スワイプの指の位置に使う） */
export interface GridPoint {
  readonly x: number
  readonly y: number
}

export interface DotCopyLevelSetting {
  /** 1 辺の点の数（3 → 3×3） */
  readonly size: number
  /** お手本の線の本数の範囲 */
  readonly minLines: number
  readonly maxLines: number
  /** ななめの線を使うか */
  readonly diagonal: boolean
}

export interface DotCopyQuestion {
  readonly size: number
  readonly model: Figure
}

/** タップしたあとの状態 */
export interface TapResult {
  /** 選んでいる点（なければ null） */
  readonly selected: Dot | null
  /** 新しく引く線（0 本か 1 本） */
  readonly segments: readonly Segment[]
}

/** スワイプで指が動いたあとの状態 */
export interface TraceResult {
  /** 最後にふれた点（次の線はここから引く） */
  readonly current: Dot
  /** この動きで新しく引く線（たどった順） */
  readonly segments: readonly Segment[]
}
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 座標の考え方

- 点 (col, row) を座標 (col, row) に置く。点と点の間かく ＝ 1
- 盤の表示の範囲（SVG の `viewBox`）は、点のまわりに `BOARD_MARGIN`（0.4）の余白をとる：`-0.4 -0.4 E E`。**E ＝ size − 1 ＋ 0.8**（3×3：2.8／4×4：3.8／5×5：4.8）。画面上の点の間かく ＝ 盤の 1 辺 ÷ E
- 指の位置（px）→ 点の座標：`x = (clientX − rect.left) ÷ rect.width × E − 0.4`（y も同じ）。この変換は `DotCopyDrawBoard` で行う（`toGridPoint`。DOM の枠を使うので logic には置かない。ただし計算部分は `toGridPoint(point, rect, size)` として logic.ts に置き、テストする）

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toDotCopyLevel` | `level: string \| null` | `DotCopyLevelId` | `'easy' \| 'normal' \| 'hard'` 以外（null を含む）は `'easy'` |
| `isAdjacent` | `a: Dot, b: Dot` | `boolean` | 上下左右・ななめのとなり（`max(|Δcol|, |Δrow|) === 1`）なら true。同じ点は false |
| `normalizeSegment` | `a: Dot, b: Dot` | `Segment` | `from` を row → col の順で小さいほうにする。となりでなければ `RangeError` |
| `segmentKey` | `segment: Segment` | `string` | 例：`'0,1-1,2'`（`from.col,from.row-to.col,to.row`）。同じ線なら同じ文字列 |
| `isDiagonal` | `segment: Segment` | `boolean` | ななめの線なら true |
| `segmentsBetween` | `a: Dot, b: Dot` | `Segment[]` | a から b がまっすぐ（横・縦・45° のななめ）なら、間の点を通るとなりどうしの線を a から順に返す（例：(0,0)→(2,2) は 2 本）。同じ点、まっすぐでない（桂馬とびなど）ときは `[]` |
| `addSegments` | `lines: Figure, segments: readonly Segment[]` | `Segment[]` | まだない線だけを後ろに足した新しい配列。同じ線が `segments` の中で重なっていても 1 本。引数は変えない |
| `removeLastSegment` | `lines: Figure` | `Segment[]` | 最後の 1 本を除いた新しい配列。空ならそのまま空 |
| `isSameFigure` | `lines: Figure, model: Figure` | `boolean` | 線の集まり（`segmentKey` の集合）が同じなら true。順番・向き（`from`/`to`）は問わない。余分な線・足りない線があれば false |
| `tapDot` | `selected: Dot \| null, dot: Dot` | `TapResult` | 要件書 3.3 のとおり：① 選んでいない → `dot` を選ぶ ② 同じ点 → 選ぶのをやめる（`null`） ③ となり → 線 1 本、`dot` を選ぶ ④ となりでない → 線なし、`dot` を選ぶ |
| `boardExtent` | `size: number` | `number` | 盤の 1 辺の長さ E（4.1）。`viewBox`・CSS の `--dot-extent`・`toGridPoint` で使う |
| `toGridPoint` | `point: Point, rect: Rect, size: number` | `GridPoint` | 4.1 の式。`Point`・`Rect` は `@/utils/pointer` の型 |
| `dotAt` | `point: GridPoint, size: number, radius: number` | `Dot \| null` | いちばん近い点（四捨五入）が盤の中にあり、その点からの距離が `radius` 以下ならその点。なければ null |
| `traceSwipe` | `current: Dot, from: GridPoint, to: GridPoint, size: number` | `TraceResult` | 指が `from` から `to` へ動いた間にふれた点を順に調べる（下記） |
| `generateFigure` | `setting: DotCopyLevelSetting, random?: RandomFn` | `Segment[]` | お手本を 1 つ作る（4.3） |
| `figureKey` | `figure: Figure` | `string` | `segmentKey` を並べかえてつないだ文字列。同じ形なら同じ（お手本の重なりを見分ける） |
| `generateQuestions` | `level: DotCopyLevelId, count: number, random?: RandomFn` | `DotCopyQuestion[]` | `count` 問作る。同じ回の中で同じお手本を出さない。`MAX_GENERATION_ATTEMPTS` 回作り直しても重なるときは、1 つ前と同じでなければよいとする（要件は「続けて出さない」） |

**`traceSwipe` の動き**

1. `from` から `to` までを `SWIPE_SAMPLE_STEP`（0.1）ごとに区切って、順に `dotAt(位置, size, SWIPE_HIT_RADIUS)` を調べる（指を速く動かしても点を飛ばさない。めいろと同じ考え方）
2. ふれた点が `current` とちがえば、`segmentsBetween(current, 点)` の線を足し、`current` をその点にする
   - まっすぐでない点（桂馬とびなど）にふれたときは、線を引かずに `current` だけ変える（その点から続けて引ける）
3. ふれた点がなければ何もしない（点と点の間を動いている）

- `SWIPE_HIT_RADIUS`（0.35）は、ななめに動かしたときにとなりの点（距離 約 0.71）へ当たらない大きさ。タップの当たり判定（`TAP_HIT_RADIUS` 0.49）より小さくする
- 引いた線の重なりは見ない（`addSegments` で除く）

### 4.3 お手本の作り方（`generateFigure`）

1. 本数 `n = randomInt(minLines, maxLines)` を決める
2. 盤の中の、使える向き（やさしい：横・縦／ふつう・むずかしい：横・縦・ななめ 2 方向）の線をすべて候補にする
3. 候補から 1 本選ぶ
4. `n` 本になるまで、次の条件の候補から 1 本ずつ選んで足す
   - すでにある線と端の点を共有する（つながった 1 つの形にする）
   - まだ使っていない
   - 同じ四角の中で、ななめの線どうしが交差しない（「×」を作らない）
5. 次の条件を満たさなければ、1 からやり直す（`MAX_GENERATION_ATTEMPTS` 回。こえたら `Error`。テストで起きないことを確かめる）
   - ふつう・むずかしい：ななめの線が 1 本以上ある
   - すべての線が 1 本のまっすぐな線の上に並んでいない（一直線だけの形は写す意味がうすいため。要件書 4.1 の条件に設計で足す）

### 4.4 定数（`constants.ts`）

| 定数 | 値 | 意味 |
|---|---|---|
| `LEVEL_SETTINGS` | easy `{ size: 3, minLines: 2, maxLines: 3, diagonal: false }`／normal `{ 4, 4, 5, true }`／hard `{ 5, 6, 7, true }` | 要件書 4 章 |
| `QUESTION_COUNTS` | `[3, 5, 10]` | 出題数 |
| `MAX_GENERATION_ATTEMPTS` | `50` | お手本を作り直す上限 |
| `BOARD_MARGIN` | `0.4` | 点のまわりの余白（点の間かく ＝ 1） |
| `DOT_RADIUS` | `0.16` | 点の半径（間かく 80px で直径 約 26px） |
| `SELECTED_DOT_RADIUS` | `0.26` | 選んだ点・スワイプ中の点の半径 |
| `SELECTED_RING_RADIUS`・`SELECTED_RING_WIDTH` | `0.36`・`0.05` | 選んだ点のまわりの輪（色だけで伝えないため） |
| `LINE_WIDTH` | `0.12` | 線の太さ（間かく 80px で 約 10px） |
| `PREVIEW_DASH` | `'0.15 0.12'` | スワイプ中の仮の線の点線 |
| `TAP_HIT_RADIUS` | `0.49` | 点の当たり判定（指を置いたとき）。直径をほぼ点の間かくと同じにし、となりの点と重ならない |
| `SWIPE_HIT_RADIUS` | `0.35` | スワイプ中に点にふれたとみなす距離 |
| `SWIPE_SAMPLE_STEP` | `0.1` | スワイプの道のりを調べる間かく |
| `FRAME_INSTRUCTION` | `'おてほんと 同じ 形を かいてください'` | 指示文（分かち書き。`spaced`） |
| `MODEL_LABEL`・`DRAW_LABEL` | `'おてほん'`・`'ここに かく'` | 盤の名前 |
| `CLEAR_TITLE` | `'できました！'` | できたときの見出し（`AnswerFeedback` の `title`。○ は部品が付ける） |
| `UNDO_LABEL`・`CLEAR_LABEL` | `'1つ もどす'`・`'ぜんぶ けす'` | ボタン |

`index.ts`：

```ts
export const dotCopyGame: GameDefinition = {
  id: 'dot-copy',
  title: '点図形のまね',
  description: '点を 線で つないで おてほんと 同じ 形を かきます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '点が 9こ' },
    { id: 'normal', label: 'ふつう', description: '点が 16こ\nななめの 線も あり' },
    { id: 'hard', label: 'むずかしい', description: '点が 25こ\nななめの 線も あり' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./DotCopyPlay.vue'),
}
```

## 5. 状態管理（Pinia）との関わり

- ストアは直接さわらない。`answer`・`finish` を出すだけで、集計・今日の成果への記録・結果画面への移動・「やめる」は共通基盤（`GamePlayView`）が行う
- `answer(true)` は、お手本と同じになったときに 1 問につき 1 回だけ出す（不正解はない）
- 「やめる」で終えた問題は、できていないので `answer` を出していない → 解いた問題数に入らない（めいろ・すうじタッチと同じ）

### 5.1 `DotCopyPlay` の状態と動き

| 状態 | 型 | 内容 |
|---|---|---|
| `questions` | `DotCopyQuestion[]` | 最初に `generateQuestions(toDotCopyLevel(props.level), props.questionCount)` で作る |
| `index` | `number` | 何問目か（0 から） |
| `lines` | `Segment[]` | 描いた線（引いた順） |
| `selected` | `Dot \| null` | タップで選んでいる点 |
| `phase` | `'drawing' \| 'done'` | 描いている／できた |

- 操作できるのは `phase === 'drawing' && !locked`（`useTapGuard` の `locked`。ボタンの押下表示中は盤を動かせない。めいろと同じ）

| できごと | 動き |
|---|---|
| `draw(segments)`（スワイプ） | `lines = addSegments(lines, segments)`、`selected = null`、判定 |
| `tapDot(dot)` | `r = tapDot(selected, dot)`、`selected = r.selected`、`r.segments` があれば `lines = addSegments(...)`、判定 |
| 「1つ もどす」 | `lines = removeLastSegment(lines)`、`selected = null`、判定（余分な線を消してできることがあるため） |
| 「ぜんぶ けす」 | `lines = []`、`selected = null` |
| 判定 | `isSameFigure(lines, model)` なら `phase = 'done'`、`selected = null`、`emit('answer', true)`、`reveal([answerRowElement])` |
| 「次へ」 | 最後の問題なら `emit('finish')`。それ以外は `index++`、`lines = []`、`selected = null`、`phase = 'drawing'` |

- `DotCopyBoards` は `:key="index"` で問題ごとに作り直し、前の問題のスワイプが残らないようにする

### 5.2 `DotCopyDrawBoard` の操作の受け方

- `usePointerDrag<Dot>` を使う（`lift: 0`、`itemKey: (dot) => \`${dot.col}-${dot.row}\``）。点ごとの当たり判定の円（半径 `TAP_HIT_RADIUS`、透明、`pointer-events: fill`）に `handlers(dot)` を付ける。**点の外から始めたスワイプは何も起きない**（当たり判定の円の外にはリスナーがない。要件 #13）
- `onTap(dot)` → `emit('tapDot', dot)`
- `dragging` を `watch`（`flush: 'sync'`。指の動きを 1 回ずつ処理する。めいろと同じ）
  - 始まったとき：盤の枠（`getBoundingClientRect`）を取り、`current = 始めた点`、`last = 指を置いた位置（点の座標）`
  - 動くたび：`traceSwipe(current, last, 今の位置, size)` → 線があれば `emit('draw', segments)`。`current`・`last` を更新。仮の線（`current` → 今の位置）を表示
  - 終わったとき（離した・取り消し）：仮の線を消す
- **指を離したときは、最後の指の動きから離した位置までも `traceSwipe` で調べて線にする**（pointermove は間引かれるため、速く動かして離すと最後の 1 本を取りこぼす。レビューで追加）。`usePointerDrag` は離したとき `dragging` を null にしてから `onDrop` を呼ぶので、watch の後始末で最後の状態（最後にふれた点・前の指の位置・盤の枠）を退避しておき、`onDrop` で使う
- **点の中の小さな動きはタップ**（要件 3.3）：`usePointerDrag` は 16px をこえるとドラッグにするため、`onDrop(dot, point)` で「このスワイプで 1 本も線を引いていない」かつ「離した位置が始めた点から `TAP_HIT_RADIUS` 以内」なら `emit('tapDot', dot)` とする。このタップも、同じ点への続けてのタップ（`TAP_DEBOUNCE_MS` 以内）は無視する
- `disabled` が true になったら（できた・押下表示中）`drag.cancel()` し、当たり判定のリスナーも外す（`bind` で空にする。めいろと同じ）
- 選んだ点（`selected`）とスワイプ中の点（`current`）は、`SELECTED_DOT_RADIUS` の塗りと `SELECTED_RING_RADIUS` の輪で描く
- 盤の要素に `touch-action: none`・`user-select: none`・`@contextmenu.prevent`。お手本の盤とまわりのすき間には付けない（そこからはスクロールできる）

## 6. 画面レイアウト（上から下への配置）

### 6.1 並び方

```
基準（横向き）・縦向きでない画面
┌───────────────────────────────────────────────────┐
│ [2問目／5問]  おてほんと 同じ 形を            [やめる] │
│               かいてください                       │
├───────────────────────────────────────────────────┤
│      おてほん                  ここに かく          │
│   ┌──────────────┐        ┌──────────────┐        │
│   │ ●━━●   ●     │        │ ●   ●   ●    │        │
│   │ ┃            │        │              │        │
│   │ ●   ●   ●    │        │ ●   ●   ●    │        │
│   └──────────────┘        └──────────────┘        │
├───────────────────────────────────────────────────┤
│         [ 1つ もどす ]      [ ぜんぶ けす ]          │
└───────────────────────────────────────────────────┘

縦向き（タブレット・スマホ）        低い画面（スマホの横向きなど）
  おてほん                         お ┌──────┐  こ ┌──────┐
  ┌──────────┐                     て │      │  こ │      │
  │          │                     ほ │      │  に │      │
  └──────────┘                     ん └──────┘     └──────┘
  ここに かく                                   か
  ┌──────────┐                                 く
  │          │
  └──────────┘
  [1つ もどす] [ぜんぶ けす]（入らなければ 2 段）
```

- `QuestionFrame` に `:instruction="FRAME_INSTRUCTION"`・`spaced` を渡す
- お手本の盤：白地（`--color-surface`）に枠線（`--color-border`）。描く盤：薄い地（`--color-dot-copy-draw-bg`）に枠線。地の色と名前の両方で区別する
- 盤の名前：`--font-size-small`（28px）・太字・1 行。低い画面だけ `writing-mode: vertical-rl`（盤の左）
- DOM の順番はお手本 → 描く盤（横なら左 → 右、縦なら上 → 下。上から下の順番を保つ）
- 下の段（`.answer-row`）は `flex-wrap: wrap`。描いている間は「1つ もどす」「ぜんぶ けす」（どちらも `variant="secondary"`。線が 0 本なら `disabled`）。できたら `AnswerFeedback`（`:correct="true"`・`:title="CLEAR_TITLE"`）と「次へ」／「結果を見る」に入れかえる
- 「やめる」は上の段の右端（`QuestionFrame`）、「1つ もどす」「ぜんぶ けす」は盤の下の段で、盤から問題の枠の線と余白の分だけ離れる

### 6.2 盤の大きさの式（`DotCopyBoards`）

- `DotCopyBoards` の根元（`.dot-copy-boards`）に `container-type: size`・`flex: 1`・`align-self: stretch` を付け、中央の領域いっぱいに広げる。**この要素と盤の間に、ほかの `container-type` を置かない**（盤の大きさの `cqw`・`cqh` がこの要素を基準にするため）
- `--dot-extent`（E。4.1）を `DotCopyBoards` から CSS 変数で渡す
- 盤の大きさは「描く盤」を先に決め、お手本はその残りで決める（設計 #1）。式は `.dot-copy-boards` の子（`.layout`）で定義する（`cqw`・`cqh` を親のコンテナで解決させるため）

| 記号 | 式 | 意味 |
|---|---|---|
| L | `--dot-copy-label-size`（`28px × 1.2 + 8px` ≈ 42px） | 盤の名前の高さ（低い画面では幅） |
| G | 横向き：`--space-xl`／縦向き・低い画面：`--space-m` | 2 つの盤の間 |
| S_min | `E × var(--board-item-min)` | 描く盤の点の間かくが 48px になる大きさ |
| S_max | `E × var(--dot-copy-spacing-max)`（160px） | 大きすぎないようにする上限 |

| 区分 | 同じ大きさで入る大きさ S_eq | 描く盤 S_draw | お手本 S_model |
|---|---|---|---|
| 横向き（基準） | `min((100cqw − G) / 2, 100cqh − L)` | `min(S_max, max(S_eq, min(S_min, 100cqh − L)))` | `min(S_draw, 100cqw − G − S_draw)` |
| 縦向き | `min(100cqw, (100cqh − 2L − G) / 2)` | `min(S_max, max(S_eq, min(S_min, 100cqw)))` | `min(S_draw, 100cqh − 2L − G − S_draw)` |
| 低い画面 | `min((100cqw − G − 2L) / 2, 100cqh)` | `min(S_max, max(S_eq, min(S_min, 100cqh)))` | `min(S_draw, 100cqw − G − 2L − S_draw)` |

- 入るときは `S_draw = S_model = S_eq`（同じ大きさ）。S_eq が S_min を下回るときだけ、描く盤を S_min まで大きくし、お手本をその分小さくする
- 区分は `tokens.css` の先頭の 3 つ（縦向き `(orientation: portrait)`・低い画面 `(max-height: 559px)`）。低い画面は後に書いて上書きする（縦向きかつ低い画面は横に並べる）

**置き場所の最小の高さ（`.dot-copy-boards` の `min-height`）**：中身の高さを持たない（`container-type: size`）ため付ける。描く盤の点の間かくを基準の 80px（`--dot-copy-spacing-standard`）にした高さか、1 画面に収まる高さの小さいほう

| 区分 | `min-height` |
|---|---|
| 横向き | `min(L + E × 80px, var(--board-max-height))` |
| 縦向き | `min(2L + G + 2 × E × 80px, var(--board-max-height))` |
| 低い画面 | `min(E × 80px, var(--board-max-height))` |

### 6.3 大きさの見込み（5×5、E ＝ 4.8。3×3・4×4 は点の間かくがこれより大きい）

| 画面 | 中央の領域（内側）の見込み | 盤の 1 辺（描く／お手本） | 点の間かく（描く／お手本） |
|---|---|---|---|
| 1024×768（基準） | 幅 約 898 × 高さ 約 456（上の段 2 行 約 96px、下の段 約 100px） | 約 414／414 | **約 86px**／86px |
| 1280×800（基準） | 幅 約 1130 × 高さ 約 458（上の段 2 行 約 120px） | 約 416／416 | **約 87px**／87px |
| 768×1024（タブレット縦） | 幅 約 642 × 高さ 876（最小の高さ。画面全体は少しスクロール） | 384／384 | 80px／80px |
| 360×800（スマホ縦） | 幅 約 314 × 高さ 約 674 | 約 283／283 | 約 59px／59px |
| 360×640（スマホ縦・バーあり、高さ 約 560） | 幅 約 314 × 高さ 約 514 | **230**／約 176 | **48px**／約 37px（設計 #1） |
| 800×360（スマホ横・バーあり、高さ 約 280） | 幅 約 722 × 高さ 約 242 | 242／242 | 約 50px／50px（設計 #2） |
| 640×360（スマホ横・バーあり） | 幅 約 570 × 高さ 約 252 | 約 231／231 | 約 48px／48px |

- 基準の端末では、上の段・下の段・盤がスクロールなしで 1 画面に入る（1024×768：上下の余白 30 ＋ 上の段 96 ＋ 間 16 ＋ 中央 510 ＋ 間 16 ＋ 下の段 100 ＝ 768）
- 3×3 は間かくが大きくなりすぎないよう S_max（160px）で止まる（基準の端末では 約 148px で止まらない）

### 6.4 デザイントークン（`tokens.css` に追加）

```css
/* ---- 点図形のまね ---- */
/* 描く盤の点の間かくの基準（elderly-ui.md：80px 以上）。置き場所の最小の高さに使う */
--dot-copy-spacing-standard: 80px;
/* 3×3 などで点の間かくが大きくなりすぎないようにする上限 */
--dot-copy-spacing-max: 160px;
/* 盤の名前（「おてほん」「ここに かく」）の高さ（低い画面では縦書きの幅） */
--dot-copy-label-size: calc(var(--font-size-small) * 1.2 + var(--space-xs));
--color-dot-copy-dot: var(--color-text-sub); /* 白地 9.7:1、描く盤の地 約 8.3:1 */
--color-dot-copy-model-line: var(--color-text); /* お手本の線・できたあとの線。白地 17:1 */
--color-dot-copy-drawn-line: var(--color-primary); /* 描いた線。描く盤の地 約 5.8:1 */
--color-dot-copy-selected: var(--color-primary); /* 選んだ点（大きさと輪でも区別する） */
--color-dot-copy-draw-bg: var(--color-slot-bg); /* 描く盤の地（お手本の白地と区別する） */
```

- SVG の点・線の大きさは点の座標（4.4 の定数）で決め、盤と一緒に拡大する（めいろと同じ）

### 6.5 回答後の表示を画面に入れる

- できたとき `reveal([answerRowElement])`（`useRevealInView`）。スマホで下の段が画面の外にあるとき、「できました！」と「次へ」を見える所までスクロールする（めいろ・すうじタッチと同じ）

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `toDotCopyLevel` | 3 つのレベルはそのまま。null・知らない文字は `'easy'` |
| `isAdjacent`・`normalizeSegment`・`segmentKey` | 8 方向のとなりは true、同じ点・2 つ先は false。(a,b) と (b,a) が同じ線・同じキーになる。となりでない点は `RangeError` |
| `segmentsBetween` | 横・縦・ななめ 2 方向の長い線が、となりどうしの線に分かれて順に返る。同じ点・桂馬とびは `[]` |
| `addSegments`・`removeLastSegment` | 重なる線を足さない・順番を保つ・引数を変えない。空の配列から取り消しても空 |
| `isSameFigure` | 順番・向きがちがっても同じなら true。1 本多い・1 本足りない・1 本ちがうは false。空どうし |
| `tapDot` | 要件 3.3 の 4 通り（選ぶ／やめる／となりで線／となりでないと選び直し） |
| `toGridPoint`・`dotAt` | 盤の枠の四隅・点の中心の変換。半径の中・外・盤の外 |
| `traceSwipe` | となりの点へ動かすと 1 本。3 つの点を続けてたどると 2 本（順番どおり）。速く 2 つ先の点まで一度に動いても間の線を含む 2 本。桂馬とびの点にふれると線なしで `current` が変わる。始めた点の中だけの動きは 0 本。ななめに動かしてもとなりの横・縦の点にふれない |
| `generateFigure` | シード 1〜200 × 3 レベルで：本数がレベルの範囲・盤の中・すべてとなりどうし・重なりなし・つながっている・やさしいはななめなし／ふつう・むずかしいはななめ 1 本以上・ななめの交差なし・一直線だけでない |
| `generateQuestions` | 出題数どおり（1 問・10 問の境界）。シード 1〜100 で同じ回の中に同じお手本がない。どの問題も `size` がレベルどおり |
| `DotCopyDrawBoard` | 点から点へのスワイプで `draw` が出る（線の中身）。点のタップで `tapDot`。点の中で少し動かして離しても `tapDot`。`disabled` のときは何も出ない。点の外から始めると何も出ない（`getBoundingClientRect` を差し替え、`MazeBoard.test.ts` と同じ方法で PointerEvent を代用する） |
| `DotCopyPlay` | お手本どおりにタップで線を引くと「できました！」と「次へ」が出て `answer(true)` が 1 回だけ出る。余分な線があるとできない → 「1つ もどす」で消すとできる。線がないとき「1つ もどす」「ぜんぶ けす」が押せない。最後の問題で「結果を見る」→ `finish`。お手本は `generateQuestions` をモックして固定する |

- 画面の目視（Chrome の端末表示）：6.3 の画面で、盤 2 つが 1 画面に入る・横にはみ出さない・描く盤の点の間かくが 48px 以上（基準の端末では 80px 以上）・低い画面で名前が縦書きで読める、を確認する。`elderly-ui-check` スキルのチェックリストも行う

## 8. リスクと代替案

### 8.1 リスク

| リスク | 対策・代替案 |
|---|---|
| 実機（基準のタブレット）はブラウザのバーで表示の高さが減り、5×5 の点の間かくが 80px を下回るおそれ（表示の高さが めいろの見込みと同じ 約 382px なら 約 70px） | 試用で実機を確かめる。下回るときは、①盤の名前を横向きでも盤の左に置く（高さ 約 42px 分を盤に回せる。約 80px）、②指示文を 1 行に収まる短さにする、のどちらかを相談する |
| ななめにスワイプしたとき、となりの横・縦の点にふれて余分な線が引かれる | ふれたとみなす距離（0.35）を、ななめの道のりからとなりの点までの距離（約 0.71）の半分より小さくしている。テストで確かめる。試用で多ければ 0.3 に下げる |
| 手の震えで点の上を何度も行き来し、意図しない線が引かれる | 同じ線は 1 本のまま（重ならない）。「1つ もどす」で 1 本ずつ消せる |
| スワイプ中は指で点が隠れ、どこまで引けたかわかりにくい | 最後にふれた点を大きくし、そこから指までの仮の線（点線）を出す（要件 #12） |
| スマホでは点が小さくなる（間かく 48px で点の直径 約 15px、線 約 6px） | 当たり判定は点より大きい（直径 約 47px。レビューを受けて 0.45 → 0.49 に広げた）。点・線の色はコントラストを高くしている。見えにくければ `DOT_RADIUS`・`LINE_WIDTH` を上げる |
| 低い画面の縦書きの名前が見慣れない | 名前がなくても左がお手本・右が描く盤（地の色がちがう）でわかる作り。試用で読みにくければ名前を出さない案に変える |
| お手本の生成が条件を満たさず作り直しが続く | 条件はゆるく、ほぼ 1 回で満たす。上限 50 回。200 シードのテストで `Error` が出ないことを確かめる |
| 盤の大きさの式で、`cqw`・`cqh` を CSS 変数の中に書く | 変数は使う所（盤の要素）で解決されるため、盤と `.dot-copy-boards` の間に別のコンテナを置かない（6.2）。対象の Chrome（Android）は対応済み |

### 8.2 採らなかった案

| 案 | 採らなかった理由 |
|---|---|
| ドラッグとタップの判別を新しい共通の composable にする | `usePointerDrag`（タップとドラッグの判別・続けてのタップの無視・向きを変えたときの取り消し）で足りる。点の中の小さな動きをタップにする処理は `onDrop` の中で書ける |
| 盤を 1 つの SVG にまとめ、お手本と描く盤を中で並べる | 縦・横・低い画面で並びを変えるのが CSS でできなくなる。描く盤だけに `touch-action: none` を付けられない |
| 描く盤で、お手本の線を薄く表示する | 要件書 8 章で対象外 |
| スワイプの線をマス目の線（点と点の間の線）の当たり判定で見分ける | 点を通ったかで見分けるほうが、紙に点をつなぐ感覚に近く、ななめの線も同じ仕組みで扱える |

### 8.3 実装の順番

1. `types.ts`・`constants.ts`
2. `logic.test.ts` → `logic.ts`（テストを先に書く）
3. `DotGridFigure.vue` → `DotCopyDrawBoard.vue`（＋テスト） → `DotCopyBoards.vue`
4. `DotCopyPlay.vue`（＋テスト）・`index.ts`・`src/games/index.ts` への登録・`tokens.css`
5. 6.3 の画面で目視の確認、`elderly-ui-check`
6. 1.2 の文書を直す

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- できたら ○ を出し、下の段は「次へ」だけにする（「できました！」は出さない。`CLEAR_TITLE` は廃止）
