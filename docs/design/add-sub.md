# 設計書：計算（足し算・引き算・掛け算・割り算）（`add-sub`）

- 作成日：2026-12-19
- 要件書：`docs/requirements/add-sub.md`（確定）
- 状態：確認中
- 更新：2026-12-20（実装時のレビューを反映：正解のボタンの印を輪に変更、「次へ」を選択肢から離す、レベルの説明を 2 行に。ユーザー確認済み）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/add-sub/index.ts` | 新規 | ゲームの定義（`GameDefinition`） |
| `src/games/add-sub/types.ts` | 新規 | レベル・演算・式・問題の型 |
| `src/games/add-sub/logic.ts` | 新規 | 式の候補づくり・問題生成・選択肢づくり・判定の純粋関数 |
| `src/games/add-sub/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/add-sub/AddSubPlay.vue` | 新規 | 問題画面（問題の進行・判定・選択肢ボタン） |
| `src/games/add-sub/AddSubPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/add-sub/components/AddSubEquation.vue` | 新規 | 式の表示（「8 ＋ 7 ＝ ？」。判定後は「？」を答えに置きかえる） |
| `src/games/index.ts` | 変更 | `addSubGame` を `GAMES` の先頭に登録（全体要件 3.2 の順） |
| `src/types/game.ts` | 変更 | `AttemptOutcome` を word-sort から移し、共通の型にする。`GameLevel.description` のコメントに「改行（`\n`）で行を分けられる」を書き足す |
| `src/games/word-sort/types.ts` | 変更 | `AttemptOutcome` を `@/types/game` から再エクスポートする（word-sort の他のコードは変更なし） |
| `src/components/BigButton.vue` | 変更 | 正解のボタンを示す `marked` を追加 |
| `src/assets/styles/tokens.css` | 変更 | 式・選択肢ボタンの文字サイズ、選択肢ボタンの幅のトークンを追加 |
| `src/views/LevelSelectView.vue` | 変更 | レベルの説明文の改行（`\n`）で行を分ける（`white-space: pre-line`） |

- 問題は自動生成のため `data.ts` は作らない
- 共通画面（トップ・出題数選択・結果・今日の成果）と `GamePlayView` は変更しない。レベル選択は説明文の改行の対応だけ変更する（下記）

### 共通部品を変更する理由

- **`BigButton` の `marked`**：要件 3.2 で「2 回目も不正解のとき、正しい答えのボタンを色だけでなく枠線・記号でも示す」必要がある。今の `BigButton` は押せないと必ず灰色になり、正解のボタンを目立たせられない。ルール（`vue.md`：足りない機能は共通部品の側に追加する）に従い、ゲーム内で別のボタンを作らずに `BigButton` に追加する。今後の選択式のゲームでも使える
- **`AttemptOutcome` の共通化**：「1 回目正解／やり直し／正解を見せる」の結果の型が word-sort と add-sub の 2 つのゲームで同じになる。ルール（`typescript.md`：複数のゲームで使う型は `src/types/`）に従って移す。word-sort 側は再エクスポートだけにして、既存のコードとテストを変えない
- **トークン**：式と選択肢ボタンの数字を問題文として 48px 以上にするため。値を直接書かない（`vue.md`）
- **レベル選択の説明文の改行**：「ふつう」の説明「20 までの計算（くり上がりあり）」が、1024×768 ではボタンの幅に収まらず「（くり上がりあ／り）」のように言葉の途中で折り返す（実測）。`word-break: auto-phrase` でも「（くり／上がりあり）」となり解決しない。説明文を「20 までの計算」と「くり上がりあり」の 2 行に分けて表示できるよう、説明文の改行を有効にする。改行のない既存の説明（word-sort・サンプル）の見た目は変わらない

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── AddSubPlay.vue
    └── QuestionFrame（共通・既存）… 上：問題番号・指示文・「やめる」
        ├── [default スロット]
        │   ├── AddSubEquation.vue … 式
        │   └── AnswerFeedback（共通・既存）… 判定後の「○ 正解です！」「△ おしい！」
        └── [answer スロット]
            ├── BigButton（共通・既存）× 3 … 選択肢（variant="secondary"）
            └── BigButton（共通・既存）… 「次へ」／「結果を見る」（判定後のみ表示）
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `AddSubPlay` | `GamePlayProps`（`level: string \| null`, `questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `AddSubEquation` | `question: AddSubQuestion`, `revealed: boolean`（true なら「？」を答えに置きかえる） | なし（表示だけ） |
| `BigButton`（変更） | 既存の props ＋ `marked?: boolean`（既定 false） | `press: []`（変更なし） |

