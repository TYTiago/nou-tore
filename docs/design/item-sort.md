# 設計書：しわけ（`item-sort`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/item-sort.md`
- 状態：確定（2026-12-22 実装）

## 0. 前提（要件書の確認事項への回答）

2026-12-22 の回答。要件書への反映は実装のときに行う（1 章）。

| # | 内容 | 決まったこと |
|---|---|---|
| 5・6 | 箱と品物の見せ方 | 箱が上、品物が下。全レベルで、絵の下に名前を書く |
| 7 | スワイプのしかた | 箱の上（すぐ近くを含む）で離したら入る。途中で離したら元の場所に戻る |
| 8・12 | 箱と品物の数 | やさしい 2 箱・4 個／ふつう 3 箱・6 個／むずかしい 3 箱・8 個（どの端末でも同じ） |
| 9 | 品物の一覧 | 「ちょうつがい」をなくし、ぶひんは「ねじ・はぐるま・ばね」の 3 つにする（9 種類・37 個）。ほかは案のとおり |
| 10・11 | クリアの数え方、トップ画面の絵 | 質問のときに「案のとおりで進める」と示し、変更の希望なし |

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/item-sort/types.ts` | 新規 | レベル・品物・種類・問題・盤の状態の型 |
| `src/games/item-sort/constants.ts` | 新規 | レベルごとの設定、出題数、指示文、離した位置の余裕 |
| `src/games/item-sort/data.ts` | 新規 | 品物と種類の一覧、箱の組み合わせ |
| `src/games/item-sort/data.test.ts` | 新規 | データの条件のテスト |
| `src/games/item-sort/logic.ts` | 新規 | 問題生成・判定・盤の操作・離した位置の判定 |
| `src/games/item-sort/logic.test.ts` | 新規 | 上のテスト（先に書く） |
| `src/games/item-sort/itemShapes.ts` | 新規 | 品物 37 個の絵のデータ（自作の SVG の図形） |
| `src/games/item-sort/components/ItemIcon.vue` | 新規 | 品物の絵 1 つを描く |
| `src/games/item-sort/components/SortPiece.vue` | 新規 | 品物 1 個（絵と名前）の見た目 |
| `src/games/item-sort/components/SortBoxCard.vue` | 新規 | 貼り紙の付いた箱 1 つの見た目 |
| `src/games/item-sort/components/ItemSortBoard.vue` | 新規 | 箱と品物を並べ、タップとドラッグを受ける盤 |
| `src/games/item-sort/components/ItemSortBoard.test.ts` | 新規 | タップとドラッグのテスト |
| `src/games/item-sort/ItemSortPlay.vue` | 新規 | 問題画面 |
| `src/games/item-sort/ItemSortPlay.test.ts` | 新規 | 画面の流れのテスト |
| `src/games/item-sort/ItemSortPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/item-sort/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | `GAMES` の最後に `itemSortGame` を追加 |
| `src/assets/styles/tokens.css` | 変更 | しわけのトークン（箱・貼り紙・品物の絵の色、箱の高さ）を追加 |
| `docs/licenses.md` | 変更 | 「品物の絵（しわけ）」の行を追加（自作の SVG） |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵の行を追加 |
| `docs/requirements/item-sort.md` | 変更 | 0 章の回答を記入し、品物の一覧（5.1）を直して「確定」にする |

- 共通部品・composable・共通画面は変更しない

## 2. コンポーネント構成

```
ItemSortPlay.vue
└── QuestionFrame（共通。spaced）
    ├── default スロット
    │   ├── ItemSortBoard（:key で問題ごとに作り直す）
    │   │   ├── ul.boxes
    │   │   │   └── SortBoxCard × 2〜3
    │   │   │       └── ItemIcon（貼り紙の絵（やさしいだけ）・入った品物）
    │   │   ├── ul.pieces
    │   │   │   └── SortPiece × 4〜8
    │   │   │       └── ItemIcon
    │   │   └── div.ghost（ドラッグ中の品物。SortPiece）
    │   └── p.sr-only[role=status]（「りんごが はいりました」）
    ├── feedback スロット
    │   └── AnswerFeedback（共通）
    └── answer スロット
        └── BigButton（共通）「次へ」／「結果を見る」
```

