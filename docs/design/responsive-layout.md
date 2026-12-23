# 設計書：画面の大きさ・向きへの対応（`responsive-layout`）

- 作成日：2026-12-21
- 要件書：`docs/requirements/responsive-layout.md`
- 状態：確定（実装時の変更は 9 章。2026-12-21）

## 0. 前提（確認事項への回答）

要件書 10.2 の確認事項は、#9 をユーザーが回答し、ほかは「任せる」との回答だった。この設計は次の内容を前提にする（要件書への反映は実装のときに行う。8.3）。

| # | 内容 | この設計での扱い |
|---|---|---|
| 6 | 画面が切れている端末・画面 | 不明。全画面を見直す。基準のタブレットでも、ブラウザのバー（上のアドレスバー・下のナビゲーションバー）で表示できる高さが 670px 前後に減り、切れている可能性が高い（7.2 の確認サイズに入れる） |
| 7 | タブレットの大きさ | 仮のとおり：短い辺 600〜1024px・長い辺 960〜1440px |
| 8 | スマートフォンの大きさ | 仮のとおり：短い辺 360〜430px・長い辺 640〜960px。これより小さい機種は対象外 |
| 9 | スクロールのしかた | **画面全体をスクロールする**（ユーザー回答） |
| 10 | 続きがあることの伝え方 | 文字は出さない。画面の下の端にうすい影と「﹀」の印を出す（6.3 `ScrollMoreHint`） |
| 11 | 盤を小さくするときの下限 | 仮のとおり：カード・マス・ボタン 48px、間隔 8px、中の文字 28px |
| 12 | すうじタッチ・順番おぼえの盤も 1 画面に収めるか | 収める |
| 13 | iPhone の Chrome アプリ | 対象外（Android の Chrome だけ） |
| 14 | 実機で確認できる端末 | 今のタブレットと、開発者ツールの端末表示で確認する。Android のスマートフォンがあれば実機でも確認する |
| 15 | 端末の文字の大きさの設定 | 特別な対応はしない（標準の大きさで確認する） |
| 16 | 全体要件・ルールの書き換え | 書き換える（実装のときに行う。8.3） |
| 追加 | 小さめのスマホの縦向きで、めいろとすうじタッチ（横 6 マス）が下限の 48px でも横幅に入らない | **スマホの縦向き（せまい画面）だけ縦長に並べる**（2026-12-21 ユーザー回答）。めいろは縦と横を入れかえて表示し、スタートが上・おみせが下になる。すうじタッチはマス目の縦と横を入れかえる |

## 1. 作成・変更するファイル一覧

### 1.1 プログラム

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/assets/styles/tokens.css` | 変更 | 盤の下限・問題の枠の余白・盤の高さの上限などのトークンを追加。画面の区分（6.1）ごとの上書きを追加 |
| `src/assets/styles/base.css` | 変更 | `body` の `overflow: hidden` をやめて画面全体をスクロールできるようにする。`#app` を `min-height: 100svh` にする。ダイアログを出している間は後ろをスクロールさせない |
| `src/router/index.ts` | 変更 | 画面が変わったら、いちばん上から表示する（`scrollBehavior`） |
| `src/App.vue` | 変更 | `ScrollMoreHint` を置く |
| `src/components/ScrollMoreHint.vue` | 新規 | 下に続きがあるときだけ、画面の下の端に影と「﹀」を出す（表示だけ。押せない） |
| `src/components/PageLayout.vue` | 変更 | 高さを内容に合わせて伸ばす。縦向きでは見出しの段を 2 行にする |
| `src/components/QuestionFrame.vue` | 変更 | 高さを内容に合わせて伸ばす。はみ出しを隠さない。縦向きでは上の段を 2 行にする。問題が変わったら、いちばん上から表示する |
| `src/components/BigButton.vue` | 変更 | 左右の余白をトークン（`--button-padding-x`）にする（せまい画面で少し狭くする） |
| `src/components/ConfirmDialog.vue` | 変更 | せまい画面では幅を広げ、ボタンを縦に並べる。収まらないときは中をスクロール |
| `src/components/AnswerFeedback.vue` | 変更 | 幅をこえないようにし、文を折り返す |
| `src/composables/useMediaQuery.ts` | 新規 | メディアクエリが合うかどうかを返す。画面の区分のクエリ文字列（定数）もここに置く |
| `src/composables/useScrollMore.ts` | 新規 | 下に続きがあるかどうかを返す（`ScrollMoreHint` が使う） |
| `src/composables/useRevealInView.ts` | 新規 | 指定した要素が画面に入るよう、必要な分だけスクロールする |
| `src/composables/usePointerDrag.ts` | 変更 | 操作中に画面の幅が変わったら（向きを変えたら）操作を取り消す。`cancel()` を返す |
| `src/utils/scroll.ts` | 新規 | スクロールの計算（純粋関数）：下に続きがあるか・どれだけスクロールすれば要素が見えるか |
| `src/utils/scroll.test.ts` | 新規 | 上のテスト |
| `src/views/GamePlayView.vue` | 変更 | `height: 100%` をやめる |
| `src/views/TopView.vue` | 変更 | せまい画面ではゲームのボタンを 1 列にする |
| `src/views/LevelSelectView.vue` | 変更 | せまい画面ではボタンを縦に並べる |
| `src/views/QuestionCountView.vue` | 変更 | せまい画面ではボタンを縦に並べる |
| `src/views/ResultView.vue` | 変更 | 縦向きではボタンを縦に並べる。成績の文は空白の所だけで折り返す |
| `src/views/TodayView.vue` | 変更 | 一覧の中のスクロールをやめ、画面全体のスクロールにする。せまい画面では 1 件を 2 行にする |
| `src/games/add-sub/AddSubPlay.vue` | 変更 | 縦向き・せまい画面での選択肢と「次へ」の並び。回答後に正誤表示と「次へ」を画面に入れる |
| `src/games/add-sub/components/AddSubEquation.vue` | 変更 | せまい画面で式が横幅に入るよう、間隔と答えの枠を狭くする |
| `src/games/calc-sign/CalcSignPlay.vue` | 変更 | add-sub と同じ。せまい画面では記号を 2 × 2 に並べる |
| `src/games/calc-sign/components/CalcSignEquation.vue` | 変更 | せまい画面で間隔を狭くする |
| `src/games/janken/JankenPlay.vue` | 変更 | 縦向き・せまい画面での手の枠と回答ボタンの並び。回答後の表示を画面に入れる |
| `src/games/janken/components/JankenHandPanel.vue` | 変更 | 縦向き・せまい画面での枠の中の並びと、手の絵の大きさの式 |
| `src/games/word-sort/WordSortPlay.vue` | 変更 | 回答後の表示を画面に入れる。下の段を折り返せるようにする |
| `src/games/word-sort/components/WordSortBoard.vue` | 変更 | カードの大きさを横幅からも決める（入らないときだけ小さくする）。`touch-action: none` をマスとカードの列だけにする |
| `src/games/word-sort/components/LetterCard.vue` | 変更 | 文字の大きさをカードの大きさに合わせて小さくできるようにする |
| `src/games/maze/types.ts` | 変更 | `BoardOrientation`・`BoardLayout` を追加。`BoardBox` を `logic.ts` から移す |
| `src/games/maze/constants.ts` | 変更 | 縦長の盤の余白・飾りの位置の定数を追加 |
| `src/games/maze/logic.ts` | 変更 | 表示の座標の変換（縦と横の入れかえ）と、向きごとの盤の配置を求める関数を追加 |
| `src/games/maze/logic.test.ts` | 変更 | 上のテストを追加 |
| `src/games/maze/MazePlay.vue` | 変更 | ゴール後の表示を画面に入れる。下の段を折り返せるようにする |
| `src/games/maze/components/MazeBoard.vue` | 変更 | せまい画面では縦長の盤で表示する。盤の最小の高さ。`touch-action: none` を盤だけにする |
| `src/games/number-touch/NumberTouchPlay.vue` | 変更 | クリア後の表示を画面に入れる。下の段を折り返せるようにする |
| `src/games/number-touch/components/NumberTouchBoard.vue` | 変更 | せまい画面ではマス目の縦と横を入れかえる。盤の最小の高さ。入らないときだけボタンを小さくする |
| `src/games/order-memory/OrderMemoryPlay.vue` | 変更 | 問題が出たら盤を画面に入れてから光らせる。回答後の表示を画面に入れる |
| `src/games/order-memory/components/OrderMemoryBoard.vue` | 変更 | 盤の最小の高さ。入らないときだけマスと間隔を小さくする |
| `vite.config.ts` | 変更 | PWA の `orientation` を `'any'` にする（縦向きでも開けるように） |

- 動作確認用の `src/games/sample/` は本番の試用前に削除する予定なので対象外
- とけいよみ（`clock-reading`）はまだ実装していない。設計書を直しておき（8.3）、実装するときにこの設計に合わせる

### 1.2 文書（実装のときに直す。8.3）

