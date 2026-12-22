# 設計書：順番おぼえ（`order-memory`）

- 作成日：2026-12-21
- 要件書：`docs/requirements/order-memory.md`（確定）
- 状態：実装済み（2026-12-21）。#7・#9・#11・#13 は 0 章の案のまま実装した（回答をもらったら、ちがう場合だけ直す）。実装中の変更は 9 章

## 0. 要件書の確認事項への回答と、設計での扱い

| # | 回答 | 設計での扱い |
|---|---|---|
| 1 | 全体要件に 8 つ目のゲームとして追加する | 反映済み（`00-overview.md` 3.2・3.2.8） |
| 2 | もう一度光らせて再挑戦。2 回目もちがえば正しい順番を見せる | `MAX_ATTEMPTS = 2`。共通の `AttemptOutcome`（`retry`／`reveal`）を使う（4.2・5.2） |
| 3 | 5問／10問／15問 | `questionCounts` は省略（共通の `DEFAULT_QUESTION_COUNTS`） |
| 4 | 自分で見直すボタンは置かない | 「もう一度見る」は 1 回目にまちがえたときだけ出す |
| 5 | マスは四角のまま、並び方（盤の形）をいろいろにする | 形の一覧を `data.ts` に置く（4.3） |
| 6 | マスの数と光る回数で分ける | `LEVEL_SETTINGS`（4.1） |
| 8 | 「見る」ボタンを押してから光る（2026-12-21 回答） | 段階 `ready` で「見る」（オレンジ）を出す（5.2） |
| 10 | 押したマスに順番の番号を出す（2026-12-21 回答） | 押したマスは灰色＋番号（6 章） |
| 12 | 盤の形は作っておいた一覧から選ぶ（2026-12-21 回答） | `SHAPE_PATTERNS`（4.3） |
| 14 | 2 回目もちがったら、マスに番号を出して見せる（2026-12-21 回答） | 段階 `revealed` で、正しいマスを正解の色＋番号で出す（6 章） |

### まだ答えをもらっていない確認（要件書の仮のまま設計した）

| # | 仮の内容 | 設計での扱い |
|---|---|---|
| 7 | 名前は「順番おぼえ」 | `title: '順番おぼえ'`。変わってもこの値を変えるだけ |
| 9 | 1 マス 1 秒光って 0.5 秒あける | `LIT_MS = 1000`・`GAP_MS = 500`（定数なので後で変えやすい） |
| 11 | 押したマスをもう一度押したら、ちがうマスを押したのと同じ扱い | **設計では変更を提案する**：押したマスは押せない（灰色＋番号）にする。すうじタッチと同じで、手のふるえで同じマスを 2 回押しても「おしい」にならない。同じマスは 2 回光らない（#13）ので、押したマスを押せなくしても答えられなくなることはない |
| 13 | 1 問の中で同じマスは 2 回光らせない | `generateQuestions` で、盤のマスをシャッフルして先頭から光る回数分を使う |

### 設計で決めたこと（要件書の文言との差）

| 要件書 | 設計 | 理由 |
|---|---|---|
| 正解のとき「○ せいかい！」 | 「○ 正解です！」（`AnswerFeedback` の既定） | 足し算・引き算、計算のきごう、とけいよみと同じ文言にそろえる |
| 2 回目もちがったとき：指示文「正しい じゅんばんは これです」 | 指示文は同じ。下の段に「△ おしい！ ばんごうの じゅんばんでした」 | `AnswerFeedback` は不正解のとき必ず補足文を出すため、番号を見る手がかりを補足文にする |

- 上の 3 点（#11 の変更・2 つの文言）は、`/implement` の最初に要件書へ反映する（1 章）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/order-memory/index.ts` | 新規 | ゲームの定義（`GameDefinition`。レベル 3 つ） |
| `src/games/order-memory/types.ts` | 新規 | レベル・盤の形・マス・問題・タップの結果・マスの表示の型 |
| `src/games/order-memory/constants.ts` | 新規 | レベルごとの設定、盤の大きさの上限、光る時間、文言 |
| `src/games/order-memory/data.ts` | 新規 | 盤の形の一覧（自作） |
| `src/games/order-memory/data.test.ts` | 新規 | 形の一覧の検証（つながっている・大きさの上限・レベルごとに足りる数） |
| `src/games/order-memory/logic.ts` | 新規 | 形の読み込み・問題生成・タップの判定・マスの表示を決める純粋関数 |
| `src/games/order-memory/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/order-memory/useLightSequence.ts` | 新規 | マスを順に光らせるタイマーの composable（このゲーム専用） |
| `src/games/order-memory/useLightSequence.test.ts` | 新規 | 光る順番・時間・止めたときの後始末のテスト |
| `src/games/order-memory/OrderMemoryPlay.vue` | 新規 | 問題画面（段階の進行・判定・下の段のボタン） |
| `src/games/order-memory/OrderMemoryPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/order-memory/components/OrderMemoryBoard.vue` | 新規 | 盤（形どおりにマスを並べる。光る・押した・正解の表示） |
| `src/games/order-memory/components/OrderMemoryBoard.test.ts` | 新規 | マスの数・表示・`tap` の通知のテスト |
| `src/games/index.ts` | 変更 | `orderMemoryGame` を登録（`clockReadingGame` の後。とけいよみが未登録なら `calcSignGame` の後。どちらも `sampleGame` の前） |
| `src/assets/styles/tokens.css` | 変更 | 順番おぼえのトークンを追加（6.1） |
| `docs/requirements/order-memory.md` | 変更 | 確認事項 #8・#10・#12・#14 の回答と、0 章の「設計で決めたこと」を反映 |
| `docs/licenses.md` | 変更なし | 絵・外部の素材は使わない（★は文字として表示） |

