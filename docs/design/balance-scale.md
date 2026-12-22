# 設計書：てんびん（`balance-scale`）

- 作成日：2026-12-22（同日、絵を皿まで動かして置く遊び方に合わせて全体を書き直した）
- 要件書：`docs/requirements/balance-scale.md`
- 状態：確定（要件書の確認事項 #13〜#16 は、ユーザーが案を見たうえで実装へ進んだため、案のとおりとした。2026-12-22 実装）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/balance-scale/types.ts` | 新規 | レベル・物・問題・盤の状態の型 |
| `src/games/balance-scale/data.ts` | 新規 | 物の一覧（要件書 5 章） |
| `src/games/balance-scale/data.test.ts` | 新規 | データの条件のテスト |
| `src/games/balance-scale/logic.ts` | 新規 | 問題生成・盤の操作・傾き・判定・離した位置の判定 |
| `src/games/balance-scale/logic.test.ts` | 新規 | 上のテスト（先に書く） |
| `src/games/balance-scale/components/BalancePiece.vue` | 新規 | 丸い物 1 つ（絵文字と名前）の見た目 |
| `src/games/balance-scale/components/BalanceBoard.vue` | 新規 | てんびん（棒・皿・支え）と、皿の案内・のった物 |
| `src/games/balance-scale/BalanceScalePlay.vue` | 新規 | 問題画面。状態とドラッグを持つ |
| `src/games/balance-scale/BalanceScalePlay.test.ts` | 新規 | 操作と画面の流れのテスト |
| `src/games/balance-scale/BalanceScalePicture.vue` | 新規 | トップ画面の絵 |
| `src/games/balance-scale/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | `GAMES` の最後に `balanceScaleGame` を追加 |
| `src/assets/styles/tokens.css` | 変更 | てんびんのトークンを追加（6.2） |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵の行を追加（実装のとき） |
| `docs/licenses.md` | 変更 | てんびんの絵（自作）の行を足し、メモの絵文字の項にこのゲームの絵文字を足す（実装のとき） |

- 共通部品・composable・共通画面は変更しない
- `src/games/index.ts` と `tokens.css` は、ほかのゲームの作業でも変わっている途中。実装のときに最新の内容を読み直してから足す

## 2. コンポーネント構成

```
BalanceScalePlay.vue
└── QuestionFrame（共通。spaced）
    ├── default スロット
    │   ├── BalanceBoard（:key に問題の番号）
    │   │   ├── 支え・棒（div。aria-hidden）
    │   │   └── div.side × 2（皿と柱ごと上下に動く）
    │   │       └── div.slot（置く場所）… 案内 または BalancePiece
    │   └── p.sr-only[role=status]（読み上げ）
    ├── feedback スロット
    │   └── AnswerFeedback（共通）
    └── answer スロット
        ├── div.tray（置き場。BalancePiece × 2）→ 判定後は BigButton「次へ」／「結果を見る」
        └── div.ghost（ドラッグ中の物。BalancePiece）