| ファイル | 内容 |
|---|---|
| `docs/requirements/responsive-layout.md` | 0 章の回答を確認事項に記入する。3.5 に「スマホの縦向きだけ、めいろとすうじタッチを縦長に並べる」例外を足す。トップと今日の成果は項目が増えると基準の端末でもスクロールすることを書く |
| `docs/requirements/00-overview.md` | 要件書 9 章のとおり |
| `docs/requirements/maze.md`・`number-touch.md`・`word-sort.md`・`order-memory.md` | 盤を小さくする例外。めいろ・すうじタッチは、スマホの縦向きで縦長に並べること |
| `docs/design/clock-reading.md` | 6 章に、画面の大きさ・向きへの対応を足す（6.9） |
| `.claude/rules/elderly-ui.md`・`.claude/rules/vue.md`・`CLAUDE.md` | 要件書 9 章のとおり |
| `.claude/skills/elderly-ui-check/SKILL.md`・`.claude/skills/design/template.md`・`.claude/agents/designer.md`・`.claude/agents/ui-accessibility-reviewer.md` | 「1024×768〜1280×800 の横向きでスクロールなし」のチェック・前提を、基準の端末とほかの端末に分けて書きかえる |

## 2. コンポーネント構成

画面の流れ・コンポーネントの親子関係は変えない。新しく足すのは `ScrollMoreHint` と composable 3 つだけ。

```
App.vue
├── RouterView
│   ├── TopView / LevelSelectView / QuestionCountView / ResultView / TodayView
│   │   └── PageLayout（共通・変更）
│   └── GamePlayView（変更）
│       ├── <各ゲームの Play>（変更）
│       │   └── QuestionFrame（共通・変更）── BigButton（共通・変更）
│       └── ConfirmDialog（共通・変更）
├── UpdateNotice（変更なし）── ConfirmDialog
└── ScrollMoreHint（共通・新規）── useScrollMore（新規）
```

| 新しい部品 | 役割 | 使う所 |
|---|---|---|
| `ScrollMoreHint.vue` | 下に続きがあるときだけ、画面の下の端に影と「﹀」を出す。押せない（`pointer-events: none`・`aria-hidden="true"`） | `App.vue` に 1 つ |
| `useMediaQuery(query)` | `window.matchMedia` の結果を `Ref<boolean>` で返し、変わったら更新する | `MazeBoard`（せまい画面かどうか） |
| `useScrollMore()` | 下に続きがあるかどうか（`Ref<boolean>`）。スクロール・画面の大きさの変化・内容の高さの変化（`ResizeObserver`）で更新する | `ScrollMoreHint` |
| `useRevealInView()` | `reveal(targets, options)`：DOM の更新を待ってから、指定した要素がまとめて画面に入るよう、必要な分だけスクロールする | 各ゲームの Play |

- 画面の区分のクエリ文字列は、CSS のメディアクエリでは変数が使えないため、CSS には数値を直接書く。TS 側は `useMediaQuery.ts` の定数を使う（6.1）

### props・emits

既存の部品の props・emits は変えない。

| コンポーネント | props | emits |
|---|---|---|
| `ScrollMoreHint` | なし | なし |
| `QuestionFrame` | 変更なし（`current` が変わったら、いちばん上から表示する） | 変更なし |
| `MazeBoard` | 変更なし（盤の向きは中で `useMediaQuery` から決める。表示だけの違いのため） | 変更なし（`dragTo`・`tapCell` の位置・マスは、今までどおりめいろの本来の座標） |
| `WordSortBoard` | 変更なし（マスの数を CSS 変数 `--slot-count` で渡す） | 変更なし |
| `NumberTouchBoard` | 変更なし | 変更なし |

## 3. 型定義

```ts
// src/games/maze/types.ts に追加

/**
 * めいろの盤の向き（表示だけ。めいろそのものは変えない）
 * - horizontal：スタートが左・おみせが右（基本）
 * - vertical：縦と横を入れかえて表示する。スタートが上・おみせが下（せまい画面）
 */
export type BoardOrientation = 'horizontal' | 'vertical'

/** 盤に描くものの位置（表示の座標。単位はマス） */
export interface BoardLayout {
  /** 盤全体の枠（viewBox）。BoardBox は logic.ts から types.ts へ移す */
  readonly box: BoardBox
  /** 「スタート」の文字の中心 */
  readonly startLabel: MazePosition
  /** おみせの絵の中心 */
  readonly shop: MazePosition
  /** 「おみせ」の文字の中心 */
  readonly shopLabel: MazePosition
  /** ゴールしたあとのくだものの位置（おみせの前） */
  readonly shopFruit: MazePosition
}
```

```ts
// src/utils/scroll.ts

/** スクロールの状態（px） */
export interface ScrollMetrics {
  readonly scrollTop: number
  readonly viewportHeight: number
  readonly scrollHeight: number
}

/** 画面に対する縦の範囲（px。getBoundingClientRect の top・bottom） */
export interface VerticalRange {
  readonly top: number
  readonly bottom: number
}
```

## 4. ロジック（純粋関数）の仕様

### 4.1 スクロールの計算（`src/utils/scroll.ts`）

| 関数・定数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `SCROLL_END_THRESHOLD_PX` | — | `8` | 下の端まであと何 px なら「下に続きはない」とみなすか（小数のずれで印が出たままにならないように） |
| `REVEAL_MARGIN_PX` | — | `16` | 要素を画面に入れるとき、画面の上下の端からあける量 |
| `hasMoreBelow` | `metrics: ScrollMetrics`, `threshold = SCROLL_END_THRESHOLD_PX` | `boolean` | `scrollHeight − (scrollTop + viewportHeight) > threshold` なら `true` |
| `unionRange` | `ranges: readonly VerticalRange[]` | `VerticalRange \| null` | いちばん上の `top` から、いちばん下の `bottom` までの範囲。空なら `null` |
| `revealScrollDelta` | `target: VerticalRange`, `viewportHeight: number`, `margin = REVEAL_MARGIN_PX` | `number` | `target` を画面に入れるために、縦にスクロールする量（正：下へ、負：上へ、0：そのまま）。次の順に決める：①`target` の高さ＋`margin`×2 が画面の高さより大きい → `target.top − margin`（上をそろえる）②`target.top < margin` → `target.top − margin` ③`target.bottom > viewportHeight − margin` → `target.bottom − (viewportHeight − margin)` ④それ以外（全部見えている） → `0` |

### 4.2 めいろの表示の座標（`src/games/maze/logic.ts` に追加）