- 共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）・共通の型・`GamePlayView`・共通画面は **変更しない**

### 既存のものを再利用する範囲

| 再利用するもの | 使い方 |
|---|---|
| `QuestionFrame`（`spaced`） | 上：問題番号・指示文・「やめる」／中央：盤／下：正誤とボタン |
| `BigButton` | 答えるときのマス（`variant="secondary"`。押したマスは `disabled`）、「見る」（`variant="accent"`）、「もう一度見る」「次へ」「結果を見る」（`primary`）。押下表示・連打防止（`useTapGuard`）も任せる |
| `AnswerFeedback` | 「○ 正解です！」「△ おしい！ もう一度見てみましょう」（既定の補足文）「△ おしい！ ばんごうの じゅんばんでした」（`detail`） |
| `AttemptOutcome`（`src/types/game.ts`） | 1 回の答えの結果（`correct`／`retry`／`reveal`） |
| `src/utils/random.ts`（`RandomFn`・`shuffle`・`pickOne`） | 形と光る順番を選ぶ |
| 進行のコード | `CalcSignPlay` の形（`phase`・`attempt`・`finished`、1 回目だけ `answer` を出す）にそろえる |
| 正誤の場所取り | `CalcSignPlay` と同じく、いちばん高い `AnswerFeedback` を `visibility: hidden` で重ねて高さを取っておく |

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── OrderMemoryPlay.vue
    └── QuestionFrame（共通・既存）… 指示文は段階で変わる（5.3）
        ├── [default スロット]
        │   └── OrderMemoryBoard.vue（このゲーム専用）
        │       ├── 答えるとき（interactive）：まだ押していないマス → BigButton（secondary）
        │       │                              押したマス → BigButton（disabled）＋番号
        │       └── それ以外のとき：マス → div（押せる見た目にしない。光る・番号・正解の表示）
        └── [answer スロット] .answer-row
            ├── .feedback … AnswerFeedback（共通）。場所取り（hidden）と表示中のものを重ねる
            └── BigButton（共通）… 「見る」／「もう一度見る」／「次へ」／「結果を見る」（段階で 1 つだけ）
```

- **答えるとき以外のマスはボタンにしない**。見る前・光っている間・判定のあとは、影のない平らな四角（`div`）で出し、答えるときだけ `BigButton`（青い枠＋下の影＝押せる見た目）に変える。「押せるようになった」ことが見た目で伝わり、光っている間に押しても何も起きないことと見た目が合う。押せないものを灰色にしないのは、盤全体が灰色だと光るマスが目立たなくなるため（`disabled` の灰色は「押したマス」だけに使う）
- タイマー（光らせる順番と時間）は `useLightSequence` に分ける。`OrderMemoryPlay` は段階の進行だけを持つ
- マスの表示（光る・押した・正解）は、`logic.ts` の `cellViews` で「マスごとの表示」の配列にしてから盤に渡す。盤は表示だけを担当し、正しいかどうかは判定しない

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `OrderMemoryPlay` | `GamePlayProps`（`level`・`questionCount`） | `GamePlayEmits`（`answer`・`finish`） |
| `OrderMemoryBoard` | `shape: BoardShape`、`views: readonly CellView[]`（`shape.cells` と同じ順）、`interactive: boolean` | `tap: [cellId: number]` |

## 3. 型定義

```ts
// src/games/order-memory/types.ts
export type OrderMemoryLevelId = 'easy' | 'normal' | 'hard'

/** レベルごとの設定 */
export interface OrderMemoryLevelSetting {
  /** 盤のマスの数の範囲 */
  readonly minCells: number
  readonly maxCells: number
  /** 光る回数 */
  readonly steps: number
}

/** 盤の形の元データ（data.ts）。'#' がマス、'.' が空き。1 行が盤の 1 段 */
export interface ShapePattern {
  /** テストやデバッグで見分けるための名前（画面には出さない） */
  readonly name: string
  readonly rows: readonly string[]
}

