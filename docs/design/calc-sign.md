# 設計書：計算のきごう（`calc-sign`）

- 作成日：2026-12-20
- 要件書：`docs/requirements/calc-sign.md`（確定）
- 状態：確定（2026-12-21 実装・レビュー済み）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/calc-sign/index.ts` | 新規 | ゲームの定義（`GameDefinition`） |
| `src/games/calc-sign/types.ts` | 新規 | レベル・記号・式・問題の型 |
| `src/games/calc-sign/logic.ts` | 新規 | 式の候補づくり・記号の並びづくり・問題生成・判定の純粋関数 |
| `src/games/calc-sign/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/calc-sign/CalcSignPlay.vue` | 新規 | 問題画面（問題の進行・判定・記号のボタン） |
| `src/games/calc-sign/CalcSignPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/calc-sign/components/CalcSignEquation.vue` | 新規 | 式の表示（「8 □ 7 ＝ 15」。判定後は「□」を正しい記号に置きかえる） |
| `src/games/index.ts` | 変更 | `calcSignGame` を `numberTouchGame` の後（`sampleGame` の前）に登録（全体要件 3.2 の順） |
| `src/assets/styles/tokens.css` | 変更 | 記号のボタンの幅・記号の文字サイズのトークンを追加 |

- 問題は自動生成のため `data.ts` は作らない
- 共通画面（トップ・レベル選択・出題数選択・結果・今日の成果）・`GamePlayView`・共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）は **変更しない**。add-sub で追加した `BigButton` の `marked`（正解のボタンを輪で囲む）と、共通の型 `AttemptOutcome` をそのまま使う

### 既存のものを再利用する範囲

| 再利用するもの | 使い方 |
|---|---|
| `QuestionFrame` | 上：問題番号・指示文・「やめる」／中央：式と正誤／下：記号のボタンと「次へ」 |
| `BigButton`（`variant="secondary"`・`disabled`・`marked`） | 記号のボタン。押下表示・連打防止（`useTapGuard`）も任せる |
| `AnswerFeedback` | 「○ 正解です！」「△ おしい！ もう一度やってみましょう」「△ おしい！ 正解は「×」です」 |
| `AttemptOutcome`（`src/types/game.ts`） | 1 問の中での回答の結果 |
| `--font-size-equation`・`--color-slot-bg` など add-sub のトークン | 式の文字サイズ・□ の枠の色をそろえる |
| `src/utils/random.ts`（`RandomFn`・`randomInt`・`shuffle`） | 乱数 |

- **add-sub のコード（`Operator`・`OPERATOR_SYMBOLS`・`AddSubEquation`）は import しない**。add-sub の `Operator` は `'add' | 'sub'` の 2 つだけで、広げると add-sub の型・テストに影響するため、calc-sign の中で 4 つの記号の型を持つ。式の見た目（□ の枠）は `AddSubEquation` と同じ CSS の考え方にそろえる（8 章のリスクを参照）

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── CalcSignPlay.vue
    └── QuestionFrame（共通・既存）… 上：問題番号・指示文・「やめる」
        ├── [default スロット]
        │   ├── CalcSignEquation.vue … 式「8 □ 7 ＝ 15」
        │   └── AnswerFeedback（共通・既存）… 判定後の正誤
        └── [answer スロット]
            ├── BigButton（共通・既存）× 2〜4 … 記号のボタン（variant="secondary"、レベルで使う記号だけ）
            └── BigButton（共通・既存）… 「次へ」／「結果を見る」（判定後のみ表示。判定前は場所だけ取る）
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `CalcSignPlay` | `GamePlayProps`（`level: string \| null`, `questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `CalcSignEquation` | `question: CalcSignQuestion`, `revealed: boolean`（true なら「□」を正しい記号に置きかえる） | なし（表示だけ） |

- 記号のボタンは最大 4 つで、状態の判断は `CalcSignPlay` が持つため、別コンポーネントに分けない（add-sub と同じ）
- 記号のボタンの読み上げ：見た目は記号だけ（要件 確認事項 #3）。ボタンの中に、視覚的に隠した読み（「たす」など）を入れる（`<span aria-hidden="true">×</span><span class="sr-only">かける</span>`）。`aria-label` は使わない（`BigButton` の `marked` のときの隠し文字「正解」が読まれなくなるため）。`.sr-only` は `CalcSignPlay` の scoped スタイルに置く（スロットの中身は親のスコープになる）