```

- 使う composable：`usePointerDrag`（タップとドラッグの見分け）・`useAutoNext`・`useRevealInView`・`useTapGuard`（`locked` を見る）
- **置き場を answer スロットに置く**：判定後に同じ場所で「次へ」に入れかえられ、その分てんびんと丸い絵を大きくできる
- 物が 2 つのスロットをまたいで動くので、`usePointerDrag` は `BalanceScalePlay` が 1 つだけ持つ
- `BigButton` は物に使わない。押してから約 0.2 秒待って処理するため、ドラッグと両立できない（ことばにする・しわけと同じ）
- ghost は `position: fixed`。`container-type` や `transform` の付いた要素の中に置くと位置がずれるため、`BalanceBoard` の外に置く

### props・emits

| コンポーネント | props | emits・公開 |
|---|---|---|
| `BalanceScalePlay` | `GamePlayProps`（共通） | `GamePlayEmits`（共通） |
| `BalanceBoard` | `question`、`state: BalanceState`、`guide: boolean`（案内を出す）、`hoveredPan: BalanceSide \| null`、`draggingId: string \| null`、`decided: boolean`、`bindPiece`・`bindPan`（ポインターのリスナーを返す関数） | `defineExpose({ panRects })`（皿の置く場所の今の位置） |
| `BalancePiece` | `item: BalanceItem`、`state: 'idle' \| 'selected' \| 'placed' \| 'dragging'`、`marked: boolean` | なし |
| `BalanceScalePicture` | なし | なし |

### 2.1 画面の状態

| Phase | 物の操作 | てんびん | 正誤の記号 | 下の段 |
|---|---|---|---|---|
| `placing` | できる | 水平、または 1 つ目のほうへ少し傾く | なし | 置き場 |
| `correct` | できない | 右へ大きく傾く。重い物に輪 | ○ | 次へ |
| `revealed` | できない | 左へ大きく傾く。重い物に輪 | △（`auto-hide`） | 次へ |

- 2 つ目を置いたら、**傾き始めるのと同時に** 判定して ○・△ を出す。傾きは 0.6 秒で終わるので、自動で進む 2 秒のうち 1.4 秒は止まった姿を見られる
- 操作できるのは `phase === 'placing' && !locked`（`locked` は、自動で進んだ直後にタップを受け付けない時間のため）
- 次の問題では `:key` で `BalanceBoard` を作り直し、最初から水平で出す
- 置き場から物がなくなっても、もう 1 つの物の位置は動かさない（空いた所は場所だけ残す）

### 2.2 皿の案内

- `guide` は「ドラッグ中」または「物を選んでいる」とき true。離す・置く・選ぶのをやめると false
- 物ののっていない皿に、点線の枠と文字「おもいのは ここ」（右）・「かるいのは ここ」（左）を出す。1 つ目に置いた物を動かしている間は、その物のいた皿にも出す
- 案内はどちらの物でも同じ。`BalanceBoard` には「どちらを掴んでいるか」で変わる表示を作らない
- 案内の枠は皿の置く場所と同じ大きさなので、出ても消えてもまわりは動かない
- `hoveredPan` の皿は枠を実線の太線にする。離したときと同じ関数（4 章の `resolvePan`）で決めるので、見えているとおりの皿に入る

### 2.3 操作の流れ

| 操作 | 動き |
|---|---|
| 物をタップ | `toggleSelect`（選ぶ・やめる・選び直す） |
| 皿をタップ | 選んだ物があり、皿があいていれば `placeItem`。なければ何もしない |
| 置き場をタップ | 選んだ物が皿にあれば `returnToTray`。皿の物を選んでいる・動かしている間は、戻せる場所を点線で囲む（実装時に追加） |
| 物をドラッグして離す | `resolvePan` が皿を返せば `placeItem`、`null` なら `returnToTray` |

- `placeItem` のあと `isComplete` なら判定する。`answer` を 1 回だけ出し、`phase` を変え、`useRevealInView` でてんびんと「次へ」を画面に入れる（`prefer: 'bottom'`）

### 2.4 読み上げ

- `AnswerFeedback` は共通のまま。`answer` は渡さない
- `role="status"` の見えない文字：1 つ目を置いたら「（物）を のせました」、判定したら「おもいのは「ぞう」です」
- 絵文字は `aria-hidden="true"`。皿には `aria-label`「みぎの さら」「ひだりの さら」を付ける

## 3. 型定義

```ts
// src/games/balance-scale/types.ts

export type BalanceLevelId = 'easy' | 'normal' | 'hard'

export type BalanceSide = 'left' | 'right'

export interface BalanceItem {
  /** 英字の ID（kebab-case） */
  readonly id: string
  /** 画面に出す名前（ひらがな） */
  readonly name: string
  /** 端末の絵文字フォントで表示する */
  readonly emoji: string
  /** おおよその重さ（g）。くらべるためだけに使い、画面には出さない */
  readonly weight: number
  /** 種類によって重さが大きくちがう物（いぬ）。むずかしいでは使わない */
  readonly variable?: boolean
}

/** 組み合わせ（重いほう・軽いほう） */
export interface BalancePair {
  readonly heavier: BalanceItem
  readonly lighter: BalanceItem
}

/** 1 問分のデータ */
export interface BalanceQuestion extends BalancePair {
  /** 置き場の並び（左から） */
  readonly tray: readonly [BalanceItem, BalanceItem]
}

/** 盤の状態。物は ID で持つ */
export interface BalanceState {
  readonly pans: Readonly<Record<BalanceSide, string | null>>
  readonly selected: string | null
}

