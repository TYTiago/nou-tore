# 設計書：図形パズル（`shape-puzzle`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/shape-puzzle.md`
- 状態：確定（2026-12-22 実装）

## 0. 前提（確認事項への回答）

| # | 内容 | 回答（2026-12-22） |
|---|---|---|
| 要件 #9 | 置き場のピースの大きさ | 枠に入れたときと同じ大きさ |
| 要件 #10 | むずかしいの形 | 台形・平行四辺形も使う |
| 要件 #11 | ほかのピースに重なる所へ置こうとしたとき | 置かない |
| 要件 #12〜#15 | 問題の数・大きさが足りないとき・トップの絵・文言 | 案のとおり |

設計の中で、要件書と合わない所が 1 つ見つかった。

- 要件 4.1「ピースがすべて同じ形にならない」と、やさしいの「2 枚」は両立しない（三角と四角だけで正方形を 2 枚に分け、三角を入れると、必ず同じ形の三角 2 枚になる）。**この条件は 3 枚以上の問題だけに当てる**（1.2 で要件書を直す）

## 1. 作成・変更するファイル一覧

### 1.1 プログラム

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/shape-puzzle/types.ts` | 新規 | 図形・問題・盤の状態・並べ方の型（3 章） |
| `src/games/shape-puzzle/constants.ts` | 新規 | レベルの設定・出題数・大きさの基準・文言 |
| `src/games/shape-puzzle/data.ts` | 新規 | 問題 36 問（9 章） |
| `src/games/shape-puzzle/data.test.ts` | 新規 | 問題データの検査 |
| `src/games/shape-puzzle/logic.ts` | 新規 | 出題・置けるかの判定・置く位置・完成の判定（4.1〜4.3）。純粋関数 |
| `src/games/shape-puzzle/logic.test.ts` | 新規 | `logic.ts` のテスト（**先に書く**） |
| `src/games/shape-puzzle/layout.ts` | 新規 | 枠と置き場の大きさ・位置の計算（4.4）。純粋関数 |
| `src/games/shape-puzzle/layout.test.ts` | 新規 | `layout.ts` のテスト（**先に書く**） |
| `src/games/shape-puzzle/index.ts` | 新規 | ゲームの定義（`shapePuzzleGame`） |
| `src/games/shape-puzzle/ShapePuzzlePlay.vue` | 新規 | 問題画面。盤の状態と正誤の段階を持つ |
| `src/games/shape-puzzle/ShapePuzzlePlay.test.ts` | 新規 | 問題画面のテスト |
| `src/games/shape-puzzle/ShapePuzzlePicture.vue` | 新規 | トップ画面の絵 |
| `src/games/shape-puzzle/components/ShapePuzzleBoard.vue` | 新規 | 枠とピース置き場。タップとドラッグを受けて親に伝える |
| `src/games/shape-puzzle/components/ShapePuzzleBoard.test.ts` | 新規 | 盤の操作のテスト |
| `src/games/shape-puzzle/components/PuzzlePiece.vue` | 新規 | ピース 1 枚の SVG（表示だけ） |
| `src/composables/useElementSize.ts` | 新規 | 要素の幅と高さを `ResizeObserver` で返す（2.1） |
| `src/composables/useElementSize.test.ts` | 新規 | 大きさの更新と後始末のテスト |
| `src/composables/useMediaQuery.ts` | 変更 | 定数 `PORTRAIT_QUERY`（`(orientation: portrait)`）・`LOW_SCREEN_QUERY`（`(max-height: 559px)`）を足す |
| `vitest.setup.ts` | 変更 | jsdom にない `ResizeObserver` の代わり（何もしない）を置く。おまかせのテストが全ゲームの画面を表示するため |
| `src/games/index.ts` | 変更 | `shapePuzzleGame` を一覧の最後に追加（並びは全体要件 3.2 の順） |
| `src/assets/styles/tokens.css` | 変更 | 「図形パズル」の節を追加（6.4） |

共通部品（`src/components/`）と共通画面は変更しない。

### 1.2 文書（実装のときに直す）

| ファイル | 直す内容 |
|---|---|
| `docs/requirements/shape-puzzle.md` | 状態を「確定」にし、#9〜#15 に回答を書く。4.1 の「すべて同じ形にならない」を「3 枚以上の問題では」に直す |
| `docs/requirements/responsive-layout.md` | 3.5 の対象（ゲームの盤）に図形パズル（枠とピース置き場）を足す |
| `docs/requirements/game-picture.md`・`docs/design/game-picture.md` | 絵の表に図形パズルの行を足す |
| `.claude/rules/elderly-ui.md` | 「どの端末でも 1 画面に収める」盤の一覧に図形パズルを足す |
| `docs/licenses.md` | 「トップ画面のゲームの絵（自作の SVG）」に図形パズルを足す |

## 2. コンポーネント構成

```
ShapePuzzlePlay.vue
├── QuestionFrame（共通）
│   ├── default：ShapePuzzleBoard
│   │   ├── 枠（やさしいは区切りの線）
│   │   ├── PuzzlePiece × 枚数（置き場・枠の中）
│   │   └── PuzzlePiece（ドラッグ中の 1 枚）
│   ├── feedback：AnswerFeedback（共通。完成の ○ だけ）
│   └── answer：BigButton（共通）×2 → 決まったら「次へ」1 つ
└── ConfirmDialog（共通。「こたえを 見ますか？」）
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `ShapePuzzlePlay` | `GamePlayProps` | `GamePlayEmits`（`answer`・`finish`） |
| `ShapePuzzleBoard` | `question: ShapePuzzleQuestion`、`board: BoardState`、`showGuide: boolean`、`disabled: boolean` | `tapPiece: [id: PieceId]`、`tapFrame: [point: GridPoint]`、`tapTray: []`、`dropPiece: [id: PieceId, target: DropTarget]` |
| `PuzzlePiece` | `shape: Shape`、`cell: number`、`colorIndex: number`、`state: 'idle' \| 'selected' \| 'dragging'` | なし |

