# 設計書：とけいよみ（`clock-reading`）

- 作成日：2026-12-21
- 要件書：`docs/requirements/clock-reading.md`（確定）
- 状態：確認中

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/clock-reading/index.ts` | 新規 | ゲームの定義（`GameDefinition`。レベルなし） |
| `src/games/clock-reading/types.ts` | 新規 | 時刻・問題の型 |
| `src/games/clock-reading/logic.ts` | 新規 | 時刻の一覧・書き方・針の角度・まちがいの選択肢・問題生成・判定の純粋関数 |
| `src/games/clock-reading/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/clock-reading/ClockReadingPlay.vue` | 新規 | 問題画面（問題の進行・判定・選択肢のボタン・「次へ」） |
| `src/games/clock-reading/ClockReadingPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/clock-reading/components/ClockFace.vue` | 新規 | 時計の絵（自作の SVG） |
| `src/games/clock-reading/components/ClockFace.test.ts` | 新規 | 数字・目盛りの数、針の角度が時刻どおりかのテスト |
| `src/games/index.ts` | 変更 | `clockReadingGame` を `calcSignGame` の後（`sampleGame` の前）に登録（全体要件 3.2 の順） |
| `src/assets/styles/tokens.css` | 変更 | 選択肢のボタンの幅・文字サイズ、時計の色のトークンを追加 |
| `docs/licenses.md` | 変更 | 時計の絵（自作の SVG）を記録 |

- 問題は自動生成のため `data.ts` は作らない
- 共通画面・`GamePlayView`・共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）は **変更しない**

### 既存のものを再利用する範囲

| 再利用するもの | 使い方 |
|---|---|
| `QuestionFrame`（`spaced`） | 上：問題番号・指示文・「やめる」／中央：時計と、その右に正誤・「次へ」／下：選択肢のボタン |
| `BigButton`（`variant="secondary"`・`disabled`・`marked`） | 選択肢のボタンと「次へ」。押下表示・連打防止（`useTapGuard`）も任せる |
| `AnswerFeedback` | 「○ 正解です！」「△ おしい！ もう一度見てみましょう」（`detail` を渡さないときの既定の文言）「△ おしい！ 正解は「3時25分」です」（`correct-answer`） |
| `AttemptOutcome`（`src/types/game.ts`） | 1 問の中での回答の結果 |
| `src/utils/random.ts`（`RandomFn`・`randomInt`・`shuffle`・`pickOne`） | 乱数 |
| 進行のコード | `CalcSignPlay` とほぼ同じ形（`phase`・`attempt`・`triedChoices`・`finished`）。ちがいは 5.2 |

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── ClockReadingPlay.vue
    └── QuestionFrame（共通・既存）… 上：問題番号・指示文・「やめる」
        ├── [default スロット] .stage（左右 2 列）
        │   ├── ClockFace.vue … 時計の絵（左）
        │   └── .side（右）
        │       ├── AnswerFeedback（共通・既存）… 判定後の正誤（判定前は場所だけ取る）
        │       └── BigButton（共通・既存）… 「次へ」／「結果を見る」（判定後のみ表示。判定前は場所だけ取る）
        └── [answer スロット]
            └── BigButton（共通・既存）× 3 … 選択肢のボタン（variant="secondary"、時刻の早い順）
```

- 「次へ」を選択肢と同じ列に置かず、時計の右に置くのは、選択肢 3 つ（「12時55分」で 1 つ 約 280px）と「結果を見る」を横 1 列に並べると、1024×768 で幅が足りないため（必要 約 1,080px、使える幅 約 950px）。ユーザーの確認済み（2026-12-21）。選択肢から離れるので、手の震えで「次へ」と選択肢を押しまちがえにくい

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `ClockReadingPlay` | `GamePlayProps`（`level: string \| null` は使わない、`questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `ClockFace` | `time: ClockTime` | なし（表示だけ） |

- 選択肢のボタンは 3 つで、状態の判断は `ClockReadingPlay` が持つため、別コンポーネントに分けない（add-sub・calc-sign と同じ）
- ボタンの文字は「3時25分」をそのまま表示し、読み上げもその文字を使う（隠し文字は不要）

## 3. 型定義

```ts
// src/games/clock-reading/types.ts