/** マス 1 つ */
export interface BoardCell {
  /** 盤の中の番号（0 から。上の段から、左から右の順） */
  readonly id: number
  /** 位置（左上が col 0・row 0） */
  readonly col: number
  readonly row: number
}

/** 盤の形 */
export interface BoardShape {
  readonly name: string
  /** 形を囲む四角の大きさ */
  readonly cols: number
  readonly rows: number
  /** id の順に並べる（cells[i].id === i） */
  readonly cells: readonly BoardCell[]
}

/** 1 問分 */
export interface OrderMemoryQuestion {
  readonly shape: BoardShape
  /** 光るマスの id を光る順に（同じ id は入らない） */
  readonly sequence: readonly number[]
}

/**
 * マスをタップした結果
 * - advanced：次に押すマスだった → 押した数が 1 つ増える
 * - completed：最後のマスまで正しく押した
 * - missed：ちがうマスを押した
 */
export type OrderMemoryTapResult =
  | { readonly kind: 'advanced'; readonly tappedCount: number }
  | { readonly kind: 'completed' }
  | { readonly kind: 'missed' }

/** マス 1 つの表示 */
export type CellView =
  /** 何もない（光っていない・まだ押していない） */
  | { readonly kind: 'idle' }
  /** 光っている */
  | { readonly kind: 'lit' }
  /** 押した（order：押した順番。1 から） */
  | { readonly kind: 'tapped'; readonly order: number }
  /** 正しい順番を見せている（order：光った順番。1 から） */
  | { readonly kind: 'revealed'; readonly order: number }
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 定数（`constants.ts`）

| 定数 | 値 | 意味 |
|---|---|---|
| `LEVEL_SETTINGS` | easy：`{ minCells: 4, maxCells: 5, steps: 3 }`／normal：`{ minCells: 6, maxCells: 8, steps: 4 }`／hard：`{ minCells: 8, maxCells: 10, steps: 5 }` | 要件書 4 章 |
| `BOARD_MAX_COLS` | `4` | 形を囲む四角の横の上限（6.2 の見積もり） |
| `BOARD_MAX_ROWS` | `3` | 同じく縦の上限。4 段だと 1024×768 でマスが 80px を下回る |
| `MAX_ATTEMPTS` | `2` | 1 問で答えられる回数 |
| `LEAD_IN_MS` | `500` | 「見る」を押してから 1 つ目が光るまで（押した手を下ろして盤を見る間） |
| `LIT_MS` | `1000` | 1 マスが光っている時間（確認事項 #9） |
| `GAP_MS` | `500` | 消えてから次が光るまで（同じ場所が続けて光るわけではないが、区切りをはっきりさせる） |
| `INSTRUCTION_WATCH` | `'ひかる じゅんばんを おぼえてください'` | 見る前・光っている間の指示文 |
| `INSTRUCTION_ANSWER` | `'おなじ じゅんばんに おしてください'` | 答えるとき・正解・1 回目のまちがいのあと |
| `INSTRUCTION_REVEAL` | `'正しい じゅんばんは これです'` | 2 回目もちがったとき |
| `REVEAL_DETAIL` | `'ばんごうの じゅんばんでした'` | 同上の `AnswerFeedback` の補足文 |
| `LIT_MARK` | `'★'` | 光っているマスに出す印（色だけに頼らない） |

### 4.2 関数（`logic.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toOrderMemoryLevel` | `level: string \| null` | `OrderMemoryLevelId` | `'normal'`・`'hard'` はそのまま、それ以外は `'easy'`（ほかのゲームと同じ） |
| `parseShape` | `pattern: ShapePattern` | `BoardShape` | `'#'` をマスにする。`id` は上の段から左から右の順。`cols` は行の長さ、`rows` は行の数。行の長さがそろっていない・`'#'`／`'.'` 以外の文字がある・マスが 0 個のときは `RangeError` |
| `isConnected` | `shape: BoardShape` | `boolean` | すべてのマスが上下左右のとなりでつながっていれば `true`（1 マスから幅優先でたどる） |
| `shapesForLevel` | `level: OrderMemoryLevelId` | `BoardShape[]` | `SHAPE_PATTERNS` を `parseShape` し、マスの数が `minCells`〜`maxCells` のものを返す |
| `generateQuestions` | `level: OrderMemoryLevelId`、`count: number`、`random: RandomFn = Math.random` | `OrderMemoryQuestion[]` | 下の「問題の作り方」。`count` が 0 以上の整数でないときは `RangeError` |
| `evaluateTap` | `question: OrderMemoryQuestion`、`tappedCount: number`、`cellId: number` | `OrderMemoryTapResult` | `cellId === sequence[tappedCount]` で、それが最後 → `completed`／最後でない → `advanced`（`tappedCount + 1`）／それ以外 → `missed` |
| `outcomeOf` | `result: 'completed' \| 'missed'`、`attempt: number` | `AttemptOutcome` | `completed` → `{ kind: 'correct', firstTry: attempt === 1 }`／`missed` で `attempt < MAX_ATTEMPTS` → `retry`／それ以外 → `reveal` |
| `cellViews` | `question`、`state: { litCellId: number \| null; tappedCount: number; revealed: boolean }` | `CellView[]`（`shape.cells` の順） | `revealed` なら、`sequence` に入っているマスを `revealed`（光った順番）、ほかを `idle`。そうでなければ、`litCellId` のマスを `lit`、`sequence` の先頭から `tappedCount` 個のマスを `tapped`（押した順番）、ほかを `idle` |