## 3. 型定義

```ts
// src/games/calc-sign/types.ts
export type CalcSignLevelId = 'easy' | 'normal' | 'hard'

/** 式のまん中の記号 */
export type Operator = 'add' | 'sub' | 'mul' | 'div'

/** 式（「左 記号 右」） */
export interface Equation {
  readonly left: number
  readonly operator: Operator
  readonly right: number
}

/** 1 問分のデータ。operator が □ に入る正解の記号 */
export interface CalcSignQuestion extends Equation {
  /** 式の答え（「＝」の右に出す数） */
  readonly result: number
}
```

- 選択肢（ボタンに出す記号）は問題ごとに変わらず、レベルで決まる（`LEVEL_OPERATORS`）ので、問題のデータには持たせない

## 4. ゲームロジック（純粋関数）の仕様

`src/games/calc-sign/logic.ts`。Vue・DOM に依存しない。乱数は `RandomFn` を引数で受け取る。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `OPERATORS` | `['add', 'sub', 'mul', 'div'] as const` | 4 つの記号。ボタンの並び順（＋・−・×・÷）でもある（要件 確認事項 #7） |
| `LEVEL_OPERATORS` | `{ easy: ['add', 'sub'], normal: ['add', 'sub', 'mul'], hard: ['add', 'sub', 'mul', 'div'] }` | レベルで使う記号（＝ボタンに出す記号）。`OPERATORS` の順に並べる |
| `MAX_ATTEMPTS` | `2` | 1 問あたりの回答の回数の上限 |
| `MAX_SAME_IN_A_ROW` | `2` | 同じ記号が続けて正解になってよい数（3 問続けない。要件 確認事項 #9） |
| `OPERATOR_SYMBOLS` | `{ add: '＋', sub: '−', mul: '×', div: '÷' }` | 表示する記号。全角の「＋」(U+FF0B)、マイナス記号「−」(U+2212)、「×」(U+00D7)、「÷」(U+00F7)。絵文字は使わない（要件 確認事項 #6） |
| `OPERATOR_READINGS` | `{ add: 'たす', sub: 'ひく', mul: 'かける', div: 'わる' }` | 読み上げ用 |
| `OPERAND_RULES` | 下表 | 記号ごとの数の範囲（要件 4.1 をそのまま定数にしたもの） |

`OPERAND_RULES`（どのレベルでも同じ。要件 確認事項 #10）

| 記号 | 左の数 | 右の数 | 答え |
|---|---|---|---|
| add | 1〜9 | 1〜9 | 2〜18（範囲から決まる） |
| sub | 2〜18 | 1〜9 | 1〜9 |
| mul | 2〜9 | 2〜9 | 4〜81（範囲から決まる） |
| div | 4〜81 | 2〜9 | 2〜9 かつ 割り切れる（九九の逆） |

- 型は `{ left: NumberRange; right: NumberRange; result: NumberRange }`（`NumberRange = { min, max }`。calc-sign の `types.ts` に置く）
- 0 を使う式・答えが 0 以下の式は範囲の上でできない（要件 4.1）

### 4.2 答えが 1 つに決まる式（要件 4.2）

`OPERAND_RULES` を満たす式のうち、**4 つの記号のどれで計算しても同じ答えになるもの** を除く。除かれるのは次の 4 つだけ（テストで確かめる）。

| 除く式 | 理由 |
|---|---|
| 2 ＋ 2 ＝ 4 | 2 × 2 ＝ 4 |
| 2 × 2 ＝ 4 | 2 ＋ 2 ＝ 4 |
| 4 − 2 ＝ 2 | 4 ÷ 2 ＝ 2 |
| 4 ÷ 2 ＝ 2 | 4 − 2 ＝ 2 |

- 判定はボタンに出ている記号だけでなく、4 つすべてで行う（やさしいの「2 ＋ 2」も出さない。要件 確認事項 #11）
- わり算は割り切れるときだけ答えがあるとみなす（`calculate` は割り切れないとき `null`）