/** 時刻（12 時間制・5分きざみ） */
export interface ClockTime {
  /** 1〜12 */
  readonly hour: number
  /** 0〜55（5 の倍数） */
  readonly minute: number
}

/** 1 問分のデータ */
export interface ClockReadingQuestion {
  /** 時計の絵に出す時刻（正解） */
  readonly time: ClockTime
  /** 選択肢 3 つ（正解を含む。時刻の早い順） */
  readonly choices: readonly ClockTime[]
}
```

- `hour`・`minute` は `number` にする（リテラル型の組にすると、計算のたびに型アサーションが要るため）。範囲は `isClockTime` で確かめ、テストで生成したすべての時刻が範囲内であることを確かめる

## 4. ゲームロジック（純粋関数）の仕様

`src/games/clock-reading/logic.ts`。Vue・DOM に依存しない。乱数は `RandomFn` を引数で受け取る。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `CHOICE_COUNT` | `3` | 選択肢の数 |
| `MAX_ATTEMPTS` | `2` | 1 問あたりの回答の回数 |
| `HOURS_ON_DIAL` | `12` | 文字盤の数字の数（12 時間制） |
| `MINUTES_PER_HOUR` | `60` | |
| `MINUTE_STEP` | `5` | 出す時刻のきざみ（要件 4 章） |
| `MINUTES_PER_DIAL_NUMBER` | `5` | 文字盤の数字 1 つ分の分（長い針が「2」なら 10分） |
| `DEGREES_PER_HOUR` | `30` | 短い針が 1 時間で進む角度（360 ÷ 12） |
| `DEGREES_PER_MINUTE` | `6` | 長い針が 1 分で進む角度（360 ÷ 60） |
| `FALLBACK_OFFSETS` | `[-10, -5, 5, 10] as const` | 読みまちがいの候補が足りないときに使う、正解からずらす分（要件 4.2） |

- 時刻の総数は 12 × 12 ＝ 144 通り。出題数の最大 15 問より十分多い

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `isClockTime` | `time: ClockTime` | `boolean` | `hour` が 1〜12 の整数、`minute` が 0〜55 の 5 の倍数 |
| `listTimes` | なし | `ClockTime[]` | 1時〜12時 × 0〜55分（5分きざみ）の 144 通りを、時刻の早い順に返す |
| `timeOrder` | `time` | `number` | 並べるときの値 `hour × 60 + minute`（1時 → 12時の順。要件 確認事項 #9） |
| `isSameTime` | `a, b` | `boolean` | `hour` と `minute` がどちらも同じ |
| `formatTime` | `time` | `string` | 0分は「3時」、それ以外は「3時25分」（分は「05」と書かない。12時台は「12時」「12時15分」。要件 4.1） |
| `hourHandAngle` | `time` | `number` | 短い針の角度（12 の向きを 0 度、右回り）。`(hour % 12) × 30 + minute × 0.5`。例：3時30分 → 105 度（3 と 4 のまん中） |
| `minuteHandAngle` | `time` | `number` | 長い針の角度。`minute × 6` |
| `shiftHour` | `time, delta: number` | `ClockTime` | 「時」を `delta` だけずらす（12 の次は 1、1 の前は 12）。分はそのまま |
| `offsetTime` | `time, minutes: number` | `ClockTime` | 時刻を `minutes` 分ずらす（3時55分 ＋5 → 4時、12時55分 ＋5 → 1時、1時 −5 → 12時55分） |
| `readingMistakes` | `time, random` | `ClockTime[]` | 読みまちがいの候補（4.3）。正解と同じもの・5分きざみでないもの・候補どうしの重複を除く |
| `pickDistractors` | `time, candidates, random` | `ClockTime[]` | `candidates` をシャッフルして前から 2 つ。2 つに満たなければ、`FALLBACK_OFFSETS` をシャッフルした順に `offsetTime` で作り、正解・選んだものと重ならないものを足す。必ず 2 つ返す |
| `createChoices` | `time, random = Math.random` | `ClockTime[]` | `[time, ...pickDistractors(time, readingMistakes(time, random), random)]` を `timeOrder` の小さい順に並べる |
| `generateQuestions` | `count, random = Math.random` | `ClockReadingQuestion[]` | `listTimes()` から `count` 個を重ならないように選び（シャッフルの先頭 `count` 個）、それぞれに `createChoices` で選択肢を付ける。`count` が負・小数・144 をこえるときは `RangeError` |
| `isCorrect` | `question, choice: ClockTime` | `boolean` | `isSameTime(choice, question.time)` |
| `evaluateAttempt` | `question, choice, attempt` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < MAX_ATTEMPTS` → `retry`、それ以外 → `reveal`（add-sub と同じ） |