めいろの生成・移動・判定（`moveAlongPath`・`stepToCell`・`isAtGoal` など）と、`MazePlay` が持つくだものの位置は、**本来の座標（スタートが左）のまま変えない**。縦長の盤は、`MazeBoard` が描くときと、指の位置を読むときにだけ座標を入れかえる。そのため、問題の途中で向きを変えても、位置をそのまま引き継げる。

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toDisplayPosition` | `position: MazePosition`, `orientation: BoardOrientation` | `MazePosition` | `horizontal`：そのまま。`vertical`：`{ x: position.y, y: position.x }`（縦と横の入れかえ＝左上と右下を結ぶ線で折り返す。左端→上端、右端→下端になる） |
| `fromDisplayPosition` | 同上 | `MazePosition` | `toDisplayPosition` の逆。入れかえは 2 回で元に戻るので、中身は同じ |
| `toDisplaySegment` | `segment: WallSegment`, `orientation` | `WallSegment` | 両端を `toDisplayPosition` で変換する |
| `boardLayout` | `maze: Maze`, `orientation` | `BoardLayout` | 下の表のとおり |
| `boardBox` | `maze`（既存） | `BoardBox` | 既存のまま残し、`boardLayout(maze, 'horizontal').box` と同じ値を返す |
| `toMazePoint` | `point: Point`, `boardRect: Rect`, `maze: Maze`, `orientation: BoardOrientation = 'horizontal'`（引数を追加） | `MazePosition` | 画面の位置（px）を、`boardLayout(maze, orientation).box` を使って表示の座標に直し、`fromDisplayPosition` で本来の座標にして返す。`horizontal` のときは今までと同じ結果 |

`boardLayout` の中身（座標はマス単位。マス (col, row) の中心が (col, row)）：

| 項目 | horizontal（今までと同じ値） | vertical（せまい画面） |
|---|---|---|
| `box` | `x: −0.5 − BOARD_MARGIN_LEFT`、`y: −0.5 − BOARD_MARGIN_Y`、`width: BOARD_MARGIN_LEFT + cols + BOARD_MARGIN_RIGHT`、`height: rows + BOARD_MARGIN_Y × 2` | `x: −0.5 − VERTICAL_MARGIN_X`、`y: −0.5 − VERTICAL_MARGIN_TOP`、`width: rows + VERTICAL_MARGIN_X × 2`、`height: VERTICAL_MARGIN_TOP + cols + VERTICAL_MARGIN_BOTTOM` |
| `startLabel` | `(−0.5 − BOARD_MARGIN_LEFT / 2, start.row)`（左の余白の真ん中） | `(start.row, −0.5 − VERTICAL_MARGIN_TOP / 2)`（上の余白の真ん中、スタートの真上） |
| `shop` | `(goal.col + SHOP_OFFSET_X, goal.row + SHOP_OFFSET_Y)` | `(goal.row, goal.col + VERTICAL_SHOP_OFFSET_Y)`（ゴールの真下の余白） |
| `shopLabel` | `(goal.col + SHOP_LABEL_OFFSET_X, goal.row + SHOP_LABEL_OFFSET_Y)` | `(goal.row, goal.col + VERTICAL_SHOP_LABEL_OFFSET_Y)`（おみせの絵の下） |
| `shopFruit` | `shopFruitPosition(maze)`（既存） | `(goal.row, goal.col + VERTICAL_SHOP_FRUIT_OFFSET_Y)`（ゴールとおみせの絵の間） |

- `wallSegments` は今までどおり本来の座標で返す（スタートの左・ゴールの右の外枠を開ける）。`vertical` では `toDisplaySegment` で入れかえるので、スタートの上・ゴールの下が開く
- 道筋（`trailPoints`）は本来の座標で求め、点ごとに `toDisplayPosition` で入れかえる。ゴール後の最後の点は `layout.shopFruit`（表示の座標）
- マスの当たり判定（タップの代わりの操作）は、本来のマス (col, row) を表示の座標で (row, col) の位置に描き、押されたら本来のマスを `tapCell` で伝える

追加する定数（`src/games/maze/constants.ts`。値は案。実機の見た目で調整してよい）：

| 定数 | 値（案） | 理由 |
|---|---|---|
| `VERTICAL_MARGIN_X` | `0.4` | 左右の余白。スタート・ゴールが端の列でも、「スタート」（4 文字）・「おみせ」の文字が盤の外へ大きくはみ出さないように |
| `VERTICAL_MARGIN_TOP` | `1.0` | 上の余白。「スタート」の文字を置く（1 マス 58px のとき 58px。文字の高さ 34px が入る） |
| `VERTICAL_MARGIN_BOTTOM` | `1.9` | 下の余白。おみせの絵と、その下の「おみせ」の文字を置く |
| `VERTICAL_SHOP_OFFSET_Y` | `0.5 + 0.75`（＝`SHOP_OFFSET_X` と同じ） | おみせの絵の中心（ゴールのマスの中心から下へ） |
| `VERTICAL_SHOP_LABEL_OFFSET_Y` | `VERTICAL_SHOP_OFFSET_Y + 0.65` | 「おみせ」の文字の中心（絵の下） |
| `VERTICAL_SHOP_FRUIT_OFFSET_Y` | `SHOP_FRUIT_OFFSET_X` と同じ | ゴールしたあとのくだものの位置（ゴールの下、おみせの前） |

## 5. 状態管理（Pinia）との関わり

- ストア（`todayResults`）・`sessionStorage` への保存は変えない
- 向きを変えても、問題・答えた内容・何問目かは各ゲームの Play コンポーネントの状態（`ref`）にあり、画面の作り直しは起きないので、そのまま残る（要件 3.3）。並び方は CSS（メディアクエリ・コンテナの大きさの単位）で変わる。めいろの盤の向きだけは JS（`useMediaQuery`）で変わるが、位置は本来の座標で持っているので引き継げる
- ドラッグの途中で向きを変えたとき（画面の幅が変わったとき）は、`usePointerDrag` が操作を取り消す（`pointercancel` と同じ扱い）。ことばにするのカードは元の場所に残り、めいろのくだものは近いマスにとどまる（`release` が出るため）
- 確認ダイアログは `<dialog>` の開閉の状態をそのまま持つので、向きを変えても出たまま

## 6. 画面レイアウト

### 6.1 画面の区分

CSS のメディアクエリで、次の 3 つの区分を見分ける。**基準の端末（1024×768〜1280×800 の横向き）はどれにも当たらない**ので、基準の端末の見た目は今までと変わらない（6.8）。

| 区分 | メディアクエリ | 主な端末 | 主な変更 |
|---|---|---|---|
| 縦向き | `(orientation: portrait)` | タブレットの縦向き、スマホの縦向き | 上の段・見出しの段を 2 行にする。横 1 列に入らないボタンを 2 段にする。じゃんけんの枠を縦に並べる。式の文字を画面の幅に合わせる。**上の段・見出しの段の 2 行と、足し算・計算のきごうの「次へ」を下の行に出すのは、幅 999px 以下にも当てる**（`(orientation: portrait), (max-width: 999px)`。9 章） |
| せまい画面 | `(max-width: 599px)` | スマホの縦向き（幅 360〜430px） | 縦向きの変更に加え、余白を狭くする。ボタンを縦 1 列にする。めいろ・すうじタッチを縦長に並べる。盤を小さくする（入らないときだけ） |
| 低い画面 | `(max-height: 559px)` | スマホの横向き（高さ 360〜430px）。タブレットの横向きでも、ブラウザのバーで高さが 560px を切る場合 | 上下の余白を狭くする（上の段は、幅 999px 以下なら 2 行。9 章） |

- 区分が重なるときは、上の表の下にあるものを後に書き、上書きする
- TS 側の定数（`src/composables/useMediaQuery.ts`）：`NARROW_SCREEN_QUERY = '(max-width: 599px)'`。CSS 側は数値を直接書き、`tokens.css` の先頭のコメントにこの 3 つの区分と数値を書いておく（CSS と TS で数値をそろえるため）
- 幅 600px を境にするのは、スマホの縦向きの幅（〜430px）とタブレットの縦向きの幅（600px〜）の間で、スマホの横向き（640px〜）を含まないため。高さ 560px を境にするのは、スマホの横向き（〜430px）と、ブラウザのバーを除いたタブレットの横向き（7 インチで約 470px、10 インチ前後で 640px 前後）を分けるため

### 6.2 全体の仕組み（スクロールと高さ）

**① 画面全体（文書）をスクロールする**

- `base.css`：`body` の `overflow: hidden` と、`html, body` の `height: 100%` をやめる。`overscroll-behavior: none` は残す（画面を下に引っぱったときの再読み込みを止めたまま。要件 3.2-8）
- `#app`：`height: 100dvh` → `min-height: 100svh`
- 中にスクロールする箱は作らない（`TodayView` の一覧の中のスクロールもやめる）。スクロールする場所を 1 つにして、どこをなぞってもページ全体が動くようにする
- 高さの単位は `svh`（アドレスバーが出ているときの画面の高さ）にする。`dvh` だと、スクロールでアドレスバーが隠れたときに枠の高さが変わり、盤の大きさが動く（要件 3.6-2）。`svh` なら、アドレスバーが隠れたときは下に少しすき間ができるだけで、並びは動かない
- 端末の切り欠き（ノッチ）：`viewport-fit=cover` を付けないので、Chrome が切り欠きとナビゲーションバーをよけて表示する。追加の対応はしない（要件 3.6-1）
- ダイアログを出している間は、後ろの画面をスクロールさせない：`body:has(dialog[open]) { overflow: hidden; }`

**② 枠の高さは「最小が画面の高さ、内容が多ければ伸びる」にする**

| 部品 | 今 | 変更後 |
|---|---|---|
| `PageLayout .page-layout` | `height: 100%`・`grid-template-rows: auto minmax(0, 1fr)` | `min-height: 100svh`・`grid-template-rows: auto 1fr` |
| `PageLayout .content` | `min-height: 0` | 削除（内容の高さまで伸びる） |
| `QuestionFrame .question-frame` | `height: 100%`・`grid-template-rows: auto minmax(0, 1fr) auto` | `min-height: 100svh`・`grid-template-rows: auto 1fr auto` |
| `QuestionFrame .question` | `min-height: 0`・`overflow: hidden`・`padding: var(--space-m)` | `min-height`・`overflow` を削除（内容を隠さない）。`padding: var(--question-padding)` |
| `GamePlayView .game-play` | `height: 100%` | 削除 |

- `1fr` の行は、内容が少なければ画面の残りいっぱいに広がり（今と同じ）、内容が多ければ内容の高さまで伸びる（ページが長くなり、スクロールになる）。今は `minmax(0, 1fr)` と `overflow: hidden` で内容を縮めて隠していたため、画面が切れていた
- 盤のように「置き場所の大きさから自分の大きさを決める」部品（`container-type: size`）は、内容の高さを持たない。そのため、**盤の置き場所には最小の高さ（`min-height`）を付ける**（6.6）。最小の高さは「基準の大きさで入る高さ」と「1 画面の高さ（`--board-max-height`）」の小さいほうにする。こうすると、
  - 画面が広いときは、今までどおり残りの高さいっぱいに広がる
  - 画面が低いときは、盤が 1 画面に収まる高さまで小さくなり、ほかの部分はスクロールで見る

**③ スクロールの位置**

| 場面 | 動き | 方法 |
|---|---|---|
| 画面が変わったとき | いちばん上から表示する（動きなし） | `router` の `scrollBehavior: () => ({ top: 0, behavior: 'instant' })` |
| 次の問題に進んだとき | いちばん上から表示する（動きなし） | `QuestionFrame` が `current` の変化を見て `window.scrollTo({ top: 0, behavior: 'instant' })` |
| 答えたあと（正誤の表示・「次へ」が出たとき） | 正誤の表示と「次へ」が画面の外なら、入る所まで短くスクロールする（要件 3.4-1） | 各 Play が `useRevealInView().reveal(...)` を呼ぶ（6.7） |
| 順番おぼえで問題が出たとき・「もう一度見る」を押したとき | 光り始める前に、盤全体が画面に入る所までスクロールする（動きなし） | `reveal(盤, { instant: true })` |

- `reveal` は `behavior: 'auto'` でスクロールする。`base.css` に `@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }` を書き、ふだんは短くなめらかに、動きを減らす設定の端末では動きなしで移動する（要件 7 章）
- 画面の切りかえ・次の問題は `behavior: 'instant'` を指定し、なめらかなスクロールにしない

