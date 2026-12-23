# 設計書：タイムアタック（`time-attack`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/time-attack.md`
- 状態：確定

## 0. 実装の前にすること

要件書 8.1 の文書に「タイムアタックを選んだときだけの例外」を加える。

- `docs/requirements/00-overview.md`・`.claude/rules/elderly-ui.md`・`docs/requirements/number-touch.md`・`docs/requirements/auto-next.md`
- `docs/requirements/time-attack.md`：#5〜#13 の回答欄と状態を直す
- `.claude/skills/add-game/SKILL.md`：新しいゲームの約束（`shortQuestions` と、`useAutoNext` の 3 つ目の引数）を加える

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/types/playMode.ts` | 新規 | モードと時間の型・選択肢の定数・モードの名前 |
| `src/types/game.ts` | 変更 | `GameDefinition` に `shortQuestions?: boolean` を追加 |
| `src/types/result.ts` | 変更 | `PlayRecord` に `timing` を追加。`questionCount` を `number \| null` にする |
| `src/utils/playTime.ts`・`.test.ts` | 新規 | 時間の文字（「1分25秒」）・帯の割合 |
| `src/utils/questionRun.ts`・`.test.ts` | 新規 | 15 問ずつ作って、長い問題の列にする |
| `src/games/playSettings.ts`・`.test.ts` | 変更 | モード・時間を URL から取り出して検証する。モードで使えるゲームの一覧 |
| `src/games/playFlow.ts`・`.test.ts` | 新規 | 次の画面・前の画面を決める |
| `src/stores/playMode.ts`・`.test.ts` | 新規 | トップ画面で選んでいるモード |
| `src/stores/todayResults.ts`・`.test.ts` | 変更 | 新しい形の検証。前の版の記録は「ふつう」として読む |
| `src/composables/usePlayClock.ts`・`.test.ts` | 新規 | 止めたり動かしたりできる時計 |
| `src/composables/usePlayTiming.ts` | 新規 | 問題画面の共通部分と各ゲームの間で、時計の情報を受け渡す |
| `src/composables/useAutoNext.ts`・`.test.ts` | 変更 | 3 つ目の引数 `isDecided`（正誤が決まったか）を追加し、時計に知らせる |
| `src/components/AnswerFeedback.vue`・`.test.ts` | 変更 | 記号が見えている間、時計を止める |
| `src/components/QuestionFrame.vue`・`.test.ts` | 変更 | 残り時間の帯を出す。何問とけるかでは「／ 10問」を出さない |
| `src/components/TimeBar.vue` | 新規 | 残り時間の帯 |
| `src/components/ModePicker.vue`・`.test.ts` | 新規 | トップ画面のモードのプルダウン |
| `src/components/PlayReady.vue` | 新規 | 「はじめる」の画面 |
| `src/components/PlaySession.vue`・`.test.ts` | 新規 | 1 回分のプレイ（今の `GamePlayView` の中身を移し、時計を加える） |
| `src/components/TimeUpDialog.vue`・`.test.ts` | 新規 | 「時間になりました」 |
| `src/views/GamePlayView.vue` | 変更 | 「はじめる」と `PlaySession` の切り替えだけにする |
| `src/views/TimeSelectView.vue` | 新規 | 時間を選ぶ画面 |
| `src/views/TopView.vue`・`.test.ts` | 変更 | `ModePicker` を置き、使えるゲームだけを出す |
| `src/components/PageLayout.vue` | 変更 | 右端の操作を 2 つ以上並べたときの間隔 |
| `src/views/LevelSelectView.vue`・`QuestionCountView.vue` | 変更 | 次・前の画面を `playFlow` で決める |
| `src/utils/dailyBest.ts`・`.test.ts` | 新規 | 今日のベストを選ぶ |
| `src/components/DailyBest.vue` | 新規 | 結果画面の「今日のベスト」 |
| `src/views/ResultView.vue`・`TodayView.vue` | 変更 | モードと時間を出す。「次の方に交代」でモードを戻す |
| `src/router/index.ts` | 変更 | `/game/:gameId/time` を追加し、検証を `playFlow` にそろえる |
| `src/games/{add-sub,janken,calc-sign,clock-reading,odd-one-out,opposite-word,shiritori,balance-scale}/` の `index.ts`・`logic.ts`・`logic.test.ts`・`*Play.vue` | 変更 | `shortQuestions: true` を付け、`createQuestionRun` で問題を作る |
| 正解を見せる場面がある 14 ゲームの `*Play.vue`（4.5） | 変更 | `useAutoNext` に 3 つ目の引数を渡す（1 行） |
| `src/assets/styles/tokens.css` | 変更 | 帯・モードのプルダウンのトークン |

- 新しい共通部品を作る理由：帯・モードのプルダウン・「はじめる」・時間が来たときの表示は、同じ役割の部品がまだない。ボタンはすべて `BigButton` を使う
- `PlaySession` を分ける理由：「もう一度やる」で同じ URL のまま始め直すとき、`key` を変えるだけで時計・正答数・問題をまとめて作り直せるようにするため

## 2. コンポーネント構成

```
TopView
└── ModePicker（ふつう／何問とけるか／時間内にとく／時間を測る）