### 4.3 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toCalcSignLevel` | `level: string \| null` | `CalcSignLevelId` | `'easy' \| 'normal' \| 'hard'` 以外・null は `'easy'` |
| `calculate` | `left, operator, right` | `number \| null` | 足し算・引き算・かけ算はその結果。わり算は割り切れれば商、割り切れない・右が 0 なら `null` |
| `matchingOperators` | `left, right, result` | `Operator[]` | `calculate(left, op, right) === result` となる記号を `OPERATORS` の順で返す |
| `listEquations` | `operator` | `CalcSignQuestion[]` | `OPERAND_RULES[operator]` を満たし、`matchingOperators` が 1 つだけ（＝その記号だけ）の式をすべて列挙する（左の小さい順 → 右の小さい順）。件数：add 80・sub 80・mul 63・div 63 |
| `equationKey` | `equation: Equation` | `string` | 同じ式かを判定するキー。足し算・かけ算は左右を入れかえても同じキー（`3＋4` と `4＋3`）。引き算・わり算はそのまま |
| `operatorSequence` | `level, count, random` | `Operator[]` | 正解の記号の並び。(1) レベルの記号の数を `k` として、各記号 `⌊count/k⌋` 問、余り `count % k` 問は **ちがう記号** にランダムに 1 問ずつ足す（どの記号の数も差が 1 以内）。(2) その数のとおりに、前から 1 つずつ「残りがある」かつ「直前 2 問と同じ記号が 3 つ続かない」記号をシャッフルした順に試し、行き詰まったら 1 つ前に戻る（janken の `searchSequence` と同じ方法） |
| `attemptLimit` | `level` | `number` | `min(MAX_ATTEMPTS, LEVEL_OPERATORS[level].length − 1)`。やさしい 1・ふつう 2・むずかしい 2（要件 確認事項 #8：ボタン 2 つなら選び直さない） |
| `generateQuestions` | `level, count, random = Math.random` | `CalcSignQuestion[]` | `operatorSequence` の順に、その記号の候補（`listEquations`）から、それまでに出した式と `equationKey` が重ならないものをランダムに選ぶ（add-sub と同じく、候補を途中までシャッフルする方法）。`count` が負・小数なら `RangeError`。候補が足りなければ `RangeError`（最大 15 問で 1 つの記号は 8 問までなので、今の範囲では起きない） |
| `isCorrect` | `question, choice: Operator` | `boolean` | `choice === question.operator`（4.2 により正解は 1 つだけ） |
| `evaluateAttempt` | `question, choice, attempt, limit` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < limit` → `retry`、それ以外 → `reveal`。`limit` は `attemptLimit(level)` を渡す |

- すべて引数を書き換えない。同じ引数（同じシードの乱数）なら同じ結果を返す
- `operatorSequence` の (2) は、記号 2〜4 種類 × 最大 15 問と小さく、数の差が 1 以内なので条件を満たす並びは必ずある（例：やさしい 15 問は 8・7 で、交互に近い並びにできる）。行き詰まり・やり直しがあっても、乱数が固定値（`() => 0` など）でも必ず終わる
- 「同じ式」は記号も含めて判定する。数が同じで記号がちがう式（例：「3 □ 4 ＝ 7」と「3 □ 4 ＝ 12」）は別の式として、同じプレイで出てもよい

## 5. 画面の進行と状態管理

### 5.1 `CalcSignPlay` の状態

| 状態 | 内容 |
|---|---|
| `level` | `toCalcSignLevel(props.level)`（画面を開いたときに決める） |
| `choices` | `LEVEL_OPERATORS[level]`（ボタンに出す記号。全問で同じ） |
| `limit` | `attemptLimit(level)` |
| `questions` | `generateQuestions(level, questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `attempt` | 回答の回数（1 から） |
| `phase` | `'answering'`／`'retry'`／`'correct'`／`'revealed'`（add-sub と同じ） |
| `triedChoices` | 選んで不正解だった記号（押せない状態にする） |
| `finished` | 「結果を見る」を押した（2 回目の `finish` を出さない） |

### 5.2 状態の移り変わり

```
answering ──記号を押す──▶ 正解 ─────────────────▶ correct ──次へ──▶ 次の問題の answering
    │                      （answer(true) を通知）
    └──記号を押す──▶ 不正解（answer(false) を通知）
                       ├─ attempt < limit（ふつう・むずかしい）─▶ retry（押した記号を triedChoices に入れる）
                       └─ attempt ≥ limit（やさしい）──────────▶ revealed
retry ─────記号を押す──▶ 正解 ──▶ correct（通知しない）
    └──記号を押す──▶ 不正解 ─▶ revealed（通知しない）
correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- `answer` は 1 問につき 1 回だけ（1 回目の回答のとき）。正答数 ＝ 1 回目で正解した数（要件 5 章）
- 記号を受け付けるのは `answering` と `retry` のときだけ。`triedChoices` に入っている記号は受け付けない
- 次の問題に進むとき、`attempt = 1`・`phase = 'answering'`・`triedChoices = []` に戻す
- 押下表示・連打防止は `BigButton`（`useTapGuard`）に任せる（押下表示 200ms のあとに判定、さらに 300ms は次のタップを受け付けない）
- 進行のコードは `AddSubPlay` とほぼ同じ形になる。ちがいは (1) 選択肢が数ではなく記号で、問題ではなくレベルから決まる、(2) `evaluateAttempt` に `limit` を渡す、の 2 点

### 5.3 ボタンの見た目

| 状態 | 記号のボタン | 「次へ」 | 中央の表示 |
|---|---|---|---|
| answering | すべて押せる（白地に青、`secondary`） | 表示しない（場所だけ取る） | 式「8 □ 7 ＝ 15」（□ は点線の枠） |
| retry | 押した記号だけ押せない（灰色・影なし）。残りは押せる | 表示しない | ＋「△ おしい！ もう一度やってみましょう」 |
| correct | 正解の記号は `marked` ＋ `disabled`（緑の太い枠・記号を囲む輪）。ほかは灰色 | 表示する（青、`primary`） | 式の □ を記号に置きかえる ＋「○ 正解です！」 |
| revealed | 正解の記号は `marked` ＋ `disabled`。ほかは灰色 | 表示する | 式の □ を記号に置きかえる ＋「△ おしい！ 正解は「×」です」 |

- 不正解のボタンを赤くする・「×」を付けることはしない（要件 7 章。「×」は選択肢の記号でもある）
- 押せないボタンと押せるボタンは、色に加えて影と枠の色でも区別できる（`BigButton` の既存の見た目）

### 5.4 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

### 5.5 ゲームの定義（`index.ts`）

```ts
export const calcSignGame: GameDefinition = {
  id: 'calc-sign',
  title: '計算のきごう',
  description: '□ に入る きごうを えらびます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '＋ −' },
    { id: 'normal', label: 'ふつう', description: '＋ − ×' },
    { id: 'hard', label: 'むずかしい', description: '＋ − × ÷' },
  ],
  component: () => import('./CalcSignPlay.vue'),
}
```

- 出題数は共通（`questionCounts` を指定しない → 5問／10問／15問）
- 指示文（`QuestionFrame` の `instruction`）：「□ に入る きごうを えらんでください」。分かち書きなので `spaced` を付け、空白の所だけで改行させる

## 6. 画面レイアウト（上から下への配置）

```
┌─────────────────────────────────────────────────┐
│ [3問目／10問]  □ に入る きごうを えらんでください  [やめる] │ ← QuestionFrame（既存）
├─────────────────────────────────────────────────┤
│                                                 │
│              8  ┌──┐  7  ＝  15                  │ ← CalcSignEquation
│                 │  │                             │   □ は点線の枠。判定後は記号を実線の枠に
│                 └──┘                             │
│                                                 │
│          ( △ おしい！ もう一度やってみましょう )      │ ← AnswerFeedback（高さは常に確保）
├─────────────────────────────────────────────────┤
│     [ ＋ ]  [ − ]  [ × ]  [ ÷ ]        [ 次へ ]    │ ← answer スロット
└─────────────────────────────────────────────────┘
      レベルで使う記号だけ（固定の順・同じ幅）  ↑広めの間隔  判定後のみ表示