**問題の作り方（`generateQuestions`）**

1. `shapesForLevel(level)` を候補にする
2. 1 問ごとに、候補から **直前の問題と同じ名前の形を除いて** `pickOne` で選ぶ（候補が 1 つしかないときはそれを使う）
3. 選んだ形のマスの `id` を `shuffle` し、先頭から `steps` 個を光る順番にする（同じマスは 2 回光らない。確認事項 #13）
4. マスの数が `steps` より少ない形があれば `RangeError`（`data.test.ts` で起きないことを確かめる）

- `logic.ts` は Vue・DOM・タイマーに依存しない。光る時間の進め方は `useLightSequence` が持つ
- 引数を書き換えない。同じ乱数関数なら同じ結果を返す

### 4.3 盤の形の一覧（`data.ts`）

自作。`'#'` がマス、`'.'` が空き。すべて 4 列 × 3 段以内で、上下左右でつながった形にする。

| レベル（マスの数） | 名前 | 形 | マス |
|---|---|---|---|
| やさしい（4〜5） | 横一列 | `####` | 4 |
| | 四角 | `##` / `##` | 4 |
| | L字 | `###` / `#..` | 4 |
| | T字 | `###` / `.#.` | 4 |
| | 階段 | `##.` / `.##` | 4 |
| | 十字 | `.#.` / `###` / `.#.` | 5 |
| | U字 | `#.#` / `###` | 5 |
| ふつう（6〜8） | 2×3 | `###` / `###` | 6 |
| | 大きい階段 | `##..` / `.##.` / `..##` | 6 |
| | 横長の十字 | `.#..` / `####` / `.#..` | 6 |
| | 山 | `.##.` / `####` | 6 |
| | H字 | `#.#` / `###` / `#.#` | 7 |
| | ロ字 | `###` / `#.#` / `###` | 8 |
| | 2×4 | `####` / `####` | 8 |
| むずかしい（8〜10） | （ふつうのロ字・2×4 も入る） | | 8 |
| | 太い十字 | `.##.` / `####` / `.##.` | 8 |
| | 3×3 | `###` / `###` / `###` | 9 |
| | 坂 | `##..` / `###.` / `####` | 9 |
| | 横長のロ字 | `####` / `#..#` / `####` | 10 |
| | 工字 | `####` / `.##.` / `####` | 10 |
| | 船 | `####` / `####` / `.##.` | 10 |

- やさしい 7 種類、ふつう 7 種類、むずかしい 8 種類。同じ形が続かないので、15 問でも見た目が変わる
- 形は回転・裏返しをせず、この向きのまま使う（「L字」がいつも同じ向きで出るほうが、形として覚えやすい）
- 市販の教材の図をなぞったものではなく、マスの数と画面の大きさから自作した

## 5. 画面の進行と状態管理

### 5.1 `OrderMemoryPlay` の状態

| 状態 | 型 | 内容 |
|---|---|---|
| `questions` | `OrderMemoryQuestion[]` | 最初に `generateQuestions(toOrderMemoryLevel(props.level), props.questionCount)` で作る |
| `index` | `ref<number>` | 何問目か（0 から） |
| `phase` | `ref<Phase>` | 下の 5.2 |
| `attempt` | `ref<number>` | 何回目の答えか（1 から） |
| `tappedCount` | `ref<number>` | 今の答えで正しく押した数 |
| `finished` | `ref<boolean>` | 「結果を見る」を押した（二重の `finish` を防ぐ） |
| `light` | `useLightSequence()` | `litCellId`（光っているマス）・`start`・`stop` |

### 5.2 段階の移り変わり

```ts
/**
 * - ready：見る前（「見る」を待つ）
 * - showing：光っている
 * - answering：答えている
 * - retry：1 回目にまちがえた（「もう一度見る」を待つ）
 * - correct：正解
 * - revealed：2 回目もまちがえ、正しい順番を見せている
 */
type Phase = 'ready' | 'showing' | 'answering' | 'retry' | 'correct' | 'revealed'
```