- 選択肢ボタンは 3 つだけで、状態の判断は `AddSubPlay` が持つため、別コンポーネントには分けない
- `AddSubEquation` は式の見た目だけを受け持つ。判定は行わない

### `BigButton` の `marked`

- 正解のボタンであることを示す。`disabled` と一緒に指定しても **灰色にせず**、正解の色（`--color-correct-bg` の背景、`--color-correct` の太い枠と文字）で表示する
- プリントの丸つけのように、ボタンの中身（数字）を **輪で囲む**（`--button-border-width` の太さの楕円の線、正解の色）。輪は見た目だけで、読み上げは `aria-label` ではなくボタン内の視覚的に隠した文字「正解」で補う
  - 当初は「右上に小さい○」としていたが、1024×768 で 2 けたの数字との間が数 px しかなく「15°」のように見えるおそれがあるため、輪に変更した（UI レビューの指摘、2026-12-20 ユーザー確認）
- `marked` だけではボタンを押せない状態にしない（押せるかどうかは `disabled` で決める）
- 既存の使い方（`marked` を指定しない）は見た目も動きも変わらない

## 3. 型定義

```ts
// src/types/game.ts に追加（word-sort から移す）
/** 1 問の中での回答の結果（何回まで答えられるかは各ゲームで決める） */
export type AttemptOutcome =
  | { readonly kind: 'correct'; readonly firstTry: boolean } // 正解（1 回目かどうか）
  | { readonly kind: 'retry' } // 不正解 → もう一度答えられる
  | { readonly kind: 'reveal' } // 最後の回答も不正解 → 正解を見せる
```

```ts
// src/games/add-sub/types.ts
export type AddSubLevelId = 'easy' | 'normal' | 'hard'
export type Operator = 'add' | 'sub'

/** 式（「左 演算 右」） */
export interface Equation {
  readonly left: number
  readonly operator: Operator
  readonly right: number
}

/** 数の範囲（min 以上 max 以下） */
export interface NumberRange {
  readonly min: number
  readonly max: number
}

/** レベル・演算ごとの式の決まり（LEVEL_RULES の 1 マス分） */
export interface EquationRule {
  readonly left: NumberRange
  readonly right: NumberRange
  readonly answer: NumberRange
  /** true なら、必ず繰り上がり（足し算）・繰り下がり（引き算）のある式だけにする */
  readonly regroup: boolean
}

/** 1 問分のデータ */
export interface AddSubQuestion extends Equation {
  readonly answer: number
  /** 選択肢 3 つ。小さい順。必ず answer を含む */
  readonly choices: readonly number[]
}
```

```ts
// src/games/word-sort/types.ts（変更）
export type { AttemptOutcome } from '@/types/game'
```

## 4. ゲームロジック（純粋関数）の仕様

`src/games/add-sub/logic.ts`。Vue・DOM に依存しない。乱数は `RandomFn` を引数で受け取り、`shuffle`・`randomInt` は `src/utils/random.ts` のものを使う。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `CHOICE_COUNT` | `3` | 選択肢の数 |
| `MAX_ATTEMPTS` | `2` | 1 問あたりの回答の回数 |
| `MIN_CHOICE` / `MAX_CHOICE` | `1` / `99` | 選択肢の数の範囲（要件 5 章：0 より大きく 99 以下） |
| `DISTRACTOR_OFFSETS` | `{ easy: [-2, -1, 1, 2], normal: [-2, -1, 1, 2], hard: [-10, -2, -1, 1, 2, 10] }` | まちがいの選択肢を作るときの、正解との差 |
| `OPERATOR_SYMBOLS` | `{ add: '＋', sub: '−' }` | 式に表示する記号（全角の「＋」と、マイナス記号 U+2212「−」） |
| `OPERATOR_READINGS` | `{ add: 'たす', sub: 'ひく' }` | 読み上げ用（`aria-label`） |
| `LEVEL_RULES` | 下表 | レベル・演算ごとの数の範囲と条件 |

`LEVEL_RULES`（要件 4.1 をそのまま定数にしたもの。`listEquations` が使う）