- 新しい共通部品は作らない。品物と箱はこのゲームだけの見た目なので、`components/` に置く
- 使う composable：`usePointerDrag`（タップとドラッグの見分け）・`useAutoNext`・`useRevealInView`・`useTapGuard`（`locked` を見る）
- 品物と箱は `BigButton` にしない。`BigButton` は押してから約 0.2 秒待って処理するため、ドラッグと両立できない（ことばにするの `LetterCard` と同じ理由）。二重のタップは `usePointerDrag` が防ぐ
- 盤は表示と操作の受け取りだけを行い、状態は `ItemSortPlay` が持つ

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `ItemSortPlay` | `GamePlayProps`（共通） | `GamePlayEmits`（共通） |
| `ItemSortBoard` | `question: ItemSortQuestion`、`state: SortState`、`disabled: boolean` | `tapPiece: [pieceId: number]`、`tapBox: [boxId: number]`、`dropPiece: [pieceId: number, boxId: number]` |
| `SortBoxCard` | `box: SortBox`、`contents: readonly ItemId[]`、`highlighted: boolean`、`awaiting: boolean` | なし |
| `SortPiece` | `itemId: ItemId`、`state: 'idle' \| 'selected' \| 'dragging'` | なし |
| `ItemIcon` | `itemId: ItemId` | なし |
| `ItemSortPicture` | なし | なし |

- 箱の外で離したときは、盤は何も通知しない（品物は元の場所に表示されたままになる）

### 2.1 画面の状態

| Phase | 盤の操作 | 正誤の記号 | 次へ |
|---|---|---|---|
| `playing` | できる | なし（直前にちがう箱に入れたときは △ が消えるところ） | なし（場所だけ） |
| `wrong` | できない | △（`auto-hide`） | なし（場所だけ） |
| `cleared` | できない | ○ | 出す |

- `wrong` は `FEEDBACK_AUTO_HIDE_MS`（1.5 秒）たったら `playing` に戻す。タイマーは `ItemSortPlay` が持ち、次の問題・画面を離れるときに止める
- △ は `:key="mistakeCount"` で毎回作り直し、続けてちがう箱に入れても新しく出るようにする。`mistakeCount` は表示のためだけに使い、成績には出さない。次の問題で 0 に戻す
- 盤の `disabled` は `phase !== 'playing' || locked`（`locked` は、自動で進んだ直後にタップを受け付けない時間のため）
- 「次へ」の場所は `QuestionFrame` が最初から取っているので、出たときに盤は動かない

### 2.2 操作の流れ

| 操作 | `ItemSortPlay` の動き |
|---|---|
| `tapPiece` | `toggleSelect` で選ぶ・やめる・選び直す |
| `tapBox` | 選んだ品物があれば `putInBox`。なければ何もしない |
| `dropPiece` | `putInBox`（選んでいる品物があっても、動かした品物を入れる） |

`putInBox` の結果ごとの動き：

- `placed`：状態を置きかえ、「（品物）が はいりました」を読み上げる
- `wrong`：選んだ状態を解除し、`phase` を `wrong` にする
- `cleared`：状態を置きかえ、`phase` を `cleared` にする。`answer(true)` を 1 回だけ出す

### 2.3 箱の上で離したかどうかの判定

`usePointerDrag` は、動かしている品物を指より 48px（`DRAG_LIFT_PX`）上に出す。そのため、**品物の中心** と **指の位置**（中心の 48px 下）の両方を使って決める。

1. 指がまだ元の場所の上なら、入れない（元の場所に戻す）。小さい画面では品物と箱が近く、手の震えで少し動かしただけで箱に入ってしまうのを防ぐ
2. 品物の中心か指の位置のどちらかが、箱の枠（上下左右に `DROP_MARGIN_PX` = 24px 広げたもの）に入っていれば、その箱に入れる
3. 2 つ以上の箱に当てはまるときは、品物の中心と箱の中心がいちばん近い箱にする
4. どれにも当てはまらなければ、元の場所に戻す

ドラッグ中に太い枠を付ける箱（`highlighted`）も同じ関数で決める。見えているとおりの箱に入る。

## 3. 型定義