**④ タッチ操作とスクロール**

- `body` の `touch-action: manipulation`（ダブルタップでの拡大を止め、なぞるスクロールとピンチは残す）は変えない
- ボタン（`BigButton`）の上からなぞってもスクロールできる（ブラウザが、なぞる動きのときはボタンを押したことにしない）。すうじタッチ・順番おぼえの盤はボタンでできているので、盤の上からもスクロールできる
- ドラッグのある盤は、`touch-action: none` を **実際にさわる所だけ** に付ける。盤のまわりのすき間からはスクロールできるようにする（盤が画面の大部分をしめるスマホで、スクロールできる場所を残すため）
  - めいろ：`.maze-board`（置き場所全体）→ `.board`（盤そのもの）
  - ことばにする：`.word-sort-board`（盤全体）→ `.slots`（答えのマスの列）と `.pool`（カードの列）

### 6.3 共通部品

**トークン（`tokens.css`）**

追加するトークン：

| トークン | 値 | 理由 |
|---|---|---|
| `--board-item-min` | `48px` | 盤の中のカード・マス・ボタンの下限（要件 3.5。指先で押せる大きさの目安） |
| `--board-gap-min` | `8px` | 盤を小さくしたときの、カード・マス・ボタンどうしの間隔の下限 |
| `--board-font-min` | `var(--font-size-small)`（28px） | 盤を小さくしたときの、カード・ボタンの中の文字の下限 |
| `--question-padding` | `var(--space-m)` | 問題の枠（中央の白い枠）の内側の余白。せまい画面・低い画面で狭くする |
| `--board-max-height` | `calc(100svh - var(--space-page-y) * 2 - var(--question-padding) * 2 - var(--button-border-width) * 2)` | 盤が 1 画面に収まる高さの上限（問題の枠の線と余白を含めて 1 画面に入る） |
| `--button-padding-x` | `var(--space-l)` | `BigButton` の左右の余白。せまい画面で狭くする |
| `--janken-hand-min` | `80px` | じゃんけんの手の絵の、横向きでの最小（ブラウザのバーで高さが減った基準の端末でもスクロールにならない大きさ。6.8） |
| `--janken-hand-min-portrait` | `140px` | 縦向き・せまい画面での手の絵の最小（高さが余るので大きく見せる） |
| `--number-touch-hint-height` | `calc(var(--font-size-question) * 1.2 + var(--space-m))` | すうじタッチの「つぎは ［3］」の行の高さと、盤との間隔。盤と一緒に 1 画面に入れるため、盤の高さの上限から引く |
| `--scroll-hint-height` | `28px` | 続きがあることを示す影の高さ |
| `--scroll-hint-mark-size` | `44px` | 「﹀」の印の円の大きさ |
| `--color-scroll-hint-shadow` | `rgb(0 0 0 / 14%)` | 下の端の影の色 |

区分ごとの上書き（基準の端末では当たらない）：

| 区分 | 上書きするトークン |
|---|---|
| せまい画面 | `--space-page-x: 12px`、`--question-padding: var(--space-xs)`、`--button-padding-x: var(--space-m)`、`--font-size-equation: clamp(48px, 13vw, 64px)`、`--font-size-result: clamp(56px, 15vw, 72px)`、`--choice-button-width: 100%`、`--janken-choice-width: 100%`、`--janken-choice-height: 96px`、`--janken-choice-icon-size: 64px` |
| 低い画面 | `--space-page-y: var(--space-xs)`、`--question-padding: var(--space-xs)` |

- 文字の大きさ（本文・見出し・問題文・ボタン）とボタンの高さのトークンは、どの区分でも下限を変えない（要件 3.2-2）。`--font-size-equation` と `--font-size-result` は横幅に合わせて小さくするが、問題文の基準（48px）以上にする

**`ScrollMoreHint.vue`（新規）**

- `useScrollMore()` が `true` のときだけ表示する
- 画面の下の端に固定（`position: fixed; left: 0; right: 0; bottom: 0`）。高さ `--scroll-hint-height`、下から上へ透明になる影（`linear-gradient(to top, var(--color-scroll-hint-shadow), transparent)`）
- 右下に「﹀」の印（直径 `--scroll-hint-mark-size` の円。地は `--color-surface` を少し透かし、印は `--color-text-sub`。枠線と影は付けない＝押せるボタンに見えないように）。ボタンは画面の中央にそろえて置くことが多いので、右下ならボタンに重なりにくい
- `pointer-events: none`・`aria-hidden="true"`。押しても何も起きない（下の内容をそのまま押せる）
- 出る・消えるときの動きは `opacity` を `--duration-fast` で変えるだけ（動きを減らす設定では 0ms）
- 印に「▼」は使わない（ことばにするで「選んだカード」の印に使っているため）
- 基準の端末では内容が 1 画面に収まるので出ない

**`useScrollMore()`（新規）**

- `scroll`・`resize` のイベントと、`ResizeObserver`（`document.body` の高さの変化）で、`hasMoreBelow({ scrollTop: window.scrollY, viewportHeight: window.innerHeight, scrollHeight: document.documentElement.scrollHeight })` を計算し直す
- `onScopeDispose` でイベントと `ResizeObserver` を外す

**`useRevealInView()`（新規）**

- `reveal(targets: readonly (Element | null | undefined)[], options?: { instant?: boolean }): Promise<void>`
- `nextTick` を待ってから、`null` を除いた要素の `getBoundingClientRect()` を `unionRange` でまとめ、`revealScrollDelta` の量だけ `window.scrollBy({ top, behavior: options.instant ? 'instant' : 'auto' })` する。量が 0 なら何もしない

**`useMediaQuery(query)`（新規）**

- `window.matchMedia(query)` の `matches` を `Ref<boolean>` で返し、`change` イベントで更新する。`onScopeDispose` で外す
- 定数 `NARROW_SCREEN_QUERY = '(max-width: 599px)'` を置く

**`usePointerDrag`（変更）**

- 操作中（`start` から `finish` まで）は `window` の `resize` も受け、**幅が変わったら** `finish()` する（`pointercancel` と同じ扱い）。高さだけの変化（アドレスバーの出入り）では取り消さない
- 外から取り消せるよう、戻り値に `cancel: finish` を足す（今回は使わないが、テストと今後のため）

**`QuestionFrame.vue`（変更）**

- 6.2 の高さの変更
- `watch(() => props.current, () => window.scrollTo({ top: 0, behavior: 'instant' }))`
- 上の段（`.header`）：
  - 基準・低い画面：今までどおり横 1 行（問題番号・指示文・やめる）
  - 縦向き：`display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: "number . quit" "instruction instruction instruction"`。1 行目に問題番号（左）とやめる（右）、2 行目に指示文を幅いっぱいに出す（指示文が細くならないように）
  - せまい画面：さらに、問題番号の「／ 10問」を 2 行目に下げる（`.total { display: block }`）。問題番号の左右の余白を `--space-s` にする。問題番号（約 132px）＋間隔 24px＋やめる（約 168px）＝ 324px で、360px 幅の中（336px）に入る
- 読む順番（問題番号 → 指示文 → 問題 → 回答）は、どの区分でも変わらない。「やめる」は上の段に置いたままで、回答ボタンから離れている（要件 3.4-2）

**`PageLayout.vue`（変更）**

- 6.2 の高さの変更
- 縦向き：見出しの段を `grid-template-areas: "back . actions" "title title title"` にする（1 行目にもどる（左）と右端の操作、2 行目に見出し）。もどるがない画面（トップ）は 1 行目が右端の操作だけになる

**`BigButton.vue`（変更）**

- `padding: var(--space-xs) var(--space-l)` → `padding: var(--space-xs) var(--button-padding-x)`
- 当たり判定の広げ方（`::after` の `inset`）・高さの下限は変えない

**`ConfirmDialog.vue`（変更）**

- せまい画面：`width: calc(100vw - var(--space-s) * 2)`、`padding: var(--space-m)`。ボタンは縦 1 列（上に「つづける」などの取り消し、下に決定。今の左から右の順と同じ）、間隔は `calc(var(--space-button-gap) * 2)`（今の横の間隔と同じ）、幅いっぱい
- どの区分でも `max-height: calc(100svh - var(--space-s) * 2)`・`overflow-y: auto` を指定し、収まらないときはダイアログの中をスクロールしてボタンまで届くようにする（要件 3.2-5）

**`AnswerFeedback.vue`（変更）**

- `max-width: 100%` を付け、文（`.text`）は `word-break: auto-phrase` でことばの途中で折り返さないようにする（せまい画面で「正解は「だいこん」です」が入りきらないとき、2 行にする）
- せまい画面では左右の余白を `--space-m` にする

### 6.4 共通画面