/** 皿の置く場所の、画面上の位置 */
export interface PanPlace {
  readonly side: BalanceSide
  readonly rect: Rect // src/utils/pointer.ts
}
```

### データ（`data.ts`）

`BALANCE_ITEMS: readonly BalanceItem[]`（19 個）。名前と重さは要件書 5 章のとおり。

| id | 絵文字 | id | 絵文字 | id | 絵文字 |
|---|---|---|---|---|---|
| `train` きしゃ | 🚂 | `cat` ねこ | 🐈 | `glasses` めがね | 👓 |
| `elephant` ぞう | 🐘 | `rabbit` うさぎ | 🐇 | `strawberry` いちご | 🍓 |
| `car` じどうしゃ | 🚗 | `umbrella` かさ | ☂️ | `pencil` えんぴつ | ✏️ |
| `cow` うし | 🐄 | `apple` りんご | 🍎 | `maple-leaf` もみじ | 🍁 |
| `pig` ぶた | 🐖 | `carrot` にんじん | 🥕 | `butterfly` ちょうちょ | 🦋 |
| `bicycle` じてんしゃ | 🚲 | `mandarin` みかん | 🍊 | | |
| `dog` いぬ（`variable`） | 🐕 | `egg` たまご | 🥚 | | |

- 今の Android の Chrome で表示できる見込み（実機で確かめる。8 章）
- ☂️・✏️ は、白黒の記号で出ないよう、カラー表示の指定（U+FE0F）を付けて書く

## 4. ゲームロジック（純粋関数）の仕様

### 定数（`logic.ts`）

| 定数 | 値 | 内容 |
|---|---|---|
| `LEVEL_RATIOS` | easy `{ min: 100, max: Infinity }`／normal `{ min: 10, max: 100 }`／hard `{ min: 3, max: 10 }` | 重さの比の範囲（`min` 以上・`max` 未満） |
| `HEAVY_SIDE` | `'right'` | 重い物を置く皿 |
| `MAX_QUESTION_COUNT` | 15 | 出題数の上限。これより多いと、条件を守る並びを探しきれないことがある（実装時に追加） |
| `MAX_ITEM_USES` | 3 | 1 回のプレイで同じ物を出してよい回数 |
| `MAX_SAME_SIDE_IN_A_ROW` | 2 | 置き場で重い物が同じ側に続いてよい数 |
| `FIRST_TILT` | 0.5 | 1 つだけのっているときの傾き（2 つのときを 1 とする） |
| `DROP_MARGIN_PX` | 24 | 皿の当たり判定を広げる量（しわけと同じ） |

### 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toBalanceLevel` | `level: string \| null` | `BalanceLevelId` | 不正な値・null は `easy` |
| `listPairs` | `level` | `BalancePair[]` | 重さの比がレベルの範囲に入る組。hard は `variable` の物を除く |
| `generateQuestions` | `level, count, random: RandomFn = Math.random` | `BalanceQuestion[]` | 下の手順。`count` が 0 以上の整数でない・`MAX_QUESTION_COUNT` より多いときは `RangeError` |
| `createEmptyState` | なし | `BalanceState` | どちらの皿もあき、何も選んでいない |
| `toggleSelect` | `state, itemId` | `BalanceState` | 同じ物なら選ぶのをやめる。別の物なら選び直す |
| `placeItem` | `state, itemId, side` | `BalanceState` | あいている皿に置き、選んだ状態を解除する。もう一方の皿にいたら、そちらをあける。ほかの物がのっている皿なら `returnToTray` と同じ |
| `returnToTray` | `state, itemId` | `BalanceState` | 物を皿から外し、選んだ状態を解除する |
| `isComplete` | `state` | `boolean` | 両方の皿に物がある |
| `isCorrect` | `question, state` | `boolean` | 右が `heavier`、左が `lighter` |
| `tiltOf` | `question, state` | `number` | −1〜1。正の値は右が下がる。0 個は 0、1 個はその側へ `FIRST_TILT`、2 個は実際に重いほうへ 1 |
| `resolvePan` | `center: Point, finger: Point, origin: Rect \| null, pans: readonly PanPlace[], margin: number` | `BalanceSide \| null` | 下の手順 |

**`resolvePan`**（離した位置から皿を決める）：動かしている物は指より 48px（`DRAG_LIFT_PX`）上に出るので、物の中心と指の位置の両方を使う。

