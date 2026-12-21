# 設計書：すうじタッチ（`number-touch`）

- 作成日：2026-12-20
- 要件書：`docs/requirements/number-touch.md`（確定。確認事項 #1〜#10 回答済み）
- 状態：確定（2026-12-20 実装済み。実装中の変更は 9 章）

## 0. 要件書の確認事項への回答と、設計での扱い

| # | 回答 | 設計での扱い |
|---|---|---|
| 1 | 全体要件に 5 つ目のゲームとして追加する | 反映済み（`00-overview.md` 3.2・3.2.5） |
| 2 | やさしい 1〜5／ふつう 1〜10／むずかしい 1〜15 | **むずかしいは 1〜12 に変更**（下の「設計で追加した確認」） |
| 3 | まちがえたタップは数えない。最後まで押せばクリア | クリアしたときに `answer(true)` を 1 回だけ出す。`scoreLabel: 'クリア'` |
| 4 | 「つぎは」を全レベルで出す | 中央の枠のいちばん上に「つぎは ［3］」（6 章） |
| 5 | 3問／5問／10問 | `questionCounts: [3, 5, 10]` |
| 6 | ちがう数字を押しても何も起きない | 押されたボタンの押下表示（沈み込み）だけ出て、状態は変わらない（5.2） |
| 7 | クリアする前の下の段は何も出さない | 下の段は空のまま高さだけ取っておき、クリアで「○ できました！＋次へ」を出す |
| 8 | 続く数字が隣どうしになるのは気にしない | 「左上から読む順に 1, 2, 3 … と並ぶ配置」だけ避ける（`isReadingOrder`） |
| 9 | 名前は「すうじタッチ」 | 説明は要件書の案「1 から じゅんばんに すうじを おします」を使う |

### 設計で追加した確認（2026-12-20 回答）

| 確認したこと | 回答 | 設計での扱い |
|---|---|---|
| 「つぎは」を枠の上に置くと、1024×768 で数字を並べられる高さが約 350px しか残らず、80px 以上のボタンを 24px 以上あけて並べると **2 段まで** になる。むずかしいの 15 個が入らない（6.2）。どうするか | **枠の上に置いたまま、むずかしいを 12 個までに減らす** | むずかしいは 1〜12（横 6 × 縦 2 のマス）。`/implement` の最初に要件書と全体要件を書き換える（1 章） |

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/number-touch/index.ts` | 新規 | ゲームの定義（`questionCounts: [3, 5, 10]`、`scoreLabel: 'クリア'`） |
| `src/games/number-touch/types.ts` | 新規 | レベル・マス目・数字の置き場所・問題・タップの結果の型 |
| `src/games/number-touch/constants.ts` | 新規 | レベルごとの数字の数とマス目、出題数、文言 |
| `src/games/number-touch/logic.ts` | 新規 | 配置の生成・問題の生成・タップの判定の純粋関数 |
| `src/games/number-touch/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/number-touch/NumberTouchPlay.vue` | 新規 | 問題画面（問題の進行・「つぎは」の表示・クリアの判定） |
| `src/games/number-touch/NumberTouchPlay.test.ts` | 新規 | 問題画面の進行と answer・finish の通知回数のテスト |
| `src/games/number-touch/components/NumberTouchBoard.vue` | 新規 | 数字の盤面（数字のボタンをマス目＋ずらしで配置。押した数字は灰色＋✓） |
| `src/games/number-touch/components/NumberTouchBoard.test.ts` | 新規 | 盤面の表示と tap の通知のテスト |
| `src/games/index.ts` | 変更 | `numberTouchGame` を `GAMES` に登録（`jankenGame` のあと） |
| `src/assets/styles/tokens.css` | 変更 | すうじタッチのトークンを追加（6.1） |
| `docs/requirements/number-touch.md` | 変更 | むずかしいを 1〜12 にし（4 章・6 章・8 章「13 個以上」）、状態を「確定」にする |
| `docs/requirements/00-overview.md` | 変更 | 3.2.5 のレベルを「むずかしい（1〜12）」に直す |

- 共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）・共通の型・共通画面は **変更しない**。すべて今ある機能（`AnswerFeedback` の `title`、`GameDefinition` の `questionCounts`・`scoreLabel`）で足りる
- 自作の絵・外部の素材は使わないので、`docs/licenses.md` の変更はない

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── NumberTouchPlay.vue
    └── QuestionFrame（共通・既存）… 指示文「1 から じゅんばんに おしてください」（spaced）
        ├── default スロット（中央の枠）
        │   ├── p.next … 「つぎは ［3］」（数字の部分を枠で囲む）
        │   └── NumberTouchBoard（このゲーム専用）
        │       └── BigButton（共通・既存）× 数字の数 … 数字のボタン（丸形に上書き）
        └── answer スロット（下の段）
            └── クリアしたら：AnswerFeedback（共通・title="できました！"）＋ BigButton「次へ／結果を見る」
```