- `ShapePuzzleBoard` は表示して操作を伝えるだけで、盤の状態は書き換えない（`WordSortBoard` と同じ）

### 2.1 使い回すもの・新しく作る共通のもの

- タップとドラッグの判別は `usePointerDrag`（手の震えの 16px まではタップ・続けてのタップの無視・指より 48px 上に表示・向きを変えたときの取り消し）
- 自動で次へは `useAutoNext`、正誤の表示を画面に入れるのは `useRevealInView`、ボタン処理中の停止は `useTapGuard` の `locked`
- **`useElementSize(target)` を新しく作る理由**：枠と置き場は同じ縮尺で描く。1 マスの大きさは、枠だけでなく「ピース全部が置き場に入るか」でも決まるため、CSS の `min()` やコンテナの単位では書けない。実際の幅と高さを読んで計算する。今ある `ResizeObserver` は `useScrollMore` の中だけで、使い回せない

## 3. 型定義

```ts
export type ShapePuzzleLevelId = 'easy' | 'normal' | 'hard'

/** マス目の座標（1 マス = 1。左上が 0,0） */
export interface GridPoint {
  readonly x: number
  readonly y: number
}

/** 図形。頂点を順に並べた、へこみのない多角形。頂点は整数 */
export type Shape = readonly GridPoint[]

/** 問題 1 つ。pieces は完成したときの位置で書く */
export interface Puzzle {
  readonly id: string // 例：'easy-1'
  readonly size: number // 枠の 1 辺のマスの数
  readonly pieces: readonly Shape[]
}

export type PieceId = number // Puzzle.pieces の添字

export interface PuzzlePieceData {
  readonly id: PieceId
  /** 左上を 0,0 にそろえた形 */
  readonly shape: Shape
  readonly width: number
  readonly height: number
  /** 用意した答えの位置（左上） */
  readonly answer: GridPoint
}

export interface ShapePuzzleQuestion {
  readonly puzzleId: string
  readonly size: number
  readonly pieces: readonly PuzzlePieceData[]
  /** 置き場の並べ方を探し始める順番（ばらばら） */
  readonly trayOrder: readonly PieceId[]
}

/** 盤の状態。placements は PieceId の順。null は置き場にある */
export interface BoardState {
  readonly placements: readonly (GridPoint | null)[]
  readonly selected: PieceId | null
}

export type DropTarget =
  | { readonly kind: 'frame'; readonly topLeft: GridPoint } // 離した位置（小数。まだそろえていない）
  | { readonly kind: 'outside' }

/** 盤の中の配置（px。盤の左上が 0,0） */
export interface BoardLayout {
  readonly cell: number
  readonly gap: number // 置き場のピースどうしの間
  readonly frame: Rect // src/utils/pointer.ts の Rect
  readonly tray: Rect // タップを受ける範囲
  readonly group: Rect // 置き場に並んだピース全体の範囲（名前と中央ぞろえに使う）
  /** 置き場での各ピースの左上（PieceId の順） */
  readonly homes: readonly Point[]
}
export type BoardArrangement = 'side' | 'stacked' | 'low'
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 出題

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toShapePuzzleLevel` | `level: string \| null` | `ShapePuzzleLevelId` | 知らない値・null は `'easy'` |
| `toQuestion` | `puzzle, random: RandomFn` | `ShapePuzzleQuestion` | 各ピースを左上にそろえ、`answer` を求める。`trayOrder` は `shuffle` |
| `generateQuestions` | `level, count, random: RandomFn = Math.random` | `ShapePuzzleQuestion[]` | そのレベルの問題から `sample` で重ならないように選ぶ（12 問 ≧ 最大 10 問） |