TimeSelectView（PageLayout + BigButton。QuestionCountView と同じ見た目）

GamePlayView
├── PlayReady（「ふつう」以外で、始める前だけ）
└── PlaySession（:key = 何回目か）
    ├── 各ゲームの問題画面（props・emits は今のまま）
    │   └── QuestionFrame
    │       ├── TimeBar（残り時間があるモードだけ）
    │       └── AnswerFeedback
    ├── ConfirmDialog（やめる。今のまま）
    └── TimeUpDialog
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `ModePicker` | `modelValue: PlayModeId` | `update:modelValue` |
| `PlayReady` | `settings: PlaySettings` | `start` |
| `PlaySession` | `settings: PlaySettings` | `restart` |
| `TimeBar` | `ratio: number`（1 → 0） | － |
| `TimeUpDialog` | `open: boolean`、`hasResult: boolean` | `result`・`retry`・`top` |

- `TimeUpDialog` は `<dialog>` の `showModal()` で開き、下の問題を押せなくする。Esc・戻る操作では閉じない。`hasResult` なら「結果を見る」、そうでなければ「もう一度やる」「ほかの脳トレ」を出す

## 3. 型定義

```ts
// src/types/playMode.ts
export const PLAY_MODE_IDS = ['normal', 'sprint', 'limit', 'measure'] as const
export type PlayModeId = (typeof PLAY_MODE_IDS)[number]

export const PLAY_MODE_LABELS: Readonly<Record<PlayModeId, string>> = {
  normal: 'ふつう',
  sprint: '何問とけるか',
  limit: '時間内にとく',
  measure: '時間を測る',
}
/** 時間の選択肢（秒） */
export const SPRINT_SECONDS: readonly number[] = [30, 60]
export const LIMIT_SECONDS: readonly number[] = [60, 180, 300]

/** 遊び方の設定 */
export type PlayMode =
  | { readonly id: 'normal' }
  | { readonly id: 'sprint' | 'limit'; readonly limitSeconds: number }
  | { readonly id: 'measure' }

/** 記録する時間。途中でやめたときの elapsedSeconds は null */
export type PlayTiming =
  | { readonly id: 'normal' }
  | { readonly id: 'sprint' | 'limit'; readonly limitSeconds: number }
  | { readonly id: 'measure'; readonly elapsedSeconds: number | null }
```

```ts
// src/games/playSettings.ts
export interface PlaySettings {
  readonly game: GameDefinition
  readonly level: GameLevel | null
  /** 選んだ出題数。何問とけるかでは null */
  readonly questionCount: number | null
  readonly mode: PlayMode
}

// src/composables/usePlayTiming.ts（GameSession とは別の provide にし、今のテストの用意を変えずに済ませる）
export interface PlayTimingControl {
  /** 残り時間の割合。帯を出さないモードは null */
  readonly remainingRatio: Readonly<Ref<number | null>>
  /** 「／ 10問」を出すか */
  readonly showsTotal: boolean
  /** 時計を止める。返り値を呼ぶと、その分を解除する */
  hold: () => () => void
  /** 問題の枠が画面に出た。返り値は、消えたときに呼ぶ */
  attachFrame: () => () => void
  /** 正誤が決まったかどうかを知らせる */
  setDecided: (decided: boolean) => void
}
```