- すべて引数を書き換えない。同じ引数（同じシードの乱数）なら同じ結果を返す
- レベルがないので、`toXxxLevel` の関数は作らない（`props.level` は使わない）

### 4.3 まちがいの選択肢（要件 4.2）

`readingMistakes` は次の候補を作る（例は正解 3時50分）。

| 候補 | 作り方 | 例 |
|---|---|---|
| 時を 1 つずらす | `shiftHour(time, pickOne([1, -1]))`。**+1 と −1 のどちらか 1 つだけ** を候補にする | 4時50分 または 2時50分 |
| 長い針の数字をそのまま分と読む | 長い針の指す数字 `n`（`minute ÷ 5`。0分なら 12）を分とした `{ hour, minute: n }`。**`n` が 5 の倍数のとき（25分 → 5分、50分 → 10分）だけ** 候補にする | 3時10分 |
| 針を取りちがえる | `{ hour: n, minute: (hour % 12) × 5 }`（長い針の数字を「時」、正解の「時」の数字 × 5 を「分」と読む） | 10時15分 |

- **「時を 1 つずらす」を 1 つだけにする理由**：+1 と −1 の両方を選ぶと、早い順に並べたとき正解が必ずまん中になり、考えなくても当たってしまうため
- **5分きざみでない候補を除く理由**：選択肢をすべて 5分きざみにそろえ、「3時1分」のような 1 つだけ形のちがう選択肢を出さないため。このため「長い針の数字をそのまま分と読む」候補は 25分・50分 のときだけになる（要件書の例 3時50分 → 3時10分 は満たす）
- 取りちがえが正解と同じになる時刻（1時5分、2時10分 … 11時55分、12時）や、ほかの候補と重なるときは除く。その結果、候補が 1 つになったら `FALLBACK_OFFSETS`（±5分・±10分）で埋める（例：12時 → 11時 または 1時 と、11時50分〜12時10分 のどれか）
- 「時を 1 つずらす」候補はどの時刻にも必ずあるので、候補が 0 になることはない

## 5. 画面の進行と状態管理

### 5.1 `ClockReadingPlay` の状態

| 状態 | 内容 |
|---|---|
| `questions` | `generateQuestions(props.questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `attempt` | 回答の回数（1 から） |
| `phase` | `'answering'`／`'retry'`／`'correct'`／`'revealed'`（calc-sign と同じ） |
| `triedChoices` | 選んで不正解だった時刻（押せない状態にする） |
| `finished` | 「結果を見る」を押した（2 回目の `finish` を出さない） |

### 5.2 状態の移り変わり

```
answering ──選択肢を押す──▶ 正解 ─────────────────▶ correct ──次へ──▶ 次の問題の answering
    │                        （answer(true) を通知）
    └──選択肢を押す──▶ 不正解（answer(false) を通知）──▶ retry（押した時刻を triedChoices に入れる）
