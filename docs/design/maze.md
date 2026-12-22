# 設計書：めいろ（フルーツをおみせまでとどけよう）（`maze`）

- 作成日：2026-12-20
- 要件書：`docs/requirements/maze.md`（確定）
- 状態：確認中

## 0. 要件書の確認事項への回答と、設計での扱い

| # | 回答 | 設計での扱い |
|---|---|---|
| 1 | めいろを 3 つ目のゲームとして追加する | `/implement` の最初に `CLAUDE.md`・`00-overview.md`（3.2・6 章）を書き換える（1 章） |
| 2 | なるべく大きく（＝1マスを大きく描く。2026-12-20 の追加質問で確認） | マスの数は案のまま（初級 4×3・中級 6×4）。めいろを中央の領域いっぱいに拡大する（7 章） |
| 3 | 出題数を減らす | 3問／5問／10問（`questionCounts`） |
| 4 | めいろだけ「5問中 5問 ゴール」にする | `GameDefinition` に `scoreLabel` を追加し、結果画面・今日の成果で使う（5.3） |
| 5 | 通ってきた道筋を表示する | スタートから今の位置までの道筋を点線で表示（`trailPoints`） |
| 6 | スタート・ゴールの段は毎回変える | スタートは左端・ゴールは右端で、段はランダム（`generateMaze`） |
| 7 | 「はじめから」を置く | 確認ダイアログなし。スタートにいるときは押せない（灰色） |
| 8 | 何も起きない | 壁の向こう・離れたマスのタップは無視する |
| 9 | 任せる | くだものは端末の絵文字、おみせは自作の SVG |
| 10 | **タップではなく「掴んでスワイプ」で動かす**（マス形式の動きにしない） | くだものを掴んで指でなぞると、**通路に沿ってなめらかに** 指についてくる（6 章）。マスごとに飛ぶ動きにはしない |
| 10 追加 | タップの代替は残す（2026-12-20 の追加質問。`elderly-ui.md` の「ドラッグには必ずタップの代替を用意する」に合わせる） | くだものの隣の通路をタップすると 1 マス進む。目印は出さない（#11 の案のとおり） |

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/maze/index.ts` | 新規 | ゲームの定義（`GameDefinition`。`questionCounts: [3, 5, 10]`、`scoreLabel: 'ゴール'`） |
| `src/games/maze/types.ts` | 新規 | めいろ・マス・位置・くだもの・問題の型 |
| `src/games/maze/constants.ts` | 新規 | めいろの大きさ・盤面の余白・線の太さなどの定数 |
| `src/games/maze/data.ts` | 新規 | くだものの一覧（10 種類） |
| `src/games/maze/data.test.ts` | 新規 | くだものの一覧の検証 |
| `src/games/maze/logic.ts` | 新規 | めいろ生成・道筋・くだものの移動・ゴール判定の純粋関数 |
| `src/games/maze/logic.test.ts` | 新規 | `logic.ts` のテスト |
| `src/games/maze/MazePlay.vue` | 新規 | 問題画面（問題の進行・ゴール判定） |
| `src/games/maze/MazePlay.test.ts` | 新規 | 問題画面の進行と answer・finish の通知回数のテスト |
| `src/games/maze/components/MazeBoard.vue` | 新規 | めいろの盤面（壁・道筋・くだもの・おみせの表示、なぞる／タップの操作） |
| `src/games/maze/components/MazeShopIcon.vue` | 新規 | おみせの絵（自作の SVG。`<g>` を返す） |
| `src/games/index.ts` | 変更 | `mazeGame` を `GAMES` に登録。`DEFAULT_SCORE_LABEL` を追加 |
| `src/types/game.ts` | 変更 | `GameDefinition` に `scoreLabel?` を追加 |
| `src/games/playSettings.ts`・`.test.ts` | 変更 | `getScoreLabel(gameId)` を追加 |
| `src/views/ResultView.vue`・`TodayView.vue` | 変更 | 「正解」を `getScoreLabel` の文言に置き換える |
| `src/components/AnswerFeedback.vue` | 変更 | 正解時の見出しを差し替える `title` を追加（「とどきました！」） |
| `src/composables/usePointerDrag.ts`・`.test.ts` | 変更 | 指からずらす量を指定できる `lift` を追加（めいろは 0） |
| `src/assets/styles/tokens.css` | 変更 | めいろの色・移動の時間のトークンを追加（7.1） |
| `docs/licenses.md` | 変更 | おみせの絵（自作）と、絵文字（端末のフォント・同梱しない）を記録 |
| `CLAUDE.md`・`docs/requirements/00-overview.md` | 変更 | 対象ゲームにめいろを追加（確認事項 #1） |
| `docs/requirements/maze.md` | 変更 | 確認事項の回答を本文に反映し「確定」にする（3.2 の操作は 6 章のとおり書き換え） |

### 共通部分を変える理由

- **`scoreLabel`**：結果の文言をゲームごとに変える仕組みがない。めいろだけ「ゴール」にするため、定義に任意の項目を足す。省略したゲームは今までどおり「正解」
- **`AnswerFeedback` の `title`**：正解時の見出しが「正解です！」で固定。めいろでは「とどきました！」を出す。記号「○」と色はそのまま使い、見た目をそろえる
- **`usePointerDrag` の `lift`**：今はドラッグ中の位置を指より 48px 上にずらす（文字カードが指で隠れないように）。めいろでは指の真下の通路にくだものを合わせたいので、ずらさない指定を足す。既定値は今の 48px のまま

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── MazePlay.vue
    └── QuestionFrame（共通・既存）… 指示文「りんごを おみせまで とどけてください」
        ├── [default スロット]
        │   └── MazeBoard.vue
        │       ├── <svg>
        │       │   ├── マスの当たり判定（透明な四角 × マスの数）… タップを受ける
        │       │   ├── 道筋（点線）
        │       │   ├── 壁（太い線）
        │       │   ├── MazeShopIcon.vue（ゴールの右側）
        │       │   └── くだもの（絵文字＋当たり判定の円）… なぞる操作を受ける
        │       └── 文字（HTML で重ねる）：「スタート」「おみせ」
        └── [answer スロット]
            ├── BigButton「はじめから」（secondary）… ゴール前
            ├── AnswerFeedback（title="とどきました！"）… ゴール後
            └── BigButton「次へ」／「結果を見る」（primary）… ゴール後
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `MazePlay` | `GamePlayProps` | `GamePlayEmits` |
| `MazeBoard` | `maze: Maze`, `fruit: Fruit`, `position: MazePosition`, `disabled: boolean`, `reached: boolean` | `dragTo: [target: MazePosition]`, `release: []`, `tapCell: [cell: Cell]` |
| `MazeShopIcon` | `x: number`, `y: number`, `size: number`（めいろの座標＝マス単位） | なし |

- `MazeBoard` は **表示して操作を伝えるだけ** で、くだものの位置を決めない。位置の計算は `MazePlay` が `logic.ts` の関数で行う（word-sort と同じ分け方）
- `dragTo` の `target` は、指の位置をめいろの座標（マス単位）に直したもの
- `reached` が true のとき、くだものをおみせの位置に表示する

## 3. 型定義

```ts
// src/games/maze/types.ts