- `PlaySession` の外（単体のテストなど）では `usePlayTiming()` は `null` を返し、各部品は何もしない
- `GameDefinition.shortQuestions` は「1 回選べば答えられる、1 問が短いゲーム」の印。省略すると、時間のあるモードでは「時間を測る」だけを使える

### URL

「ふつう」の URL は今のまま変えない。ほかは `mode` と `time`（秒）を足す。

| モード | 例 |
|---|---|
| ふつう | `/game/add-sub/play?level=easy&count=10` |
| 何問とけるか | `/game/add-sub/play?level=easy&mode=sprint&time=30` |
| 時間内にとく | `/game/add-sub/play?level=easy&count=10&mode=limit&time=180` |
| 時間を測る | `/game/maze/play?level=easy&count=5&mode=measure` |

## 4. ロジックの仕様

### 4.1 `src/utils/playTime.ts`

| 関数 | 仕様・条件 |
|---|---|
| `formatSeconds(seconds)` | 30 → 「30秒」、60 → 「1分」、85 → 「1分25秒」、0 → 「0秒」 |
| `toWholeSeconds(ms)` | 1 秒より細かい数を切り捨てる |
| `remainingRatio(elapsedMs, limitMs)` | 0〜1 におさめる |
| `steppedRatio(ratio)` | 10% きざみに切り上げる（`prefers-reduced-motion` のとき） |

### 4.1.1 `src/utils/dailyBest.ts`

`getDailyBest(records, current)`（`current` は `records` の中の今回の記録）→ `{ entries, isNewBest } | null`

- 対象・並べ方・出す条件は要件書 3.8 のとおり。出さないときは `null`
- `entries`：良い順に `DAILY_BEST_COUNT = 3` まで。`{ record, isCurrent }`
- `isNewBest`：今回が、ほかのどの記録よりも良い（同点は含めない）
- 記録は今日の成果のストアにあるものを使い、新しく保存するものはない

### 4.2 `src/utils/questionRun.ts`

`createQuestionRun({ count, createBatch, keyOf, unique })`

- `RUN_BATCH_SIZE = 15`、`MAX_EMPTY_BATCHES = 5`
- `count` が 15 以下なら `createBatch(count)` をそのまま返す（**今までの出題とまったく同じ**）
- 15 より多いときは、15 問ずつ作ってつなげる
  - `unique: true`：すでに出した問題（`keyOf` が同じ）を除いて足す。5 回続けて新しい問題が出なければ、一巡したとみなし、直前の 1 問だけを残して「出した問題」を忘れる
  - `unique: false`（じゃんけん）：9 通りしかなく、今の 5〜15 問でも同じ問題をくり返す作りなので、つなぎ目で同じ問題が続くことだけを防ぐ
- 1 回に 15 問ずつ作る理由：今の `generateQuestions` を 100 通りのシードで動かしたところ、15 問は 8 ゲーム・全レベルで必ず作れた。それより多いと、てんびん・なかまはずれは 20〜30 問、はんたい ことばは 24〜30 問、三文字 しりとりは 40 問、計算（やさしい）は 60 問で作れなくなる
- 「何問とけるか」の `count` は `SPRINT_QUESTION_COUNT = 120`。1 問に最低でも約 0.5 秒（押下の表示とタップのロック）かかるので、1 分で使い切ることはない。使い切っても、`finish` で結果画面へ進むだけで止まらない

| ゲーム | `keyOf`（同じ問題とみなすもの） |
|---|---|
| 計算／計算のきごう | `equationKey` |
| 時計読み | 時刻 |
| なかまはずれ | 仲間のグループと正解のグループの組 |
| はんたい ことば | 2 つのことばの組（向きは問わない） |
| 三文字 しりとり | 3 つのことば |
| てんびん | 2 つの物の組 |

### 4.3 `playSettings.ts`・`playFlow.ts`

| 関数 | 仕様・条件 |
|---|---|
| `isModeAvailable(game, modeId)` | `sprint`・`limit` は `shortQuestions` のゲームだけ。ほかは全ゲーム |
| `gamesForMode(modeId, games)` | 登録の順のまま、使えるゲームだけを返す |
| `resolvePlaySettings(gameId, query, games)` | 引数を `query` にまとめる。`mode` がなければ「ふつう」。知らないモード・使えないゲーム・選択肢にない時間は `undefined` |
| `nextLocation(game, query)` | 下の順で、まだ決まっていない最初の画面を返す。全部決まっていれば `play` |
| `previousLocation(game, step, query)` | 1 つ前の画面。なければトップ。そこから先で選んだ値は消す |