```ts
// src/games/item-sort/types.ts

export type ItemSortLevelId = 'easy' | 'normal' | 'hard'

export type CategoryId =
  | 'fruit' | 'vegetable' | 'flower'
  | 'part' | 'stationery' | 'tableware'
  | 'carpentry' | 'cooking' | 'cleaning'

export type ItemId =
  | 'apple' | 'mandarin' | 'grapes' | 'peach' | 'cherry'
  | 'radish' | 'carrot' | 'cucumber' | 'eggplant' | 'pumpkin'
  | 'sakura' | 'sunflower' | 'morning-glory' | 'dandelion'
  | 'screw' | 'gear' | 'spring'
  | 'pencil' | 'eraser' | 'ruler' | 'brush'
  | 'rice-bowl' | 'soup-bowl' | 'plate' | 'teacup'
  | 'hammer' | 'saw' | 'screwdriver' | 'plane'
  | 'pot' | 'kettle' | 'cutting-board' | 'ladle'
  | 'broom' | 'dustpan' | 'bucket' | 'floor-cloth'

export interface ItemEntry {
  /** ひらがな（5 文字以内） */
  readonly name: string
  readonly category: CategoryId
}

/** 貼り紙。やさしいは物の絵と名前、ふつう・むずかしいは種類の名前だけ */
export type BoxTarget =
  | { readonly kind: 'item'; readonly itemId: ItemId }
  | { readonly kind: 'category'; readonly categoryId: CategoryId }

export interface SortBox {
  /** 表示順（0 から） */
  readonly id: number
  readonly target: BoxTarget
  /** 貼り紙の文字 */
  readonly label: string
}

/** 仕分ける品物 1 個。やさしいでは同じ itemId が複数ある */
export interface SortPieceData {
  /** 表示順（0 から） */
  readonly id: number
  readonly itemId: ItemId
  /** 合う箱 */
  readonly boxId: number
}

export interface ItemSortQuestion {
  readonly boxes: readonly SortBox[]
  readonly pieces: readonly SortPieceData[]
}

export interface SortState {
  /** 箱に入った品物の ID（入れた順） */
  readonly placed: readonly number[]
  readonly selected: number | null
}

export type PutResult =
  | { readonly kind: 'placed'; readonly state: SortState }
  | { readonly kind: 'cleared'; readonly state: SortState }
  | { readonly kind: 'wrong'; readonly state: SortState }
  /** 箱に入った品物・存在しない品物や箱など。何もしない */
  | { readonly kind: 'ignored' }

export interface LevelSetting {
  readonly pieceCount: number
  /** 1 つの箱に入る品物の数の範囲 */
  readonly minPerBox: number
  readonly maxPerBox: number
}
```

絵のデータ（`itemShapes.ts`）：

```ts
/** 絵の色。tokens.css の --color-item-<名前> に対応する */
export type ItemColor =
  | 'red' | 'orange' | 'yellow' | 'green' | 'purple' | 'pink'
  | 'blue' | 'brown' | 'wood' | 'metal' | 'white' | 'dark'

/** 図形 1 つ。viewBox 0 0 100 100 の path。fill がないものは線だけ */
export interface ItemShape {
  readonly d: string
  readonly fill?: ItemColor
}

/** 前に書いたものほど奥に描く */
export const ITEM_SHAPES: Readonly<Record<ItemId, readonly ItemShape[]>> = { /* … */ }
```

- 丸や四角も `path` で書き、`ItemIcon` は `<path>` を並べるだけにする（`v-html` は使わない）。輪かくの線は全部の図形に同じ太さ・同じ色（`--color-text`）で付ける

### データ（`data.ts`）

| 定数 | 内容 |
|---|---|
| `ITEMS: Record<ItemId, ItemEntry>` | 要件書 5.1 の品物から ちょうつがい を除いた 37 個 |
| `CATEGORY_LABELS: Record<CategoryId, string>` | くだもの・やさい・はな・ぶひん・ぶんぼうぐ・しょっき・だいく・りょうり・そうじ |
| `EASY_PAIRS: readonly (readonly [ItemId, ItemId])[]` | やさしいで使う 2 つの物の組（下の 15 組） |
| `NORMAL_CATEGORY_SETS` | くだもの・ぶひん・ぶんぼうぐ・しょっき・そうじ から 3 つ選ぶ 10 通り |
| `HARD_CATEGORY_SETS` | くだもの・やさい・はな／ぶひん・だいく・そうじ／しょっき・りょうり・そうじ／ぶんぼうぐ・しょっき・りょうり |