- 数字のボタンは `BigButton` をそのまま使い、大きさと形（丸）だけをクラスで上書きする（じゃんけんの回答ボタンと同じやり方）。押下表示・連打防止・押せないときの灰色は `BigButton` のものを使う
- 「つぎは」の表示は小さいので `NumberTouchPlay` の中に書く（じゃんけんの問題ごとの指示と同じ）

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `NumberTouchPlay` | `GamePlayProps`（`level`・`questionCount`） | `GamePlayEmits`（`answer`・`finish`） |
| `NumberTouchBoard` | `layout: NumberTouchLayout`、`nextNumber: number`（これより小さい数字を「押した」として表示）、`disabled: boolean`（クリア後だけ。押下表示中の連打は `BigButton` の `useTapGuard` で防ぐ。灰色のちらつきを避けるため、押下表示中は `disabled` にしない） | `tap: [value: number]`（押された数字。正しいかどうかは判定しない） |

## 3. 型定義

```ts
// src/games/number-touch/types.ts
export type NumberTouchLevelId = 'easy' | 'normal' | 'hard'

/** 数字を置くマス目の大きさ */
export interface NumberTouchGrid {
  readonly cols: number
  readonly rows: number
}

/** レベルごとの設定 */
export interface NumberTouchLevelSetting {
  /** 押す数字の数（1〜count） */
  readonly count: number
  readonly grid: NumberTouchGrid
}

/** 数字 1 つの置き場所 */
export interface NumberTouchItem {
  /** 数字（1 から） */
  readonly value: number
  /** マス（左上が col 0・row 0） */
  readonly col: number
  readonly row: number
  /** マスの中心からのずれ（-1〜1）。実際にずらす量は画面の大きさから CSS で決める（6.3） */
  readonly dx: number
  readonly dy: number
}

export interface NumberTouchLayout {
  readonly grid: NumberTouchGrid
  /** 数字の小さい順に並べる（items[i].value === i + 1） */
  readonly items: readonly NumberTouchItem[]
}

/** 1 問分 */
export interface NumberTouchQuestion {
  readonly layout: NumberTouchLayout
}

/**
 * 数字をタップした結果
 * - advanced：次に押す数字だった → 次の数字へ
 * - cleared：最後の数字だった → クリア
 * - ignored：ちがう数字・押した数字 → 何も変えない
 */
export type NumberTouchTapResult =
  | { readonly kind: 'advanced'; readonly nextNumber: number }
  | { readonly kind: 'cleared' }
  | { readonly kind: 'ignored' }
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 定数（`constants.ts`）

| 定数 | 値 | 意味 |
|---|---|---|
| `LEVEL_SETTINGS` | easy：`{ count: 5, grid: { cols: 4, rows: 2 } }`／normal：`{ count: 10, grid: { cols: 6, rows: 2 } }`／hard：`{ count: 12, grid: { cols: 6, rows: 2 } }` | 数字の数とマス目（6.2 の見積もりで決めた） |
| `QUESTION_COUNTS` | `[3, 5, 10]` | 出題数の選択肢 |
| `FIRST_NUMBER` | `1` | 最初に押す数字 |
| `MAX_GENERATION_ATTEMPTS` | `50` | 前の問題と同じ配置になったときに作り直す上限 |
| `FRAME_INSTRUCTION` | `'1 から じゅんばんに おしてください'` | 上の段の指示文 |
| `NEXT_LABEL` | `'つぎは'` | 「つぎは ［3］」の前の文字 |
| `CLEAR_TITLE` | `'できました！'` | クリアしたときの見出し |

- やさしいはマスを 4 × 2 と少なくし、1 マスを大きくする（ボタンが大きく、ずらしも大きくなる）
- ふつうとむずかしいは同じマス目（6 × 2 = 12 マス）。むずかしいは 12 マスすべてに数字が入る

### 4.2 関数（`logic.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toNumberTouchLevel` | `level: string \| null` | `NumberTouchLevelId` | `'normal'`・`'hard'` はそのまま、それ以外（`null`・不明な ID）は `'easy'`（めいろの `toMazeLevel` と同じ考え方） |
| `generateLayout` | `setting: NumberTouchLevelSetting`、`random: RandomFn = Math.random` | `NumberTouchLayout` | 下の「配置の条件」を満たす配置を作る。`count` が 1 未満、またはマスの数（`cols × rows`）より多いときは `RangeError` |
| `isReadingOrder` | `layout: NumberTouchLayout` | `boolean` | 数字を「上の段から、左から右へ」の順に読むと 1, 2, 3 … と小さい順に並んでいれば `true` |
| `isSameLayout` | `a`、`b: NumberTouchLayout` | `boolean` | すべての数字が同じマスにあれば `true`（ずれ `dx`・`dy` は比べない） |
| `generateQuestions` | `level: NumberTouchLevelId`、`count: number`、`random: RandomFn = Math.random` | `NumberTouchQuestion[]` | `count` 問作る。直前の問題と `isSameLayout` になったら作り直す（`MAX_GENERATION_ATTEMPTS` 回まで。それでも同じなら、そのまま使う） |
| `evaluateTap` | `nextNumber: number`、`total: number`、`value: number` | `NumberTouchTapResult` | `value === nextNumber` かつ `value === total` → `cleared`／`value === nextNumber` → `advanced`（`nextNumber + 1`）／それ以外 → `ignored` |
| `isTapped` | `value: number`、`nextNumber: number` | `boolean` | `value < nextNumber`（押した数字かどうか。表示に使う） |

**配置の条件（`generateLayout`）**

1. マス目のすべてのマスを `shuffle` し、先頭から `count` 個を使う（同じマスに 2 つ置かない）
2. 使うマスに、1〜`count` の数字を `shuffle` して割り当てる
3. `isReadingOrder` になったら、数字 1 と数字 2 の置き場所を入れ替える（`count` が 2 以上のとき。作り直しではなく入れ替えで、必ず条件を満たす）
4. 各数字のずれ `dx`・`dy` を `random() * 2 - 1`（-1 以上 1 未満）で決める
5. `items` は数字の小さい順に並べて返す

- `logic.ts` は Vue・DOM に依存しない。ボタンの大きさやずらす量（px）は扱わず、マスとずれの割合だけを決める。px への変換は `NumberTouchBoard` の CSS が行う（6.3）
- 引数を書き換えない。同じ乱数関数なら同じ結果を返す

## 5. 画面の進行と状態管理

### 5.1 `NumberTouchPlay` の状態

| 状態 | 型 | 内容 |
|---|---|---|
| `questions` | `NumberTouchQuestion[]` | 最初に `generateQuestions(toNumberTouchLevel(props.level), props.questionCount)` で作る |
| `index` | `ref<number>` | 何問目か（0 から） |
| `nextNumber` | `ref<number>` | 次に押す数字（`FIRST_NUMBER` から） |
| `phase` | `ref<'playing' \| 'cleared'>` | 押している途中／クリアした |
| `finished` | `ref<boolean>` | 「結果を見る」を押した（二重の `finish` を防ぐ。じゃんけんと同じ） |

### 5.2 状態の移り変わり

```
playing ──（数字のボタンの press）──▶ evaluateTap(nextNumber, total, value)
   │  ├─ advanced → nextNumber を進める（押した数字は灰色＋✓になる）
   │  ├─ ignored  → 何もしない（ボタンの押下表示だけ出て、状態は変わらない）
   │  └─ cleared  → nextNumber = total + 1（すべて押した表示）、phase = cleared、emit('answer', true)
   ▼