```

### 6.1 配置の決まり

- **式**：横 1 行。数字・□・「＝」は `--font-size-equation`、太字。□ は `AddSubEquation` の答えの枠と同じ見た目（`--button-border-width` の点線、`--color-slot-bg` の背景、`--button-radius` の角）で、幅は記号 1 文字が入る 1.2em。判定後は同じ大きさの枠を実線・白地にして、中に正しい記号を入れる（枠の大きさを変えず、式がずれないようにする）
  - 読み上げ用に `role="img"` と `aria-label` を付ける（判定前：「8 と 7 で 15」、判定後：「8 たす 7 は 15」）
- **正誤の表示**：式の下。表示していないときも、いちばん高い表示（「おしい！」＋補足の 2 行）で場所を取っておき、判定のたびに式が上下に動かないようにする（add-sub と同じ）
- **記号のボタン**：answer スロットに横 1 列、`OPERATORS` の順（＋・−・×・÷）。すべて同じ幅（`--sign-button-width`）で、記号は `--font-size-sign`。間隔は `--space-button-gap`（24px 以上）。ボタンの数（2〜4 つ）が変わっても 1 つの大きさは変えず、列全体を中央にそろえる
- **「次へ」**：記号のボタンの右、同じ列。判定前も場所だけ取り（`visibility: hidden`）、判定のあとにボタンの位置が横にずれないようにする。記号のボタンとの間は `--space-button-gap` に `--space-xl`（48px）を足して離す（add-sub と同じ）
- **「やめる」**：`QuestionFrame` の右上（既存）

### 6.2 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--sign-button-width` | `clamp(128px, 12vw, 180px)` | 記号は 1 文字なので数字の選択肢（`--choice-button-width`）より狭くし、4 つ＋「結果を見る」が 1024×768 でも横 1 列に収まるようにする。128px でも高さ 80px 以上・横幅は指 1 本より十分大きい |
| `--font-size-sign` | `clamp(56px, 9vh, 80px)` | ＋と×、−と÷を見まちがえないよう、数字の選択肢（`--font-size-choice`）より大きくする（要件 7 章） |