`EASY_PAIRS`（形がはっきりちがう組）：

- ねじ と はぐるま、はぐるま と ばね、かなづち と のこぎり、ほうき と ばけつ、えんぴつ と けしごむ
- りんご と ぶどう、もも と さくらんぼ、みかん と きゅうり、だいこん と かぼちゃ、にんじん と なす
- さくら と ひまわり、ちゃわん と やかん、さら と ゆのみ、なべ と おたま、ふで と ものさし

## 4. ゲームロジック（純粋関数）の仕様

### 定数（`constants.ts`）

| 定数 | 値 |
|---|---|
| `LEVEL_SETTINGS.easy` | 品物 4 個、1 箱に 1〜3 個 |
| `LEVEL_SETTINGS.normal` | 品物 6 個、1 箱に 1〜3 個 |
| `LEVEL_SETTINGS.hard` | 品物 8 個、1 箱に 2〜4 個 |
| `QUESTION_COUNTS` | `[3, 5, 10]` |
| `INSTRUCTIONS` | easy：「おなじ ものの はこに いれてください」／normal・hard：「おなじ なかまの はこに いれてください」 |
| `DROP_MARGIN_PX` | 24 |

### 関数（`logic.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toItemSortLevel` | `level: string \| null` | `ItemSortLevelId` | 不正な値・null は `easy` |
| `listCountSplits` | `total: number, min: number, maxes: readonly number[]` | `number[][]` | 品物の数を箱に分ける分け方をすべて挙げる。どの箱も `min` 以上・その箱の `maxes` 以下で、合計が `total` |
| `orderHardSets` | `count, random` | `CategorySet[]` | 4 通りを混ぜて 1 巡とし、必要な数だけくり返す。巡のつなぎ目で同じ組が続くときは、次の巡の先頭を最後に回す |
| `generateQuestions` | `level, count, random: RandomFn = Math.random` | `ItemSortQuestion[]` | 下の手順。`count` が 0 以上の整数でない・`QUESTION_COUNTS` の最大（10）より多いときは `RangeError` |
| `createInitialState` | なし | `SortState` | 何も入っていない・何も選んでいない |
| `toggleSelect` | `state, pieceId` | `SortState` | 同じ品物なら選ぶのをやめる。別の品物なら選び直す。箱に入った品物なら変えない |
| `putInBox` | `question, state, pieceId, boxId` | `PutResult` | 合う箱なら `placed`、それが最後の 1 個なら `cleared`、ちがう箱なら `wrong`。どれも選んだ状態を解除する。箱に入った品物・存在しない ID は `ignored` |
| `contentsOf` | `question, state, boxId` | `ItemId[]` | その箱に入った品物（入れた順） |
| `resolveDropBox` | `center: Point, finger: Point, origin: Rect, boxes: readonly { key: number; rect: Rect }[], margin: number` | `number \| null` | 2.3 の手順。`Point`・`Rect` は `src/utils/pointer.ts` の型 |

### `generateQuestions` の手順

1. 箱の組み合わせを `count` 個選ぶ
   - やさしい：`sample(EASY_PAIRS, count)`（15 組なので 10 問でも重ならない）
   - ふつう：`sample(NORMAL_CATEGORY_SETS, count)`（10 通りなので 10 問でも重ならない）
   - むずかしい：`orderHardSets(count)`
2. 箱の並びを `shuffle` する
3. `listCountSplits` から、箱ごとの品物の数を `pickOne` で選ぶ
   - 箱ごとの上限は、やさしいは `maxPerBox`、ふつう・むずかしいは `maxPerBox` とその種類の品物の数の小さいほう（ぶひんは 3）
   - むずかしいで同じ組み合わせがもう一度出るときは、**前に使った分け方（種類ごとの数）を候補から外す**。数の分け方がちがえば、品物の選び方も必ず変わる
4. 品物を選ぶ。やさしいは同じ物を数の分だけ、ふつう・むずかしいは `sample` で種類から重ならないように選ぶ
5. 品物の並びを `shuffle` し、並んだ順に ID を付ける