```
ready ──（「見る」）──▶ showing ──（光り終わる）──▶ answering
                          ▲                          │ マスの press → evaluateTap
                          │                          ├─ advanced  → tappedCount を進める
                          │                          ├─ completed → outcomeOf('completed') → correct
                          │                          └─ missed    → outcomeOf('missed', attempt)
                          │                               ├─ retry  → retry
                          │                               └─ reveal → revealed
retry ──（「もう一度見る」）── attempt = 2、tappedCount = 0 ─┘
correct／revealed ──（「次へ」）──▶ 次の問題の ready（attempt = 1、tappedCount = 0）
                  ──（「結果を見る」）──▶ finished = true、emit('finish')
```

- `answer` は **1 回目の答えが決まったときに 1 回だけ** 出す（1 回目に正解 → `true`、1 回目にまちがえた → `false`）。2 回目の結果では出さない（計算のきごうと同じ）
- 「見る」「もう一度見る」は `light.start(question.sequence, () => { phase = 'answering' })`。光っている間（`showing`）は下の段にボタンを出さず、盤も押せない（`interactive = false`）
- まちがえたマスには何も印を付けない（「×」・赤・揺れなし）。押したところまでの番号は `retry` の間も残し、「もう一度見る」で消す
- 正しいマスを押したときは `BigButton` の押下表示（200ms）のあとに `press` が出るので、「押したことがわかる反応のあとに番号が出る」が満たせる
- 盤は `:key="index"` で問題ごとに作り直す
- 「やめる」などでコンポーネントが外れたら、`useLightSequence` がタイマーを止める

### 5.3 段階ごとの表示

| 段階 | 指示文 | 盤（`interactive`） | 下の段 |
|---|---|---|---|
| `ready` | `INSTRUCTION_WATCH` | すべて `idle`（平らな白い四角）。押せない | 「見る」（`accent`＝オレンジ） |
| `showing` | `INSTRUCTION_WATCH` | 光っているマスだけ `lit`。押せない | 何も出さない（高さは残す） |
| `answering` | `INSTRUCTION_ANSWER` | 押せる（`true`）。押したマスは灰色＋番号 | 何も出さない |
| `retry` | `INSTRUCTION_ANSWER` | 押したところまでの番号を残す。押せない | 「△ おしい！ もう一度見てみましょう」＋「もう一度見る」 |
| `correct` | `INSTRUCTION_ANSWER` | すべての番号が出ている。押せない | 「○ 正解です！」＋「次へ」／「結果を見る」 |
| `revealed` | `INSTRUCTION_REVEAL` | 光ったマスを正解の色＋番号（`revealed`）。押せない | 「△ おしい！ ばんごうの じゅんばんでした」＋「次へ」／「結果を見る」 |

### 5.4 `useLightSequence`（このゲーム専用の composable）

| 名前 | 内容 |
|---|---|
| `litCellId` | `Readonly<Ref<number \| null>>`。光っているマス（光っていなければ `null`） |
| `start(sequence, onDone)` | 動いている途中なら止めてから始める。`LEAD_IN_MS` 待つ → 1 つ目を `LIT_MS` 光らせる → `GAP_MS` 消す → … 最後のマスが消えたら `onDone()` |
| `stop()` | 予定しているタイマーをすべて取り消し、`litCellId = null` |
| 後始末 | `onBeforeUnmount` で `stop()`（「やめる」で結果画面に移ったあとに `onDone` が呼ばれないように） |

- タイマーは `setTimeout` を 1 つずつつなぐ（同時に 1 つだけ持つ）。ゲームの外では使わないので `src/composables/` には置かない
- 光るのは色と印をパッと切り替えるだけで、ふわっと変わる動きは付けない（`prefers-reduced-motion` でも同じ表示になる）

### 5.5 共通基盤・Pinia との関わり

- ストア・`sessionStorage`・ルーターは直接触らない。正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は `GamePlayView` が行う
- 途中で「やめる」を押した場合、`answer` を出していない問題は解いた問題数に入らない（要件書 5 章）。1 回目にまちがえて `retry` 中にやめた場合は、その問題は `answer(false)` を出しているので解いた問題数に入る（計算のきごうと同じ）
- 結果の言葉は共通の「正解」（`scoreLabel` は省略）

## 6. 画面レイアウト（上から下への配置）

```
┌──────────────────────────────────────────────────┐
│ [2問目／5問]  ひかる じゅんばんを          [やめる] │ 上：QuestionFrame の header
│               おぼえてください                     │    （指示文は 2 行になる想定で見積もる）
├──────────────────────────────────────────────────┤
│                                                  │
│                 ┌──┐  ┌──┐                       │ 中央：OrderMemoryBoard
│                 │  │  │★ │                       │ 　形を囲む四角を枠の中央に置く
│                 └──┘  └──┘                       │ 　（例：やさしいの「U字」の一部が光っている）
│                 ┌──┐  ┌──┐  ┌──┐                 │
│                 │  │  │  │  │  │                 │
│                 └──┘  └──┘  └──┘                 │
├──────────────────────────────────────────────────┤
│       ○ 正解です！             [ 次へ ]           │ 下：正誤＋ボタン（段階で変わる）
└──────────────────────────────────────────────────┘
```