| レベル | 演算 | 左の数 | 右の数 | 条件 |
|---|---|---|---|---|
| easy | add | 1〜9 | 1〜9 | 答え ≤ 10 |
| easy | sub | 2〜9 | 1〜8 | 答え ≥ 1 |
| normal | add | 2〜9 | 2〜9 | 答え ≥ 11（必ず繰り上がり） |
| normal | sub | 11〜18 | 2〜9 | 答え ≤ 9 かつ 左の一の位 ＜ 右（必ず繰り下がり） |
| hard | add | 10〜89 | 10〜89 | 答え ≤ 99 |
| hard | sub | 11〜99 | 10〜98 | 答え ≥ 1 |

- どのレベルも 0 を使う式・答えが 0 の式は範囲の上でできない（要件 4.1）
- 候補の数：easy の足し算 45・引き算 36、normal の足し算 36・引き算 36、hard の足し算 3240・引き算 4005。出題数の最大 15 問（各演算 8 問まで）に対して十分ある

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toAddSubLevel` | `level: string \| null` | `AddSubLevelId` | `'easy' \| 'normal' \| 'hard'` 以外・null は `'easy'` |
| `calculate` | `equation: Equation` | `number` | 足し算は和、引き算は差 |
| `listEquations` | `level, operator` | `Equation[]` | `LEVEL_RULES` を満たす式をすべて列挙する（左の数の小さい順 → 右の数の小さい順） |
| `equationKey` | `equation: Equation` | `string` | 同じ式かを判定するキー。足し算は左右を入れかえても同じキー（`3＋4` と `4＋3` は同じ式として扱う）。引き算はそのまま |
| `operatorSequence` | `count, random` | `Operator[]` | 足し算 `⌊count/2⌋` 問・引き算 `⌊count/2⌋` 問に、奇数なら余り 1 問をランダムにどちらかへ足し、全体をシャッフルする |
| `createChoices` | `answer, level, random` | `number[]` | `answer + DISTRACTOR_OFFSETS[level]` のうち `MIN_CHOICE`〜`MAX_CHOICE` に入るものから 2 つをランダムに選び、`answer` と合わせて **小さい順** に並べる。`answer` が範囲外なら `RangeError`（答えは 1〜99 なので、候補は必ず 2 つ以上ある：答え 1 → 2・3、答え 99 → 97・98） |
| `generateQuestions` | `level, count, random = Math.random` | `AddSubQuestion[]` | `operatorSequence` の順に、その演算の候補（`listEquations`）から、それまでに出した式と `equationKey` が重ならないものをランダムに選ぶ。`answer = calculate(式)`、`choices = createChoices(...)`。`count` が負・小数なら `RangeError`。候補が足りなくなったら `RangeError`（今のレベル・出題数では起きない） |
| `isCorrect` | `question, choice: number` | `boolean` | `choice === question.answer` |
| `evaluateAttempt` | `question, choice, attempt: number` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < MAX_ATTEMPTS` → `retry`、それ以外 → `reveal`（word-sort の `evaluateAttempt` と同じ考え方） |

- すべて引数を書き換えない。同じ引数（同じシードの乱数）なら同じ結果を返す
- `listEquations` は呼ぶたびに列挙する（hard でも約 4000 件で、1 回のプレイで最大 2 回しか呼ばないため、キャッシュしない）
- `generateQuestions` の「ランダムに選ぶ」は、候補の配列を途中までシャッフルする方法で行う（前から順に、残りの中からランダムに 1 つ選んで入れかえる。すでに出した式と同じものはとばす）。毎回すべての候補を調べないので、hard でも速い（テストで多くのシードを試しても時間がかからない）

## 5. 画面の進行と状態管理

### 5.1 `AddSubPlay` の状態

| 状態 | 内容 |
|---|---|
| `questions` | `generateQuestions(toAddSubLevel(level), questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `attempt` | 回答の回数（1 または 2） |
| `phase` | `'answering'`（1 回目を選ぶ）／`'retry'`（1 回目の不正解のあと選び直す）／`'correct'`（正解）／`'revealed'`（正解を表示） |
| `triedChoices` | 選んで不正解だった数（押せない状態にする） |

### 5.2 状態の移り変わり

```
answering ──選択肢を押す──▶ 正解 ──────────────▶ correct ──次へ──▶ 次の問題の answering
    │                        （answer(true) を通知）
    └──選択肢を押す──▶ 不正解 ─▶ retry（押した数を triedChoices に入れる）
                       （answer(false) を通知）