| 画面 | 基準（変えない） | 縦向き | せまい画面 |
|---|---|---|---|
| トップ | ゲームのボタン 3 列 | 3 列 | **1 列**（左に絵・右にタイトル） |
| レベル選択 | ボタン 3 つ横 1 列（1 つ最大 360px） | 横 1 列（768px 幅で 1 つ約 220px。最小幅 200px より広い） | **縦 1 列**（幅いっぱい・最大 480px、中央） |
| 出題数選択 | ボタン 3 つ横 1 列 | 横 1 列 | **縦 1 列** |
| 結果 | 成績の文・ボタン 3 つ横 1 列 | **ボタンを縦 1 列**（最大 480px、中央。3 つで約 890px あり、横 1 列に入らないため） | 縦 1 列（幅いっぱい） |
| 今日の成果 | 一覧（1 件 1 行） | 1 件 1 行 | **1 件 2 行**（1 行目：ゲーム名とレベル、2 行目：成績と「途中まで」）。`grid-template-areas: "game game" "score quit"` |

- 結果の成績の文（「10問中 8問 正解」）は、どの区分でも `word-break: keep-all` にし、折り返すときは空白の所だけで折り返す（「10問中／8問／正解」）
- 今日の成果：一覧（`.record-list`）の `flex: 1`・`min-height: 0`・`overflow-y: auto` をやめ、画面全体のスクロールで見る。記録が多いときは、基準の端末でも画面全体がスクロールする（今までは一覧の中だけがスクロールしていた）
- トップ：ゲームが 9 個以上になると、基準の端末（1024×768）でも 2 列 × 5 段になり、画面全体がスクロールする（ゲームの一覧のため、受け入れる。要件書に追記する。8.3）
- トップ：2026-12-22 にボタンへ絵を入れ、3 列（せまい画面は 1 列で、左に絵・右にタイトル）に変えた。大きさの見積もりは `docs/design/game-picture.md` の 6 章

### 6.5 各ゲームの問題画面

縦向き・せまい画面でも、上から下の順番（問題番号・指示文 → 問題 → 回答）は変えない。ボタンを 2 段や縦 1 列に分けるときも、今の左から右の順番を、上から下（2 段なら左上から右下）の順番に保つ。

**足し算・引き算（`add-sub`）**

```
基準・低い画面             縦向き（タブレット）        せまい画面
[12] [15] [13]   [次へ]   [12] [15] [13]            [   12   ]
                                [次へ]              [   15   ]
                                                    [   13   ]

                                                    [  次へ  ]
```

- `.answer-row` を「選択肢のまとまり（`.choices`）」と「次へ」に分ける
  - 基準・低い画面：今までどおり横 1 列。「次へ」は選択肢から `--space-xl` 離す
  - 縦向き：`.answer-row` を縦に並べ、「次へ」を選択肢の下の行に出す（選択肢 3 つ＋「次へ」で約 780px あり、768px 幅に入らないため）。間は `--space-xl`
  - せまい画面：選択肢も縦 1 列（幅いっぱい＝`--choice-button-width: 100%`）。間は `--space-button-gap`、「次へ」との間は `--space-xl`
- 「次へ」は判定前も `visibility: hidden` で場所を取る（今と同じ。判定のあとに選択肢が動かない）
- 式（`AddSubEquation`）：せまい画面では、数字・記号の間を `--space-xs` に、答えの枠の幅を `1.8em` から `1.5em`（2 けたの答えが入る幅）にする。48px で「45 ＋ 38 ＝ ？」が約 306px になり、360px 幅の中（314px）に入る
- 回答したら `reveal([正誤の表示（.feedback）, .answer-row])`

**計算のきごう（`calc-sign`）**

- add-sub と同じ並び。ただし、せまい画面では記号のボタンを **2 × 2**（`grid-template-columns: repeat(2, var(--sign-button-width))`）に並べる（上の行：＋ −、下の行：× ÷。2 つなら 1 行、3 つなら 2 行目が × だけ）。2 列で約 280px
- 式（`CalcSignEquation`）：せまい画面では間を `--space-xs` にする
- 回答したら `reveal([.feedback, .answer-row])`

**じゃんけん（`janken`）**

```
基準・低い画面                  縦向き（タブレット）       せまい画面
あいて［✊ グー］ あなた［ ？ ］   あいて      あなた         あいて
                                ┌────┐   ┌────┐        ┌──────────┐
                                │ ✊  │   │ ？ │        │ ✊   グー │
                                │グー │   │    │        └──────────┘
                                └────┘   └────┘         あなた
                                                       ┌──────────┐
                                                       │    ？     │
                                                       └──────────┘
```

> 2026-12-22 に変更：手の名前をなくし、回答ボタンを丸にした。せまい画面でも 2 つの枠・3 つのボタンを横に並べる。今の並びは `docs/design/janken.md` の最後の章を見る（下の図・表と 6.6 のじゃんけんの式は変更前のもの）

- 中央の `.stage`（`container-type: size`）に最小の高さを付ける（6.6）
- `JankenHandPanel` の並びと手の絵の大きさ（`--icon-size`）の式を区分ごとに変える

| 区分 | 2 つの枠の並び | 枠の中の並び | 手の絵の大きさ（`--janken-hand-size` まで） |
|---|---|---|---|
| 基準・低い画面 | 横に並べる（今と同じ） | 見出し・絵・名前を横 1 行（今と同じ） | 今の式のまま |
| 縦向き | 横に並べる | 見出しを上、その下の枠に絵、その下に名前（縦に並べる） | `min(高さ − 見出し − 名前 − 枠の余白と線, (幅 − 間隔) / 2 − 枠の余白と線)` |
| せまい画面 | **縦に並べる**（上に「あいて」、下に「あなた」） | 見出しを上、その下の枠に絵と名前を横に並べる | `min(幅 − 名前の幅 − 間隔 − 枠の余白と線, (高さ − 見出し × 2 − 間隔) / 2 − 枠の余白と線)` |

- 回答ボタン（`.answer-row`）：
  - 基準・低い画面・縦向き：横 1 列（縦向きのタブレットでも 220px × 3 ＋ 間隔で約 710px になり入る）
  - せまい画面：縦 1 列。ボタンの中は手の絵（左）と名前（右）を横に並べる（`.choice-content { flex-direction: row }`）。高さは `--janken-choice-height`（96px）
  - 答えが決まったあとの「正誤の表示＋次へ」も、せまい画面では縦に並べる。入れかえで下の段の高さが変わらないよう、`.answer-row` の `min-height` は回答ボタン 3 つ分（96px × 3 ＋ 間隔 × 2）にする
- やり直しのとき `reveal([.retry-feedback, .answer-row])`、答えが決まったとき `reveal([.answer-row])`

**ことばにする（`word-sort`）**

- カードとマスの大きさ（6.6）を、画面の高さ（今の式）と盤の幅のうち、小さいほうから決める。タブレットでは今までどおりの大きさで、スマホの縦向きでは横幅に入る大きさまで小さくする（下限 48px）
- 下の段（`.answer-row`）に `flex-wrap: wrap` を付ける。正誤の表示と「次へ」が横に入らないときは、正誤の表示の下に「次へ」を出す
- こたえあわせのあと `reveal([.answer-row])`

**めいろ（`maze`）**

- `MazeBoard` が `useMediaQuery(NARROW_SCREEN_QUERY)` で盤の向きを決める：せまい画面なら `vertical`、それ以外は `horizontal`
- `boardLayout(maze, orientation)` から `viewBox`・飾りの位置・`--board-aspect` を求める。壁・道筋・くだもの・マスの当たり判定は `toDisplayPosition`・`toDisplaySegment` で表示の座標にして描く
- 指の位置は `toMazePoint(point, boardRect, maze, orientation)` で本来の座標に直してから `dragTo` で伝える（`grabOffset` も本来の座標で持つ）
- おみせの絵・くだものの絵文字・文字は入れかえない（上下左右の向きはそのまま。置く位置だけが変わる）
- 「スタート」「おみせ」の文字が盤の左右の端からはみ出しそうなときは、内側に寄せる（`left` を `clamp()` で文字の幅の半分から `100% −` 文字の幅の半分の間にする）
- 盤の置き場所の最小の高さ（6.6）
- 下の段に `flex-wrap: wrap`。ゴールしたら `reveal([.answer-row])`

**すうじタッチ（`number-touch`）**

- せまい画面では、マス目の縦と横を入れかえて表示する（CSS だけで行う。問題の生成・配置のロジックは変えない）
  - `NumberTouchBoard` は今までどおり `--cols`・`--rows`・`--col`・`--row`・`--dx`・`--dy` を渡す
  - せまい画面のメディアクエリの中で、`--cell-w` を `100cqw / var(--rows)`、`--cell-h` を `100cqh / var(--cols)` にし、ボタンの `left` を `--row`・`--dy`・`--jitter-x` から、`top` を `--col`・`--dx`・`--jitter-y` から求める
  - ふつう・むずかしい（横 6 × 縦 2）は、横 2 × 縦 6 になる。やさしい（横 4 × 縦 2）は、横 2 × 縦 4 になる
  - 数字の配置は毎回ばらばらで、縦と横を入れかえても重ならない（同じマス目を入れかえるだけのため）
- 盤の最小の高さとボタンの大きさの式（6.6）
- 下の段に `flex-wrap: wrap`。クリアしたら `reveal([.answer-row])`

**順番おぼえ（`order-memory`）**

- マスの大きさと間隔の式（6.6）。盤の形・マスの並びは変えない（4 列 × 3 段以内のため、せまい画面でも下限以上で入る）
- 問題が出たとき・「もう一度見る」を押したときは、光り始める前に `reveal([盤], { instant: true })` で盤全体を画面に入れる（盤の上が画面の外にあると、光るマスを見落とすため）
- 下の段（`.answer-row`）に `flex-wrap: wrap`。やり直し・答えが決まったとき `reveal([.answer-area])`