- **盤**：`display: grid` で `grid-template-columns: repeat(shape.cols, var(--cell))`・`grid-template-rows: repeat(shape.rows, var(--cell))`、マスは `grid-column: col + 1`・`grid-row: row + 1`。盤を中央の枠の中央に置く
- **マスの大きさ** `--cell`：形によらず **4 列 × 3 段が入る大きさで固定** する（形が変わってもマスの大きさが変わらないように）。中央の枠を `container-type: size` にして計算する

  ```css
  .board-area {
    container-type: size;
    --gap: calc(var(--hit-area-extra) * 2 + var(--space-button-gap));
    --cell: clamp(
      var(--order-memory-cell-min),
      min(
        (100cqw - var(--gap) * 3) / 4,  /* BOARD_MAX_COLS */
        (100cqh - var(--gap) * 2) / 3   /* BOARD_MAX_ROWS */
      ),
      var(--order-memory-cell-max)
    );
  }
  .board { gap: var(--gap); }
  ```

  4・3 は `BOARD_MAX_COLS`・`BOARD_MAX_ROWS` を `style` の `--max-cols`・`--max-rows` で渡して使う（値の二重管理を避ける）
- **マスの見た目**

  | 表示 | 見た目 |
  |---|---|
  | `idle`（押せないとき） | 白地・灰色の枠（`--color-border`）・影なし・角丸 `--button-radius` |
  | `idle`（答えるとき） | `BigButton` の `secondary`（白地・青い枠・下の影） |
  | `lit` | `--order-memory-lit-bg` の地に白い ★（`--font-size-choice`）。枠も同じ色 |
  | `tapped` | `BigButton` の `disabled`（灰色）に番号（`--font-size-choice`、`--color-on-disabled`） |
  | `revealed` | 正解の色（`--color-correct-bg` の地・`--color-correct` の太い枠）に番号（`--color-correct`） |

  - 読み上げ用に、`lit` は「ひかっています」、`tapped` は「（番号）ばんめに おしました」、`revealed` は「（番号）ばんめ」を `sr-only` で添える。★ は `aria-hidden`
- **下の段**：`.answer-row` に正誤（左）とボタン（右）を横に並べ、間を `--space-xl` あける。正誤はいちばん高い表示（2 行の「おしい！」）を `visibility: hidden` で重ねて高さを取っておき、段階が変わっても盤が上下に動かないようにする。`ready` の「見る」だけのときも同じ高さ

### 6.1 追加するトークン（`tokens.css`）

| トークン | 値 | 用途 |
|---|---|---|
| `--order-memory-cell-min` | `80px` | マスの 1 辺の下限（ボタンの高さの基準） |
| `--order-memory-cell-max` | `140px` | マスの 1 辺の上限 |
| `--order-memory-lit-bg` | `#b45309` | 光っているマスの地。白い ★ とのコントラスト 5.0:1、白地のマスとのちがいも 5.0:1（非テキストの基準 3:1 以上）。ボタンのオレンジ（`--color-accent`）・青とは別の色にして、押せるボタンと見まちがえないようにする |

- ほかの色は既存のもの（`--color-surface`・`--color-border`・`--color-correct`・`--color-correct-bg`・`BigButton` の灰色）を使う

### 6.2 収まることの見積もり

中央の枠の内側の広さは、すうじタッチの設計（6.2）の計測値を使う（指示文 2 行、下の段がボタン 1 つ分のとき）：1024×768 で 高さ 455px × 幅 898px、1280×800 で 高さ 458px × 幅 1136px。

下の段は 2 行の `AnswerFeedback`（約 128px）で高さを取るので、ボタン 1 つ分（約 101〜104px）より約 27px 高くなり、その分だけ中央の枠が低くなる。

| 項目 | 1024×768 | 1280×800 |
|---|---|---|
| 盤を置ける広さ | 高さ 約 428px × 幅 898px | 高さ 約 431px × 幅 1136px |
| マスの間 `--gap`（8×2 ＋ `--space-button-gap`） | 約 47px | 約 54px |
| 縦 3 段から決まるマス（(高さ − gap × 2) ÷ 3） | 約 111px | 約 107px |
| 横 4 列から決まるマス（(幅 − gap × 3) ÷ 4） | 約 189px | 約 243px |
| **マスの 1 辺**（小さいほう） | **約 111px** | **約 107px** |
| 盤のいちばん大きい広さ（4 × 3） | 585 × 427px | 590 × 429px |