- 式は add-sub の `--font-size-equation` をそのまま使う
- 色は既存のトークンを使う（正解の色 `--color-correct`・`--color-correct-bg`、□ の枠 `--color-slot-bg`・`--color-border`）

### 6.3 収まることの根拠

**高さ（1024×768）**

add-sub の実測（式＋正誤表示 268px、中央の内側 455px）とほぼ同じ構成になる。

| 部分 | 高さ（目安） |
|---|---|
| 式（文字 107.5px × 行の高さ 1.2 ＋ □ の枠の線） | 約 150px |
| 式と正誤表示の間隔（`--space-m`） | 24px |
| 正誤表示（2 行） | 約 120px |
| **合計** | **約 294px** |

- 記号のボタンは文字 69px（9vh）× 1.3 ＋ 余白 16px ＋ 線 6px ＝ 約 112px で、add-sub の選択肢（約 92px）より 20px 高い。中央の内側は約 435px に減るが、余裕は 140px 以上ある
- 1280×800 も文字 72px で、同じく収まる

**横幅**

| 画面 | 記号のボタン 4 つ | 間隔 3 つ | 「次へ」との間 | 「結果を見る」 | 合計 | answer スロットの幅 |
|---|---|---|---|---|---|---|
| 1024×768 | 128px × 4 | 30.7px × 3 | 30.7 ＋ 48px | 約 224px | **約 907px** | 約 952px |
| 1280×800 | 153.6px × 4 | 38.4px × 3 | 38.4 ＋ 48px | 約 232px | **約 1048px** | 約 1190px |