retry ─────選択肢を押す──▶ 正解 ──────────────▶ correct（通知しない）
    └──選択肢を押す──▶ 不正解 ─▶ revealed（通知しない）
correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- `answer` は 1 問につき 1 回だけ（1 回目の回答のとき）。正答数 ＝ 1 回目で正解した数（要件 6 章）
- 選択肢を受け付けるのは `answering` と `retry` のときだけ。`triedChoices` に入っている数は受け付けない
- 次の問題に進むとき、`attempt = 1`・`phase = 'answering'`・`triedChoices = []` に戻す
- 押下表示・連打防止は `BigButton`（`useTapGuard`）に任せる。押してから 200ms の押下表示のあとで判定し、さらに 300ms は次のタップを受け付けない（アプリ全体で 1 つのロックなので、隣の選択肢や「次へ」の続けての誤タップも防げる）

### 5.3 ボタンの見た目

| 状態 | 選択肢ボタン | 「次へ」 | 中央の表示 |
|---|---|---|---|
| answering | 3 つとも押せる（白地に青、`secondary`） | 表示しない（場所だけ空けておく） | 式「8 ＋ 7 ＝ ？」 |
| retry | 押した数だけ押せない（灰色・影なし）。残り 2 つは押せる | 表示しない | ＋「△ おしい！ もう一度やってみましょう」 |
| correct | 正解の数は `marked` ＋ `disabled`（緑の太い枠・数字を囲む輪）。ほかは灰色 | 表示する（青、`primary`） | 式の「？」を答えに置きかえる ＋「○ 正解です！」 |
| revealed | 正解の数は `marked` ＋ `disabled`。ほかは灰色 | 表示する | 式の「？」を答えに置きかえる ＋「△ おしい！ 正解は「15」です」 |

- 押せないボタン（灰色）と押せるボタンは、色に加えて **影（押せるボタンだけ下に影があり浮いて見える）と枠の色** でも区別できる（`BigButton` の既存の見た目）
- 不正解のボタンを赤くする・「×」を付けることはしない（要件 8 章）

### 5.4 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

## 6. 画面レイアウト（上から下への配置）

```
┌─────────────────────────────────────────────────┐
│ [3問目／10問]  計算をして、答えをえらんでください   [やめる] │ ← QuestionFrame（既存）
├─────────────────────────────────────────────────┤
│                                                 │
│             8  ＋  7  ＝ ┌──┐                     │ ← AddSubEquation
│                          │？│                     │   「？」は点線の枠
│                          └──┘                     │
│                                                 │
│          ( △ おしい！ もう一度やってみましょう )      │ ← AnswerFeedback（高さは常に確保）
├─────────────────────────────────────────────────┤
│    [  14  ]   [  15  ]   [  16  ]        [ 次へ ]  │ ← answer スロット
└─────────────────────────────────────────────────┘
       選択肢（小さい順・固定幅）     ↑広めの間隔  判定後のみ表示
```

### 6.1 配置の決まり

- **式**：横 1 行。数字・記号・「＝」をすべて同じ文字サイズ・太さで表示する（`--font-size-equation`）。「？」は点線の枠（`--color-slot-bg` の背景）で「ここが答え」とわかるようにし、判定後は同じ枠の中に答えの数を実線の枠で表示する（枠の大きさは変えず、式がずれないようにする）。読み上げ用に `aria-label`（例：「8 たす 7 は」）を付ける
- **正誤の表示**：式の下。表示していないときも同じ高さを確保し（`visibility: hidden` の場所取り）、判定のたびに式が上下に動かないようにする
- **選択肢ボタン**：answer スロットに横 1 列。3 つとも同じ幅（`--choice-button-width`）で、数字は `--font-size-choice`。間隔は `--space-button-gap`（24px 以上）
- **「次へ」**：選択肢の右に、同じ列で置く。判定前も場所だけ確保して（`visibility: hidden`。押せず、読み上げにも出ない）、判定後に選択肢ボタンの位置が横にずれないようにする（押した直後にボタンが動くと、続けてのタップで別のボタンを押すおそれがあるため）
- **「次へ」と選択肢の間**：ほかのボタンの間隔（`--space-button-gap`）に `--space-xl`（48px）を足して離す。押下表示とロック（合わせて 500ms）のあとに手の震えで隣を押し、(1) 右端の選択肢の直後に「次へ」に当たって正誤をよく見ないまま進む、(2)「次へ」の直後に次の問題の右端の選択肢に当たって 1 回目の回答になる、のを防ぐ（UI レビューの指摘、2026-12-20 ユーザー確認）
- **「やめる」**：`QuestionFrame` の右上（既存）。選択肢ボタンから最も離れた位置になる