- どちらの画面でも、マスは 80px 以上、当たり判定どうしの間は `--space-button-gap`（24px 以上）残る
- 4 段にすると 1024×768 で (428 − 47 × 3) ÷ 4 ≒ 72px になり 80px を下回る。これが `BOARD_MAX_ROWS = 3` の理由
- 下の段の横幅：いちばん長いのは「△ おしい！ ばんごうの じゅんばんでした」（約 560px）＋ 間 48px ＋「結果を見る」（約 220px）＝ 約 830px で、1024×768 で使える幅（約 950px）に収まる

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `toOrderMemoryLevel` | `'easy'`・`'normal'`・`'hard'` はそのまま。`null`・不明な ID は `'easy'` |
| `parseShape` | `id` が上の段から左から右の順／`cols`・`rows` が正しい／行の長さがそろっていない・知らない文字・マス 0 個で `RangeError` |
| `isConnected` | つながった形で `true`、離れたマスがある形（例：`#.#`）で `false`、1 マスで `true` |
| `SHAPE_PATTERNS`（`data.test.ts`） | すべて `parseShape` できる／すべて `isConnected`／すべて 4 列 × 3 段以内／名前が重ならない／同じ形が重ならない／各レベルの候補が 2 種類以上ある（同じ形を続けないため）／各レベルの候補のマスの数が `steps` 以上 |
| `generateQuestions` | 複数のシード（1〜200）× 各レベル × 15 問で：問題数どおり／形のマスの数がレベルの範囲内／`sequence` の長さが `steps`／`sequence` に同じ id がない／`sequence` の id が形のマスにある／直前の問題と同じ形が続かない。同じシードなら同じ結果。`count` が 0 なら空、負・小数で `RangeError` |
| `evaluateTap` | 正しい順に押すと `advanced` → … → `completed`／途中でちがうマス → `missed`／押したマスをもう一度 → `missed`（画面では押せないが、関数としての扱いを固定する） |
| `outcomeOf` | 1 回目の正解は `firstTry: true`、2 回目の正解は `false`／1 回目のまちがい → `retry`、2 回目 → `reveal` |
| `cellViews` | `litCellId` のマスだけ `lit`／押した数だけ `tapped` で番号が押した順／`revealed` で光ったマスに光った順の番号、ほかは `idle` |
| `useLightSequence` | `vi.useFakeTimers()` で：`LEAD_IN_MS` までは `null`／順に `LIT_MS` ずつ光り、間は `null`／最後のあとに `onDone` が 1 回だけ／`stop()` のあとは `onDone` が呼ばれない／動いている途中の `start` は前のものを取り消す／コンポーネントを外すと止まる |
| `OrderMemoryBoard` | マスの数だけ出る／`interactive` のときだけ `idle` のマスがボタンで、押すと `tap` に id が出る／`tapped` は `disabled` で番号が出る／`lit` は ★ と読み上げの文字／`interactive` でないときは押しても `tap` が出ない |
| `OrderMemoryPlay` | 「見る」→ 光り終わるまでマスが押せない → 正しい順に押すと「正解です！」と「次へ」、`answer(true)` が 1 回／1 回目にまちがえると `answer(false)` が 1 回、「もう一度見る」で同じ順番が光る → 2 回目に正解しても `answer` は増えない／2 回目もまちがえると番号の表示と「次へ」／最後の問題で「結果を見る」→ `finish` が 1 回だけ（連打しても 1 回） |

- 画面のテストは `vi.useFakeTimers()` で `LEAD_IN_MS`・`LIT_MS`・`GAP_MS` と `PRESS_FEEDBACK_MS`・`POST_PRESS_LOCK_MS` を進める（すうじタッチ・じゃんけんのテストと同じ）。`generateQuestions` は乱数を差し替えられないので、画面のテストでは光ったマス（★ が出たマス）を順に記録して、その順に押す
- 1 画面に収まること・マスの大きさは、実装後にヘッドレス Chrome で 1024×768・1280×800 の各レベル・各段階（とくに `retry`・`revealed`）を計測する

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 光っている間に「やめる」を押し、確認ダイアログで「つづける」を選ぶと、ダイアログの裏で光り終わっていて見のがす | まちがえても「もう一度見る」で見直せるので、まずはこのまま。困る様子があれば、`GameSession` に「ダイアログを開いている」を足して、その間は光るのを止める（共通部品の変更になる） |
| 1 マス 1 秒でも、むずかしい（5 回）は光り終わるまで 8 秒かかり、待つのがつらい方がいる | 定数（`LIT_MS`・`GAP_MS`）を変えるだけで調整できる。試用で様子を見る |
| 平らなマスとボタンのマスの切り替え（見た目が変わる）で、盤が動いたように感じる | マスの大きさ・位置は変えず、枠の色と影だけが変わるようにする（`BigButton` の大きさの指定は詳細度を上げて上書きし、`div` と同じ大きさにそろえる。じゃんけん・すうじタッチと同じやり方） |
| 「押したマスは押せない」（#11 の変更）にすると、要件書の仮の内容とちがう | 0 章で確認をお願いする。仮の内容に戻す場合は、押したマスを `idle` と同じボタンのままにし、押したら `missed` にするだけ（`evaluateTap` はすでにその扱い） |
| 押したマスの灰色（`disabled`）が、「押せない」と「押した」のどちらにも見える | 番号を必ず出すので「押した」とわかる。すうじタッチの ✓ と同じ考え方 |
| `useTapGuard` のロック（約 0.5 秒）で、慣れた方が速く押すと押したマスが無視される | 高齢の方の誤タップ防止を優先する。時間を測らないので、速く押す必要はない（すうじタッチと同じ） |
| 形が回転しないので、15 問だと同じ形が何度か出る | 同じ形は続けて出さない。足りなければ `data.ts` に形を足すだけでよい |