- むずかしい（4 つ）が最も広い。1024×768 の余裕は約 45px と小さいので、実装後に実測する（はみ出す場合は 8 章の対策）
- 式の横幅：最も長いのは「81 □ 9 ＝ 9」「9 □ 9 ＝ 81」などで、add-sub の「89 ＋ 10 ＝ □」（実測 823px）より 1 文字少ない
- 実装後、add-sub と同じくヘッドレス Chrome で 1024×768・1280×800 × 3 レベル × 4 状態（回答前・1 回目不正解・正解・正解を表示）を実測し、はみ出し・スクロールがないことを確かめる
- **実測結果（2026-12-21、本番ビルド）**：2 画面 × 3 レベル × 4 状態（回答前・1 回目のあと・判定後・最後の問題の「結果を見る」）の 24 通りすべてで、ページ・問題枠ともにはみ出し・スクロールなし
  - 1024×768：中央の内側 492px、式＋正誤表示 262px、式の文字 107.5px・最も広い式 651px、記号のボタン 128×112px・記号 69px。むずかしい（4 つ＋「結果を見る」）の幅 906px（answer の行 952px）、「次へ」との間 79px
  - 1280×800：中央の内側 495px、式＋正誤表示 287px、記号のボタン 154×116px・記号 72px。むずかしいの幅 1076px（answer の行 1190px）、「次へ」との間 86px
  - 8 章の「横に収まらない」場合の対策は不要だった

## 7. テスト方針

### 7.1 `logic.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `toCalcSignLevel` | 3 つの ID・不正な値・null |
| `calculate` | 4 つの記号／わり算で割り切れないとき・0 で割るとき `null` |
| `matchingOperators` | 2,2,4 → ＋と×／4,2,2 → −と÷／8,7,15 → ＋だけ／どれにも当たらないとき空 |
| `listEquations` | 4 つの記号すべてで：`OPERAND_RULES` の範囲を満たす／`result` が計算結果と一致／0 を使わない・答えが 1 以上／**`matchingOperators` が必ず 1 つ** ／わり算は割り切れる・÷1 なし、かけ算は ×1 なし／件数（80・80・63・63）／除く式（2＋2・2×2・4−2・4÷2）が入っていない／境界の式を含む（1＋1、9＋9、2−1、18−9、2×3、9×9、6÷3、81÷9） |
| `equationKey` | 足し算・かけ算の左右入れかえは同じキー／引き算・わり算は別のキー／数が同じで記号がちがえば別のキー |
| `operatorSequence` | 3 レベル × 出題数（0・1・2・3・5・10・15）× 100 個のシードで：指定数／レベルの記号だけ／記号ごとの数の差が 1 以内／**同じ記号が 3 つ続かない** ／複数のシードで並びが変わる |
| `attemptLimit` | やさしい 1・ふつう 2・むずかしい 2 |
| `generateQuestions` | 3 レベル × 出題数（0・1・5・10・15）× 100 個のシードで：指定数／正解の記号がレベルの記号／`result` が計算結果と一致／**答えが 1 つに決まる**（`matchingOperators` が 1 つ）／**同じ式が 2 回出ない**（入れかえも含む）／記号の数の差が 1 以内・3 つ続かない／負・小数で `RangeError`／同じシードで同じ結果 |
| `isCorrect`・`evaluateAttempt` | 正解・不正解／`limit = 2`：1 回目正解（`firstTry: true`）・1 回目不正解（`retry`）・2 回目正解（`firstTry: false`）・2 回目不正解（`reveal`）／`limit = 1`：1 回目不正解で `reveal` |
| 乱数の端の値 | `() => 0`・`() => 0.9999999` を渡しても、`operatorSequence`・`generateQuestions` が止まらず条件を満たす |
| ゲームの定義 | `index.ts` のレベル ID が `toCalcSignLevel` のレベル・`LEVEL_OPERATORS` のキーとそろっている／選べる出題数の最大で全レベルが作れる |

### 7.2 `CalcSignPlay.test.ts`

`AddSubPlay.test.ts` と同じ方法（`mount` ＋ 偽のタイマーで `BigButton` の押下表示・ロックの時間を進める）で確かめる。乱数を固定するため、`generateQuestions` のある `logic` を `vi.mock` するか、レベルと固定の問題で確かめる（AddSubPlay.test.ts のやり方に合わせる）。