1. 置き場から動かした物で、指がまだ元の場所の上なら `null`（小さい画面で、手の震えだけで置いてしまうのを防ぐ）
2. 物の中心か指の位置が、皿の置く場所を `margin` だけ広げた枠に入っていれば、その皿
3. 両方の皿に当てはまるときは、物の中心に近いほう。どれにも当てはまらなければ `null`

ほかの物がのっている皿は、呼ぶ側（`BalanceScalePlay`）が `pans` から除く（2 つの皿の間で離したとき、あいている皿に入るように）。

皿にのっている物を動かすときは `origin` を `null` にし、1 の判定をしない（少し動かしただけなら、2 で元の皿に戻る）。

### `generateQuestions` の手順

1. `shuffle(listPairs(level), random)` で候補を並べる
2. 前から順に、次をすべて満たす組を 1 つずつ選ぶ
   - まだ使っていない
   - 直前の問題と同じ物を含まない
   - 2 つの物とも、使った回数が `MAX_ITEM_USES` 未満
3. 選べる組がなくなったら、1 つ前の選び方に戻って次の候補を試す（バックトラック）
4. `count` 個そろったら、置き場で重い物を出す側を `pickOne` で決める。直前の 2 問が同じ側なら、反対の側にする

乱数は 1 と 4 だけで使うので、乱数が固定値でも必ず終わる。1〜3 を試作し、15 問をシード 2 万通りと固定値の乱数で作って確かめた（作れなかった回数はどのレベルも 0。試した手数は最大 16 で、最小の 15 とほぼ同じ）。

## 5. 状態管理（Pinia）との関わり

- ゲームからストア・`sessionStorage`・ルーターは触らない
- 2 つ目を置いたときに `answer` を 1 回だけ出す（正解なら true）
- 最後の問題で「結果を見る」を押したとき、または正解して自動で進むときに `finish` を 1 回だけ出す（`finished` で二重を防ぐ）
- `useAutoNext(() => phase.value === 'correct', next)`。`revealed` では自動で進まない

## 6. 画面レイアウト（上から下への配置）

### 6.1 配置

```
┌───────────────────────────────────────────────┐
│ 3問目／10問   おもいのは みぎ、                  │ 上
│               かるいのは ひだりへ       [やめる] │
├───────────────────────────────────────────────┤
│     ┌┄┄┄┄┄┄┄┄┐        ┌┄┄┄┄┄┄┄┄┐           │ 中央
│     ┊かるいのは┊        ┊おもいのは┊           │
│     ┊  ここ   ┊        ┊  ここ   ┊           │
│     ════╤════          ════╤════           │
│         └────────┬────────┘                  │
│                  △                             │
├───────────────────────────────────────────────┤
│          （ねこ）          （ぞう）             │ 下 → 判定後は［ 次へ ］
└───────────────────────────────────────────────┘
```

- どの画面の区分でも、皿も置き場も左右に並べる
- 皿・柱・のった物は 1 つのまとまり（`.side`）として、傾けずにまっすぐ上下へ動かす。棒だけを回す

### 6.2 大きさ

`tokens.css` に追加するもの：

```css
/* ---- てんびん ---- */
/* 丸い物の直径。てんびんと置き場の 2 段が 1 画面に収まる大きさ */
--balance-piece-size: clamp(88px, 50svh - 218px, 170px);
/* 物の名前と、皿の案内の文字 */
--font-size-balance-name: var(--font-size-body);
--font-size-balance-guide: var(--font-size-heading);
/* 皿の最大の幅と、皿の間隔 */
--balance-pan-max-width: 300px;
--balance-pan-gap: var(--space-button-gap);
/* 皿・棒の厚みと、支えの下の余裕 */
--balance-plate-height: 10px;
--balance-beam-height: 12px;
--balance-foot-clearance: 12px;
/* 傾きの角度と、その sin（上下に動く量の計算に使う。角度を変えたら一緒に直す） */
--balance-tilt-angle: 10deg;
--balance-tilt-ratio: 0.174;
--duration-balance-tilt: 600ms;
/* 棒・皿・柱。白地とのコントラスト 9.7:1 */
--color-balance-frame: var(--color-text-sub);
/* 支え。5.3:1 */
--color-balance-foot: var(--color-border);
```