### 4.2 図形と、置けるかの判定

| 関数 | 仕様 |
|---|---|
| `overlaps(a, b)` | 2 つの図形の中身が重なるか。へこみのない図形どうしなので、各辺に垂直な向きに投影して、すき間（接する場合を含む）が 1 つでもあれば重ならない。頂点が整数なので誤差は出ない。**辺や角で接するだけなら false** |
| `containsPoint(shape, point)` | 点が図形の中（辺の上を含む）にあるか |
| `canPlace(question, board, id, topLeft)` | 整数の位置で、枠からはみ出さず、ほかの置いてあるピースと重ならない。自分自身の今の位置は無視する |
| `legalPositions(question, board, id)` | `canPlace` が true になる位置の一覧（最大 5×5 ほどなので全部調べる） |

### 4.3 操作と完成

すべて新しい `BoardState` を返し、引数は変えない。何も起きないときは同じ `board` を返す。

| 関数 | 仕様 |
|---|---|
| `createEmptyBoard(question)` | 全部 null・選択なし |
| `selectPiece(board, id)` | 選んだピースをもう一度なら選択なし、違うピースなら選びかえる |
| `tapFrame(question, board, point)` | 選択なしなら何もしない。選んだピースを置ける位置のうち、**置いたときにタップした点を覆う位置** だけを候補にし、ピースの外枠の中心がタップした点にいちばん近い所へ置く。置いたら選択なし。候補がなければ何もしない（選んだまま） |
| `dropPiece(question, board, id, target)` | `outside`：枠の中のピースは置き場へ戻す。置き場のピースは変わらない。`frame`：置ける位置のうち、離した左上にいちばん近い所へ置く。ただし `SNAP_DISTANCE`（1.5 マス）より遠ければ元のまま。どちらも選択なしにする |
| `returnSelected(board)` | 選んだピースが枠の中なら置き場へ戻し、選択なし。置き場のピースなら何もしない |
| `returnAll(board)` | 全部置き場へ戻す・選択なし |
| `hasPlaced(board)` | 1 枚でも枠の中にあるか |
| `isComplete(board)` | 全部置いてあるか。重なりとはみ出しは置くときに防いでおり、ピースの広さの合計は枠と同じ（データの検査で保証）なので、**全部置けた＝すき間なくうまった** になる。用意した答えとの比較はしない |
| `createRevealedBoard(question)` | 全部 `answer` の位置 |

- 距離が同じ位置が 2 つあるときは、上、次に左を選ぶ（いつも同じ結果にする）

### 4.4 大きさと並べ方（`layout.ts`）

`layoutBoard(question, area: { width, height }, arrangement): BoardLayout | null`（広さが 0 の表示前・狭すぎるときは null）

1. 1 マスの大きさ（整数 px）を `MAX_CELL`（140）から下げながら、次の両方を満たす最大の値を探す（二分探索でよい）
   - 枠（`size × cell` ＋ 線）が置ける
   - 残った場所（置き場）に、全部のピースを間かく `gap` で並べられる
2. 並べられるかは `packPieces` で調べる。ピースを 1 枚ずつ、入る場所のうちいちばん上（同じなら左）に置く。候補の位置は、0 と、置いたピースの右端・下端 ＋ `gap`。ピースの順番は `trayOrder` から始めて変えていき、最初に全部入った並べ方を使う。入らないピースがあれば別のピースを先に試し、どれも入らなければ 1 つ前に戻る（毎回最初から並べ直すと、むずかしいで 0.1 秒かかったため）
3. `gap` はまず `TRAY_GAP`（24px）。いちばん小さいピースの幅・高さが `MIN_PIECE_PX`（80px）を下回るときだけ、`TRAY_GAP_MIN`（8px）でやり直す
4. 並べ終わったピースの集まりは、置き場の真ん中に寄せる