retry ─────選択肢を押す──▶ 正解 ──▶ correct（通知しない）
    └──選択肢を押す──▶ 不正解 ─▶ revealed（通知しない）
correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- `answer` は 1 問につき 1 回だけ（1 回目の回答のとき）。正答数 ＝ 1 回目で正解した数（要件 5 章）
- 選択肢を受け付けるのは `answering` と `retry` のときだけ。`triedChoices` に入っている時刻は受け付けない
- 次の問題に進むとき、`attempt = 1`・`phase = 'answering'`・`triedChoices = []` に戻す
- 押下表示・連打防止は `BigButton`（`useTapGuard`）に任せる
- calc-sign とのちがい：(1) 選択肢は問題ごとに `question.choices` から出す（add-sub と同じ）、(2) レベルがなく、回数の上限は常に `MAX_ATTEMPTS`、(3)「次へ」が answer スロットではなく中央の右にある

### 5.3 ボタンと表示

| 状態 | 選択肢のボタン | 「次へ」 | 時計の右の表示 |
|---|---|---|---|
| answering | すべて押せる（白地に青、`secondary`） | 表示しない（場所だけ取る） | なし（場所だけ取る） |
| retry | 押した時刻だけ押せない（灰色・影なし）。残りは押せる | 表示しない | 「△ おしい！ もう一度見てみましょう」 |
| correct | 正解は `marked` ＋ `disabled`（緑の太い枠・輪）。ほかは灰色 | 表示する（青、`primary`） | 「○ 正解です！」 |
| revealed | 正解は `marked` ＋ `disabled`。ほかは灰色 | 表示する | 「△ おしい！ 正解は「3時25分」です」 |

- 不正解のボタンを赤くする・「×」を付けることはしない
- 時計の絵は判定のあとも変えない
- 押せないボタンと押せるボタンは、色に加えて影と枠の色でも区別できる（`BigButton` の既存の見た目）

### 5.4 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

### 5.5 ゲームの定義（`index.ts`）

```ts
export const clockReadingGame: GameDefinition = {
  id: 'clock-reading',
  title: 'とけいよみ',
  description: 'とけいを見て 時こくを えらびます',
  // レベルはない（5分きざみの時刻を出す）。レベル選択画面はとばす
  levels: [],
  component: () => import('./ClockReadingPlay.vue'),
}
```

- 出題数は共通（`questionCounts` を指定しない → 5問／10問／15問）
- 指示文（`QuestionFrame` の `instruction`）：「なんじ なんぷん ですか？」。分かち書きなので `spaced` を付ける

## 6. 画面レイアウト（上から下への配置）

```
┌──────────────────────────────────────────────────┐
│ [3問目／10問]  なんじ なんぷん ですか？        [やめる] │ ← QuestionFrame（既存）
├──────────────────────────────────────────────────┤
│   ┌─────────────┐                                 │
│   │     12      │    ( △ おしい！              )   │ ← AnswerFeedback（場所は常に確保）
│   │  9   ●   3  │    (   正解は「3時25分」です  )   │
│   │      6      │                                 │
│   └─────────────┘         [ 次へ ]                │ ← 判定後のみ表示（場所は常に確保）
│     ClockFace                                     │
├──────────────────────────────────────────────────┤
│      [ 3時25分 ]    [ 4時25分 ]    [ 5時15分 ]      │ ← answer スロット（時刻の早い順・同じ幅）
└──────────────────────────────────────────────────┘
```

### 6.1 配置の決まり

- **中央（`.stage`）**：`display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-m)`。幅・高さは中央の枠いっぱい
  - **時計**：左の列。SVG に `width: 100%; height: 100%` を指定し、`viewBox` の縦横比を保ったまま列の幅と高さの小さいほうに合わせて最大に描く（`preserveAspectRatio` は既定の中央そろえ）。`max-width`・`max-height` は `--clock-max-size`
  - **右の列（`.side`）**：上下に並べる。上に正誤の表示、下に「次へ」（間は `--space-m`）
    - 正誤の表示は、いちばん幅の広い 2 つ（「もう一度見てみましょう」と「正解は「12時55分」です」）を見えない場所取りとして重ね、判定のたびに時計の大きさや「次へ」の位置が変わらないようにする（calc-sign の場所取りと同じ方法を 2 つ重ねる）
    - 「次へ」は判定前も `visibility: hidden` で場所を取る