画面の区分ごとの上書き（この順に書く）：

| 区分 | 上書き |
|---|---|
| 縦向き `(orientation: portrait)` | `--balance-piece-size: clamp(80px, 50svh - 260px, 170px)`（上の段が 2 行になるため） |
| せまい画面 `(max-width: 599px)` | `--font-size-balance-name`・`--font-size-balance-guide` を `--font-size-small`、`--balance-pan-gap: var(--board-gap-min)` |
| 低い画面 `(max-height: 559px)` | `--balance-piece-size: 64px`、`--balance-pan-max-width: 240px` |
| `prefers-reduced-motion` | `--duration-balance-tilt: 0ms` |

`BalanceBoard` は `container-type: inline-size` にし、中の `.scale` で計算する。

```
皿の幅 w        = min((100cqw − 皿の間隔) ÷ 2, 皿の最大の幅)
棒の片側 arm    = (w ＋ 皿の間隔) ÷ 2
動く量 d        = arm × --balance-tilt-ratio
置く場所の高さ h = 丸の直径 ＋ 名前 1 行
全体の高さ      = h ＋ d × 3 ＋ 皿 ＋ 棒 ＋ 余裕
```

- `d × 3` の内訳：上がる分 1、柱の長さ 1（棒が傾いても皿に当たらない長さ）、下がる分 1。傾きの分の場所を最初から含むので、傾いてもまわりは動かない
- `tiltOf` の値を CSS 変数 `--tilt` で渡し、`.side` は `translateY(d × ±tilt)`、棒は `rotate(角度 × tilt)`。`transform` だけを動かす
- 丸の中の絵文字の `font-size` は直径の 0.55 倍
- 置き場の 2 つの物の間隔は `clamp(24px, 12vw, 140px)`
- `touch-action: none` は `BalancePiece` にだけ付ける

### 6.3 1 画面に収まる根拠

実装した画面を Chromium のタッチ操作で動かして測った。

| 画面 | 画面のスクロール | 丸の直径 | 皿の置く場所（幅×高さ） | てんびん＋置き場の高さ |
|---|---|---|---|---|
| 1024×768 | なし | 166px | 300×203 | 625px |
| 1024×670（ブラウザのバーで減ったとき） | なし | 117px | 300×154 | 531px |
| 1280×800 | なし | 170px | 300×214 | 632px |
| 768×1024 | なし | 170px | 300×206 | 804px |
| 960×600 | 21px | 88px | 300×124 | 439px |
| 600×960 | なし | 170px | 237×206 | 696px |
| 360×640 | なし | 80px | 153×116 | 389px |
| 360×800 | なし | 140px | 153×176 | 542px |
| 412×915 | なし | 170px | 179×206 | 653px |
| 640×360 | 203px | 64px | 240×100 | 342px |
| 800×360 | 156px | 64px | 240×100 | 342px |

- 基準の端末ではスクロールしない。どの画面でも横にはみ出さない
- どの画面でも「てんびん＋置き場」は画面の高さより小さいので、**動かすときに両方が一緒に見える**。横向きのスマートフォンだけは、指示文を読んだあとに下へスクロールしてから動かす
- 案内の文字（「おもいのは」）は、いちばんせまい 360px でも枠の中に 1 行で入る（140px／147px）
- 置き場を「次へ」に入れかえても、てんびんの位置は動かない

### 6.4 見た目

- 丸：白地に青い枠と下の影（めいろのくだものと同じ「掴めるもの」の見た目）。皿にのったら影をなくす
- 選んだ物：太い枠・うすい青の地・少し持ち上がる
- 動かしている物：名前に白い地を付ける（案内の文字と重なっても読めるように。実装時に追加）
- 判定後の重い物：`--color-correct` の太い枠と、その内側にもう 1 本の輪（外側に描くと名前に重なるため、実装時に変更）
- 皿の案内：`--color-primary` の点線の枠・`--color-card-selected-bg` の地・太字

### 6.5 トップ画面の絵

- 左の皿に 🐈、右の皿に 🐘 が丸の中に入ってのり、右へ傾いたてんびんの SVG（`viewBox="0 0 320 180"`）。遊び方（重いほうが右）とそろえる
- 絵文字は `MazePicture` と同じく SVG の `text` と `--font-family-emoji` で描く