| 並べ方 | 使う画面 | 枠と置き場 | 枠の大きさの上限 | 置き場の大きさ |
|---|---|---|---|---|
| `side` | 横向き（基準） | 左右。間 48px。名前は上 | 高さ − 名前 42px | 幅 − 枠 − 48px、高さ − 42px |
| `stacked` | 縦向き | 上下。間 24px。名前はそれぞれの上 | 幅 | 幅、高さ − 枠 − 名前 42px × 2 − 24px |
| `low` | 低い画面（Chrome で開いた 960×517 の基準の端末も入る） | 左右。間 24px（この間に「ピース」の名前も入る）。名前は左に縦書き | 高さ | 幅 − 枠 − 名前 42px × 2 − 24px、高さ |

- 置き場の位置（`homes`）は、ピースを枠に置いても変えない（残ったピースが動くと、見失いやすいため）

### 4.5 定数

`MAX_CELL = 140`、`TRAY_GAP = 24`、`TRAY_GAP_MIN = 8`、`MIN_PIECE_PX = 80`、`SNAP_DISTANCE = 1.5`、`QUESTION_COUNTS = [3, 5, 10]`。文言は要件書 6 章。

## 5. 状態管理（Pinia）との関わり

- ストアは直接さわらない。`answer`・`finish` を出し、記録は `GamePlayView` が行う
- `ShapePuzzlePlay` の段階（`phase`）

| phase | 意味 | 移り方 |
|---|---|---|
| `placing` | 置いている | 始まり |
| `cleared` | 完成した | 置いたあと `isComplete` なら。`answer(true)` を 1 回出し、○ を出す。`useAutoNext` で約 2 秒後に次へ |
| `revealed` | 答えを見た | 確認ダイアログの「見る」。`answer(false)` を 1 回出し、`createRevealedBoard` を表示。△ は出さず、自動で進まない |

- `next` は `placing` のとき・`finish` を出したあとは何もしない（まちがいさがしと同じ作り）
- 盤の `disabled` は「`placing` ではない」または「ボタンの押下処理中（`locked`）」
- 定義：`levels` は要件書 6 章の説明つき、`questionCounts: QUESTION_COUNTS`、`scoreLabel: 'クリア'`

## 6. 画面レイアウト（上から下への配置）

### 6.1 並び方

```
基準（横向き）
┌──────────────────────────────────────────────────┐
│ [2問目／5問]  ピースを ぜんぶ 使って、わくを         │
│               うめてください               [やめる] │
├──────────────────────────────────────────────────┤
│     わく                    ピース                 │
│  ┌──────────┐        ┌────┐  ┌────────┐          │
│  │          │        │    │  │        │          │
│  │          │        └────┘  └────────┘          │
│  │          │         ◣      ◥                    │
│  └──────────┘                                     │
├──────────────────────────────────────────────────┤
│      [ぜんぶ もどす]        [こたえを 見る]          │
└──────────────────────────────────────────────────┘

縦向き：枠を上、ピースを下    低い画面：左右に並べ、名前は左に縦書き
```

- `ShapePuzzleBoard` の根元は `flex: 1`・`align-self: stretch`・`position: relative`・最小の高さつき。中身は `layoutBoard` の結果で絶対配置する（中身が根元の大きさを変えないので、計算がくり返されない）
- 並べ方は、`LOW_SCREEN_QUERY` に合えば `low`、次に `PORTRAIT_QUERY` なら `stacked`、ほかは `side`
- 「わく」「ピース」は `--font-size-small`（28px）・太字
- 下の段は `flex-wrap: wrap`。どちらのボタンも `variant="secondary"`。「ぜんぶ もどす」は `hasPlaced` が false なら `disabled`

### 6.2 見た目

| もの | 表示 |
|---|---|
| 枠 | 薄い地（`--color-slot-bg`）に太い線（`--color-text`）。やさしいは答えの区切りを点線で引く |
| ピース | 1 枚ずつ違う色＋黒いふち線（3px）。色は `PieceId` の順で、並べ方のヒントにはならない |
| 選んだピース | 青い太いふち（6px）＋影＋上に 8px 持ち上がる。いちばん手前に描く |
| ドラッグ中 | 指の 48px 上にピースの中心。元の場所のピースは隠す。枠の中の置かれる位置に、ピースの形を点線で出す（置けないときは出さない） |
| 答えを見たあと | 完成の形。色は同じまま |

- ○ は `AnswerFeedback` が下の色とかけ合わせて描くので、完成した形が透けて見える
- 置いたとき・戻すときの動きは付けない（すぐ移る）

### 6.3 操作の受け付け