- **選択肢のボタン**：answer スロットに横 1 列・中央そろえ。3 つとも同じ幅（`--clock-choice-width`）、文字は `--font-size-clock-choice`、左右の余白は `--space-s`（`BigButton` の既定 `--space-l` より狭くし、文字の幅を確保する）。間隔は `--space-button-gap`
- **「やめる」**：`QuestionFrame` の右上（既存）

### 6.1.1 画面の大きさ・向きへの対応（`responsive-layout` 設計書 6.9。2026-12-21 追加）

- 中央（`.stage`）は時計の大きさを置き場所から決めるので、最小の高さ `min(320px, var(--board-max-height))` を付ける。時計の絵には `contain: size` を付け、絵の大きさで置き場所を広げない（縦向きのタブレットで時計が上限まで大きくなり、スクロールになるのを防ぐ）
- 縦向き・幅 999px 以下：`.stage` を 1 列にし、時計（上）、正誤の表示と「次へ」（下）の順に並べる。時計の行に最小の高さ `min(320px, var(--board-max-height))` を付ける（2026-12-22 変更：スマホの横向き 740×360 では、2 列だと時計が右の列に押されて 157px・数字 22px になるため。ユーザーの確認済み）
- 縦向き・幅 999px 以下：選択肢のボタン 3 つは横 1 列に入らないので縦 1 列にし、幅を `min(100%, var(--stacked-button-max-width))` に広げる（2026-12-22 変更：縦向きでは文字が 56px になり、「12時55分」（278px）が `--clock-choice-width`（272px）に入らないため。ユーザーの確認済み）
- せまい画面（`max-width: 599px`）：選択肢のボタン 3 つを幅いっぱいにする
- 時計の数字は絵の一部として時計と一緒に小さくなる（時計が 300px で約 42px。本文の基準 28px 以上）
- 回答したら `useRevealInView().reveal([正誤の表示と「次へ」の列, .answer-row])` で画面に入れる
- 実測（2026-12-22、ヘッドレス Chrome、選択肢をすべて「12時55分」にして 4 状態）：1024×768 は時計 361px・数字 50.5px、1280×800 は 480px・67.2px、800×1280 は 369px・51.7px で、どれもはみ出し・スクロールなし。スマホ（360×740・412×915・740×360・915×412）と 960×600 は縦にスクロールし、時計 314〜320px・数字 44〜44.8px

### 6.2 時計の絵（`ClockFace.vue`）

`viewBox="0 0 200 200"`、中心 (100, 100)。描く順（あとのものが上）：

| 部分 | 形 | 色（トークン） |
|---|---|---|
| 文字盤 | 半径 96 の円、線の太さ 4 | 面 `--color-clock-face`・線 `--color-clock-rim` |
| 目盛り 60 本 | 5分ごと：半径 84〜94・太さ 3／そのほか：半径 89〜94・太さ 1.5 | `--color-clock-tick` |
| 短い針 | 中心から長さ 50・太さ 12・先は丸く。`rotate(hourHandAngle)` | `--color-clock-hour-hand` |
| 長い針 | 中心から長さ 80・太さ 5・先は丸く。`rotate(minuteHandAngle)` | `--color-clock-minute-hand` |
| 中心の丸 | 半径 7 | `--color-clock-hour-hand` |
| 数字 1〜12 | 半径 70 の円周上、文字の大きさ 28・太字・中央そろえ。文字盤の色のふち（`stroke` 太さ 6・`paint-order: stroke`）を付けて、長い針の上でも読めるようにする | `--color-clock-number` |