### 6.6 盤の大きさの式

**考え方**

- 盤の置き場所には最小の高さ（`min-height`）を付ける：`min(基準の大きさで入る高さ, 1 画面に収まる高さ)`
- カード・マス・ボタンの大きさは **`max(今の式, 縮める式)`** を `clamp(--board-item-min, …, 上限)` で囲む
  - 今の式：基準の大きさ（80px・間隔 24px）を守る、今までの計算。基準の端末ではこちらが大きいので、今までと同じ大きさになる
  - 縮める式：カード・マスと間隔を同じ割合で小さくする計算。今の式では 80px を下回る（入らない）ときだけ、こちらが大きくなる
- 盤を小さくしたときは、当たり判定を広げる量（`--hit-area-extra`）も、となりと重ならないよう `min(var(--hit-area-extra), 間隔 × 0.4)` にする

**めいろ（`.maze-board`）**

- 置き場所の最小の高さ：`min(var(--maze-box-height) * 80px, var(--board-max-height))`。`--maze-box-height` は `boardLayout(...).box.height`（マス単位の盤の高さ）を `MazeBoard` から CSS 変数で渡す。80px は「1 マス 80px 以上」（`maze.md`）の基準
- 盤の大きさは今の式のまま：`width: min(100cqw, 100cqh * var(--board-aspect))`
- 1 マスの大きさの見込み：

| 画面 | 盤 | 1 マス |
|---|---|---|
| 1024×768（基準） | 中級 horizontal | 約 102px（幅で決まる。今と同じ） |
| 768×1024（タブレット縦） | 中級 horizontal | 約 76px（幅で決まる） |
| 800×360（スマホ横・ブラウザのバーあり、高さ約 280px） | 中級 horizontal | 約 58px（高さで決まる） |
| 360×640（スマホ縦・ブラウザのバーあり、高さ約 560px） | 中級 vertical（幅 4.8 × 高さ 8.9） | 約 58px（高さで決まる） |
| 360×800（スマホ縦） | 中級 vertical | 約 65px（幅で決まる） |

**ことばにする（`.word-sort-board`）**

- `.word-sort-board` を `container-type: inline-size` にする（幅だけを見る。高さは内容で決まるので、最小の高さはいらない）。幅を内容から決められなくなるので、`align-self: stretch` を付けて問題の枠の幅いっぱいにする（付けないと、中央そろえの親の中で幅が 0 になる）
- `--slot-count`：マスの数（`WordSortBoard` から渡す）
- カードの大きさ：`--card: clamp(var(--board-item-min), min(var(--card-size), 100cqi / (var(--slot-count) + (var(--slot-count) - 1) * 0.3)), 180px)`
  - `--card-size`（`clamp(88px, 18vh, 180px)`）が今の式。0.3 は「間隔 ÷ カード」の割合（基準で 24px ÷ 80px）
  - 1024×768 では、高さの式 138px・幅の式 約 145px で、138px（今と同じ）。1280×800 では 144px・約 183px で、144px（今と同じ）
- 間隔：`min(var(--space-button-gap), var(--card) * 0.3)`。基準では `--space-button-gap`（今と同じ）
- カードの文字：`max(var(--board-font-min), min(var(--font-size-card), var(--card) * 0.5))`。基準では `--font-size-card`（今と同じ）
- 360px 幅・5 枚では、カード約 50px・間隔約 15px・文字 28px
- `LetterCard` は `--card-size`・`--font-size-card` の代わりに、盤で決めた `--card`・`--card-font` を使う（ドラッグ中のカード（`.ghost`）も盤の中にあるので同じ大きさになる）

**すうじタッチ（`.board`）**

- 置き場所の最小の高さ：`min(var(--display-rows) * 120px, var(--board-max-height) - var(--number-touch-hint-height))`
  - `--display-rows`：表示の段の数（基準は `--rows`、せまい画面は `--cols`）。120px は、ボタン 80px ＋ 当たり判定の間をあける分 40px
  - `--number-touch-hint-height`（新しいトークン）：上の「つぎは ［3］」の行の高さと間隔。盤と「つぎは」が一緒に 1 画面に入るように引く
- ボタンの直径：`clamp(var(--board-item-min), max(min(var(--cell-w), var(--cell-h)) - var(--spacing), min(var(--cell-w), var(--cell-h)) * 2 / 3), var(--number-touch-button-max))`
  - 前の項が今の式、後ろの項が縮める式（ボタン：間 ＝ 80：40 の割合を保つ）
  - 1 マスが 120px 以上あれば今と同じ。120px より小さいときは、ボタンが 1 マスの 2/3 になる
- 360×640（スマホ縦・ブラウザのバーあり）・むずかしい（横 2 × 縦 6）：1 マス 横 157px × 縦 約 72px → ボタン 48px（下限）・間 約 24px

**順番おぼえ（`.board-area`）**

- 置き場所の最小の高さ：`min(var(--max-rows) * 80px + (var(--max-rows) - 1) * 40px, var(--board-max-height))`（3 段で 320px）
- マスの大きさ：`clamp(var(--board-item-min), max(今の式, min(100cqw / (var(--max-cols) + (var(--max-cols) - 1) * 0.5), 100cqh / (var(--max-rows) + (var(--max-rows) - 1) * 0.5))), var(--order-memory-cell-max))`
  - 縮める式は「間隔 ＝ マスの半分」（基準で 40px ÷ 80px）
- 間隔：`min(var(--hit-area-extra) * 2 + var(--space-button-gap), var(--cell) * 0.5)`。基準では今と同じ 40px
- 360px 幅（4 列）：マス約 57px・間隔約 28px

**じゃんけん（`.stage`）**

- 置き場所の最小の高さ（手の絵の最小 ＋ 枠の余白と線 など）：
  - 基準・低い画面：`min(var(--janken-hand-min) + 枠の余白と線, var(--board-max-height))`（約 102px）
  - 縦向き：`見出し + var(--janken-hand-min-portrait) + 名前 + 枠の余白と線`
  - せまい画面：`(見出し + var(--janken-hand-min-portrait) + 枠の余白と線) * 2 + var(--space-l)`
- じゃんけんの「あいて」の手は盤ではなく絵なので、下限（48px）の決まりは使わない。置き場所に合わせて大きさが変わる

### 6.7 回答後の表示を画面に入れる（`reveal` を呼ぶ所）

| ゲーム | いつ | 入れる要素 |
|---|---|---|
| add-sub・calc-sign | 回答したとき（正解・やり直し・正解を表示） | `.feedback`・`.answer-row` |
| janken | やり直しのとき／答えが決まったとき | `.retry-feedback`・`.answer-row`／`.answer-row` |
| word-sort | こたえあわせのあと | `.answer-row` |
| maze | ゴールしたとき | `.answer-row` |
| number-touch | クリアしたとき | `.answer-row` |
| order-memory | 問題が出たとき・「もう一度見る」を押したとき（光る前）／やり直し・答えが決まったとき | 盤（`instant`）／`.answer-area` |

- 各 Play に、上の要素のテンプレート参照（`useTemplateRef`）を足す。要素が `QuestionFrame` のスロットの中にあっても、Play のテンプレートに書いてあるので参照できる
- 入れる要素がまとめて画面より高いときは、上をそろえる（正誤の表示を優先して見せる）。ただし、足し算・引き算・計算のきごうで正誤が決まったとき（正解・正解を表示）は、下をそろえて「次へ」を優先して見せる（2026-12-21 ユーザー回答。360×640 で正誤の表示から「次へ」まで約 630px あり、一緒に入らないため）。基準の端末では、もともと全部見えているので動かない

### 6.8 基準の端末で見た目が変わらない根拠

- 6.1 の 3 つの区分のメディアクエリは、1024×768〜1280×800 の横向きには当たらない。トークンの上書き・並びの変更はすべてこの中に書く
- 高さの変更（6.2）：`1fr` は内容が少なければ今の `minmax(0, 1fr)` と同じ高さになる。今の画面はすべて基準の端末で収まるように作ってあるので、変わらない
- 盤の最小の高さ（6.6）が、基準の端末で置き場所の高さを下回ること（1024×768 の見込み）：

| ゲーム | 置き場所の高さ（見込み） | 最小の高さ |
|---|---|---|
| めいろ（中級） | 約 466px | 336px（4.2 × 80px） |
| すうじタッチ | 約 370px（「つぎは」を除く） | 240px（2 × 120px） |
| 順番おぼえ | 約 440px | 320px |
| じゃんけん | 約 177px | 約 102px |

- 盤の大きさの式は `max(今の式, 縮める式)`（ことばにするは `min(今の式, 幅の式)`）で、基準の端末では今の式の値になる（6.6 の各項）
- ブラウザのバーで高さが減った基準の端末（例：1280×672）でも、めいろ（置き場所 約 383px ≧ 336px）・すうじタッチ・順番おぼえは最小の高さが置き場所に入る見込み。じゃんけんは置き場所が約 100px で最小の高さ（約 102px）とほぼ同じなので、実機で確認し、少しでもスクロールになるなら `--janken-hand-min` を下げる。トップと今日の成果は一覧が長いとスクロールする
- 実装のあと、1024×768・1280×800 で全画面の見た目を、変更前と見比べて確認する（7.2）