| さわる所 | 受け付ける範囲 | 動き |
|---|---|---|
| 置き場のピース | 外枠の四角 ＋ まわり（間かくの半分まで、最大 `--hit-area-extra`）。三角の欠けた側も含む | タップ・ドラッグ |
| 枠の中のピース | 図形の形どおり（となりのピースと接するため） | タップ・ドラッグ |
| 枠の空いた所 | 枠全体。ピースが手前にある | タップだけ（`draggable: false`） |
| 置き場のすき間 | 置き場全体。ピースが手前にある | タップだけ |

- `usePointerDrag` に渡す `itemKey` は `piece-<id>`・`frame`・`tray`。タップの位置は `onTap` に渡らないため、枠の `pointerdown` で位置を覚えておき、`onTap` で使う
- ドラッグを離したとき、ピースの中心が枠の中なら `frame`、外なら `outside`
- `touch-action: none` はピースにだけ付ける。枠の空いた所とすき間からは画面をスクロールできる
- `disabled` になったら `drag.cancel()` でドラッグを止める

### 6.4 デザイントークン（`tokens.css` に追加）

```css
/* ---- 図形パズル ---- */
/* 枠とピース置き場の最小の高さ（中身の高さを持たないため）。1 画面に入らないときは盤の上限まで縮む */
--shape-board-min-height: min(360px, var(--board-max-height));
--color-shape-line: var(--color-text);
--color-shape-guide: var(--color-border);
/* ピースの色。どれも黒いふち線とのコントラスト 10:1 以上（色がわからなくても形で解ける） */
--color-shape-1: #f6c9b0;
--color-shape-2: #bfdcf2;
--color-shape-3: #cfe6b8;
--color-shape-4: #f3e2a0;
--color-shape-5: #dccbee;
--color-shape-6: #c9e4df;
```

- 縦向き（`(orientation: portrait)`）では `--shape-board-min-height: min(560px, var(--board-max-height))` にする
- 名前の行の高さ（`LABEL_SIZE = 42`）と、枠と置き場の間（`BOARD_GAP`：`side` 48・`stacked` 24・`low` 24）は `layout.ts` の計算で使うため、トークンではなく `constants.ts` に px で持つ。名前の位置も `BoardLayout` の `frame`・`tray` から決める

### 6.5 大きさの見込み

**2026-12-22 実装のときに見直し**：基準の端末は、Chrome のヘッダーで 960×517〜1280×689 に低くなる。盤の広さはそれぞれ 890×315・1210×475 で、並べ方を変えずに収まる（36 問の計算と、Chrome の端末表示で確認）。`--shape-board-min-height` は、この画面（`(orientation: landscape) and (min-width: 950px) and (max-height: 719px)`）だけ 240px にする。

| 画面 | 並べ方 | 枠の 1 辺：やさしい | ふつう | むずかしい | いちばん小さいピースの幅・高さ |
|---|---|---|---|---|---|
| **960×517**（基準。ヘッダーあり） | `low` | 249〜309px | 240〜288px | 240〜290px | **83px** |
| **1280×689**（基準。ヘッダーあり） | `side` | 375〜420px | 368〜408px | 340〜405px | 125px |

次の表は設計のときの見込み。

9 章の 36 問すべてについて、4.4 の計算を試して出した値（中央の領域の大きさは `dot-copy.md` 6.3 と同じ見込み）。

| 画面 | 中央の領域 | 枠の 1 辺：やさしい | ふつう | むずかしい | いちばん小さいピースの幅・高さ |
|---|---|---|---|---|---|
| 1024×768（基準） | 898×456 | 273〜339px | 264〜328px | 305〜330px | **91px** |
| 1280×800（基準） | 1130×458 | 348〜408px | 340〜392px | 325〜390px | 116px |
| 1024×768（ブラウザのバーで低い） | 898×382 | 273〜333px | 264〜316px | 260〜315px | 91px |
| 768×1024 | 642×690 | 276〜309px | 276〜284px | 250〜295px | 92px |
| 600×960 | 510×640 | 243〜261px | 228〜248px | 225〜250px | 81px |
| 960×600 | 850×300 | 249〜252px | 232〜248px | 220〜250px | 83px |
| 360×800 | 314×674 | 177〜231px | 192〜212px | 205〜210px | 61px |
| 360×640（バーあり） | 314×514 | 144〜198px | 156〜188px | 170〜195px | 51px |
| 800×360（バーあり） | 722×242 | 192〜234px | 184〜216px | 195〜215px | 66px |
| 640×360（バーあり） | 570×252 | 144〜186px | 160〜172px | 165〜185px | **49px** |