| 確かめること |
|---|
| ボタンの数と並び：やさしい ＋− の 2 つ／ふつう ＋−× の 3 つ／むずかしい ＋−×÷ の 4 つ（この順）。level が null・不正な値ならやさしい |
| ボタンの文字は記号だけが見え、読み（「たす」など）は視覚的に隠した文字で入っている |
| 1 回目で正解：`answer(true)` が 1 回／「○ 正解です！」／式の □ が記号に置きかわる／正解のボタンが `marked`・すべて押せない／「次へ」が出る |
| ふつう・むずかしいで 1 回目に不正解：`answer(false)` が 1 回／「もう一度やってみましょう」／押したボタンだけ押せない／「次へ」は出ない |
| 1 回目不正解 → 2 回目正解：`answer` は 1 回だけ（false のまま） |
| 2 回とも不正解：`answer` は 1 回だけ／「正解は「（記号）」です」／正解のボタンが `marked` |
| **やさしいで 1 回目に不正解：選び直しにならず、すぐ「正解は「（記号）」です」と「次へ」が出る**（`answer(false)` が 1 回） |
| 最後の問題は「結果を見る」になり、押すと `finish` が 1 回。もう一度押しても 1 回のまま |
| 次の問題に進むと、押せないボタン・正誤表示・回数がリセットされる |
| 判定のあとに記号を押しても何も起きない／押せなくした記号に `press` が届いても 2 回目を使い切らない／判定の前に「次へ」に `press` が届いても進まない |

### 7.3 画面の確認

- `elderly-ui-check` スキルのチェックリストで確認する
- ヘッドレス Chrome で 1024×768・1280×800 の実測（6.3）
- 実機（Android の Chrome）で ＋と×、−と÷が見分けやすいかを確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| ボタンが記号だけなので、＋と×、−と÷を見まちがえる | 記号を数字の選択肢より大きく（`--font-size-sign`）、太字にする。実機で見え方を確かめ、「×」「÷」が「＋」「−」より小さく・細く見えるフォントなら、記号だけ字の大きさ・太さを補正する（それでも見分けにくければ、記号を自作の SVG にする） |
| むずかしい（4 つ＋「結果を見る」）が 1024×768 で横に収まらない（余裕 約 45px） | 実装後に実測する。はみ出す場合は (1) `--sign-button-width` の下限を 120px に下げる、(2)「次へ」との間の `--space-xl` を `--space-l` に減らす、の順で調整する（ボタンの高さ・間隔 24px は下げない） |
| □ の枠の見た目が add-sub の「？」の枠と別々のコードになり、後でずれる | どちらも既存のトークン（`--button-border-width`・`--color-slot-bg`・`--button-radius`）だけで書くので、色や太さはトークンでそろう。3 つ目の式を使うゲームが出たら、共通部品（式の表示）に切り出す |
| 4 つの記号の候補の数がちがう（＋− 80、×÷ 63）ので、かたよりの条件を満たせない | 1 つの記号は最大 8 問で、候補は十分ある。テストで、選べる出題数の最大・全レベル・多くのシードで作れることを確かめる |
| 数が同じで記号だけちがう式が同じプレイで出ると、答えを覚えて選べてしまう（例：「3 □ 4 ＝ 7」のあとの「3 □ 4 ＝ 12」） | 要件では禁止していないので出してよい扱いにする。試用で気になれば、`equationKey` から記号を外して「数の組が同じ式」を出さないように変えられる |
| やさしいだけ 1 回で正解を見せるので、ほかのゲームと動きがちがう | 要件 確認事項 #8 で決定済み。ボタンが 2 つなら、残る 1 つを押すだけの「選び直し」は意味がないため |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 1 回目の不正解：△ を少しだけ出して消す。2 回とも不正解（やさしいは 1 回目の不正解）：△ だけ（式の □ に正解の記号が入る）
- 正誤が決まったら、記号のボタンを消して同じ場所に「次へ」を出す。正解のボタンの印（`marked`）は使わない
- 足し算・引き算と同じく、記号のボタンを大きくして、その分だけ出題の枠を小さくした（`--sign-button-width`・`--sign-button-height`・`--font-size-sign`。基準の端末で高さ約 200px。せまい画面は 2 × 2 のまま、高さはふつうのボタン）