画面の順番（レベルのないゲームは `level` をとばす）：

| モード | 順番 |
|---|---|
| ふつう・時間を測る | `level` → `count` → `play` |
| 何問とけるか | `level` → `time` → `play` |
| 時間内にとく | `level` → `count` → `time` → `play` |

- ルーターの検証も `nextLocation` を使う。前の画面で決める値がなければその画面へ、モードが正しくなければトップへ移る

### 4.4 `usePlayClock({ limitMs, running })`

| 返す値 | 内容 |
|---|---|
| `elapsedMs` | 動いていた時間の合計 |
| `remainingRatio` | `limitMs` があるときの残りの割合（なければ `null`） |
| `expired` | 残り時間がなくなった（一度 true になったら戻らない） |

- 端末の時刻の変更に影響されない `performance.now()` の差を足していく。タイマーの回数では数えない
- 帯のための更新は 250ms ごと。時間が来たことは、残り時間ちょうどの `setTimeout` で知る
- `running` が変わったとき・画面を離れたときに、タイマーを必ず消す

`PlaySession` での `running` の条件（すべて満たす間だけ進む）：

| 条件 | 止まる場面 |
|---|---|
| `attachFrame` 中の枠がある | 問題画面の読み込み中（おまかせで次のゲームを待つ間も） |
| `decided` でない | 正解の ○、正解を見せている間（「次へ」まで） |
| `hold` が 1 つもない | 選び直すときの △ が見えている間（`AnswerFeedback`） |
| 「やめる」の確認が閉じている | 確認中 |
| `document.visibilityState` が `visible` | ほかのアプリ・タブを見ている間 |

順番おぼえで光るのを見る時間、絵あわせで絵をおぼえる時間は、問題の一部として測る。

### 4.5 `useAutoNext(isCorrect, next, isDecided = isCorrect)`

- 自動で進む動きは変えない。`isDecided` を `setDecided` に渡すだけ
- 正解を見せる場面があるゲームは、3 つ目に「正解、または正解を見せている」を渡す。△ が消えたあとも、「次へ」を押すまで時計を止めておくため

| 渡す（14） | 省略でよい（正解＝終わり） |
|---|---|
| 計算・じゃんけん・計算のきごう・時計読み・なかまはずれ・はんたい ことば・三文字 しりとり・てんびん・ことばにする・お買い物計算・順番おぼえ・まちがいさがし・図形パズル・はこを かぞえよう | めいろ・数字タッチ・点図形のまね・しわけ・絵あわせ |

### 4.6 時間が来たとき（`PlaySession`）

1. `expired` になり、タップの処理中（`useTapGuard` の `locked`）でなければ `timeUp` にする。時間内に押したボタンの答えは、最後まで受け付ける（遅れは最大で約 0.6 秒）
2. `timeUp` の間は `GameSession.paused` も true にし、裏で自動で次の問題へ進まないようにする。「やめる」の確認が開いていれば閉じる
3. `TimeUpDialog` を開き、`lockFor(TIME_UP_LOCK_MS = 1000)` で少しの間タップを受け付けない
4. 選び直しの途中の問題は、解いた数から除く
   - ゲームは 1 回目の回答で `answer` を出すので、そのままでは選び直しの途中でも 1 問と数えてしまう
   - `answer` を受けたら `awaitingDecision = true`、`decided` になったら `false`。`timeUp` のとき `true` なら `answered` を 1 減らす（途中なのは 1 回目が不正解のときだけなので、正答数は変わらない）
   - 「やめる」→「おわる」では、今までどおり、選び直しの途中の問題も数える（どのモードでも同じ）
5. 解いた数が 0 なら記録しない。1 以上なら「結果を見る」で記録して結果画面へ進む。このときの `quit` は `false`（途中でやめたのではないため）

全部とき終わったとき（`finish`）は、今までどおり記録して進む。`finish` と `timeUp` が重なっても、`leaving` で二重に記録しない。