- 基準の端末とタブレットは 80px 以上・間かく 24px（960×600 のやさしい 4 問だけ間かく 8px）。スマートフォンも下限の 48px 以上
- 幅 1 マスのピースは、1 マスが大きいやさしいだけで使う。ふつう・むずかしいは、どのピースも幅・高さ 2 マス以上にした（要件 #13）
- 基準の端末の枠は約 265〜340px。質問のときに伝えた目安（320〜360px）より小さい問題がある（8 章）

### 6.6 トップ画面の絵（`ShapePuzzlePicture.vue`）

SVG（`viewBox="0 0 320 180"`）。左に正方形の枠。上半分に四角 1 枚、左下に三角 1 枚が入り、右下が空いている。空いた形と同じ三角 1 枚を、枠の右の外に描く。色とふち線はゲームと同じトークン。

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | 各レベル 12 問・ID の重なりなし・同じ分け方なし。`size` と枚数がレベルどおり。頂点が整数で枠の中・へこみなし。**どの 2 枚も重ならず、広さの合計が枠と同じ**。三角が 1 枚以上。3 枚以上ならすべて同じ形ではない。むずかしいには台形か平行四辺形がある。ふつう・むずかしいは幅・高さ 2 マス以上 |
| `toShapePuzzleLevel` | 3 つのレベル。null・知らない値は `'easy'` |
| `generateQuestions` | シード 1〜100 × 3 レベルで、出題数（3・10）どおり・同じ問題なし・`trayOrder` が全ピースを 1 回ずつ含む |
| `overlaps` | 重なる／辺で接する／角で接する／離れている。斜めの辺どうしがぴったり合う三角 2 枚は false |
| `canPlace` | 枠の四隅・はみ出し・ほかのピースとの重なり・自分の今の位置は無視 |
| `tapFrame` | タップした点を覆う位置に置く。覆える位置がなければ変わらず、選んだまま。選択なしなら変わらない |
| `dropPiece` | 少しずれた位置がそろう。重なる所は近くの入る位置へ、なければ元のまま。`SNAP_DISTANCE` の境界。枠の外で置き場に戻る |
| `selectPiece`・`returnSelected`・`returnAll` | 要件 3.3 の表のとおり。引数を変えない |
| `isComplete` | 答えの位置で true・1 枚足りないと false。同じ形のピースを入れかえても true |
| `layoutBoard` | 6.5 の全画面 × 36 問で、枠とピースが領域からはみ出さない・ピースどうしと枠が重ならない・いちばん小さいピースが 48px 以上（基準の端末は 80px 以上）。1 マスが `MAX_CELL` を超えない |
| `useElementSize` | 大きさの変化を返す・終わったら監視を外す（`ResizeObserver` を差し替える） |
| `ShapePuzzleBoard` | ピースのタップ・枠のタップの座標・ドラッグで離した位置（枠の中・外）・`disabled` で何も出ない（`getBoundingClientRect` と大きさを差し替える） |
| `ShapePuzzlePlay` | 全部置くと `answer(true)` が 1 回・○・「次へ」。約 2 秒で自動で進む。「こたえを 見る」→「もどる」は続けられる、「見る」は `answer(false)` が 1 回・△ なし・自動で進まない。1 枚も置いていないと「ぜんぶ もどす」が押せない。最後の問題で `finish` が 1 回 |

- 目で見る確認：6.5 の画面で、枠とピースが 1 画面に入り、横にはみ出さない。途中で向きを変えても置いたピースが残る。`elderly-ui-check` のチェックリスト

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 枠が画面のわりに小さく見える（基準の端末で約 265〜340px）。同じ縮尺のピースを全部並べる場所が要るため | 試用で小さいと感じたら、①枠に置いた分だけ置き場を詰め直して大きくする（ピースが動く）、②置き場だけ小さく描く（要件 #9 を変える）のどちらかを相談する |
| 問題ごとに枠の大きさが少し変わる | 続けて遊んで気になるようなら、同じ回の問題すべてに入るいちばん小さい 1 マスにそろえる（`layoutBoard` の結果の最小を使う） |
| ふつう・むずかしいで行き詰まる（置いたピースが正しくないと気づきにくい） | 何度でも置き直せる。「ぜんぶ もどす」「こたえを 見る」がある。多ければ区切りの線をふつうにも出すことを相談する |
| ドラッグで、思った所のとなりに入る | 離す前に、置かれる位置を点線で見せる。多ければ `SNAP_DISTANCE` を小さくする |
| 並べ方を全通り試す計算が重い | 6 枚で最大 720 通り。入らないとわかった所で打ち切るので、手元の Mac で 1 問 30 ミリ秒以下。問題と画面の大きさが変わったときだけ計算する（`computed`） |
| 枠の中の細い三角がつかみにくい（やさしい 11・12 番。スマートフォンで幅約 50〜75px） | 試用でつかみにくければ、この 2 問を差し替える |