### 6.9 とけいよみ（未実装）の設計書に足すこと

`docs/design/clock-reading.md` の 6 章に、次を足す（実装のときに直す。8.3）。

- 中央（`.stage`）は時計の大きさを置き場所から決めるので、最小の高さ `min(320px, var(--board-max-height))` を付ける
- 縦向き：`.stage` を 1 列にし、時計（上）、正誤の表示と「次へ」（下）の順に並べる
- せまい画面：選択肢のボタン 3 つを縦 1 列（幅いっぱい）にする
- 時計の数字は絵の一部として時計と一緒に小さくなる（時計が 300px で約 42px。本文の基準 28px 以上）
- 回答したら `reveal([正誤の表示と「次へ」の列, .answer-row])`

## 7. テスト方針

### 7.1 自動テスト（Vitest）

| 対象 | 確かめること |
|---|---|
| `utils/scroll.ts` `hasMoreBelow` | 下の端までの残りが `threshold` より大きいときだけ `true`。ちょうど `threshold` のとき `false`。内容が画面より短いとき（`scrollHeight ≦ viewportHeight`）`false` |
| `utils/scroll.ts` `unionRange` | 空なら `null`。1 つならそのまま。複数なら最小の `top` と最大の `bottom` |
| `utils/scroll.ts` `revealScrollDelta` | 全部見えている → 0。下にはみ出す → 正の量で、スクロール後の `bottom` が `viewportHeight − margin` になる。上にはみ出す → 負の量。画面より高い → 上をそろえる量。`margin` の境目（ちょうど `margin` の位置）→ 0 |
| `maze/logic.ts` `toDisplayPosition`・`fromDisplayPosition` | `horizontal` はそのまま。`vertical` は x と y の入れかえ。2 回で元に戻る |
| `maze/logic.ts` `boardLayout` | `horizontal` の値が今の `boardBox`・飾りの位置と同じ（今の見た目が変わらないこと）。`vertical` の `box` の幅・高さが 4.2 の表どおり（初級 横 4 × 縦 3・中級 横 6 × 縦 4）。`startLabel` がスタートの真上の余白にあり、`shop`・`shopLabel`・`shopFruit` がゴールの真下の余白にあって盤の枠の中に入る |
| `maze/logic.ts` `toMazePoint`（vertical） | 表示のマス (row, col) の中心の画面の位置が、本来のマス (col, row) の中心になる。複数のシードで生成しためいろの、すべてのマスで確かめる |
| `maze/logic.ts` 壁の入れかえ | 複数のシードで生成しためいろで、`wallSegments` を `toDisplaySegment` で入れかえたものが、スタートの上・ゴールの下だけ外枠が開いている |
| `maze/logic.ts` 既存のテスト | すべてそのまま通る（`toMazePoint` の引数を足しても、`horizontal` の結果が変わらない） |
| `usePointerDrag`（任意） | 操作中に画面の幅が変わると取り消され、`onDrop`・`onTap` が呼ばれない。高さだけの変化では取り消されない |

- CSS の並び・大きさは自動テストでは確かめない（7.2 の目視の確認で行う）
- 終わったら `npm run type-check && npm run lint && npm run test && npm run build` がすべて通ること

### 7.2 目視の確認（Chrome の開発者ツールの端末表示＋今のタブレットの実機）

確認するサイズ（要件 3.9 に、ブラウザのバーで高さが減った基準の端末を足す）：

| 区分 | 横向き | 縦向き |
|---|---|---|
| スマホ（小さめ） | 640×360 | 360×640 |
| スマホ（ふつう） | 800×360 | 360×800 |
| スマホ（大きめ） | 915×412 | 412×915 |
| 小さいタブレット | 960×600 | 600×960 |
| 基準の端末 | 1024×768・1280×800 | 768×1024・800×1280 |
| 基準の端末（ブラウザのバーあり） | 1280×672・1024×640 | — |
| 大きいタブレット | 1366×1024 | 1024×1366 |

確かめること（全画面・全ゲーム・全レベル。判定前・やり直し・正解の表示のあと・ダイアログを出したとき）：

- [ ] 切れて見えない・押せない所がない
- [ ] 横にはみ出さない（開発者ツールで `document.documentElement.scrollWidth ≦ window.innerWidth`）
- [ ] 盤の外の文字・ボタンが基準（本文 28px・問題文 48px・ボタン 80px・間隔 24px）を下回らない
- [ ] 盤の中のカード・マス・ボタンが 48px・間隔 8px・文字 28px を下回らない
- [ ] ゲームの盤（めいろ・ことばにする・すうじタッチ・順番おぼえ）が 1 画面に収まる
- [ ] 基準の端末（1024×768・1280×800）では、全画面がスクロールなしで収まり、変更前と見た目が同じ（トップはゲームが 8 個まで）
- [ ] 内容が収まる画面ではスクロールせず、「﹀」の印も出ない。収まらない画面では印が出て、下の端までスクロールすると消える
- [ ] 次の問題・画面の切りかえで、いちばん上から表示される
- [ ] 回答後の正誤表示と「次へ」が画面に入る。順番おぼえで問題が出ると、盤全体が見えてから光る
- [ ] 問題の途中で向きを変えても、続きから解ける（めいろは盤の向きが変わっても、くだものが同じマスにいる）。ドラッグの途中で向きを変えると、ドラッグが取り消される
- [ ] めいろ・ことばにするで、盤のまわりのすき間からスクロールでき、盤の上でなぞってもスクロールしない
- [ ] 画面を下に引っぱっても再読み込みされない。ダブルタップで拡大されない
- [ ] ダイアログを出している間、後ろの画面がスクロールしない
- [ ] ホーム画面に追加したアプリが縦向きでも開ける

## 8. リスクと代替案

### 8.1 リスク

| リスク | 対策・代替案 |
|---|---|
| 実際に画面が切れている端末・画面がわからない（確認事項 #6） | 全画面を 7.2 のサイズで確認する。ブラウザのバーで高さが減った基準の端末（1280×672 など）を確認サイズに入れる。実装のあと、今のタブレットの実機で、もとの症状が直ったかを確認してもらう |
| せまい画面（360px）で、むずかしい足し算・引き算の式（「45 ＋ 38 ＝ ？」）が横幅にぎりぎり（約 306px／314px） | 答えの枠を 1.5em、間隔を `--space-xs` にする（6.5）。それでも入らない端末があれば、`＝` の前で 2 行に折り返す（「45 ＋ 38」／「＝ ？」）案を検討する |
| ことばにするで、カードが 50px 前後のとき、「ぎょ」など 2 文字のカードの文字（28px）がカードに入りきらない可能性 | 2 文字のカードは今も字間を詰めている（`palt`・`letter-spacing`）。入らない場合は、2 文字のカードだけ字間をさらに詰める |
| 「﹀」の印と影に気づかない、または押せるものと思って押してしまう | 押しても下の内容がそのまま押されるだけで、問題は起きない（印はボタンが少ない右下に置く）。試用で気づかれないようなら、「▽ 下にもあります」のような文字を出す案、または押すと 1 画面分下がるボタンにする案を検討する（要件の変更になるので確認する） |
| 低い画面のメディアクエリ（`max-height: 559px`）の高さが、アドレスバーの分だけ端末によって前後する | 境目のサイズでは、どちらの並びでも切れない作りにしてある（余白の違いだけ）。実機で確認する |
| `svh` を使うため、アドレスバーが隠れたとき、画面の下に少しすき間ができる | 並びが動かないことを優先する（要件 3.6-2）。すき間には背景の色が出るだけ |
| ホーム画面に追加済みのアプリは、`orientation` の変更がすぐ反映されない | Chrome がマニフェストの更新を確認したときに反映される。急ぐ場合は、ホーム画面のアイコンを消して追加し直す |
| 今日の成果の一覧の中のスクロールをやめるため、記録が多いと、上の「次の方に交代」がスクロールで隠れる | 画面全体のスクロールに 1 本化する（スクロールする場所が 2 つあると、なぞる場所によって動く所が変わり、わかりにくいため）。上へ戻るにはスクロールで戻る |
| スマホの横向きでは、上の段・回答がスクロールで隠れることが多い | 文字・ボタンを小さくしない決定（要件 7 章）のため受け入れる。盤は 1 画面に収める |
| めいろの縦長の盤は、横向きの盤と見た目が変わる（スタートが上） | スマホの縦向きだけ（ユーザー回答）。指示文（「おみせまで とどけてください」）は向きによらない |

### 8.2 採らなかった案

| 案 | 採らなかった理由 |
|---|---|
| `#app` の中にスクロールする箱を作る（アドレスバーが隠れない） | スマホの横向きでは高さが 360px 前後しかなく、アドレスバーが隠れてくれるほうが見える範囲が広い。文書のスクロールなら、画面が変わったときの位置の戻しを `router` に任せられる |
| 高さに `dvh` を使う | アドレスバーの出入りで枠の高さが変わり、盤の大きさがスクロールのたびに変わる |
| 画面の区分を JS（`useMediaQuery`）だけで見分け、コンポーネントを切りかえる | 並びの違いは CSS で書けるので、JS の分岐を増やさない。JS で見分けるのは、描く座標が変わるめいろだけにする |
| すうじタッチの縦長の並びを、ロジック（配置の生成）で作る | 表示だけの入れかえで済み、ロジックとそのテストを変えなくてよい |