**必ず作れること**（やり直しのくり返しは使わない。乱数が固定値でも止まらない）：

- むずかしいで同じ組み合わせが出るのは、10 問で多くても 3 回。分け方は、ぶひんのある組で 5 通り、ほかの組で 6 通りあるので足りる
- 分け方は、箱を並べかえても比べられるよう、種類ごとの数で比べる

### 絵について

- `itemShapes.ts` はデータだけを持つ。判定には使わない
- 絵の約束：`viewBox="0 0 100 100"`、輪かくの太さは 4、いちばん細い所も 6 以上。32px まで小さくしても、形で何かわかるようにする
- 種類で色をそろえない（色が答えの手がかりになるため）。ただし、くだもの・やさい・はなは本物に近い色にする

## 5. 状態管理（Pinia）との関わり

- ゲームからストア・`sessionStorage`・ルーターは触らない
- ぜんぶ入ったときに `answer(true)` を 1 問につき 1 回だけ出す。`answer(false)` は出さない
- 途中で「やめる」を押したとき、クリアしていない問題は通知していないので、解いた問題数に入らない
- 最後の問題で「結果を見る」を押したとき、または自動で進むときに `finish` を 1 回だけ出す（`finished` で二重を防ぐ）
- `useAutoNext(() => phase.value === 'cleared', next)`

## 6. 画面レイアウト（上から下への配置）

### 6.1 配置

```
┌──────────────────────────────────────────────────┐
│ 2問目／5問   おなじ なかまの はこに                │ 上
│              いれてください              [やめる] │
├──────────────────────────────────────────────────┤
│  ┌ くだもの ┐   ┌  ぶひん  ┐   ┌ しょっき ┐      │ 中央
│  │ りんご絵 │   │          │   │          │      │ （入った品物は箱の中に小さく出す）
│  └──────────┘   └──────────┘   └──────────┘      │
│    (    )        (ねじ)         (ちゃわん)         │
│   (はぐるま)     (みかん)        (ばね)            │
├──────────────────────────────────────────────────┤
│                  [ 次へ ]                         │ 下
└──────────────────────────────────────────────────┘
```

| 画面の区分 | 箱 | 品物の並び（やさしい／ふつう／むずかしい） | 品物 1 個の中 |
|---|---|---|---|
| 基準（横向き） | 上に横 1 列 | 4 列 1 段／3 列 2 段／4 列 2 段 | 絵の下に名前 |
| 縦向き `(orientation: portrait)` | 上に横 1 列 | 2 列で 2 段／3 段／4 段 | 絵の右に名前 |
| せまい画面 `(max-width: 599px)` | 上に縦に積む（1 箱 1 行。左に貼り紙、右に入った品物） | 2 列で 2 段／3 段／4 段 | 絵の下に名前 |
| 低い画面 `(max-height: 559px)` | 左に縦に積む。品物は右 | 2 列で 2 段／3 段／4 段 | 絵の右に名前 |

- 書く順番は、縦向き → せまい画面 → 低い画面（重なるときは後が優先）
- せまい画面で箱を横に並べないのは、「ぶんぼうぐ」（28px で 140px）が 3 等分の幅（約 99px）に入らないため
- せまい画面のやさしいは、貼り紙に絵も入るので、1 つの箱を 2 行（貼り紙／入った品物）にする。箱が 2 つ・品物が 2 段なので高さに余裕がある
- 箱に入った品物の場所は、あけたままにする（枠も出さない）

### 6.2 大きさ

`tokens.css` に追加するもの：

```css
/* ---- しわけ ---- */
/* 箱の高さ。貼り紙（48px の文字）と、入った品物の小さい絵が入る高さ */
--sort-box-height: clamp(132px, 19vh, 180px);
/* 貼り紙の文字（問題文の基準 48px 以上） */
--font-size-sort-label: 48px;
/* 箱に入った品物の絵 */
--sort-content-size: 44px;
/* 品物 1 個の高さの基準（elderly-ui.md：80px 以上）。置き場所の最小の高さに使う */
--sort-piece-standard: 80px;
/* 段ボール箱の地。貼り紙は白地に黒い文字（17:1） */
--color-sort-box-bg: #e2c79f;
--color-sort-box-border: #7a5a30;
--color-sort-label-bg: var(--color-surface);
/* 品物の絵の色（--color-item-red など 12 色）。輪かくは --color-text */
```