### 6.2 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--font-size-equation` | `clamp(64px, 14vh, 128px)` | 式は画面の主役。問題文の基準（48px）より大きくし、中央の高さに合わせて追従させる |
| `--font-size-choice` | `clamp(48px, 7vh, 64px)` | 選択肢の数字も問題文と同じ 48px 以上（要件 8 章） |
| `--choice-button-width` | `clamp(160px, 16vw, 220px)` | 2 桁の数が入り、3 つ＋「次へ」が横 1 列に収まる幅 |

- 色は既存のトークンを使う（正解の色 `--color-correct`・`--color-correct-bg`、「？」の枠 `--color-slot-bg`・`--color-border`）。いずれもコントラスト AA を確認済みの組み合わせ

### 6.3 収まることの根拠

word-sort の計測（`docs/design/word-sort.md` 7.2）で、`QuestionFrame` の中央の内側は 1024×768 で 455px、1280×800 で 458px（answer スロットが 1 列のとき）。

**高さ（1024×768）**

| 部分 | 高さ（目安） |
|---|---|
| 式（文字 107.5px × 行の高さ 1.2 ＋「？」の枠の上下の余白・線） | 約 150px |
| 式と正誤表示の間隔（`--space-m`） | 24px |
| 正誤表示（`AnswerFeedback`：記号 76.8px、見出し＋補足の 2 行、上下の余白・線） | 約 120px |
| **合計** | **約 294px**（中央の内側 455px に対し、余裕 約 160px） |

- answer スロット：選択肢ボタンは文字 53.8px × 1.3 ＋ 余白 16px ＋ 線 6px ＝ 約 92px で、`QuestionFrame` の answer の最小の高さ（84px ＋ 16px ＝ 100px）に収まる。1 列のままなので中央の高さは word-sort と同じ
- 1280×800 でも式の文字は 112px で、合計は約 300px。余裕は 150px 以上

**横幅**

| 画面 | 選択肢 3 つ | 「次へ」（「結果を見る」の幅） | 間隔 3 つ | 合計 | answer スロットの幅 |
|---|---|---|---|---|---|
| 1024×768 | 164px × 3 | 約 220px | 30.7px × 3 | **約 804px** | 約 952px |
| 1280×800 | 205px × 3 | 約 230px | 38.4px × 3 | **約 960px** | 約 1190px |

- 式の横幅：最も長い「89 ＋ 10 ＝ □」でも、文字 7〜8 個分（約 800px）で中央の幅に収まる
- 「△ おしい！ 正解は「99」です」も中央の幅に収まる
- 実装後、word-sort と同じくヘッドレス Chrome で 1024×768・1280×800 の実測を行い、はみ出しがないことを確かめる
- **実測結果（2026-12-20、本番ビルド）**：3 レベル × 4 状態（回答前・1 回目不正解・2 回とも不正解・正解）の 24 通りすべてで、ページ・問題枠ともにはみ出し・スクロールなし
  - 1024×768：式＋正誤表示 268px（中央の内側 455px）、むずかしいの式の幅 823px、選択肢 164×92px・数字 53.8px、「次へ」との間 79px
  - 1280×800：式＋正誤表示 293px（中央の内側 458px）、むずかしいの式の幅 854px、選択肢 205×95px・数字 56px、「次へ」との間 87px
  - 最後の問題（「結果を見る」）も横 1 列に収まる。判定の前後で選択肢・「次へ」の位置は動かない

## 7. テスト方針