cleared ──（「次へ」）──▶ index++、nextNumber = FIRST_NUMBER、phase = playing
        ──（「結果を見る」）──▶ finished = true、emit('finish')
```

- 数字のボタンは `BigButton` なので、押すと押下表示（200ms）のあとに `press` が出る。そのため、要件の「押下表示をしてから『押した』状態にする」はそのまま満たせる
- `BigButton` の連打防止はアプリ全体で 1 つのロックを共有する（`useTapGuard`）。押下表示から次のタップを受け付けるまでの約 0.5 秒は、ほかの数字も押せない。手のふるえによる続けての誤タップを防げるので、このまま使う
- ちがう数字を押したときも、そのボタンの押下表示（沈み込み）は出る。ボタンの見た目で正しい数字を教えないよう、すべての数字を同じ反応にそろえる。否定的な表示はしない（確認事項 #6）
- クリアしたら盤面を `disabled` にする（すべての数字が押した状態＝灰色＋✓になっている）。押下表示中は `disabled` にしない（すべての数字が 0.5 秒ごとに灰色にちらつくため）。その間の連打は `useTapGuard` のロックで受け付けない
- クリアしたら「つぎは」の行を `visibility: hidden` で隠す（押せない最後の数字を指し続けないように。行の高さは残すので盤面は動かない）
- 盤面は `:key="index"` で問題ごとに作り直す

### 5.3 共通基盤・Pinia との関わり

- ストア・`sessionStorage`・ルーターは直接触らない。正答数の集計・今日の成果への記録・結果画面への移動・「やめる」は共通基盤（`GamePlayView`）が行う
- `answer` はクリアしたときに 1 回だけ `true` で出す。押しまちがえても `false` は出さない（不正解がないため）
- 途中で「やめる」を押した場合、その問題は `answer` を出していないので、解いた問題数にも入らない（要件書 5 章。めいろと同じ）
- 結果画面・今日の成果は `scoreLabel: 'クリア'` により「5問中 5問 クリア」と出る

### 5.4 次の操作の伝え方（画面下の案内表示は出さない）

| 場面 | 伝え方 |
|---|---|
| 押している途中 | 中央の枠の上の「つぎは ［3］」。押した数字は灰色＋✓になり、押していない数字は白地に青い数字のまま |
| クリアしたあと | 「つぎは」の行は隠す（場所は残す）。下の段に「○ できました！」と青い「次へ」（最後は「結果を見る」）が出る。数字はすべて灰色＋✓ |

## 6. 画面レイアウト（上から下への配置）

```
┌──────────────────────────────────────────────────┐
│ [2問目／5問]  1 から じゅんばんに          [やめる] │ 上：QuestionFrame の header
│               おしてください                       │    （指示文は 2 行になる想定で見積もる）
├──────────────────────────────────────────────────┤
│                 つぎは ┏━━━┓                      │ 中央：「つぎは」の行
│                        ┃ 3 ┃                      │
│  ┌───────────────────────────────────────────┐   │
│  │  (7)    (✓1)    (4)    (12)    (6)   (11)  │   │ 　　　NumberTouchBoard
│  │                                            │   │ 　　　（6 × 2 のマス。マスの中で少しずらす）
│  │  (9)    (✓2)    (3)    (5)     (8)   (10)  │   │
│  └───────────────────────────────────────────┘   │
├──────────────────────────────────────────────────┤
│                                                  │ 下：クリアまでは空（高さは取っておく）
└──────────────────────────────────────────────────┘
クリアしたら：│      ○ できました！          [ 次へ ]       │
```

- **「つぎは」の行**：「つぎは」（`--font-size-heading`）と、四角の枠で囲んだ数字（`--font-size-question`＝48px 以上）を横に並べて中央に置く。枠はじゃんけんの指示の強調と同じく、角ばった四角・影なし・うすい背景にして、押せるボタンと見まちがえないようにする。数字が 1 けたから 2 けたに変わっても行の幅が動かないよう、枠の最小幅を 2 けた分にする
- **盤面**：「つぎは」の行の下の残りの高さをすべて使う（`flex: 1`、`container-type: size`）
- **数字のボタン**：丸形（`border-radius: 50%`）の `BigButton`（`variant="secondary"`＝白地に青い数字）。文字は `--font-size-choice`（48px 以上）
- **押した数字**：`BigButton` の `disabled`（灰色）に加えて、ボタンの右上に ✓ の小さな丸（白地・正解の色の ✓・28px）を重ねる。数字は灰色の上でも読める濃さ（`--color-on-disabled`）のまま。✓ は `aria-hidden` にし、読み上げ用に「おしました」を `sr-only` で添える
- **下の段**：`QuestionFrame` の answer スロットは、中身が空でも最小の高さ（ボタン 1 つ分）を取るので、クリアして中身が出ても盤面は動かない

### 6.1 追加するトークン（`tokens.css`）

| トークン | 値 | 用途 |
|---|---|---|
| `--number-touch-button-max` | `120px` | 数字のボタンの直径の上限（マスが大きいときもこれ以上大きくしない） |
| `--number-touch-button-min` | `80px` | 数字のボタンの直径の下限（ボタンの高さの基準） |
| `--number-touch-check-size` | `36px` | 押した数字の右上の ✓ の丸の大きさ（中の ✓ は `--font-size-small`＝28px） |

- 色は既存のもの（`--color-correct`・`--color-surface`・`BigButton` の灰色）を使い、新しい色は足さない
- 数字の文字は `--font-size-choice`、「つぎは」の数字は `--font-size-question`、強調の枠は `--color-slot-bg` と `--color-text` を使う

### 6.2 収まることの見積もり

**中央の枠の中の広さ**（`QuestionFrame` の既存の値から計算。指示文は 2 行になる想定）

| 項目 | 1024×768 | 1280×800 |
|---|---|---|
| 上下の余白（`--space-page-y` × 2） | 31px | 32px |
| 上の段（指示文 2 行：`--font-size-heading` × 1.3 × 2） | 96px | 120px |
| 段の間（16px × 2） | 32px | 32px |
| 下の段（ボタン 1 つ分＋16px） | 101px | 104px |
| 中央の枠（残り） | 509px | 512px |
| 枠の内側（余白 24px・枠線 3px を引く） | 高さ 455px × 幅 898px | 高さ 458px × 幅 1136px |
| 「つぎは」の行（数字 61〜64px × 1.2 ＋ 枠線）＋ 間 24px | 104px | 107px |
| **盤面** | **高さ 351px × 幅 898px** | **高さ 351px × 幅 1136px** |

**数字のボタン 1 つに必要な広さ**：直径 ＋ 当たり判定の広げた分（`--hit-area-extra` 8px × 2）＋ 当たり判定どうしの間（`--space-button-gap`、24〜40px）

- 1024×768 では、直径 80px でも 80 ＋ 16 ＋ 31 ＝ 127px が要る。盤面の高さ 351px には **2 段まで**（3 段だと 1 段 117px で足りない）。これが、むずかしいを 12 個にした理由
- 盤面の幅 898px を 6 列に分けると 1 マス 150px なので、6 × 2 ＝ 12 マスまで置ける

| レベル | マス目 | 1 マスの大きさ（1024×768） | ボタンの直径 | ずらせる量（左右／上下） |
|---|---|---|---|---|
| やさしい | 4 × 2 | 224 × 175px | 120px（上限） | 約 ±29px／±4px |
| ふつう・むずかしい | 6 × 2 | 150 × 175px | 約 103px | 0px／約 ±13px |

| レベル | マス目 | 1 マスの大きさ（1280×800） | ボタンの直径 | ずらせる量（左右／上下） |
|---|---|---|---|---|
| やさしい | 4 × 2 | 284 × 175px | 約 121px → 120px（上限） | 約 ±55px／±0px |
| ふつう・むずかしい | 6 × 2 | 189 × 175px | 約 121px → 120px（上限） | 約 ±7px／±0px |

### 6.3 盤面の配置の計算（`NumberTouchBoard` の CSS）

盤面は `container-type: size` にし、マスの大きさを盤面の大きさ（`cqw`・`cqh`）から求める。数字ごとに `--col`・`--row`・`--dx`・`--dy` を `style` で渡し、`position: absolute` で置く。

```css
.board {
  container-type: size;
  --cell-w: calc(100cqw / var(--cols));
  --cell-h: calc(100cqh / var(--rows));
  /* 当たり判定どうしの間を空けるのに必要な分 */
  --spacing: calc(var(--hit-area-extra) * 2 + var(--space-button-gap));
  /* 直径：マスに収まる最大。ただし 80px〜120px */
  --size: clamp(
    var(--number-touch-button-min),
    min(var(--cell-w), var(--cell-h)) - var(--spacing),
    var(--number-touch-button-max)
  );
  /* ずらせる量：マスの余り。隣のマスの数字がこちらへずれても、間が spacing 以上残る量 */
  --jitter-x: max(0px, (var(--cell-w) - var(--size) - var(--spacing)) / 2);
  --jitter-y: max(0px, (var(--cell-h) - var(--size) - var(--spacing)) / 2);
}