- 貼り紙の文字を `clamp` で大きくしないのは、「ぶんぼうぐ」（240px）が 1024 の箱の内側（約 256px）に入る上限に近いため
- せまい画面では `--sort-box-height: clamp(48px, 8vh, 72px)`、`--font-size-sort-label: var(--font-size-small)`、`--sort-content-size: 32px`
- 低い画面では `--font-size-sort-label: var(--font-size-small)`、`--sort-content-size: 32px`。箱の高さは残りの高さを等分する

盤（`.sort-board`）は `container-type: size`・`flex: 1 0 <最小の高さ>`・`align-self: stretch`。

```
品物の段の数 ＝ --rows（レベルと画面の区分で決まる）
最小の高さ   ＝ min(箱の部分の高さ ＋ 間隔 ＋ 80px × --rows ＋ 間隔 ×（--rows − 1）, --board-max-height)
品物の高さ   ＝ clamp(48px, 残りの高さを段で割った大きさ, 180px)
絵の大きさ   ＝ 品物の高さ − 名前の行（28px × 1.1）− 枠線（名前が右のときは、品物の高さ − 枠線 と 幅 − 名前の幅 の小さいほう）
```

- 間隔は基準で 24px。80px が入らないときだけ 8px まで詰める
- 当たり判定の広げ方は `min(--hit-area-extra, 間隔 × 0.4)`
- 品物の名前は `--font-size-small`（28px）、`white-space: nowrap`
- 列の数と段の数は、CSS 変数（`--cols`・`--rows` と、2 列のときの `--rows-stacked`）で `ItemSortBoard` から渡し、メディアクエリでどちらを使うか選ぶ

### 6.3 1 画面に収まる根拠

基準の端末・むずかしい（単位 px、およその値）。指示文は 2 行になる前提。

| 領域 | 1024×768 | 1280×800 | ブラウザのバーで高さ 670 のとき |
|---|---|---|---|
| 上下の余白 | 31 | 32 | 27 |
| 上の段 | 96 | 120 | 96 |
| 段の間（2 つ） | 32 | 32 | 32 |
| 下の段（次へ） | 100 | 104 | 96 |
| 問題の枠の余白と線 | 54 | 54 | 54 |
| **中央に使える高さ** | **455** | **458** | **365** |
| 箱 | 146 | 152 | 132 |
| 間隔 2 つ | 48 | 48 | 48 |
| **品物 1 個の高さ** | **130** | **129** | **92** |
| うち絵 | 約 90 | 約 90 | 約 55 |

- 品物 1 個の幅は 1024 で約 200px。いちばん長い 5 文字の名前（140px）が入る

ほかの端末・むずかしい（盤が 1 画面に入る高さから計算）：

| 画面 | 盤の高さの上限 | 品物 1 個の高さ | 絵 |
|---|---|---|---|
| 768×1024（縦） | — | 約 90（盤は中央に収まる） | 約 80 |
| 360×800（スマホ縦） | 約 746 | 約 128 | 約 90 |
| 360×640（スマホ縦・ブラウザのバーあり、高さ約 560） | 約 514 | 約 78 | 約 40 |
| 640×360（スマホ横・ブラウザのバーあり、高さ約 300） | 約 262 | 約 59 | 約 40 |

- 360 の 2 列は 1 個の幅が約 153px。5 文字の名前と枠線（146px）が入る
- スマートフォンでは、上の段・「次へ」と盤は同時に見えず、画面全体を縦にスクロールする（要件どおり）。盤だけは 1 画面に収まる
- `touch-action: none` は品物（`.piece`）だけに付ける。箱・品物の間・箱に入ってあいた場所からはスクロールできる

### 6.4 見た目

- **箱**：段ボール色の四角に、上のふたの折り目の線を 1 本。その中に白い貼り紙（四隅は角ばった形・細い枠）。3 つとも同じ色・同じ大きさ
- **箱の上に品物が来たとき**：箱の枠を `--color-primary` の太い枠にする
- **品物**：白いカード（`LetterCard` と同じ枠・影のトークン）。選んだ状態は、太い枠・背景・持ち上がりで示す。▼ の印は付けない（上の段の品物では箱に重なるため）
- **ドラッグ中**：`.ghost` に同じ品物を出し、元の場所は `visibility: hidden` にする。`prefers-reduced-motion` は既存のトークン（`--duration-fast` が 0）で対応する
- **ちがう箱に入れたとき**：すぐに元の場所に表示する。戻る動きは付けない
- ○・△ は `AnswerFeedback` のまま。文言は出さない