### 7.1 `logic.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `toAddSubLevel` | 3 つの ID・不正な値・null |
| `calculate` | 足し算・引き算 |
| `listEquations` | 6 通り（3 レベル × 2 演算）すべての式が `LEVEL_RULES` を満たす：数の範囲・答えの範囲・0 を使わない／easy の足し算は答え ≤ 10、引き算は 1 桁どうし／normal の足し算は **すべて繰り上がり**（一の位の和 ≥ 10）、引き算は **すべて繰り下がり**（左の一の位 ＜ 右）／hard は 2 桁どうしで答え ≤ 99・答え ≥ 1／件数（45・36・36・36・3240・4005）／境界の式を含む（例：easy の 5＋5、1＋9、2−1、normal の 9＋2、11−2、18−9、hard の 10＋89、89＋10、11−10、99−98） |
| `equationKey` | 足し算の左右入れかえは同じキー／引き算は入れかえると別のキー |
| `operatorSequence` | 偶数なら半分ずつ／奇数なら差が 1／0 問・1 問／**複数のシード** で順番が変わる |
| `createChoices` | 100 個のシード × いろいろな答え（1・2・10・11・18・20・89・90・98・99）で：3 つ／重複なし／正解を含む／小さい順／すべて 1〜99／正解との差が `DISTRACTOR_OFFSETS` のどれか／答えが範囲外で `RangeError` |
| `generateQuestions` | 3 レベル × 出題数（0・1・5・10・15）× 100 個のシードで：指定数／`answer` が式の計算結果と一致／式が `LEVEL_RULES` を満たす／選択肢の条件（上と同じ）／**同じ式が 2 回出ない**（足し算の入れかえも含む）／足し算と引き算の数の差が 1 以下／負・小数で `RangeError`／同じシードで同じ結果 |
| `isCorrect`・`evaluateAttempt` | 正解・不正解／1 回目正解（`firstTry: true`）・1 回目不正解（`retry`）・2 回目正解（`firstTry: false`）・2 回目不正解（`reveal`） |
| 乱数の端の値 | `() => 0`・`() => 0.9999999` を渡しても、`createChoices`・`generateQuestions` の条件を満たす |
| 候補の使い切り | easy の足し算（入れかえをまとめて 25 通り）で、50 問は作れ、52 問は `RangeError` |
| ゲームの定義 | `index.ts` のレベル ID が `toAddSubLevel` のレベルとそろっている／選べる出題数の最大で、全レベル・複数のシードで同じ式を出さずに作れる |
| word-sort | `AttemptOutcome` の移動後も既存のテストがそのまま通る |

### 7.2 `AddSubPlay.test.ts`

word-sort の `WordSortPlay.test.ts` と同じ方法（`mount` ＋ 偽のタイマーで `BigButton` の押下表示・ロックの時間を進める）で確かめる。

| 確かめること |
|---|
| 1 回目で正解：`answer(true)` が 1 回／「○ 正解です！」／式の「？」が答えに置きかわる／正解のボタンが `marked`・選択肢はすべて押せない／「次へ」が出る |
| 1 回目で不正解：`answer(false)` が 1 回／「もう一度やってみましょう」／押したボタンだけ押せない・残り 2 つは押せる／「次へ」は出ない |
| 1 回目不正解 → 2 回目正解：`answer` は 1 回だけ（false のまま） |
| 2 回とも不正解：`answer` は 1 回だけ／「正解は「（答え）」です」／正解のボタンが `marked` |
| 最後の問題は「結果を見る」になり、押すと `finish` が 1 回。もう一度押しても `finish` は 1 回のまま |
| 次の問題に進むと、押せないボタン・正誤表示・回数がリセットされる |
| 判定のあとに選択肢を押しても何も起きない（correct・revealed の両方。押せない状態を通りこして `press` が届いた場合も） |
| 1 回目の不正解で押せなくしたボタンに `press` が届いても、2 回目を使い切らない |
| 判定の前に「次へ」に `press` が届いても進まない |
| 押下表示の時間を進めないまま 2 つの選択肢を続けて押すと、判定するのは最初の 1 つだけ |

### 7.3 画面の確認