- 短い針と長い針は **太さ（12 と 5）・長さ（50 と 80）・色** の 3 つで区別する（要件 7 章。色だけに頼らない）
- 短い針は長さ 50 なので数字（半径 約 60〜80）にかからない。長い針は数字の下をくぐり、先が目盛りまで届く
- 数字・目盛りの位置（角度から x・y を出す計算）は表示の計算なので `ClockFace.vue` の中に置く。針の角度は時刻の読み方そのものなので `logic.ts`（テストする）
- `role="img"`・`aria-label="とけい"`（答えになる時刻は読み上げに出さない）
- アニメーションはしない（要件 7 章）
- 時計の大きさが 370px 以上なら、数字は 28 ÷ 200 × 370 ≒ 52px で、48px 以上になる

### 6.3 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--font-size-clock-choice` | `clamp(48px, 6.3vh, 56px)` | 選択肢の時刻（問題文の基準 48px 以上）。「12時55分」が 3 つ 1024×768 で横 1 列に収まる大きさ。数字の選択肢（`--font-size-choice`、768 で 54px）より少し小さい |
| `--clock-choice-width` | `clamp(272px, 28vw, 340px)` | 「12時55分」（48px で約 210px）が入る幅。3 つとも同じ幅 |
| `--clock-max-size` | `480px` | 広い画面で時計が大きくなりすぎないようにする上限 |
| `--clock-board-min-height` | `min(320px, var(--board-max-height))` | 時計の置き場所の最小の高さ（6.1.1。横向きの `.stage` と、縦向き・幅 999px 以下の時計の行で共通。2026-12-22 追加） |
| `--color-clock-face` | `var(--color-surface)` | 文字盤 |
| `--color-clock-rim` | `var(--color-text)` | 文字盤のふち |
| `--color-clock-tick` | `var(--color-text-sub)` | 目盛り（白地とのコントラスト 9.7:1） |
| `--color-clock-number` | `var(--color-text)` | 数字（17:1） |
| `--color-clock-hour-hand` | `var(--color-text)` | 短い針（17:1） |
| `--color-clock-minute-hand` | `var(--color-primary)` | 長い針（6.4:1）。短い針と色でも区別する |

### 6.4 収まることの根拠

**高さ（1024×768）**

calc-sign の実測（中央の内側 492px、ボタンの高さ 112px）を元に見積もる。選択肢のボタンは文字 48.4px × 1.3 ＋ 余白 16px ＋ 線 6px ＝ 約 85px で、answer スロットの最小の高さ（約 100px）に収まる。calc-sign よりボタンが低いので、中央の内側は **約 450〜500px**。

| 部分 | 高さ（目安） |
|---|---|
| 時計（列の幅で決まる。下の「横幅」） | 約 387px |
| 右の列：正誤の表示（2 行。約 110px）＋ 間隔 24px ＋「次へ」（約 92px） | 約 226px |

- どちらも中央の内側（約 450px）に収まる

**横幅（中央）**

| 画面 | 中央の内側の幅 | 右の列（正誤の表示の幅） | 間隔 | 時計に使える幅 | 時計の大きさ（幅と高さの小さいほう） |
|---|---|---|---|---|---|
| 1024×768 | 約 898px | 約 487px（余白 64 ＋ 線 6 ＋ 記号 77 ＋ 間 24 ＋「もう一度見てみましょう」316） | 24px | 約 387px | **約 387px**（数字 約 54px） |
| 1280×800 | 約 1,136px | 約 548px | 24px | 約 564px | **約 475px**（高さで決まる。数字 約 66px） |

- 1024×768 は時計の幅が右の列で決まる。数字が 48px を下回るのは時計が 343px 未満のときで、余裕は約 44px

**横幅（選択肢）**