### 8.3 実装の順番

1. **共通の仕組み**：`tokens.css`・`base.css`・`router`・`PageLayout`・`QuestionFrame`・`GamePlayView`・`BigButton`。`utils/scroll.ts`（テストを先に書く）・composable 3 つ・`ScrollMoreHint`・`usePointerDrag`。ここで全画面が「切れずにスクロールできる」状態になる
2. **共通画面と部品**：`ConfirmDialog`・`AnswerFeedback`・`TopView`・`LevelSelectView`・`QuestionCountView`・`ResultView`・`TodayView`
3. **ゲーム**：add-sub → calc-sign → janken → word-sort → order-memory → number-touch → maze（めいろは `logic.ts` のテストを先に書く）
4. **PWA**：`vite.config.ts` の `orientation`
5. **文書**：1.2 の文書を直す（要件書の確認事項への回答の記入、全体要件・ルール・スキル・エージェント・とけいよみの設計書）
6. **確認**：7.2 の目視の確認、`npm run type-check && npm run lint && npm run test && npm run build`

## 9. 実装時の変更（2026-12-21。ユーザー了承済み）

実装後に開発者ツールの端末表示（14 サイズ）で測ったところ、次の所で画面が横にはみ出したため、設計を変えた。変更後、14 サイズすべてで横のはみ出しがなく、基準の端末（1024×768・1280×800）の見た目・大きさは変わらないことを確認した。

| # | はみ出した所 | 変更 |
|---|---|---|
| 1 | スマホの横向き（幅 640〜915px）で、上の段（問題番号・指示文・やめる）が横 1 行に入らない。設計では「横幅は足りる」としていたが、指示文の長いことば（例：「えらんでください」）を含めると入らなかった | 上の段・見出しの段を 2 行にする条件を、`(orientation: portrait)` から `(orientation: portrait), (max-width: 999px)` に広げる（`QuestionFrame`・`PageLayout`） |
| 2 | スマホの横向きで、足し算・計算のきごうの選択肢と「次へ」が横 1 列に入らない | 「次へ」を下の行に出す条件を #1 と同じにする（`AddSubPlay`・`CalcSignPlay`） |
| 3 | タブレットの縦向き（768×1024）で、式の文字が画面の高さから決まり 128px になり、式が約 900px になる | 縦向きでは `--font-size-equation: clamp(56px, 9vw, 128px)`（768px 幅で約 69px）。せまい画面は 6.3 のとおり |
| 4 | 640×360 で、レベル・問題の数のボタン 3 つ（最小幅 200px）が横 1 列に入らない | `flex-wrap: wrap` で 2 段に折り返す（`LevelSelectView`・`QuestionCountView`） |
| 5 | 長いことばの最小の幅で、枠の列が画面の幅より広がる | `QuestionFrame`・`PageLayout` の列を `grid-template-columns: minmax(0, 1fr)` にし、画面の幅より広げない |

設計の範囲で直したこと（設計の意図どおりに動かすための実装の工夫）：

- **すうじタッチの盤の高さ**：置き場所の高さが `min-height` だけで決まるとき（スマホなど）、中のボタンがすべて絶対配置のため、位置を決める `cqh` が 0 になり、ボタンが下限の 48px に張り付いた。最小の高さを `flex-basis` にも入れて直した（`flex: 1 0 var(--board-min-height)`）
- **盤の中の数字**：すうじタッチ・順番おぼえで盤を小さくしたとき、2 けたの数字がボタンからはみ出したため、文字も `max(--board-font-min, min(--font-size-choice, ボタン × 0.6))` で小さくする（基準の端末では今と同じ大きさ）
- **せまい画面の式**：Mac の文字の形では「71 − 35 ＝ ？」が幅 360px にわずかに入らなかった。8.1 の代わりの案どおり、入らないときは「＝」の前で 2 行に折り返す（「＝」と答えの枠は離さない）。Android の文字の形では 1 行に入る見込み
- **めいろの 1 マスの基準**：置き場所の最小の高さに使う 80px を、トークン `--maze-cell-standard` にした

レビュー（コード・高齢者向け UI）の指摘で直したこと（設計の範囲、または上の #1 と同じ考え方）：

- **結果画面**：ボタン 3 つを縦に並べる条件を `(orientation: portrait), (max-width: 999px)` にそろえる（640×360 で横にはみ出したため。#1 と同じ考え方）
- **今日の成果**：1 件を 2 行にする条件を `(orientation: portrait), (max-width: 999px)` にし、せまい画面では 3 行（ゲーム名／成績／「途中まで」）にする（成績の文が「途中まで」の印に隠れたため）
- **見出しの段（せまい画面）**：「もどる」と右端の操作が 1 行に入らないとき（今日の成果の「トップへ」と「次の方に交代」）は、右端の操作を次の行に出す（`flex-wrap`）。タイトルはいちばん下
- **レベル選択**：ボタン 1 つの基準の幅を「見出しの文字 5 文字（むずかしい）が入る幅」にし、縦向きのタブレットでは 2 段に折り返す（「むずかし／い」と切れたため）
- **続きがあることの印**：白い円をやめ、線で描いた「﹀」の形だけにする（押せるボタンに見えたため。文字の「﹀」は端末によって出ないことがあるため）
- **確認ダイアログ**：低い画面では余白を詰める。文は `word-break: auto-phrase`
- **折り返し**：トップの説明・レベルの見出しと説明・結果のメッセージ・今日の成果のゲーム名に `word-break: auto-phrase`
- **すうじタッチ**：✓ の丸もボタンに合わせて小さくする
- **`useRevealInView`**：`reveal` は要素の代わりに要素を返す関数を受け取り、DOM の更新のあとに評価する（`v-if` で出る行・`v-if`／`v-else` で入れかわる行を、更新の前に読んでしまっていたため）
- **めいろ**：なぞる間は、なぞり始めの盤の向きを使い続ける
- 縦に並べたボタンの最大の幅を、トークン `--stacked-button-max-width` にした
- **回答後のスクロール（ユーザー回答）**：`revealScrollDelta`・`reveal` に `prefer`（`'top'`／`'bottom'`）を足し、足し算・引き算・計算のきごうで正誤が決まったときは `'bottom'`（「次へ」を優先）にする。やり直しのときは今までどおり `'top'`（6.7）

## 10. Chrome のヘッダーで低くなったタブレットの横向き（2026-12-22 追加）

実機で測ると、Chrome のヘッダーが約 2.7cm あり、使えるのは縦 11.3cm × 横 21cm だった（要件 10.3 #18）。CSS 上の幅は端末でちがうため、960〜1280px の幅で縦横比 21：11.3 の 4 サイズ（960×517・1024×551・1138×612・1280×689）を確認サイズにする。

**区分**：`(orientation: landscape) and (min-width: 950px) and (max-height: 719px)`（TS は `SHORT_TABLET_QUERY`）。高さ 559px 以下では「低い画面」にも当たるので、そのあとに書いて上書きする。

| 変更 | 内容 |
|---|---|
| 上の段を 2 行にする幅 | 999px 以下 → **949px 以下**（幅 960px のタブレットは 1 行。スマホの横向きは 932px までなので今までどおり 2 行）。この文書の 999px は 949px と読みかえる |
| 高さの単位 | `tokens.css` の `vh` をすべて `svh` にする（Android の Chrome の `vh` はヘッダーが隠れたときの高さで、実際に使える高さより大きい） |
| 余白・見出し | 上下の余白・問題の枠の内側・段の間を 8px、見出しの文字を本文と同じ大きさ（28px 以上）にし、指示文が 2 行でも上の段を 80px に収める |
| 盤の最小の高さ | めいろ 1 マス 68px、すうじタッチ・順番おぼえ 76px、点図形のまね 60px、時計 240px、まちがいさがし 200px（置き場所が足りないときの下限。広ければ大きくなる） |
| お買い物計算 | テンキーを 4 列 × 3 段（右はしに 0・1つ けす・ぜんぶ けす）。硬貨の絵を小さくする。2 回とも不正解のときの式は、下の段のこたえ欄と入れかえて出す |
| しわけ | 箱を左に縦に積み、品物を右に 3〜4 列で並べる |

- ボタンの高さ 80px・ボタンの間隔 24px・文字 28px の下限は変えない（盤の中は、盤が入らないときの例外の範囲）
- トップ（ゲームの一覧）と今日の成果（記録の一覧）は、一覧のため今までどおりスクロールする
- 問題画面の上の段（問題番号・指示文・「やめる」）は、全ゲーム・全端末で高さ 60〜72px（`--frame-header-height`）・文字 24〜30px（`--font-size-frame-header`）に小さくし、その分を問題に使う（2026-12-22 ユーザー決定）。上の表の「上の段を 80px に収める」はこれに置きかえる
- **さらに変更（2026-12-23 ユーザー決定）**：全ゲームの上の段を、まちがいさがしと同じ高さ 32〜38px・文字 20〜24px にする。せまい画面（スマホの縦向き）だけは高さ 60px・文字 24px のまま。ボタンの当たり判定は上下左右に 8px 広げる