- `elderly-ui-check` スキルのチェックリストで確認する（文字・ボタンの大きさ、コントラスト、1 問 1 画面、やさしい表現）
- ヘッドレス Chrome で 1024×768・1280×800 の各レベル（2 桁の式・正解表示中を含む）を表示し、はみ出しがないことを実測する
- 実機（Android の Chrome）で、タップしてすぐの判定が誤タップにつながらないかを確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| タップしたらすぐ判定するため、手の震えで隣の選択肢を押してしまう | ボタン同士の間隔 24px 以上・当たり判定の拡大は間隔の半分未満（既存の `--hit-area-extra`）。押下表示中と押したあと 300ms はほかのボタンを受け付けない（`useTapGuard`）。1 回目を外しても 2 回目がある。試用で誤タップが多ければ、選んでから「こたえあわせ」で判定する方式に変える（要件の確認事項 #2 の別案） |
| 「＋」と「−」を見まちがえる | 記号を数字と同じ大きさ・太さで表示する。「−」はハイフンより長いマイナス記号（U+2212）を使う。実機で見え方を確かめ、細すぎれば記号だけ太さや字形を調整する |
| 選択肢を小さい順に並べるため、正解の位置にかたよりが出る（答え 1 のときは必ず左端など） | まちがいの選択肢を正解の上下からランダムに選ぶので、ほとんどの問題で位置は変わる。かたよりが気になれば、上下から 1 つずつ選ぶなどの調整を `createChoices` の中だけで行える |
| 選択肢が近い数ばかりで、むずかしすぎる／やさしすぎる | 差は `DISTRACTOR_OFFSETS` の定数だけで変えられるようにしておく。試用の結果を見て調整する |
| `BigButton` の変更で word-sort・共通画面の見た目が変わる | `marked` を指定しないときは今までと同じスタイルになるようにする。変更後に word-sort とサンプルの画面を確認する |
| `AttemptOutcome` の移動で word-sort が壊れる | word-sort の `types.ts` から再エクスポートするので import 先は変わらない。型チェックと既存テストで確かめる |
| `3＋4` と `4＋3` を同じ式として扱うため、easy の足し算で出せる式が 25 通りに減る | 1 回のプレイで出る足し算は最大 8 問なので足りる。要件の「同じ式を 2 回出さない」をより厳しく満たす扱い |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 出題の枠（中央の白い枠）が大きすぎたため、選択肢のボタンを大きくして、その分だけ枠を小さくした（`--choice-button-width`・`--choice-button-height`・`--font-size-choice-large`。基準の端末で高さ約 200px）
- 1 回目の不正解：△ を少しだけ出して消す。2 回とも不正解：△ だけ（式の「？」に正解が入るので、正解の文は出さない）
- 正誤が決まったら、選択肢を消して同じ場所に「次へ」を出す（選択肢と「次へ」を重ねて置き、高さは選択肢に合わせて取っておく）。正解のボタンの印（`marked`）は使わない
- 正誤の表示の場所取り（見えない `AnswerFeedback`）はやめた（記号は問題に重ねるので場所を取らない）

## 変更（2026-12-22・ユーザーの指示）：「計算」に改名、掛け算・割り算を追加

これより前の章で、足し算・引き算だけとしている所は、この章で置きかえる。ゲームID・フォルダ・部品の名前は `add-sub`・`AddSub〜` のまま変えない（画面には出ないため）。

| 対象 | 変更 |
|---|---|
| `index.ts` | `title: '計算'`。レベルの説明をレベルごとの演算がわかる 2 行にする |
| `Operator` | `'mul'`（×・かける）、`'div'`（÷・わる）を追加 |
| `LEVEL_OPERATORS`（新規） | easy：add・sub／normal：add・sub・mul／hard：add・sub・mul・div |
| `LEVEL_RULES` | 掛け算は左右 2〜9・答え 4〜81、割り算は左 4〜81・右 2〜9・答え 2〜9。出さない演算は持たない（`listEquations` は空を返す） |
| `listEquations` | 割り切れない割り算を除く。候補は掛け算・割り算とも 64 通り（掛け算は左右の入れかえをまとめて 36 通り） |
| `equationKey` | 掛け算も、左右を入れかえた式を同じ式とみなす |
| `operatorSequence(operators, count, random)` | どの演算も `⌊count / 演算の数⌋` 問。余りは、ちがう演算にランダムに 1 問ずつ足し、全体をシャッフルする |
| `distractorOffsets(equation, level)`（新規） | まちがいの選択肢の、正解との差。掛け算は ±左・±右（九九のとなりの答え）、割り算は ±1・±2、足し算・引き算は今までどおり |
| `createChoices(answer, offsets, random)` | レベルではなく、差の一覧を受け取る |

- 正解したら自動で次の問題へ進む：`docs/design/auto-next.md`