### 6.5 答えたあとの表示

- クリアしたとき：`reveal(() => [feedback, answerRow], { prefer: 'bottom' })`
- ちがう箱に入れたときはスクロールしない（続けて操作するため、盤を動かさない。△ は盤の真ん中に出るので見える）

### 6.6 読み上げ

- 品物：`aria-label` は名前。選んだときは「（名前）を えらんでいます」
- 箱：`aria-label` は「（貼り紙の文字）の はこ」
- 正誤は `AnswerFeedback` の共通の読み上げ（「正解です」「おしい！」）にする。要件書 7 章の「できました！」「もう一度やってみましょう」は、ほかのゲームに合わせて使わない

### 6.7 トップ画面の絵

- `viewBox="0 0 320 180"`。上に箱 2 つ（貼り紙にりんご・はぐるま）、下にりんご 1 つ。文字は書かない
- `ITEM_SHAPES` の図形を使い回す（`ItemIcon` は `svg` なので、SVG の中に入れ子にして `x`・`y`・`width`・`height` を渡す）

### 6.8 ゲームの定義（`index.ts`）

| 項目 | 値 |
|---|---|
| `id`／`title` | `item-sort`／しわけ |
| `description` | しなものを あう はこに いれます |
| レベル | やさしい「おなじ ものの はこに いれる」／ふつう「なかまの はこに いれる」／むずかしい「にている なかまに わける」 |
| `questionCounts` | `QUESTION_COUNTS`（3・5・10） |
| `scoreLabel` | クリア |

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | 名前がすべてひらがな・5 文字以内・重複なし／貼り紙の文字も 5 文字以内／どの種類も品物が 3 つ以上／`EASY_PAIRS` が 10 組以上で、同じ組（向きちがいも含む）がない・同じ物どうしの組がない／ふつう 10 通り・むずかしい 4 通りで、1 つの組の中に同じ種類がない／ぶんぼうぐ と だいく が一緒の組がない／すべての品物に絵のデータがある |
| `listCountSplits` | 4・6・8 個の分け方の数（3・7・6 通り、ぶひんのある組は 5 通り）。合計・最小・最大を守る。分けられないときは空 |
| `orderHardSets` | 同じ組が続かない。10 問で 1 つの組が 3 回まで |
| `generateQuestions` | レベル 3 つ × 出題数 3・5・10 × シード 100 個で：箱と品物の数／どの箱にも品物がある／どの品物も合う箱がちょうど 1 つ／やさしい・ふつうで組み合わせが重ならない／ふつう・むずかしいで 1 問の中に同じ品物がない／むずかしいで同じ組が出たら品物がちがう。同じシードなら同じ結果。0 問は空。負・小数・11 以上は `RangeError`。乱数が 0 固定・0.999 固定でも作れる |
| `toggleSelect`・`putInBox` | 選ぶ・やめる・選び直す／合う箱・ちがう箱・最後の 1 個／箱に入った品物は `ignored`／元の状態を書き換えない |
| `resolveDropBox` | 箱の中・余裕の中・外／2 つの箱の間は近いほう／指が元の場所の上なら null（箱が近いときも）／指だけが箱に入っているときも入る |
| `ItemSortBoard.test.ts` | 品物のタップで `tapPiece`、箱のタップで `tapBox`、ドラッグして箱の上で離すと `dropPiece`、箱の外で離すと何も出ない、`disabled` のときは何も出ない（箱の位置は `getBoundingClientRect` を差し替える） |
| `ItemSortPlay.test.ts` | タップだけで最後まで入れるとクリア・`answer(true)` が 1 回・「次へ」が出る・約 2 秒で次へ進む |
| 〃 | ちがう箱に入れると △ が出て、品物が残り、選んだ状態が消える。`answer` は出ない。1.5 秒の間は操作できず、そのあと操作できる |
| 〃 | 何回ちがう箱に入れても、ぜんぶ入れれば `answer(true)` |
| 〃 | 最後の問題で `finish` が 1 回だけ出る（ボタンを押したとき・自動で進んだとき） |
| 画面の確認 | `responsive-layout.md` 3.9 の大きさで、横にはみ出さない・盤が 1 画面に収まる・名前が 1 行に入る。基準の端末と高さ 670px でスクロールしない。実機で指のドラッグを確かめる |

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| **絵を 37 個描く手間が大きく、何の絵かわかりにくいものが出る**（ねじ と ねじまわし、ちゃわん と おわん など） | 名前を必ず書くので、絵がわかりにくくても解ける。実装では **先に絵だけを作り、一覧の画像でユーザーに見てもらってから** 画面を作る。描きにくい品物は、似た物に差し替えるか一覧から外す |
| 小さいスマートフォンの縦向き・横向きで、絵が約 40px になる | 名前（28px）で見分けられる。見づらければ、`LEVEL_SETTINGS.hard` の品物の数を 6 にするだけで変えられる |
| ブラウザのバーが出た基準の端末（高さ 670）で、絵が約 55px に小さくなる | 品物のカードは 92px で、ボタンの基準（80px）は守れる。ホーム画面に追加したアプリで開けば約 90px になる |
| 手の震えで、となりの箱に入る | 指が元の場所の上なら戻す。入る箱は太い枠で先に見せる。ちがう箱に入れても成績は変わらず、入れ直せる |
| 「だいく」「りょうり」「そうじ」の貼り紙の意味が伝わらない | `CATEGORY_LABELS` だけで変えられる。試用で確かめる。「〜の どうぐ」と書くと 1 行に入らないので、貼り紙を 2 行にする見直しが必要 |
| 仲間分けに迷う品物が残る（例：ばけつ は料理でも使う） | 実装のあと、レベルごとに問題の例を出してセラピストに見てもらい、差し替える |