### 採らなかった案

| 案 | 理由 |
|---|---|
| 1 マスの大きさを CSS だけで決める | ピースの詰め方で決まるため書けない（2.1）。いちばん入りにくい問題に合わせて固定すると、ほかの問題まで小さくなる |
| 用意した答えと同じ位置かで判定する | 別の置き方でも枠はうまるため（要件 5 章） |
| 重なりを画素で調べる | 頂点が整数なので、計算で誤差なく判定できる。DOM が要らずテストしやすい |

## 9. 問題データ（自作・36 問）

どれも、この設計のために作った分け方。次をスクリプトで確かめた：広さの合計が枠と同じ・重なりなし・へこみなし・三角が 1 枚以上・同じ分け方なし。

書き方：`x,y` をマス目の座標（左上が 0,0、右と下が増える向き）とし、1 枚の頂点を順に並べる。`data.ts` では `{ x, y }` の配列にする。

### やさしい（3×3）

| # | 枚数 | ピース |
|---|---|---|
| 1 | 2 | `0,0 3,0 0,3` ／ `3,0 3,3 0,3` |
| 2 | 2 | `0,0 3,0 3,3` ／ `0,0 3,3 0,3` |
| 3 | 3 | `0,0 1,0 1,3 0,3` ／ `1,0 3,0 1,3` ／ `3,0 3,3 1,3` |
| 4 | 3 | `0,0 1,0 1,3 0,3` ／ `1,0 3,0 3,3` ／ `1,0 3,3 1,3` |
| 5 | 3 | `2,0 3,0 3,3 2,3` ／ `0,0 2,0 0,3` ／ `2,0 2,3 0,3` |
| 6 | 3 | `2,0 3,0 3,3 2,3` ／ `0,0 2,0 2,3` ／ `0,0 2,3 0,3` |
| 7 | 3 | `0,0 3,0 3,1 0,1` ／ `0,1 3,1 0,3` ／ `3,1 3,3 0,3` |
| 8 | 3 | `0,0 3,0 3,1 0,1` ／ `0,1 3,1 3,3` ／ `0,1 3,3 0,3` |
| 9 | 3 | `0,2 3,2 3,3 0,3` ／ `0,0 3,0 0,2` ／ `3,0 3,2 0,2` |
| 10 | 3 | `0,2 3,2 3,3 0,3` ／ `0,0 3,0 3,2` ／ `0,0 3,2 0,2` |
| 11 | 3 | `0,0 2,0 2,3 0,3` ／ `2,0 3,0 2,3` ／ `3,0 3,3 2,3` |
| 12 | 3 | `0,1 3,1 3,3 0,3` ／ `0,0 3,0 3,1` ／ `0,0 3,1 0,1` |

### ふつう（4×4）

| # | 枚数 | ピース |
|---|---|---|
| 1 | 4 | `0,0 4,0 0,4` ／ `2,2 4,2 4,4 2,4` ／ `4,0 4,2 2,2` ／ `2,2 2,4 0,4` |
| 2 | 4 | `0,0 4,0 4,4` ／ `0,2 2,2 2,4 0,4` ／ `0,0 2,2 0,2` ／ `2,2 4,4 2,4` |
| 3 | 4 | `4,0 4,4 0,4` ／ `0,0 4,0 2,2` ／ `0,0 2,2 0,2` ／ `0,2 2,2 0,4` |
| 4 | 4 | `0,0 4,4 0,4` ／ `4,0 4,4 2,2` ／ `0,0 2,0 2,2` ／ `2,0 4,0 2,2` |
| 5 | 4 | `0,0 4,0 4,2 0,2` ／ `0,2 2,2 2,4 0,4` ／ `2,2 4,2 4,4` ／ `2,2 4,4 2,4` |
| 6 | 4 | `0,0 2,0 0,4` ／ `2,0 2,4 0,4` ／ `2,0 4,0 4,2 2,2` ／ `2,2 4,2 4,4 2,4` |
| 7 | 4 | `0,0 4,0 4,2` ／ `0,0 4,2 0,2` ／ `0,2 2,2 2,4 0,4` ／ `2,2 4,2 4,4 2,4` |
| 8 | 4 | `0,0 4,0 0,4` ／ `4,0 4,4 2,2` ／ `2,2 2,4 0,4` ／ `2,2 4,4 2,4` |
| 9 | 4 | `2,0 4,0 4,4 2,4` ／ `0,0 2,0 0,2` ／ `2,0 2,2 0,2` ／ `0,2 2,2 2,4 0,4` |
| 10 | 4 | `0,2 4,2 4,4 0,4` ／ `0,0 2,0 0,2` ／ `2,0 2,2 0,2` ／ `2,0 4,0 4,2 2,2` |
| 11 | 4 | `0,0 4,0 4,4` ／ `0,0 2,2 0,4` ／ `2,2 2,4 0,4` ／ `2,2 4,4 2,4` |
| 12 | 4 | `0,0 4,4 0,4` ／ `2,0 4,0 4,2 2,2` ／ `0,0 2,0 2,2` ／ `2,2 4,2 4,4` |