### 6.6 ゲームの定義（`index.ts`）

| 項目 | 値 |
|---|---|
| `id`／`title` | `balance-scale`／てんびん |
| `description` | おもい ものと かるい ものを てんびんに のせます |
| レベル | やさしい「おもさが ぜんぜん ちがう」／ふつう「おもさが かなり ちがう」／むずかしい「おもさが すこし ちかい」 |
| `questionCounts`・`scoreLabel` | 省略（共通の 5・10・15 問、「正解」） |

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | 名前がひらがなだけ・5 文字以内／ID・名前・絵文字に重複なし／重さが 0 より大きく、同じ重さがない |
| `listPairs` | 98・39・21 組。比が範囲内（ちょうど 3・10・100 倍は、その値から始まるレベルに入る）／むずかしいに いぬ がない |
| `generateQuestions` | レベル 3 つ × 出題数 5・10・15 × シード 100 個で：問題数／同じ組がない／同じ物は 3 回まで／続けて同じ物が出ない／置き場の同じ側に重い物が 3 問続かない。同じシードなら同じ結果。0 問は空。負・小数・上限をこえる数は `RangeError`。乱数が 0 固定・0.999 固定でも作れる |
| 盤の操作 | 置く・もう一方の皿へ移す・戻す・ふさがった皿には置けない・選ぶとやめる。元の状態を書き換えない |
| `tiltOf` | 0 個で 0／1 個は、重い物でも軽い物でもその側へ同じ量／2 個は、正しい置き方で右・逆の置き方で左 |
| `resolvePan` | 皿の中・すぐ近く・遠く・元の場所の上・2 つの皿の間 |
| `BalanceScalePlay.test.ts` | タップだけ・ドラッグだけのそれぞれで、2 つ置いて正解できる |
| 〃 | 掴む・選ぶと案内が両方の皿に出て、離す・やめると消える。どちらの物を掴んでも案内が同じ |
| 〃 | 1 つ置いただけでは `answer` を出さない。置き直せる。皿の外で離すと置き場に戻る |
| 〃 | 正解 → `answer(true)` が 1 回・○・輪・約 2 秒で次へ。逆の置き方 → `answer(false)` が 1 回・左へ傾く・△ が消える・もう動かせない・自動で進まない |
| 〃 | 次の問題は水平・置き場に 2 つ。最後の問題で `finish` が 1 回だけ出る |
| 画面の確認 | 6.3 の大きさで、横にはみ出さない・案内が枠に入る・基準の端末でスクロールしない。動きを減らす設定で動かない。実機で指で動かせる |

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 右と左の約束を、重さとは別に覚える必要がある（重さは合っているのに左右をまちがえる） | 指示文をいつも出し、掴んでいる間は皿にも案内を出す。左右は問題ごとに入れかえない |
| 2 つ目を思わぬ皿に落とすと、その場で判定される | 2 つ目を置けるのは残った 1 つの皿だけなので、答えは 1 つ目を置いたときに決まる。1 つ目は置き直せるので、試用で多ければ「こたえあわせ」ボタンを足す |
| 不正解のとき、重い物が「軽いほう」の皿に残り、正しい置き方が見えない | 傾きと輪で重いほうを伝える。わかりにくければ、正しい置き方になるまで置き直してもらう形にする（要件書の確認事項 #13） |
| 物のおおよその重さは資料で確かめていない | 差が 3 倍以上の組だけを出すので、多少ずれても答えは変わりにくい。実装のあと、むずかしいの 21 組の一覧をセラピストに見てもらう |
| 絵文字が、端末によって何の絵かわかりにくい・出ない（特に めがね・かさ・きしゃ） | 名前を必ず一緒に出す。実機で 19 個を確かめ、わかりにくい物は差し替える（`BalancePiece` の中だけの変更で済む） |
| 物を外すと、むずかしい（21 組）で 15 問作れなくなる | `logic.test.ts` で気づける。足りなければ重さの近い物を足す |
| 1 つ目を置いて傾いている途中に、次の物を離す | 皿の位置は離した瞬間に測る（`panRects`）ので、見えている皿に入る |
| 絵がどれも同じ大きさで、ちょうちょが ぞうと同じくらいに見える | 実際の比では小さい物が見えないため、受け入れる。名前で見分けられる |