## 9. 実装中の変更（2026-12-21）

| 変更 | 理由 |
|---|---|
| `types.ts` に `CellViewState`（`cellViews` の `state` 引数の型）を足した | 4.2 の `state` に名前を付けただけ。中身は設計どおり |
| レベルの説明（「3 回 ひかる」など）を `LEVEL_SETTINGS.steps` から組み立てる | 光る回数を変えたときに説明だけ古いまま残らないように（コードレビューの指摘） |
| 要件書の 1 回目の不正解の文言を「もう一度見てみましょう」（`AnswerFeedback` の既定）にそろえた | 要件書の「もう一度 見てみましょう」と表記がずれていた（コードレビューの指摘） |

### 計測結果（ヘッドレス Chrome）

| 画面 | レベル | スクロール | 盤を置ける広さ | マスの 1 辺 | 当たり判定どうしの最小の間 | 盤からはみ出すマス |
|---|---|---|---|---|---|---|
| 1024×768 | やさしい／ふつう／むずかしい | なし | 898 × 446px | 118px | 31px | 0 |
| 1280×800 | やさしい／ふつう／むずかしい | なし | 1136 × 434px | 108px | 38px | 0 |

- 見る前・光っている間・1 回目にまちがえたあと（「おしい！」＋「もう一度見る」）のどれでも、盤の広さは変わらない（下の段の高さを取っておく作りが効いている）
- 見積もり（6.2）より 1024×768 の盤が少し高く、マスが 7px ほど大きくなった（指示文の行の高さの見積もりが大きめだったため）

### 反映しなかった指摘・確認待ち

- **1 回目にまちがえたあと（`retry`）の指示文**：「おなじ じゅんばんに おしてください」のままだが、このときマスは押せず、次に押すのは「もう一度見る」（UI レビューの指摘）。5.3 の表を変えることになるので、ユーザーに確認してから直す。案：`retry` では「ひかる じゅんばんを おぼえてください」に戻す
- 光るマスの色（`#b45309`）が「見る」のオレンジ（`#c2410c`）に近い（両レビューの参考）。光っている間は下の段にボタンが出ず、★ も付くので、そのままにした。実機で見分けにくければ色を変える
- 押せるマスの読み上げがどれも「マス」で区別できない（参考）。高齢者向け UI のルールの対象ではないので、必要になったら位置を添える
- `views` と `cells` の長さが合わないときに黙って `idle` で出す（参考）。`cellViews` が必ず同じ長さを返すので、そのままにした

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 1 回目のまちがい：△ を少しだけ出して消し、下の段は「もう一度見る」だけにする。2 回ともまちがい：△ だけ（盤に正しい順番が出る）。`REVEAL_DETAIL` は廃止

## 変更（2026-12-22・ユーザーの指示）：「見る」を押さなくても光り始める

これより前の章の「見る」ボタンと段階 `ready` の記述は、この章で置きかえる。「もう一度見る」（1 回目にまちがえたとき）は変えない。

- 段階 `ready` と「見る」ボタンをなくし、問題が出たら `showing` から始める（最初の問題は `onMounted`、次からは `next`）
- `FIRST_LEAD_IN_MS`（1500ms）：問題が出てから 1 つ目が光るまで。前の問題から自動で切り替わる（`auto-next.md`）こともあるので、「もう一度見る」のあと（`LEAD_IN_MS` 500ms）より長く取る
- `useLightSequence` の `start` に、待つ時間 `leadInMs`（省略時は `LEAD_IN_MS`）を追加
- 「やめる」の確認を出している間（`GameSession.paused`）は光るのを止め、閉じたら 1 つ目から光らせる（8 章のリスク「ダイアログの裏で光り終わる」への対応）