| 画面 | ボタン 3 つ | 間隔 2 つ | 合計 | answer スロットの幅 |
|---|---|---|---|---|
| 1024×768 | 286.7px × 3 | 30.7px × 2 | **約 922px** | 約 952px |
| 1280×800 | 340px × 3 | 38.4px × 2 | **約 1,097px** | 約 1,190px |

- 1024×768 の余裕は約 30px と小さいので、実装後に実測する（はみ出す場合は 8 章の対策）
- 実装後、calc-sign と同じくヘッドレス Chrome で 1024×768・1280×800 × 4 状態（回答前・1 回目のあと・判定後・最後の問題の「結果を見る」）を、いちばん長い選択肢（「12時55分」など）が出る問題で実測し、はみ出し・スクロールがないこと、時計の数字が 48px 以上であることを確かめる

## 7. テスト方針

### 7.1 `logic.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `isClockTime` | 範囲内（1時・12時55分）／範囲外（0時・13時・60分・3分・小数） |
| `listTimes` | 144 通り／すべて `isClockTime`／重複なし／早い順（先頭 1時、最後 12時55分） |
| `formatTime` | 3時（0分）／3時5分（「05」にしない）／3時30分（「半」にしない）／12時・12時15分 |
| `hourHandAngle`・`minuteHandAngle` | 12時 → 0・0／3時 → 90・0／3時30分 → 105・180／6時45分 → 202.5・270／12時55分 → 27.5・330 |
| `shiftHour` | 3 → 4・2／12 ＋1 → 1／1 −1 → 12／分は変わらない |
| `offsetTime` | 3時55分 ＋5 → 4時／12時55分 ＋5 → 1時／1時 −5 → 12時55分／3時 −10 → 2時50分 |
| `readingMistakes` | 3時50分：時のずれ（4時50分か2時50分の一方）・3時10分・10時15分／3時25分：3時5分 を含む／3時40分：長い針の数字の候補なし（8分は 5分きざみでない）／2時10分・12時：取りちがえが正解と同じなので含まない／**どの候補も 5分きざみで、正解と重ならず、重複しない**／時のずれは +1 と −1 の両方は入らない（144 通り × 複数のシード） |
| `pickDistractors` | 候補が 0・1 個でも、`FALLBACK_OFFSETS` で埋めて必ず 2 つ／正解・候補と重ならない／候補が 3 個なら候補から 2 つ |
| `createChoices` | 144 通りすべての時刻 × 複数のシードで：3 つ／正解を 1 つだけ含む／重複なし／すべて 5分きざみ／早い順／正解の「時」の ±1 が両方入ることはない |
| `generateQuestions` | 出題数（0・1・5・10・15・144）× 100 個のシードで：指定数／**同じ時刻が 2 回出ない** ／すべての問題の選択肢が `createChoices` の条件を満たす／負・小数・145 で `RangeError`／同じシードで同じ結果／複数のシードで出る時刻が変わる |
| `isCorrect`・`evaluateAttempt` | 正解・不正解／1 回目正解（`firstTry: true`）・1 回目不正解（`retry`）・2 回目正解（`firstTry: false`）・2 回目不正解（`reveal`） |
| 乱数の端の値 | `() => 0`・`() => 0.9999999` を渡しても `generateQuestions(15)` が条件を満たす |
| ゲームの定義 | `index.ts` の `levels` が空／選べる出題数の最大で問題が作れる |

### 7.2 `ClockFace.test.ts`

| 確かめること |
|---|
| 数字が 1〜12 の 12 個、目盛りが 60 本（うち太いものが 12 本） |
| 短い針・長い針の回転が `hourHandAngle`・`minuteHandAngle` と一致する（3時30分・12時・9時45分） |
| 短い針は長い針より太く短い |
| `role="img"` と `aria-label="とけい"`（時刻の文字を含まない） |

### 7.3 `ClockReadingPlay.test.ts`

`CalcSignPlay.test.ts` と同じ方法（`mount` ＋ 偽のタイマーで `BigButton` の押下表示・ロックの時間を進める。問題は `ClockFace` の `time` と各ボタンの文字から読み取る）で確かめる。