.number {
  position: absolute;
  left: calc((var(--col) + 0.5) * var(--cell-w) + var(--dx) * var(--jitter-x) - var(--size) / 2);
  top: calc((var(--row) + 0.5) * var(--cell-h) + var(--dy) * var(--jitter-y) - var(--size) / 2);
  width: var(--size);
  height: var(--size);
}
```

- 隣り合う 2 つの数字の中心は、ずれても `マスの大きさ − ずらせる量 × 2 ＝ 直径 ＋ spacing` 以上離れる。そのため、当たり判定どうしの間が必ず `--space-button-gap`（24px 以上）残る
- 盤面の端のマスでも、ボタンと当たり判定は盤面の中に収まる（中心から盤面の端まで `マス / 2 − ずらせる量` ＝ `(直径 + spacing) / 2` 以上）
- `BigButton` の大きさの指定（`min-width`・`min-height`・`padding`）は、じゃんけんと同じく `.board > .number` のように詳細度を上げて上書きする
- `--cols`・`--rows` は `layout.grid` から `style` で渡す

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `toNumberTouchLevel` | `'easy'`・`'normal'`・`'hard'` はそのまま。`null`・不明な ID は `'easy'` |
| `generateLayout` | 各レベルの設定で、複数のシード（1〜200）について：数字が 1〜`count` を 1 つずつ含む／マスがマス目の中で重ならない／`dx`・`dy` が -1 以上 1 未満／`items` が数字の小さい順／`isReadingOrder` にならない |
| `generateLayout`（境界） | `count` がマスの数と同じ（むずかしいの 12 マス）でも作れる／`count` が 1・マスの数より多い・0 のとき（1 は作れる、それ以外は `RangeError`）／引数を書き換えない／同じシードなら同じ結果 |
| `generateLayout`（読む順の入れ替え） | 乱数を差し替えて読む順の配置になる場合でも、1 と 2 の入れ替えで読む順にならない |
| `isReadingOrder`・`isSameLayout` | 手で作った配置で `true`／`false` を確かめる（ずれだけちがう配置は同じとみなす） |
| `generateQuestions` | 出題数どおりの問題数／直前の問題と同じ配置が続かない（複数のシード）／同じシードなら同じ結果 |
| `evaluateTap` | 次の数字 → `advanced`／最後の数字 → `cleared`／ちがう数字・押した数字 → `ignored`／`total` が 1 のとき |
| `NumberTouchBoard` | 数字の数だけボタンが出る／`nextNumber` より小さい数字は `disabled` で ✓ が付く／押すと `tap` に数字が出る／`disabled` のときは押しても出ない |
| `NumberTouchPlay` | 1 から順に押すとクリアして `answer(true)` が 1 回だけ出る／ちがう数字を押しても `answer` は出ず、「つぎは」も変わらない／クリアまで下の段に「次へ」がない／「次へ」で次の問題に進み「つぎは 1」に戻る／最後の問題で「結果を見る」→ `finish` が 1 回だけ出る（連打しても 1 回） |

- 画面のテストは `vi.useFakeTimers()` で `PRESS_FEEDBACK_MS`・`POST_PRESS_LOCK_MS` を進める（じゃんけん・めいろのテストと同じ）。数字のボタンは表示されている数字の文字から探す
- 1 画面に収まること・ずらし方の見た目は、実装後にヘッドレス Chrome で 1024×768・1280×800 を確認する（めいろ・じゃんけんと同じ）

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 指示文が 3 行になる端末や、文字を大きくする設定では、盤面が 2 段分の高さ（約 254px）より小さくなる | 想定の画面（1024×768〜1280×800）では 351px あるので余裕がある。ボタンの直径は 80px より小さくしないため、足りない場合ははみ出す。実装後に計測する |
| むずかしいは 12 マスすべてが埋まるので、2 段に並んだ「表」のように見え、ばらばら感が少ない（1024×768 では左右のずれもない） | 数字の並びはばらばらなので、探す課題としては成り立つ。ばらばら感がほしい場合は、マス目を 7 × 2 にして空きマスを作る（直径は約 81px に小さくなる） |
| ふつうとむずかしいの差が 10 個と 12 個で小さい | 試用で様子を見る。差を付けたい場合は、ふつうを 8 個にする案がある |
| ちがう数字を押しても押下表示は出るので、「押せた」と思う方がいるかもしれない | 正しい数字だけ灰色＋✓に変わり、「つぎは」の数字が進むことで区別できる。わかりにくければ、ちがう数字では押下表示を出さない方法を共通部品に足すことを検討する（そのときは「何も起きない」に近くなるが、押せないボタンと誤解されるおそれがある） |
| アプリ全体のタップのロック（約 0.5 秒）で、慣れた方が速く押すと押した数字が無視されることがある | 高齢の方の誤タップ防止を優先する。時間を測らないゲームなので、速く押す必要はない |

## 9. 実装中の変更（2026-12-20）

| 変更 | 理由 |
|---|---|
| 盤面の `disabled` はクリア後だけ true にする（2 章の表・5.2） | 押下表示中も `disabled` にすると、すべての数字が 0.5 秒ごとに灰色にちらつく。連打は `BigButton` の `useTapGuard`（アプリ全体で 1 つのロック）で防げる |
| クリアしたら「つぎは」の行を隠す（5.2・5.4） | 隠さないと、押せない最後の数字（灰色＋✓）を「つぎは ［12］」と指し続ける（UI レビューの指摘）。文言を増やさず、行の高さは残して盤面を動かさない |
| 「つぎは」の数字の枠の最小幅を `--number-touch-hint-min-width`（2.6ch）としてトークンに追加（6.1） | 2.2ch では「12」が収まらず、1 けたと 2 けたで行の幅が変わった。値の直書きを避ける（コードレビューの指摘） |
| `generateLayout` で、マス目の列・段が 1 以上の整数かも確かめる | 不正なマス目で、数字が 0 個の配置がエラーなしで返るのを防ぐ（コードレビューの指摘） |
| 前の問題と同じ配置のときの作り直しを、最大 `MAX_GENERATION_ATTEMPTS` 回（50 回）にそろえた | 49 回で止まっていた（コードレビューの指摘） |

### 計測結果（ヘッドレス Chrome）

| 画面 | レベル | スクロール | 盤面 | ボタンの直径 | 当たり判定どうしの最小の間 | 盤面からはみ出す当たり判定 |
|---|---|---|---|---|---|---|
| 1024×768 | やさしい | なし | 898 × 351px | 120px | 37〜42px | 0 |
| 1024×768 | ふつう | なし | 898 × 351px | 103px | 31px | 0 |
| 1024×768 | むずかしい | なし | 898 × 351px | 103px | 31px | 0 |
| 1280×800 | やさしい | なし | 1136 × 352px | 120px | 39〜41px | 0 |
| 1280×800 | ふつう | なし | 1136 × 352px | 120px | 39〜40px | 0 |
| 1280×800 | むずかしい | なし | 1136 × 352px | 120px | 38〜40px | 0 |

- 数字の文字は 53.76〜56px、「つぎは」の数字は 61.44〜64px（どちらも 48px 以上）
- クリアしたあと（むずかしい）もスクロールなし。下の段に「○ できました！」と「次へ」が出ても盤面は動かない
- 計測した値は 6.2 の見積もりと一致した

### 反映しなかった指摘・実機で確かめること

- ちがう数字を押した直後の約 0.5 秒は、正しい数字を押しても受け付けない（`useTapGuard` のロック。8 章のリスクのとおり）。試用で、押しまちがえた直後に押し直して戸惑う様子があれば、共通部品の側でロックの扱いを見直す
- 指示文が 3 行になると盤面が 2 段分より低くなり、下の段の数字が切れるおそれがある。実機で Android の文字サイズの設定を大きくして確かめる
- ✓ の小さな丸（36px）が、押した数字と押していない数字を見分ける手がかりとして十分かは、実機で確かめる

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- クリアしたら ○ を出し、下の段は「次へ」だけにする（「できました！」は出さない。`CLEAR_TITLE` は廃止）