### むずかしい（5×5）

| # | 枚数 | ピース |
|---|---|---|
| 1 | 5 | `0,0 3,0 1,2 0,2` ／ `3,0 5,0 5,2 1,2` ／ `0,2 2,2 2,5 0,5` ／ `2,2 5,2 2,5` ／ `5,2 5,5 2,5` |
| 2 | 5 | `0,0 2,2 0,2` ／ `0,0 3,0 5,2 2,2` ／ `3,0 5,0 5,2` ／ `0,2 2,2 2,5 0,5` ／ `2,2 5,2 5,5 2,5` |
| 3 | 6 | `0,0 2,0 2,2` ／ `0,0 2,2 2,5 0,3` ／ `0,3 2,5 0,5` ／ `2,0 5,0 5,2 2,2` ／ `2,2 5,2 5,5` ／ `2,2 5,5 2,5` |
| 4 | 6 | `0,3 2,3 0,5` ／ `2,3 5,3 3,5 0,5` ／ `5,3 5,5 3,5` ／ `0,0 3,0 3,3 0,3` ／ `3,0 5,0 3,3` ／ `5,0 5,3 3,3` |
| 5 | 5 | `0,0 5,0 3,2 2,2` ／ `0,0 2,2 0,2` ／ `5,0 5,2 3,2` ／ `0,2 3,2 3,5 0,5` ／ `3,2 5,2 5,5 3,5` |
| 6 | 5 | `0,0 2,0 2,3 0,5` ／ `2,0 5,0 2,3` ／ `5,0 5,3 2,3` ／ `2,3 5,3 5,5 2,5` ／ `2,3 2,5 0,5` |
| 7 | 5 | `0,0 5,0 3,2 0,2` ／ `0,2 3,2 0,5` ／ `5,0 5,2 3,2` ／ `3,2 5,2 5,5 3,5` ／ `3,2 3,5 0,5` |
| 8 | 6 | `0,0 2,0 2,2 0,2` ／ `3,3 5,3 5,5 3,5` ／ `2,0 5,0 5,3` ／ `0,2 3,5 0,5` ／ `2,0 5,3 3,3 2,2` ／ `0,2 2,2 3,3 3,5` |
| 9 | 5 | `0,0 4,0 1,3 0,3` ／ `4,0 5,0 5,3 1,3` ／ `0,3 3,3 3,5` ／ `0,3 3,5 0,5` ／ `3,3 5,3 5,5 3,5` |
| 10 | 5 | `3,0 5,0 5,2 3,4` ／ `5,2 5,5 3,5 3,4` ／ `0,0 3,0 0,3` ／ `3,0 3,3 0,3` ／ `0,3 3,3 3,5 0,5` |
| 11 | 6 | `3,0 5,0 3,2` ／ `5,0 5,3 3,5 3,2` ／ `5,3 5,5 3,5` ／ `0,0 3,0 3,2` ／ `0,0 3,2 0,2` ／ `0,2 3,2 3,5 0,5` |
| 12 | 5 | `0,0 2,2 2,3 0,5` ／ `0,0 2,0 2,2` ／ `2,3 2,5 0,5` ／ `2,0 5,0 5,1 2,4` ／ `5,1 5,5 2,5 2,4` |

## 10. 実装の順番

1. `types.ts`・`constants.ts`
2. `data.test.ts` → `data.ts`
3. `logic.test.ts` → `logic.ts`、`layout.test.ts` → `layout.ts`
4. `useElementSize.ts`（＋テスト）・`useMediaQuery.ts` の定数・`tokens.css`
5. `PuzzlePiece.vue` → `ShapePuzzleBoard.vue`（＋テスト）→ `ShapePuzzlePlay.vue`（＋テスト）
6. `ShapePuzzlePicture.vue`・`index.ts`・`src/games/index.ts` への登録
7. 6.5 の画面で目で見る確認、`elderly-ui-check`、1.2 の文書