export type MazeLevelId = 'beginner' | 'intermediate'

/** マス（左上が col 0・row 0） */
export interface Cell {
  readonly col: number
  readonly row: number
}

export type Direction = 'up' | 'down' | 'left' | 'right'

/** 1 マスの、壁がなく進める方向 */
export type OpenSides = Readonly<Record<Direction, boolean>>

export interface Maze {
  readonly cols: number
  readonly rows: number
  /** マスごとの進める方向。添字は row * cols + col */
  readonly openings: readonly OpenSides[]
  /** スタート（左端の列） */
  readonly start: Cell
  /** ゴール（右端の列） */
  readonly goal: Cell
}

/**
 * めいろの中の位置（マス単位。マス (col, row) の中心が (col, row)）。
 * くだものは常に「マスの中心」か「通じている隣どうしのマスの中心を結ぶ線の上」にいる。
 */
export interface MazePosition {
  readonly x: number
  readonly y: number
}

export interface Fruit {
  readonly id: string
  /** 指示文に使う名前（例：りんご） */
  readonly name: string
  /** 表示する絵文字 */
  readonly emoji: string
}

export interface MazeQuestion {
  readonly maze: Maze
  readonly fruit: Fruit
}

/** 壁 1 本（めいろの座標。マスの境目は 0.5 刻み） */
export interface WallSegment {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 定数（`constants.ts`）

| 定数 | 値（案） | 意味 |
|---|---|---|
| `MAZE_SIZES` | `beginner: { cols: 4, rows: 3, minPathCells: 6 }`、`intermediate: { cols: 6, rows: 4, minPathCells: 10 }` | めいろの大きさと、ゴールまでの道のり（スタート・ゴールを含むマスの数）の下限 |
| `MAX_GENERATION_ATTEMPTS` | 50 | 条件を満たすめいろを作り直す上限 |
| `GOAL_REACH` | 0.35 | ゴールのマスの中心からこの距離（マス単位）以内に来たらゴール |
| `BOARD_MARGIN_LEFT` | 1.3 | めいろの左の余白（マス単位）。「スタート」の文字を置く |
| `BOARD_MARGIN_RIGHT` | 1.5 | めいろの右の余白（マス単位）。おみせの絵と「おみせ」の文字を置く |
| `WALL_WIDTH` | 0.08 | 壁の線の太さ（マス単位。1マス 100px で 8px） |
| `TRAIL_WIDTH` | 0.14 | 道筋の線の太さ（マス単位） |
| `FRUIT_SIZE` | 0.7 | くだものの絵の大きさ（マス単位。1マス 100px で 70px） |
| `QUESTION_COUNTS` | `[3, 5, 10]` | 出題数の選択肢 |

### 4.2 関数（`logic.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toMazeLevel` | `level: string \| null` | `MazeLevelId` | `'intermediate'` 以外は `'beginner'`（word-sort と同じ扱い） |
| `generateMaze` | `cols, rows, minPathCells, random?` | `Maze` | ランダムな深さ優先の穴掘りで、輪のない（道が 1 通りの）めいろを作る。すべてのマスがつながる。スタートは左端・ゴールは右端で、段はランダム。道のりが `minPathCells` 未満なら作り直す（上限 `MAX_GENERATION_ATTEMPTS`。上限に達したら、それまでで道のりが最も長いもの） |
| `canMove` | `maze, cell, direction` | `boolean` | そのマスからその方向に壁がなく、めいろの外でない |
| `findPath` | `maze, from: Cell, to: Cell` | `Cell[]` | `from` から `to` までの道（両端を含む）。輪がないので 1 通りに決まる |
| `mazeKey` | `maze` | `string` | めいろの形を表す文字列（同じめいろかどうかの比較用） |
| `fruitSequence` | `count, random?` | `Fruit[]` | 一覧をシャッフルして順に使い、全部使ったら次の周へ。周の切れ目で同じくだものが続かない |
| `generateQuestions` | `level, count, random?` | `MazeQuestion[]` | `count` 問。続く 2 問が同じめいろにならない（同じなら作り直す）。`count` が 1 未満・小数なら `RangeError` |
| `cellCenter` | `cell` | `MazePosition` | マスの中心 |
| `moveAlongPath` | `maze, from: MazePosition, target: MazePosition` | `MazePosition` | **なぞる操作の中心。** `from` から通路の線の上だけを動いて、`target`（指の位置）に最も近づける位置を返す（4.3） |
| `stepToCell` | `maze, from: MazePosition, cell: Cell` | `MazePosition \| null` | タップの代替操作。くだものがマスの中心にいて、`cell` が上下左右の隣で壁がなければ `cell` の中心。それ以外は `null`（何もしない） |
| `snapToCell` | `maze, position` | `MazePosition` | 指を離したとき、今いる線の両端のうち近いほうのマスの中心に合わせる |
| `isAtGoal` | `maze, position` | `boolean` | ゴールのマスの中心から `GOAL_REACH` 以内 |
| `trailPoints` | `maze, position` | `MazePosition[]` | スタートの中心から今の位置までの道筋の折れ線。来た道を戻れば短くなる（4.4） |
| `wallSegments` | `maze` | `WallSegment[]` | 描く壁の一覧。外枠を含み、スタートの左・ゴールの右だけ外枠を開ける |
| `toMazePoint` | `point: Point, boardRect: Rect, maze` | `MazePosition` | 画面の位置（px）をめいろの座標に直す。盤面の余白（`BOARD_MARGIN_*`）を考える。`Point`・`Rect` は `src/utils/pointer.ts` の型 |

- `logic.ts` は Vue・DOM に依存しない（`toMazePoint` は数値の枠を受け取るだけ）
- どの関数も引数を書き換えない

### 4.3 `moveAlongPath` のしくみ（壁を通り抜けない・マスを飛ばさない）

くだものは「マスの中心を結んだ通路の線」の上だけを動く。

1. 今の位置が乗っている線を候補にする。マスの中心にいるときは、そのマスから壁のない方向の線すべてを候補にする
2. それぞれの候補の線（両端で区切る）に `target` を垂直に下ろした点を求め、`target` に最も近い点を選ぶ
3. 選んだ点が線の端（隣のマスの中心）に着いたら、そのマスから 1 に戻って続ける
4. `target` にそれ以上近づけなくなったら止める（繰り返しの上限は `cols × rows × 2` 回）

- 線の上しか動かないので、**指を速く動かしても壁を通り抜けない**。途中のマスを必ず通るので、道筋も途切れない
- 指が壁の向こうへ行くと、くだものは指に最も近い通路の上（壁の手前）で止まる。指が通路に戻ると、またついてくる（要件 3.2）
- 指が来た道へ戻れば、くだものも戻る

### 4.4 `trailPoints` のしくみ

- くだものがいる線の両端のマスのうち、スタート側のマス（`findPath(start, そのマス)` が短いほう）までの道を求め、各マスの中心をつなぎ、最後に今の位置を足す
- ゴール後は、ゴールのマスの中心のあとに、おみせの位置（右の出口の外）を足す

## 5. 画面の進行と状態管理

### 5.1 `MazePlay` の状態

| 状態 | 型 | 内容 |
|---|---|---|
| `questions` | `MazeQuestion[]` | 最初に `generateQuestions(toMazeLevel(level), questionCount)` で作る |
| `index` | `number` | 何問目か（0 から） |
| `position` | `MazePosition` | くだものの位置。問題の初めと「はじめから」でスタートの中心に戻す |
| `phase` | `'playing' \| 'reached'` | `playing`：動かしている／`reached`：ゴールした |

### 5.2 状態の移り変わり

| きっかけ | 処理 |
|---|---|
| `dragTo(target)` | `position = moveAlongPath(maze, position, target)`。`isAtGoal` なら ゴール処理 |
| `release` | `snapToCell(maze, position)` の位置へ動かす。それがゴールのマスなら ゴール処理（ゴールの少し手前で指を離した場合） |
| `tapCell(cell)` | `stepToCell` が位置を返せば `position` を更新し、`isAtGoal` なら ゴール処理。`null` なら何もしない |
| ゴール処理 | `phase = 'reached'`、`emit('answer', true)`（`phase` が `playing` のときだけ。1 問につき 1 回） |
| 「はじめから」 | `position = cellCenter(start)` |
| 「次へ」 | `index++`、`position` を次のスタートへ、`phase = 'playing'`。盤面は `:key="index"` で作り直す |
| 「結果を見る」 | `emit('finish')` |

- ゴールしたあとは、なぞる途中でも以降の `dragTo` を無視する（`disabled`）
- 「やめる」は `QuestionFrame` に付いている共通の仕組みを使う。ゴール前にやめた問題は `answer` を出していないので数えない（要件 5 章）
- ボタンの押下表示中（`useTapGuard` の `locked`）は盤面を操作できない（word-sort と同じ）

### 5.3 共通基盤・Pinia との関わり

- ゲーム側はストアを直接触らない。`answer`・`finish` を出すだけで、記録は `GamePlayView` が行う
- 結果の文言：`src/games/playSettings.ts` に `getScoreLabel(gameId: string): string` を追加する（ゲームを ID で探し、`scoreLabel ?? DEFAULT_SCORE_LABEL`。見つからなければ `'正解'`）
  - `ResultView`：「5問中 **5問** ゴール」
  - `TodayView` の各行：「5問中 5問 ゴール」
  - `TodayView` の合計の行は今のまま「合計 〇問中 〇問 正解」（8 章のリスク参照）
- `PlayRecord`（`sessionStorage` の形）は変えない。ゲームID から文言を引く

### 5.4 次の操作の伝え方

| 状態 | 下のボタン |
|---|---|
| ゴール前・くだものがスタートにいる | 「はじめから」（押せない・灰色） |
| ゴール前・くだものを動かした | 「はじめから」（白地に青） |
| ゴールした | 「○ とどきました！」＋「次へ」（最後は「結果を見る」）（青） |

- くだものは「掴めそう」に見えるよう、白い丸い台の上に絵文字を載せ、下に影を付ける

## 6. 操作の仕組み（`MazeBoard`）

`usePointerDrag`（共通・既存）を `lift: 0` で使う。

| 要素 | `handlers` の指定 | 操作 |
|---|---|---|
| くだもの（絵と、半径 0.5 マスの透明な円） | `draggable: true` | なぞる → `dragging.point` が変わるたびに `toMazePoint` で座標を直し `dragTo` を出す |
| マスの当たり判定（透明な四角 × マスの数） | `draggable: false`、`itemKey` はマスの番号 | タップ → `tapCell` を出す |

- なぞり終わり（`dragging` が値から `null` に変わったとき）に `release` を出す。`pointerup` でも `pointercancel` でも同じに扱い、くだものを途中の線の上に残さない
- くだものの上のタップ（わずかな移動）は何もしない（`onTap` でくだものなら無視）
- 盤面の座標は、なぞり始めに `getBoundingClientRect` で取った枠を使う（なぞる間に枠は変わらない）
- 盤面全体に `touch-action: none`・`user-select: none`・`-webkit-touch-callout: none`。`contextmenu` を止める
- 動き：なぞる間は指にそのまま追従（`transition` なし）。タップで 1 マス進むとき・おみせに入るときだけ短く動かす（`--duration-move`。`prefers-reduced-motion` では 0）
- 位置の更新は SVG の `transform` だけで行う（古い端末でのもたつき対策）

## 7. 画面レイアウト（上から下への配置）

```
┌─────────────────────────────────────────────────┐
│ [2問目／5問]  りんごを おみせまで とどけてください   [やめる] │ ← QuestionFrame（既存）
├─────────────────────────────────────────────────┤
│           ┏━━━━━━━━━━━━━━━━━━━━━┓                  │
│ スタート  🍎 ┄┄┄┄┄┓  ┃           ┃                  │
│           ┃  ━━━━┃━━┛     ┃     ┃                  │
│           ┃      ┃        ┃          🏠              │
│           ┗━━━━━━┻━━━━━━━━┻━━━━━┛   おみせ           │
├─────────────────────────────────────────────────┤
│                  [ はじめから ]                    │ ← answer スロット
└─────────────────────────────────────────────────┘
```

- 盤面＝［左の余白 1.3 マス：「スタート」］［めいろ］［右の余白 1.5 マス：おみせ・「おみせ」］
- SVG の `viewBox` はマス単位（1マス＝1）。盤面全体を `aspect-ratio` で比率を保ったまま、中央の領域いっぱいに拡大する
  - 中央の領域に `container-type: size` を付け、盤面の幅を `min(100cqw, 100cqh × 比率)` にする（縦・横のどちらか短いほうに合わせる）
  - ゴール後に「とどきました！」が出て下の段が少し高くなっても、盤面が少し縮むだけで、はみ出さない
- 「スタート」「おみせ」の文字は SVG の上に HTML で重ねる（文字サイズをトークン `--font-size-body` で指定し 28px 以上を守るため）。位置は入口・出口の段に合わせて割合（%）で指定する

### 7.1 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--color-maze-wall` | `var(--color-text)`（#1a1a1a） | 壁。白地とのコントラスト 17:1 |
| `--color-maze-trail` | `var(--color-primary)`（#1f5fa8） | 道筋。壁と色・太さ・点線で区別。白地とのコントラスト 6.4:1 |
| `--color-maze-fruit-bg` | `var(--color-surface)` | くだものの台 |
| `--duration-move` | `200ms`（`prefers-reduced-motion` で 0ms） | タップで進むとき・おみせに入るときの移動 |

線の太さ・くだものの大きさはマス単位の比率なので `constants.ts` に置く（画面の大きさに合わせて一緒に拡大されるため）。

### 7.2 収まることの根拠

word-sort の設計（7.2）で計測した中央の領域の内側（1024×768：横 約 898px × 縦 455px、1280×800：横 約 1130px × 縦 458px）をもとに計算した。

| | 盤面の比率（横 / 縦） | 1024×768 の 1マス | 1280×800 の 1マス |
|---|---|---|---|
| 初級（4×3） | (4 + 1.3 + 1.5) / 3 ＝ 2.27 | 約 132px（横幅で決まる） | 約 152px（高さで決まる） |
| 中級（6×4） | (6 + 1.3 + 1.5) / 4 ＝ 2.2 | 約 102px（横幅で決まる） | 約 114px（高さで決まる） |

- どちらも 1マス 80px 以上（ルール）・100px 前後（要件 7 章）を満たす。くだものは 71〜106px（64px 以上）、壁は 8〜12px（6px 以上）
- 左の余白は中級の 1024×768 で 133px。「スタート」（28px × 4 文字 ＝ 112px）が入る
- 実装時にヘッドレス Chrome で、両方の画面サイズ・ゴール前後の両方で、はみ出しがないことを計測する

### 7.3 見た目の区別（色だけに頼らない）

| もの | 見た目 |
|---|---|
| 壁 | 黒い太い実線・角は丸める |
| 道筋 | 青い点線（壁より太い・丸い端） |
| くだもの | 白い丸い台＋影＋絵文字（ほかのものより手前） |
| スタート | 入口が開いている＋「スタート」の文字 |
| ゴール | 出口が開いている＋おみせの絵＋「おみせ」の文字 |
| ゴールした | くだものがおみせの前に移る＋「○ とどきました！」（記号と文字） |

## 8. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.ts` | 10 種類・ID／名前／絵文字が空でなく重複しない |
| `toMazeLevel` | 正しい ID・不正な値・null |
| `generateMaze` | **200 個のシード × 2 レベル** で：大きさどおり／すべてのマスにつながる／輪がない（通路の数 ＝ マスの数 − 1）／隣どうしの壁の情報が食い違わない（A の右が開いていれば B の左も開いている）／外周に開いた所がない／スタートは左端・ゴールは右端／道のりが `minPathCells` 以上／同じシードで同じめいろ |
| `findPath` | 両端を含む／隣どうしが通じている／同じマスなら 1 マスだけ |
| `fruitSequence` | 10 以下は重複なし／15 問で周の切れ目に同じくだものが続かない／シードで再現 |
| `generateQuestions` | 指定数／続く 2 問が同じめいろでない／レベルの大きさどおり／0・負・小数で `RangeError` |
| `moveAlongPath` | 通路に沿って進む／壁の向こうの指では壁の手前で止まる／**遠くの指（速い動き）でも壁を通り抜けない**（多数のシードの迷路で、ランダムな指の位置を与えても、結果が常に通路の線の上にある）／角を曲がる／来た道を戻る／めいろの外の指ではめいろの端で止まる |
| `stepToCell` | 隣で壁なし → 進む／壁あり・斜め・離れたマス・自分のマス → null／線の途中にいるとき → null |
| `snapToCell`・`isAtGoal` | 線の真ん中前後で近いほうへ／ゴールの距離ちょうど・少し外 |
| `trailPoints` | スタートでは 1 点／進むと長くなる／戻ると短くなる／線の途中の位置で終わる |
| `wallSegments` | スタートの左・ゴールの右に外枠がない／開いている所に壁がない |
| `toMazePoint` | 盤面の四隅・余白を考えた変換 |
| `getScoreLabel` | `scoreLabel` あり → その文言／なし・不明なゲーム → 「正解」 |
| `usePointerDrag` | `lift: 0` で指の位置そのまま／省略時は今までどおり 48px 上 |
| `MazePlay` | ゴールで answer(true) が 1 回だけ（ゴール後になぞり続けても増えない）／finish が 1 回／「はじめから」でスタートに戻る・スタートでは押せない／次の問題で位置と状態がリセット／ゴール前に何もしなければ answer を出さない |
| 画面 | なぞる操作・タップの通し確認は、ヘッドレス Chrome のタッチ操作と実機（Android の Chrome）で行う |

## 9. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| なぞる途中、角で指を斜めに動かすと、くだものが角で止まったように感じる | 4.3 のしくみで、角の手前まで来ていれば曲がった先の線にも乗り移る。試用で引っかかりが気になれば、角のマスの中心から少し手前でも曲がれる「遊び」を足す |
| くだものが指で隠れて見えにくい | 1マス 100px 以上・くだもの 70px 以上にし、道筋の線で進んだ所がわかるようにする。それでも見えにくければ、なぞる間だけくだものを少し大きくする（指からずらすと通路とずれるので行わない） |
| 手の震えで、なぞるつもりがタップになる／その逆 | 共通の `DRAG_THRESHOLD_PX`（16px）を使う。くだものの上のタップは何もしないので、誤って進むことはない |
| 隣の通路をタップしたつもりが、壁の向こうのマスに当たる | 何も起きないだけで否定的な表示は出さない。マスは 100px 以上あるので狙いやすい |
| 絵文字の見た目が端末で違う・古い端末で出ない | 使う 10 種類は古くからある絵文字のみ。実機で確認し、問題があれば自作の SVG に差し替える（`Fruit.emoji` を絵の部品名に変えるだけで済むよう、表示は `MazeBoard` の 1 か所にまとめる） |
| 中級の行き止まりが多く、難しすぎる | 試用の結果を見て、`minPathCells` やめいろの作り方（行き止まりを減らす）を調整する |
| `container-type`・`cqw`/`cqh` が古い Chrome で使えない | Android の Chrome 105 以降で使える。使えない端末があれば `ResizeObserver` で盤面の大きさを計算する方法に替える |
| 今日の成果の合計が「合計 〇問中 〇問 正解」のままで、めいろの「ゴール」と言葉がそろわない | 今回は合計の行を変えない（めいろのゴールも正解として数える）。気になる場合は「合計 〇問 とりくみました」などに変える（`/implement` 前に確認したい） |
| jsdom では Pointer Events を十分に試せない | 動きの計算は純粋関数に分けて単体テストする。通しの操作はヘッドレス Chrome と実機で確認する |
| Android の Chrome で、なぞる途中に画面がスクロール・再読み込みされる | 盤面に `touch-action: none`。引っぱって再読み込みは全体で止めてある（word-sort で対応済み） |

## 10. 実装中の変更（2026-12-20）

| 変更 | 理由 |
|---|---|
| `QuestionFrame` に `spaced` を追加（分かち書きの指示文は空白の所だけで改行する。`word-break: keep-all`） | ヘッドレス Chrome で、指示文が「…おみせまで と／どけてください」と言葉の途中で改行されていた（`auto-phrase` では防げなかった）。ほかのゲームは指定しないので今までどおり |
| `logic.ts` に `boardBox`・`shopFruitPosition` を追加。`constants.ts` に `BOARD_MARGIN_Y`・`SHOP_OFFSET_X/Y`・`SHOP_LABEL_OFFSET_Y` を追加。`types.ts` に `MazeSize` を追加 | 盤面の枠を SVG の表示と指の位置の変換（`toMazePoint`）で共有するため。壁の線が盤面の上下の端で切れないように、上下に少し余白をとった。「おみせ」の文字を絵の下に収めるため、おみせの絵は 1 マスより小さく（0.65）した |
| くだものの当たり判定・タップの判定の誤差（`EPSILON`）を 1e-6 に | なぞる途中の位置が、マスの中心から 1e-7 程度ずれることがあった（指を離すと合わせるので動きには影響しない） |
| `tokens.css` にくだものの台・おみせの絵の色、絵文字のフォントのトークンを追加（`--color-maze-fruit-*`・`--color-maze-shop-*`・`--font-family-emoji`） | UI レビュー：ボタンの状態用のトークンを流用していた／フォントを直接書いていた |
| **くだものを「押せるもの」の見た目に**（青い枠＋下の影。サイトのボタンと同じ） | UI レビュー：灰色の枠では、くだものを掴めることが伝わりにくい |
| **指を置いた瞬間に「掴んだ」見た目を返す**（台の色・枠の太さが変わる）。共通の `usePointerDrag` に `pressing` を追加 | UI レビュー：16px 動かすまで何も変わらず、手の震える方ほど反応が返らない |
| **当たり判定を塗りの範囲だけに**（`pointer-events: fill`） | ブラウザでの確認で発見：`all` だと線の太さ（既定 1＝1 マス）も当たり判定になり、くだものの判定が隣のマスまで広がって、隣のマスのタップがくだものに取られていた |
| **角の内側を通っても曲がれる**（`moveAlongPath` の `CORNER_TOLERANCE` = 0.35） | コードレビュー：線の途中では今の線しか候補にしないので、角を切ると止まったままになっていた |
| **くだものの端を掴んでも、掴んだ位置のずれを保って動かす**（共通の `usePointerDrag` の `DragState` に指を置いた位置 `origin` を追加し、`MazeBoard` でずれを足す） | コードレビュー：指の位置をそのまま目標にすると、端を掴んだとき最大 0.5 マスずれ、いつも角の内側を通ることになる |
| **ゴールの少し手前で指を離してもゴールにする**（`release` でも `isAtGoal` を確かめる）。速くなぞってもゴールのマスを通り過ぎない | コードレビュー：ゴールのマスにいるのに「とどきました！」が出ないことがあった |
| ゴールしたら、なぞる途中でもおみせの前へ短く動かす | コードレビュー：設計 6 章と違い、一瞬で移っていた |
| ゴール後のくだものを、出口の上・おみせの入口の高さに置き（`SHOP_FRUIT_OFFSET_X` = 0.5）、「おみせ」の文字を少し右へ（`SHOP_LABEL_OFFSET_X`） | UI レビュー：ゴールが一番下の段のとき、くだものが「お」の字とおみせの絵に重なっていた（スクリーンショットで確認） |
| `FRUIT_SIZE` を 0.7 → 0.75 | UI レビュー：アドレスバーの分だけ表示領域が狭い実機（1024×688 で計測）では、中級のくだものが 63.8px と 64px を下回った（直したあと 68px） |
| 当たり判定の半径・影のずれ・絵文字の大きさ・点線の間隔などを `constants.ts` の定数に。線の途中の位置でも通じているかを確かめる（`corridorsFrom`） | コードレビュー（マジックナンバー・堅牢性） |
| テストを追加（`MazeBoard.test.ts` を新規。角・ゴールで止まる・線の上にない位置・生成しためいろの壁と道筋・離してゴール・押下表示中は動かない など） | コードレビューでテスト不足の指摘 |

### 計測結果（ヘッドレス Chrome）

| | 1024×768 | 1280×800 |
|---|---|---|
| 初級の 1マス／くだもの／壁 | 132px／99px／10.6px | 143px／107px／11.5px |
| 中級の 1マス／くだもの／壁 | 102px／77px／8.2px | 109px／82px／8.7px |
| スクロール・はみ出し | なし | なし |
| 「スタート」「おみせ」の文字 | 28.7px | 34px |

- 表示領域 1024×688（アドレスバーのある実機を想定）でも、中級で 1マス 91px・くだもの 68px・スクロールなし
- タッチ操作（CDP のタッチイベント）で、正しい道をなぞってゴールできること、壁を無視してなぞっても通路の上に残り、離すと近いほうのマスに合うこと（12 回）、離れたマスのタップでは動かず、隣のタップで 1 マス進み、タップだけでゴールできることを確認した

### レビューで反映しなかった指摘・ユーザーに確認したいこと

| 指摘 | 扱い |
|---|---|
| 速くなぞると、めいろが一度に解けてしまうことがある（指に近づける限り何マスでも進む） | 壁は通り抜けないので要件どおり。脳トレとして制限するか（1 回に進める道のりを指の動いた距離までにする など）はユーザーに確認する |
| 今日の成果の合計の行が「合計 〇問中 〇問 正解」のままで、めいろの「ゴール」とそろわない | 設計 9 章の案のまま（変えない）。ユーザーに確認する |
| 指示文に動かし方を入れる（例：「ゆびで うごかして」） | 要件書 6 章で文言が確定しているため変えない。くだものの見た目（押せるものの見た目・掴んだ反応）で伝える |
| なぞっている途中に別の指で「やめる」を押すと、ダイアログの後ろでくだものが動くことがある | 2 本の指を使う場合だけで、word-sort も同じ作り。今回は対応しない |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- ゴールしたら ○ を出し、下の段は「次へ」だけにする（「とどきました！」は出さない）

## 変更（2026-12-22・ユーザーの指示）：むずかしいを追加、レベルの名前をそろえる

- レベルの名前を、初級・中級から やさしい・ふつう に変え、むずかしい を足した。ID は `beginner`・`intermediate` から `easy`・`normal`・`hard` に変更（これより前の章・`responsive-layout.md` の「初級」「中級」は、やさしい・ふつう のこと）
- むずかしい：`{ cols: 8, rows: 4, minPathCells: 16 }`。段を 5 にすると、ブラウザのバーで高さが減った基準の端末（1024×688）で 1 マス 80px が入らないため、横だけを増やした
- `FRUIT_SIZE` を 0.75 → 0.78（1 マス 83px でも、くだものを 64px 以上にするため）
- ゴールしたら自動で次の問題へ進む：`docs/design/auto-next.md`

むずかしいの計測（ヘッドレス Chrome）。基準の端末はスクロールなし、どの大きさでも横のはみ出しなし。

| 画面 | 1 マス | くだもの |
|---|---|---|
| 1024×768・1024×688 | 83px | 65px |
| 1280×800 | 105px | 82px |
| 800×1280（タブレット縦） | 64px | 50px |
| 768×1024（タブレット縦） | 61px | 48px |
| 412×915（スマホ縦） | 76px | 59px |
| 360×640（スマホ縦） | 54px | 42px |
| 360×560（スマホ縦・バーあり） | 47px | 37px |

- 360×560 では 1 マスが下限の 48px を 1px 下回る。盤を 1 画面に収めることを優先し、受け入れる