## 5. 状態管理（Pinia）との関わり

| ストア | 内容 |
|---|---|
| `usePlayModeStore`（新規） | `mode`・`setMode`・`reset`。`sessionStorage` の `nou-tore:play-mode:v1` に保存。正しくない値は「ふつう」にする |
| `useTodayResultsStore`（変更） | `timing` を加えて保存する。キーは `v1` のまま。`timing` のない前の版の記録は「ふつう」として読む（更新のお知らせで「今日の成果は消えません」と伝えているため。2026-12-23 変更） |

- ストアのモードを読むのはトップ画面だけ。その先の画面は URL の `mode` を使い、再読み込みや戻る操作でも食い違わないようにする
- 「次の方に交代」：`TodayView` で今日の成果と一緒にモードも `reset` する
- 記録の検証：`questionCount` が `null` でよいのは `sprint` のときだけ。数のときは今までどおり `answered <= questionCount`
- 「時間を測る」の `elapsedSeconds` は、`finish` のときの `elapsedMs` を切り捨てる。「やめる」で終えたときは `null`
- 「もう一度やる」：結果画面からは、記録のモード・時間を付けて `play` へ進む。`TimeUpDialog` からは `PlaySession` を作り直す。どちらも「はじめる」から始まる

## 6. 画面レイアウト（上から下への配置）

### トップ画面

```
のうトレ        [モード：ふつう ▼] [今日の成果]
                [● ふつう     ]
                [  何問とけるか  ]  ← 押すと開く
                [  時間内にとく   ]
                [  時間を測る ]
```

- 「今日の成果」の左隣に置く（2026-12-23 ユーザーの依頼で、一覧の上に 4 つ並べる形から変更）。`PageLayout` の `actions` に入れ、ボタンの間を 24px 空ける
- 端末の `<select>` は選択肢の大きさを変えられないので使わず、`BigButton` で作る（高さ 80px 以上・間隔 24px）
- 一覧はボタンの下に重ねて開き、下のゲームの並びは動かさない。960×517 で 4 つとも画面に入る。スマートフォンの横向きでは 2 列にする
- 開いている間は画面全体に見えない面を敷き、外側のタップでは閉じるだけにする。Esc でも閉じる
- 選んでいるモードは青地に白い文字と「●」、ほかは白地に青い文字。`aria-pressed`・`aria-expanded` を付ける
- せまい画面では「モード：」を省き（読み上げには残す）、「今日の成果」と並べる

### 時間を選ぶ画面

`QuestionCountView` と同じ配置。ボタンは「30秒」「1分」、または「1分」「3分」「5分」。

### はじめる画面

```
[◀ もどる]  計算（やさしい）
            30秒で 何問 とけるか
              [ はじめる ]
```

| モード | 説明の文 |
|---|---|
| 何問とけるか | 30秒で 何問 とけるか |
| 時間内にとく | 10問を 3分で とく |
| 時間を測る | 10問 とく時間を 測る |

表示している間に、ゲームの部品を先に読み込んでおく。

### 問題画面

```
┌──────────────────────────────┐
│ 3問目   指示文            [やめる] │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░  ← 残り時間の帯 │
├──────────────────────────────┤
│ 中央：問題                     │
├──────────────────────────────┤
│ 下：回答ボタン／次へ             │
└──────────────────────────────┘
```

- 帯は、上の段と問題の枠の**間のすき間に重ねて置く**（上の段を基準に `position: absolute`）。行を増やさないので、ほかの部品の大きさは変わらず、960×517 で今収まっているゲームはそのまま収まる
- 帯の高さ（`--time-bar-height`）は 12px。すき間が 8px の「ヘッダーで低くなったタブレットの横向き」では 8px にし、「やめる」の影と重ならない位置にずらす
- 帯は青（`--color-primary`）、地は `--color-slot-bg` に `--color-border` のふち。青と地のコントラストは約 5.5:1
- 長さは `transform: scaleX()` で変え、250ms の一定の速さでつなぐ。`prefers-reduced-motion` のときは `steppedRatio` を使い、つながない
- `pointer-events: none`・`aria-hidden="true"`。残り時間は読み上げない

### 時間が来たとき