### 8.1 採らなかった案

- **指ではじくだけで入る操作**：方向の見分けが要り、となりの箱に入りやすいため（確認事項 #7）
- **くだものに端末の絵文字を使う**（めいろと同じ）：部品や道具の絵文字がそろわず、絵の見た目がばらばらになるため

### 8.2 実装の順番

1. `types.ts`・`data.ts`・`constants.ts` とデータのテスト
2. `logic.ts`（テストを先に書く）
3. `itemShapes.ts`・`ItemIcon.vue` → 絵の一覧をユーザーに確認してもらう
4. 盤と問題画面、トップ画面の絵、登録
5. 画面の確認、レビュー、文書の更新

## 9. 実装時の変更（2026-12-22）

- **せまい画面の品物の高さの基準を 104px にした**（`--sort-piece-standard`。ほかの画面は 80px のまま）。80px のままだと、盤に使える高さが余っていても絵が約 42px に小さくなったため。盤が 1 画面に収まる範囲で大きくなり、360×800 で品物 104px・絵 約 66px、360×560 では品物 79px・絵 約 40px になる（6.3 の表の 360×800 の値より小さい）
- **縦向きの貼り紙の文字は、箱の幅に合わせて小さくする**（768×1024 で約 40px、600×960 で約 29px）。箱を横に 3 つ並べると「ぶんぼうぐ」が 48px では入らないため。基準の端末は 48px のまま
- **箱が 2 行になるとき（せまい画面のやさしい）の高さのトークン** `--sort-box-height-two-lines`（88px）と、品物の高さの上限 `--sort-piece-max-height`（180px）を足した
- **ドラッグ中の品物（`.ghost`）は、大きさを測る入れ物（`container-type: size`）の外に置く**。中に置くと、画面に対する位置にならない Chrome があるため
- 7 インチほどの小さいタブレット（960×600・600×960）では、むずかしいで約 90px のスクロールになる（基準の端末の外。盤は 1 画面に収まる）
- **品物を選んでいる間、すべての箱に青い点線の枠を出す**（`SortBoxCard` の `awaiting`）。次に箱を押せることを見た目で伝えるため（UI レビューの指摘。ユーザー了承済み）。どの箱も同じ見た目なので、答えの手がかりにはならない。ドラッグで箱の上に来たときの枠（実線）と線の種類で区別する