| 確かめること |
|---|
| 選択肢が 3 つで、文字が `formatTime` の時刻・早い順。`level` が null でも動く |
| 1 回目で正解：`answer(true)` が 1 回／「○ 正解です！」／正解のボタンが `marked`・すべて押せない／「次へ」が出る |
| 1 回目で不正解：`answer(false)` が 1 回／「もう一度見てみましょう」／押したボタンだけ押せない／「次へ」は出ない |
| 1 回目不正解 → 2 回目正解：`answer` は 1 回だけ（false のまま） |
| 2 回とも不正解：`answer` は 1 回だけ／「正解は「（時刻）」です」／正解のボタンが `marked` |
| 最後の問題は「結果を見る」になり、押すと `finish` が 1 回。もう一度押しても 1 回のまま |
| 次の問題に進むと、押せないボタン・正誤表示・回数がリセットされ、時計の時刻が変わる |
| 判定のあとに選択肢を押しても何も起きない／押せなくした選択肢に `press` が届いても 2 回目を使い切らない／判定の前に「次へ」に `press` が届いても進まない |

### 7.4 画面の確認

- `elderly-ui-check` スキルのチェックリストで確認する
- ヘッドレス Chrome で 1024×768・1280×800 の実測（6.4）
- 実機（Android の Chrome）で、短い針と長い針の見分けやすさ、長い針の上の数字の読みやすさを確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 選択肢 3 つが 1024×768 で横に収まらない（余裕 約 30px。数字の字の幅が見積もりより広い場合） | 実装後に実測する。はみ出す場合は (1) `--clock-choice-width` の下限を 256px に下げる、(2) `--font-size-clock-choice` を 48px 固定にする、の順で調整する（48px・ボタンの高さ・間隔 24px は下げない） |
| 1024×768 で時計が小さくなり、数字が 48px を下回る（時計の幅が右の列の幅で決まる。余裕 約 44px） | 実測する。下回る場合は (1) `.stage` の間隔を `--space-s` に、(2) 数字の文字の大きさを 30 に上げる（数字どうしの間がせまくなるので、半径 68 に下げて見え方を確かめる）。共通部品 `AnswerFeedback` は変えない |
| 「時を 1 つずらす」候補がいつも入るので、分が同じ 2 つのどちらかが正解になることが多い（見抜けば 2 択になる） | 要件 4.2 の読みまちがいから作る方針どおり。高齢の方の練習としては、どちらの「時」かを読むこと自体が練習になる。試用で気になれば、「時のずれ」を候補から外す回を混ぜる |
| 「長い針の数字をそのまま分と読む」候補が 25分・50分 のときしか出ない（5分きざみでない候補を除くため） | 選択肢をすべて 5分きざみにそろえるため（4.3）。ほかの時刻は「時のずれ」「取りちがえ」「±5分・±10分」で十分に作れる。要件の例（3時50分 → 3時10分）は満たす |
| 「次へ」の位置がほかのゲーム（選択肢の右）とちがう | ユーザーの確認済み（2026-12-21）。判定後は時計の右に正誤と一緒に出るので、目線の先にある。青い `primary` のボタンで、押せることも見た目でわかる |
| 長い針が数字に重なり、数字が読みにくい | 数字を針より上に描き、文字盤の色のふちを付ける（6.2）。実機で見づらければ、長い針を数字の手前（長さ 62）で止め、先を目盛りまで細い線で伸ばす |
| 時計の色が端末や画面の明るさで見分けにくい | 色だけでなく太さ・長さでも区別する（6.2）。色のトークンを変えるだけで調整できる |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 時計の右の「正誤の表示＋次へ」の列はやめ、時計だけを置く。「次へ」は下の段で、選択肢と入れかえて出す
- 1 回目の不正解：△ を少しだけ出して消す。2 回とも不正解：△ の下に正解の時刻（例：「3時15分」）を出す。正解のボタンの印（`marked`）は使わない