`ConfirmDialog` と同じ見た目の枠に、「時間になりました」「おつかれさまでした！」とボタンを出す。

### 結果・今日の成果

| モード | 結果画面 | 今日の成果の 1 件 |
|---|---|---|
| 何問とけるか | 計算（やさしい）　30秒 | 計算（やさしい）30秒 |
| 時間内にとく | 計算（やさしい）　時間内にとく 3分 | 計算（やさしい）時間内にとく 3分 |
| 時間を測る | 点数の下に「かかった時間 1分25秒」 | 計算（やさしい）1分25秒 |

「〇問中 〇問 正解」の部分は今のまま。

「今日のベスト」（`DailyBest`）は、横向きでは点数の右に並べる（下に置くと 960×517 で 1 画面に入らないため）。「時間を測る」の行は「3問 11秒」のように「正解」などの言葉を省き、点数の文字は `--font-size-question` にして 1 行に収める。縦向き・幅 949px 以下では点数の下に置き、入らなければ画面全体をスクロールする。

```
        数字タッチ（やさしい）      今日のベスト
        3問中 3問 クリア           今日いちばんです！
        かかった時間 11秒          1番  3問 11秒  [今回]
        おつかれさまでした！        2番  3問 15秒
     [もう一度やる] [ほかの脳トレ] [今日の成果]
```

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `playTime` | 0・59・60・85 秒の文字、切り捨て、割合が 0〜1 におさまる |
| `dailyBest` | 並べ方、同じ条件の記録だけをくらべる、途中でやめた・0 問・1 件だけ・ふつうでは出さない、同点は「いちばん」にしない、4 番目以下の今回 |
| `questionRun` | 15 問以下は `createBatch` の結果のまま。120 問で同じ問題が続かない。一巡するまでくり返さない。乱数が固定値でも止まらない |
| 8 ゲームの `logic` | 全レベル・複数のシードで 120 問を作れ、同じ問題が続かない |
| `playSettings`・`playFlow` | モードごとの順番、レベルのないゲーム、正しくない URL、使えないゲーム、「ふつう」の URL が今と同じ |
| `GAMES` | `shortQuestions` のゲームが、要件書 4.1 の 8 種類と同じ |
| `usePlayClock` | 止めた間は進まない。くり返し止めても合計が正しい。時間が来るのは 1 回だけ。画面を離れたらタイマーが残らない |
| `useAutoNext` | 今のテストが変わらず通る。`isDecided` の変化を知らせる |
| `PlaySession` | 読み込み中・○・△・正解の表示中・確認中に時計が止まる。選び直しの途中で時間が来たら数えない。0 問なら記録しない。時間直前に押した答えは数える。二重に記録しない |
| `playMode`・`todayResults` | 保存・読み込み・リセット、正しくない値、`sprint` 以外で `questionCount` が `null` の記録を捨てる |
| `ModePicker`・`TopView`・`QuestionFrame` | 選んだモードの印、使えるゲームだけが並ぶ、選んだモードが次の URL に付く、何問とけるかで「／ 10問」が出ない |

画面の確認は `elderly-ui-check` の手順で行う。960×517・1024×768・1280×800・縦向き・スマートフォンで、帯が文字・ボタン・問題に重ならず、「ふつう」の見た目が今と変わらないことを見る。

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 正解を見せるゲームで `isDecided` を渡し忘れると、△ が消えたあとに時計が進む | 4.5 の 14 ゲームを確認の一覧にし、時間制限のある 8 ゲームは画面のテストで確かめる。`add-game` スキルにも書く |
| 15 問ずつつなぐとき、くり返しの問題を除くので、「同じ位置に正解が 3 回続かない」などの並びの決まりが、つなぎ目でくずれることがある | 正誤には影響しないので許す。15 問以下の「ふつう」ではくずれない |
| 120 問を作るのに、古い端末では少し時間がかかる | 時計は問題が画面に出てから動くので、患者さんの時間は減らない。遅ければ 1 分に必要な数まで減らす |
| 帯が動くことで、急かされていると感じる | 数字・点滅・色の変化は使わない。試用で負担になるなら、10% きざみの動きをすべての端末で使う |
| 8px の帯が、低い画面では細くて見えにくい | 実機で確かめる。見えにくければ、問題の枠の上の余白まで広げる |
