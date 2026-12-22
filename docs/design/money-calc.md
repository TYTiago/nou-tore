# 設計書：お金の計算（`money-calc`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/money-calc.md`（確定）
- 状態：確認中

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/money-calc/index.ts` | 新規 | ゲームの定義（`GameDefinition`。レベル 3 つ） |
| `src/games/money-calc/types.ts` | 新規 | レベル・問題の種類・品物・問題の型 |
| `src/games/money-calc/data.ts` | 新規 | 品物の名前の一覧（自作・ひらがな） |
| `src/games/money-calc/logic.ts` | 新規 | レベルの決まり・値段の組の一覧・種類の並び・問題生成・式の文字・判定の純粋関数 |
| `src/games/money-calc/logic.test.ts` | 新規 | `logic.ts` と `data.ts` のテスト（先に書く） |
| `src/games/money-calc/MoneyCalcPlay.vue` | 新規 | 問題画面（問題の進行・判定・こたえ欄とテンキーの置き場所・「こたえる」／「次へ」） |
| `src/games/money-calc/MoneyCalcPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/money-calc/components/PriceTag.vue` | 新規 | 品物の値札（名前と値段） |
| `src/games/money-calc/components/MoneyAnswerBox.vue` | 新規 | こたえ欄（「こたえ ［ 270 ］ 円」） |
| `src/components/NumberKeypad.vue` | 新規（共通部品） | テンキー（0〜9・「1つ けす」「ぜんぶ けす」）。2.2 |
| `src/components/NumberKeypad.test.ts` | 新規 | テンキーの並び・入力・押せない状態のテスト |
| `src/utils/numberInput.ts` | 新規 | テンキーの入力の純粋関数（数字を足す・1 つ消す・数にする） |
| `src/utils/numberInput.test.ts` | 新規 | `numberInput.ts` のテスト |
| `src/utils/random.ts` | 変更 | `sample`（重ならないように n 個選ぶ）を追加 |
| `src/utils/random.test.ts` | 変更 | `sample` のテストを追加 |
| `src/composables/useMediaQuery.ts` | 変更 | `STACKED_LAYOUT_QUERY`（縦向き・幅 999px 以下）を追加 |
| `src/games/index.ts` | 変更 | `moneyCalcGame` を `dotCopyGame` の後（`sampleGame` の前）に登録（全体要件 3.2 の順） |
| `src/assets/styles/tokens.css` | 変更 | テンキー・お金の文字・値札・こたえ欄のトークンを追加（6.4） |
| `.claude/rules/vue.md`・`.claude/skills/add-game/SKILL.md` | 変更 | 共通部品の一覧に「テンキー（`NumberKeypad`）」を足す |

- 問題は自動生成。`data.ts` には品物の名前だけを置く（値段は生成する）
- フォント・音は使わない。お札・硬貨の絵は自作の SVG（コードで描く）で、`docs/licenses.md` に記録する（末尾の変更の節）
- 共通画面・`GamePlayView`・既存の共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）は **変更しない**

### 既存のものを再利用する範囲

| 再利用するもの | 使い方 |
|---|---|
| `QuestionFrame`（`spaced`） | 上：問題番号・指示文・「やめる」／中央：問題とテンキー／下：こたえ欄（横向き）と「こたえる」／「次へ」 |
| `BigButton` | テンキーのボタン・「こたえる」（`accent`）・「次へ」。押下表示・連打防止（`useTapGuard`）も任せる |
| `AnswerFeedback` | 「○ 正解です！」「△ おしい！ もう一度 計算してみましょう」（`detail`）「△ おしい！ 正解は「270円」です」（`correct-answer`） |
| `AttemptOutcome`（`src/types/game.ts`） | 1 問の中での回答の結果 |
| `useRevealInView` | 答えたあと、正誤の表示と「次へ」を画面に入れる |
| `useMediaQuery` | 縦向き・幅 999px 以下のとき、こたえ欄をテンキーの上に移す（6.2） |
| `src/utils/random.ts`（`RandomFn`・`randomInt`・`shuffle`・`pickOne`） | 乱数 |
| 進行のコード | `ClockReadingPlay` とほぼ同じ形（`phase`・`attempt`・`finished`）。ちがいは 5.2 |

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── MoneyCalcPlay.vue
    └── QuestionFrame（共通・既存）… 上：問題番号・指示文（種類で変わる）・「やめる」
        ├── [default スロット] .stage
        │   ├── .problem … 問題
        │   │   ├── PriceTag.vue × 2（合計）／PriceTag.vue ＋ .paid「1000円 を だしました」（おつり）
        │   ├── .feedback … 判定後の正誤
        │   │   ├── AnswerFeedback（共通・既存）
        │   │   └── .formula … 2 回目も不正解のときの式（例：120円 ＋ 150円 ＝ 270円）
        │   ├── MoneyAnswerBox.vue … こたえ欄（縦向き・幅 999px 以下のときだけ、ここに出す）
        │   └── NumberKeypad.vue（共通・新規）… 7 8 9／4 5 6／1 2 3／0・1つ けす・ぜんぶ けす
        └── [answer スロット] .answer-row
            ├── MoneyAnswerBox.vue … こたえ欄（基準の端末など、横に並べるときはここに出す）
            └── BigButton（共通・既存）… 「こたえる」（accent）→ 判定後は「次へ」／「結果を見る」（primary）
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `MoneyCalcPlay` | `GamePlayProps`（`level: string \| null`、`questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `NumberKeypad` | `modelValue: string`（入れた数字。空文字は未入力）、`maxDigits: number`、`disabled?: boolean` | `'update:modelValue': [value: string]` |
| `PriceTag` | `item: ShopItem` | なし（表示だけ） |
| `MoneyAnswerBox` | `value: string` | なし（表示だけ） |

- `NumberKeypad` は `v-model` で使う（`<NumberKeypad v-model="input" :max-digits="MAX_ANSWER_DIGITS" :disabled="decided" />`）。`defineProps` / `defineEmits` を型引数で書く（`.claude/rules/vue.md`）
- 「こたえる」は `NumberKeypad` に入れず、ゲーム側に置く（判定の仕方・ボタンの文言・「次へ」への切りかえはゲームごとに違うため）

### 2.1 値札・こたえ欄をゲームの中の部品にする理由

- `PriceTag`・`MoneyAnswerBox` はこのゲームだけで使う表示なので `src/games/money-calc/components/` に置く
- こたえ欄は、画面の向きによって置き場所（中央の枠の中／下の段）を変える（6.2）。同じ見た目を 2 か所で使うので部品にする

### 2.2 テンキーを共通部品にする理由

- 要件 3.4 のとおり、ほかのゲームでも数字の入力に使えるよう `src/components/NumberKeypad.vue` に置く（`.claude/rules/vue.md`「足りない機能は共通部品の側に追加する」）
- 入力の決まり（先頭の 0・けた数の上限・1 つ消す）は純粋関数にして `src/utils/numberInput.ts` に置き、テストする。部品は、その関数を呼んで `update:modelValue` を出すだけにする
- 並び（6 列の格子。6.3）

  ```
  ┌─────┬─────┬─────┐
  │  7  │  8  │  9  │
  ├─────┼─────┼─────┤
  │  4  │  5  │  6  │
  ├─────┼─────┼─────┤
  │  1  │  2  │  3  │
  ├─────┼─────┼─────┤
  │  0  │ 1つ │ぜんぶ│
  │     │ けす │ けす │
  └─────┴─────┴─────┘
  ```

  - 「1つ けす」「ぜんぶ けす」は **0 の段の右** に置く（要件の確認のとき、ユーザーが選んだテンキーの並びの見本どおり）。要件書 3.2 の図は 4 列目に置いているが、4 列にすると基準の端末で問題の列の幅が約 310px になり、値札 2 枚が横に並ばない（6.5）。**要件書 3.2 の図を、この並びに直してよいか確認したい**（8 章）
  - 「ぜんぶ けす」はいちばん右下（0 から最も遠い所）に置く
- ボタンの見た目

  | ボタン | `BigButton` の variant | 文字 | 押せないとき |
  |---|---|---|---|
  | 0〜9 | `secondary`（白地に青。電卓のキーのように） | `--font-size-keypad`（48px 以上） | `disabled` が true のとき |
  | 1つ けす・ぜんぶ けす | `primary`（青地に白。数字と色・文言で区別） | `--font-size-small`（28px）で 2 行（「1つ／けす」「ぜんぶ／けす」） | `disabled` が true のとき、または `modelValue` が空のとき（消すものがない） |

  - 4 けた入ったあとも数字のボタンは押せるままにする（押しても変わらない。要件 3.4）
  - 0 も、こたえ欄が空のときに押せるままにする（押しても何も入らない。要件 3.4）
- 読み上げ：まとまりに `role="group"`・`aria-label="すうじの ボタン"`。ボタンの文字はそのまま読み上げる

## 3. 型定義

```ts
// src/games/money-calc/types.ts
/** レベル（やさしい／ふつう／むずかしい） */
export type MoneyCalcLevelId = 'easy' | 'normal' | 'hard'

/** 問題の種類（合計／おつり） */
export type MoneyQuestionKind = 'total' | 'change'

/** 値札に出す品物 */
export interface ShopItem {
  /** ひらがなの名前（data.ts の一覧から選ぶ。ItemName = (typeof ITEM_NAMES)[number]） */
  readonly name: ItemName
  /** 値段（円） */
  readonly price: number
}

/** 1 問分のデータ */
export type MoneyCalcQuestion =
  /** 合計：品物 2 個の値段をたす */
  | {
      readonly kind: 'total'
      readonly items: readonly [ShopItem, ShopItem]
      readonly answer: number
    }
  /** おつり：出したお金から品物 1 個の値段をひく */
  | {
      readonly kind: 'change'
      readonly item: ShopItem
      /** 出したお金（100円 または 1000円） */
      readonly paid: number
      readonly answer: number
    }

/** レベルごとの金額の決まり（要件 4 章） */
export interface MoneyLevelRule {
  /** 値段の単位（10 または 1） */
  readonly unit: number
  /** true なら値段の 1円の位を 0 にしない（むずかしい。1円単位の計算にするため） */
  readonly nonRoundPrices: boolean
  /** 合計の問題の、品物 1 個の値段の範囲 */
  readonly totalItemMin: number
  readonly totalItemMax: number
  /** 合計の上限 */
  readonly totalMax: number
  /** おつりの問題の、品物の値段の範囲 */
  readonly changeItemMin: number
  readonly changeItemMax: number
  /** おつりの問題で出すお金 */
  readonly paid: number
}
```

- 問題の種類で持つものが違うので、判別できる共用体（`kind`）にする。表示側は `question.kind` で分ける
- `answer` は問題を作るときに計算して持つ（表示と判定で同じ値を使う）

## 4. ゲームロジック（純粋関数）の仕様

`src/games/money-calc/logic.ts`。Vue・DOM に依存しない。乱数は `RandomFn` を引数で受け取る。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `MAX_ATTEMPTS` | `2` | 1 問あたりの回答の回数（要件 3.5） |
| `MAX_ANSWER_DIGITS` | `4` | こたえ欄に入れられるけた数（答えの最大は 1000。要件 3.4） |
| `TOTAL_ITEM_COUNT` | `2` | 合計の問題の品物の数（要件 3.1） |
| `MAX_SAME_KIND_RUN` | `2` | 同じ種類が続いてよい数（3 問以上続けない。要件 3.1） |
| `MAX_SHUFFLE_TRIES` | `50` | 種類の並びを作り直す回数の上限（4.3） |
| `LEVEL_RULES` | 下の表 | レベルごとの金額の決まり（`Readonly<Record<MoneyCalcLevelId, MoneyLevelRule>>`） |

| レベル | `unit` | `nonRoundPrices` | 合計：1 個の値段 | `totalMax` | おつり：値段 | `paid` |
|---|---|---|---|---|---|---|
| `easy` | 10 | false | 10〜90 | 100 | 10〜90 | 100 |
| `normal` | 10 | false | 100〜900 | 1000 | 100〜990 | 1000 |
| `hard` | 1 | true | 100〜899 | 1000 | 101〜999 | 1000 |

- おつりの値段の上限は `paid` より小さいので、おつりは 0円にならない（要件 4 章）
- 値段の組の数（重ならない問題の数）：合計は easy 25 通り・normal 1,681 通り・hard 約 13 万通り。おつりは easy 9 通り・normal 90 通り・hard 810 通り。出題数の最大 15 問で、どの種類も最大 8 問なので足りる（easy のおつり 9 通り ≧ 8）

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toMoneyCalcLevel` | `level: string \| null` | `MoneyCalcLevelId` | `'easy'`・`'normal'`・`'hard'` ならそのまま。それ以外（null を含む）は `'easy'`（add-sub と同じ） |
| `listPrices` | `min, max, rule` | `number[]` | `min`〜`max` で `rule.unit` の倍数の値段を小さい順に返す。`nonRoundPrices` なら 10 の倍数を除く |
| `listTotalPairs` | `level` | `readonly number[]` | 合計の問題の値段の組（小さいほう `low` ≦ 大きいほう `high`、`low + high ≦ totalMax`）を、`low * PAIR_KEY_BASE + high`（`PAIR_KEY_BASE = 10000`）の数にして返す。hard は約 13 万個あるので、レベルごとに 1 回だけ作って覚えておく（モジュールの中の `Map`。同じ引数なら同じ結果なので、外から見て純粋関数のまま） |
| `decodePair` | `key: number` | `readonly [number, number]` | `listTotalPairs` の数を `[low, high]` に戻す |
| `listChangePrices` | `level` | `number[]` | `listPrices(changeItemMin, changeItemMax, rule)` |
| `kindSequence` | `count, random` | `MoneyQuestionKind[]` | 合計とおつりを半分ずつ（奇数のときは 1 つを `pickOne` で決める。add-sub の `operatorSequence` と同じ）並べ、`MAX_SAME_KIND_RUN` をこえて続かない並びにする（4.3） |
| `hasLongRun` | `kinds` | `boolean` | 同じ種類が `MAX_SAME_KIND_RUN` をこえて続く所があれば true |
| `pickItemNames` | `count, random` | `ItemName[]` | `ITEM_NAMES` から重ならないように `count` 個選ぶ（`sample`） |
| `generateQuestions` | `level, count, random = Math.random` | `MoneyCalcQuestion[]` | 4.4 |
| `formatYen` | `amount: number` | `string` | `` `${amount}円` ``（カンマなし。要件 3.4・確認事項 #10） |
| `formatFormula` | `question` | `string` | 合計：「120円 ＋ 150円 ＝ 270円」／おつり：「1000円 − 230円 ＝ 770円」（記号の前後に半角の空白。記号は全角の「＋」「−」「＝」） |
| `instructionOf` | `question` | `string` | 合計：「あわせて いくら ですか？」／おつり：「おつりは いくら ですか？」 |
| `isCorrect` | `question, input: number` | `boolean` | `input === question.answer` |
| `evaluateAttempt` | `question, input, attempt` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < MAX_ATTEMPTS` → `retry`、それ以外 → `reveal`（add-sub・clock-reading と同じ） |

- すべて引数を書き換えない。同じ引数（同じシードの乱数）なら同じ結果を返す

### 4.3 種類の並び（`kindSequence`）

1. 合計 `⌊count/2⌋` 個・おつり `⌊count/2⌋` 個に、奇数なら `pickOne` で 1 つ足す
2. `shuffle` して `hasLongRun` でなければ、それを返す。`MAX_SHUFFLE_TRIES` 回まで作り直す
3. それでも 3 連続が残るときは、合計・おつりを交互に並べたもの（多いほうから始める）を返す

- 乱数が同じ値しか返さない場合（テストの `() => 0` など）でも、3 の交互の並びで必ず条件を満たす
- 半分ずつなら、ふつうの乱数では 50 回のうちに 3 連続のない並びがほぼ必ず出る

### 4.4 問題生成（`generateQuestions`）

1. `count` が負・小数のとき `RangeError`
2. `kindSequence(count, random)` で種類の並びを決める
3. 合計の数 `t`・おつりの数 `c` だけ、値段を **重ならないように** 選ぶ
   - 合計：`sample(listTotalPairs(level), t, random)` → `decodePair`
   - おつり：`sample(listChangePrices(level), c, random)`
   - `t` や `c` が組の数をこえるときは `RangeError`（4.1 のとおり、出題数 15 までは起きない）
4. 並びの順に問題を作る
   - 合計：名前を `pickItemNames(2, random)`、値段の組 `[low, high]` を、`pickOne([false, true])` で入れかえるかどうか決めた順に付ける（安いほうがいつも左にならないように）。名前・値段が足りないときは、0 や空の名前で埋めずに `RangeError` にする（2026-12-22 レビューの指摘で変更）。`answer = low + high`
   - おつり：名前を `pickItemNames(1, random)`。`paid = rule.paid`、`answer = paid − price`

- 1 回のプレイの中で同じ値段の組（合計）・同じ値段（おつり）を 2 回出さない。同じ問題の中で同じ品物を 2 つ出さない（要件 4 章）
- 品物の名前は問題をまたいでくり返してよい
- `count` が 0 なら空の配列を返す

### 4.5 テンキーの入力（`src/utils/numberInput.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `appendDigit` | `value: string, digit: number, maxDigits: number` | `string` | `digit` が 0〜9 の整数でなければ `RangeError`。`value` が空で `digit` が 0 なら空のまま（先頭の 0 は入れない）。`value` のけた数が `maxDigits` 以上ならそのまま。それ以外は `value + digit` |
| `deleteLastDigit` | `value: string` | `string` | 最後の 1 けたを消す（空ならそのまま） |
| `parseDigits` | `value: string` | `number \| null` | 空なら null、数字だけでできていればその数。数字以外を含むときは null |

| 定数 | 値 | 意味 |
|---|---|---|
| `KEYPAD_DIGIT_ROWS` | `[[7, 8, 9], [4, 5, 6], [1, 2, 3]] as const` | 電卓と同じ並び（上 3 段）。0 は 4 段目 |

- 入力は文字列で持つ（電卓と同じく 1 けたずつ右に増やし、表示と同じ形で持つため）。判定のときに `parseDigits` で数にする

### 4.6 品物の名前（`data.ts`）

`problem-data` スキルに従い、高齢の方になじみのある食べ物・日用品から自作する。表記はひらがな、カタカナ語（パン・バナナなど）は使わない。

```ts
export const ITEM_NAMES = [
  'りんご', 'みかん', 'かき', 'なし', 'いちご', 'ぶどう', 'すいか',
  'だいこん', 'にんじん', 'たまご', 'とうふ', 'なっとう', 'ぎゅうにゅう',
  'おにぎり', 'おもち', 'おせんべい', 'おちゃ', 'のり',
  'せっけん', 'たわし', 'ふきん', 'はぶらし',
] as const satisfies readonly string[]
```

- 名前は **6 文字以下**（値札 2 枚を横に並べたとき、基準の端末で 1 行に入る長さ。6.5）
- 実装のあと、一覧をユーザー（セラピスト）に確認してもらう

## 5. 画面の進行と状態管理

### 5.1 `MoneyCalcPlay` の状態

| 状態 | 内容 |
|---|---|
| `level` | `toMoneyCalcLevel(props.level)` |
| `questions` | `generateQuestions(level, props.questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `attempt` | 回答の回数（1 から） |
| `phase` | `'answering'`／`'retry'`／`'correct'`／`'revealed'`（clock-reading と同じ） |
| `input` | こたえ欄の数字（文字列。`NumberKeypad` の `v-model`） |
| `finished` | 「結果を見る」を押した（2 回目の `finish` を出さない） |
| `isStacked` | `useMediaQuery(STACKED_LAYOUT_QUERY)`（こたえ欄の置き場所。6.2） |

### 5.2 状態の移り変わり

```
answering ──「こたえる」──▶ 正解 ─────────────────▶ correct ──次へ──▶ 次の問題の answering
    │                        （answer(true) を通知）
    └──「こたえる」──▶ 不正解（answer(false) を通知）──▶ retry（input を空に戻す）

retry ─────「こたえる」──▶ 正解 ──▶ correct（通知しない）
    └──「こたえる」──▶ 不正解 ─▶ revealed（通知しない）

correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- 「こたえる」を受け付けるのは `answering`・`retry` で、`parseDigits(input)` が null でないときだけ
- `answer` は 1 問につき 1 回だけ（1 回目の回答のとき）。正答数 ＝ 1 回目で正解した数（要件 5 章）
- 1 回目で不正解のときは `input` を空に戻す（要件 3.5・確認事項 #11）。正解・2 回目も不正解のときは、入れた数字をそのまま残す（赤くしたり「×」を付けたりしない）
- 次の問題に進むとき、`attempt = 1`・`phase = 'answering'`・`input = ''` に戻す
- 答えたあと `useRevealInView().reveal(() => [feedbackElement, answerRowElement], { prefer: retry なら 'top'、それ以外は 'bottom' })` で、正誤の表示と「次へ」を画面に入れる（clock-reading と同じ）
- 押下表示・連打防止は `BigButton`（`useTapGuard`）に任せる
- clock-reading とのちがい：(1) 選択肢ではなくテンキーで入れて「こたえる」で判定する、(2) レベルがある、(3) 指示文が問題の種類で変わる（`instructionOf`）、(4)「こたえる」と「次へ」が同じ場所で切りかわる

### 5.3 ボタンと表示

| 状態 | テンキー | 「1つ けす」「ぜんぶ けす」 | 下の段のボタン | 正誤の表示 |
|---|---|---|---|---|
| answering（空） | 押せる | 押せない（灰色） | 「こたえる」押せない（灰色） | なし |
| answering（入力あり） | 押せる | 押せる | 「こたえる」押せる（オレンジ `accent`） | なし |
| retry | 押せる（こたえ欄は空） | 空なので押せない | 空なので「こたえる」は押せない | 「△ おしい！ もう一度 計算してみましょう」 |
| correct | すべて押せない | 押せない | 「次へ」（青 `primary`。最後は「結果を見る」） | 「○ 正解です！」 |
| revealed | すべて押せない | 押せない | 「次へ」／「結果を見る」 | 「△ おしい！ 正解は「270円」です」と、その下に式「120円 ＋ 150円 ＝ 270円」 |

- 「こたえる」と「次へ」は同じ場所に出す（要件 3.2）。こたえるを 2 回続けて押しても、2 回目は `useTapGuard` のロック（押してから約 0.5 秒）で受け付けないので、そのまま「次へ」が押されることはない（8 章）
- 押せないボタンと押せるボタンは、色に加えて影と枠の色でも区別できる（`BigButton` の既存の見た目）

### 5.4 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

### 5.5 ゲームの定義（`index.ts`）

```ts
export const moneyCalcGame: GameDefinition = {
  id: 'money-calc',
  title: 'おかいもの けいさん',
  description: 'ねだんを たして ごうけいや おつりを こたえます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '10円たんい\n100円まで' },
    { id: 'normal', label: 'ふつう', description: '10円たんい\n1000円まで' },
    { id: 'hard', label: 'むずかしい', description: '1円たんい\n1000円まで' },
  ],
  component: () => import('./MoneyCalcPlay.vue'),
}
```

- 出題数は共通（`questionCounts` を指定しない → 5問／10問／15問）
- 指示文（`QuestionFrame` の `instruction`）は `instructionOf(current)`。分かち書きなので `spaced` を付ける
- レベルの補足文（`description`）は案。実装のあと、レベル選択画面で見て確かめる

## 6. 画面レイアウト

### 6.1 基準の端末（横向き 1024×768〜1280×800）

```
┌──────────────────────────────────────────────────────┐
│ [3問目／10問]  あわせて いくら ですか？         [やめる] │ ← QuestionFrame（既存）
├──────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐   │  [ 7 ]  [ 8 ]  [ 9 ]   │
│ │ りんご    │ │ だいこん  │   │                        │
│ │   120円  │ │   150円  │   │  [ 4 ]  [ 5 ]  [ 6 ]   │
│ └──────────┘ └──────────┘   │                        │
│                              │  [ 1 ]  [ 2 ]  [ 3 ]   │
│ ( △ おしい！             )    │                        │
│ (   正解は「270円」です   )    │  [ 0 ] [1つ  ] [ぜんぶ] │
│  120円 ＋ 150円 ＝ 270円       │        [けす ] [けす  ] │
├──────────────────────────────────────────────────────┤
│              こたえ ［   270 ］ 円 │ [   こたえる   ]   │ ← answer スロット
└──────────────────────────────────────────────────────┘
  （おつりの問題）
│ ┌──────────────┐   1000円 を                         │
│ │ ぎゅうにゅう  │   だしました                         │
│ │     230円    │                                      │
│ └──────────────┘                                      │
```

- **中央（`.stage`）**：格子 `grid-template-columns: minmax(0, 1fr) var(--keypad-width)`、`grid-template-areas: 'problem keypad' 'feedback keypad'`、`grid-template-rows: auto 1fr`、間隔 `--space-m`、上そろえ
  - **問題（左上）**：値札 2 枚（合計）か、値札と「1000円 を だしました」（おつり）を横に並べる（間隔 `--space-m`）
  - **正誤の表示（左下）**：`AnswerFeedback` と、その下に式（revealed のときだけ）。表示が出ても値札とテンキーは動かない（左の列の上に値札があり、正誤の表示はその下に足されるだけ。左の列の高さはテンキーより低い。6.5）
  - **テンキー（右）**：`NumberKeypad`。列の上下中央
- **下の段（answer スロットの `.answer-row`）**：中央と同じ 2 列（`minmax(0, 1fr) var(--keypad-width)`、間隔 `--space-m`）。左右の余白に問題の枠の余白と線の太さ（`calc(var(--question-padding) + var(--button-border-width))`）を足し、列を中央の枠の列にそろえる
  - 左の列：こたえ欄（右寄せ。テンキーと「こたえる」のすぐ左）
  - 右の列：「こたえる」／「次へ」（テンキーと同じ幅）
- こたえ欄を中央の枠ではなく下の段に置くのは、基準の端末の高さに収めるため（中央の左の列に値札・正誤の表示・こたえ欄を縦に並べると約 510px になり、中央の内側の約 466px をこえる。6.5）。プリントの「こたえ ＿＿ 円」の欄のように、問題の下に答えを書く形になる
- 「やめる」：`QuestionFrame` の右上（既存）。テンキー・「こたえる」から離れている

### 6.2 縦向き・幅 999px 以下（`STACKED_LAYOUT_QUERY`）

`(orientation: portrait), (max-width: 999px)`（`responsive-layout` 設計書 6.1 の、横幅で決まる並びの区分）。

```
┌──────────────────────────┐
│ [3問目／10問]      [やめる] │
│ あわせて いくら ですか？    │
├──────────────────────────┤
│ [りんご 120円][だいこん 150円]│ ← 問題
│   こたえ ［ 270 ］ 円       │ ← こたえ欄（ここに移す）
│     [7]  [8]  [9]          │
│     [4]  [5]  [6]          │ ← テンキー
│     [1]  [2]  [3]          │
│     [0] [1つけす][ぜんぶけす]│
│ ( ○ 正解です！ )            │ ← 正誤の表示（判定後）
├──────────────────────────┤
│        [ こたえる ]         │ ← answer スロット（ボタンだけ）
└──────────────────────────┘
```

- 中央を 1 列にし、上から「問題 → こたえ欄 → テンキー → 正誤の表示」の順に並べる（要件 3.2：指示文 → 問題 → こたえ欄 → テンキー）。`grid-template-areas: 'problem' 'answer-box' 'keypad' 'feedback'`
- こたえ欄は、`isStacked` が true のとき中央の枠（テンキーの上）に、false のとき下の段に出す（`v-if` でどちらか一方だけ）。CSS だけでは枠をまたいで動かせないため、`useMediaQuery` を使う
- 正誤の表示をテンキーの下に置くのは、判定のあとにテンキーが下にずれないようにするため（1 回目の不正解のあと、同じ場所で入れ直せる）。表示が出ると下の段のボタンが下にずれ、`reveal` で画面に入れる
- 下の段は「こたえる」／「次へ」だけを中央に置く（幅 `min(100%, var(--stacked-button-max-width))`）
- 値札が横に 2 枚入らないとき（せまい画面）は折り返して縦に並べる（`flex-wrap: wrap`）
- 縦向きのタブレット（800×1280）は、答える前は 1 画面に収まる（約 1,170px）。判定のあとは正誤の表示の分（約 230px）だけ伸びてスクロールになり、`reveal` で見せる
- スマホ（縦・横）は画面全体を縦にスクロールする。テンキーは小さくしない（要件 7 章・確認事項 #15）

### 6.3 テンキーの格子（`NumberKeypad`）

- 6 列の格子（`grid-template-columns: repeat(6, minmax(0, 1fr))`）。数字・けすボタンは 2 列ずつ使う。間隔は縦横とも `--keypad-gap`（24px）
- 全体の幅は `--keypad-width`（`--keypad-key-width × 3 ＋ --keypad-gap × 2`）
- ボタンは `BigButton` の最小の幅（200px）を `min-width: auto` で外し、格子のマスいっぱいに広げる。左右の余白は `--space-xs`
- 「1つ けす」「ぜんぶ けす」は `word-break: keep-all` で空白の所だけで折り返す（「1つ／けす」「ぜんぶ／けす」の 2 行）
- **せまい画面（`max-width: 599px`）**：幅 360px では、3 列のマス（約 89px）に「ぜんぶ」（28px × 3 文字 ＋ 線 ＝ 90px）が入らない。4 段目を「0」（6 列ぶん）、5 段目を「1つ けす」「ぜんぶ けす」（3 列ずつ）に分ける。全体の幅は `100%`
  ```
  [ 7 ] [ 8 ] [ 9 ]
  [ 4 ] [ 5 ] [ 6 ]
  [ 1 ] [ 2 ] [ 3 ]
  [       0       ]
  [1つ けす][ぜんぶ けす]
  ```

### 6.4 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--font-size-keypad` | `clamp(48px, 6.3vh, 56px)` | テンキーの数字（問題文の基準 48px 以上）。768 で 48.4px → ボタンの高さ 約 85px で、ボタンの最小の高さ（84.5px）とほぼ同じ。4 段が中央に収まる大きさ（6.5） |
| `--keypad-key-width` | `clamp(112px, 12vw, 140px)` | テンキーのマスの幅。「ぜんぶ」（28px で 84px）が左右の余白と線を足しても入る（112 − 16 − 6 ＝ 90px） |
| `--keypad-gap` | `var(--space-m)` | ボタン同士の間隔（24px。ルールの下限）。`--space-button-gap`（768 で 30.7px）より狭くして 4 段を収める |
| `--keypad-width` | `calc(var(--keypad-key-width) * 3 + var(--keypad-gap) * 2)` | テンキー全体の幅。下の段の「こたえる」の幅にも使う |
| `--font-size-money` | `clamp(48px, 7vh, 64px)` | 値札の値段・出したお金・こたえ欄の数字（問題文の基準 48px 以上） |
| `--money-answer-box-width` | `4.6ch` | こたえ欄の枠の内側の幅（4 けた分。`ch` はこたえ欄の文字の大きさで決まる） |
| `--color-price-tag-bg` | `var(--color-surface)` | 値札の地 |
| `--color-price-tag-border` | `var(--color-border)` | 値札の枠（白地とのコントラスト 5.3:1）。押せるものと区別するため、影（`--shadow-card`）は付けない |
| `--color-answer-box-bg` | `var(--color-slot-bg)` | こたえ欄の地（プリントの解答欄のように、白地と区別する。黒い数字とのコントラスト 15:1 以上） |

- 値札の名前は `--font-size-body`、「を だしました」も `--font-size-body`
- 値段・こたえ欄・式の数字は `font-variant-numeric: tabular-nums`（けたの幅をそろえ、数字が変わっても幅が動かないように）

### 6.5 収まることの根拠

**高さ（中央の内側）**

| 画面 | ページの上下 | 上の段 | 枠の間隔 | 下の段（最小） | 中央の線と余白 | **中央の内側** |
|---|---|---|---|---|---|---|
| 1024×768 | 30.7px | 84.5px | 32px | 100.5px | 54px | **約 466px** |
| 1280×800 | 32px | 88px | 32px | 104px | 54px | **約 490px** |

- 下の段の高さ：こたえ欄（文字 53.8px × 1.2 ＋ 余白 16px ＋ 線 6px ＝ 約 87px）と「こたえる」（84.5px）は、下の段の最小の高さ（100.5px）に収まる

**高さ（テンキー 4 段）**

| 画面 | 1〜3 段目（数字） | 4 段目（けすボタン 2 行：28 × 1.3 × 2 ＋ 16 ＋ 6） | 間隔 3 つ | 合計 | 余裕 |
|---|---|---|---|---|---|
| 1024×768 | 約 85px × 3 | 約 95px | 72px | **約 422px** | 約 44px |
| 1280×800 | 88px × 3 | 約 95px | 72px | **約 431px** | 約 59px |

**高さ（左の列）**：値札（余白 16 ＋ 線 6 ＋ 名前 約 40 ＋ 値段 約 65 ＝ 約 127px）＋ 間隔 24px ＋ 正誤の表示（いちばん高い「正解は「1000円」です」が 2 行に折り返したとき 約 152px）＋ 間隔 16px ＋ 式（1 行 約 43px）＝ **約 362px**（1024×768）。テンキーより低いので、中央の高さは増えない

**横幅（中央）**

| 画面 | 中央の内側の幅 | テンキー | 間隔 | 左の列 | 値札 1 枚 |
|---|---|---|---|---|---|
| 1024×768 | 約 898px | 122.9 × 3 ＋ 48 ＝ 約 417px | 24px | **約 457px** | 約 216px（内側 約 194px） |
| 1280×800 | 約 1,136px | 140 × 3 ＋ 48 ＝ 468px | 24px | **約 644px** | 約 310px |

- 値札の内側 194px に、名前（28.7px × 6 文字 ＝ 172px）と値段（「999円」53.8px で約 143px）が入る
- 「1つ けす」「ぜんぶ けす」を 4 列目に置く案では、テンキーが 4 × 122.9 ＋ 72 ＝ 約 564px になり、左の列が約 310px（値札 1 枚 約 143px）で名前が入らない。このため 0 の段の右に置く（2.2）

**横幅（下の段）**：こたえ欄（「こたえ」57px ＋ 間 16px ＋ 枠 4.6ch × 53.8px × 0.55 ＋ 余白 32px ＋ 線 6px ≒ 175px ＋ 間 16px ＋「円」54px ＝ 約 320px）は左の列（457px）に入る

- 実装後、ほかのゲームと同じくヘッドレス Chrome で 1024×768・1280×800 × 4 状態（回答前・1 回目のあと・正解・2 回目も不正解）を、いちばん長いもの（6 文字の名前・4 けたの答え・いちばん長い式）が出る問題で実測し、はみ出し・スクロールがないことを確かめる。縦向き（800×1280）・スマホ（360×740・412×915・740×360）・960×600 で、横にはみ出さないことと並び順を確かめる

## 7. テスト方針

### 7.1 `logic.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `toMoneyCalcLevel` | `'easy'`・`'normal'`・`'hard'` はそのまま／null・知らない ID は `'easy'` |
| `LEVEL_RULES` | 3 レベルとも：おつりの値段の上限 ＜ `paid`／合計の 1 個の値段の下限 × 2 ≦ `totalMax` |
| `listPrices` | easy の合計：10〜90 の 9 個／hard：10 の倍数を含まない・すべて 100〜899 |
| `listTotalPairs`・`decodePair` | easy 25 通り・normal 1,681 通り／どの組も `low ≦ high`・`low + high ≦ totalMax`・値段の範囲と単位どおり（hard は 1円の位が 0 でない）／重複なし／同じレベルで 2 回呼んでも同じ結果 |
| `listChangePrices` | easy 9・normal 90・hard 810 個／どれも `paid` 未満 |
| `kindSequence` | 0・1・2・5・10・15 × 100 個のシードで：数が指定どおり／合計とおつりの数の差が 1 以下／**3 連続がない**／`() => 0`・`() => 0.9999999` でも条件を満たす |
| `generateQuestions` | 3 レベル × 出題数（0・1・5・10・15）× 100 個のシードで：指定数／合計は品物 2 個・おつりは 1 個／`answer` が合計・おつりの計算と一致／**答えが 1〜1000**／おつりが 0 にならない／値段がレベルの範囲・単位どおり（hard は 1円の位が 0 でない）／合計がレベルの上限以下／同じ問題の中で品物の名前が重ならない／**同じ値段の組・同じ値段のおつりが 2 回出ない**／種類の並びが 3 連続しない／負・小数で `RangeError`／同じシードで同じ結果／乱数の端の値（`() => 0`・`() => 0.9999999`）でも条件を満たす |
| `formatYen`・`formatFormula` | 「270円」「1000円」（カンマなし）／「120円 ＋ 150円 ＝ 270円」／「1000円 − 230円 ＝ 770円」 |
| `instructionOf` | 合計・おつりの指示文 |
| `isCorrect`・`evaluateAttempt` | 正解・不正解／1 回目正解（`firstTry: true`）・1 回目不正解（`retry`）・2 回目正解（`firstTry: false`）・2 回目不正解（`reveal`） |
| `ITEM_NAMES` | すべてひらがな／6 文字以下／重複なし／2 個以上ある |
| ゲームの定義 | `index.ts` のレベル ID がすべて `toMoneyCalcLevel` でそのまま通る／選べる出題数の最大で 3 レベルとも問題が作れる |

### 7.2 `numberInput.test.ts`・`random.test.ts`

| 対象 | 確かめること |
|---|---|
| `appendDigit` | 空 ＋ 2 → 「2」／「27」＋ 0 → 「270」／空 ＋ 0 → 空（先頭の 0 なし）／4 けたのとき → 変わらない／`maxDigits` 1 の境界／`digit` が −1・10・1.5 で `RangeError` |
| `deleteLastDigit` | 「270」→「27」／「2」→ 空／空 → 空 |
| `parseDigits` | 空 → null／「270」→ 270／「1000」→ 1000／数字以外 → null |
| `sample` | 指定数／重ならない／元の配列を書き換えない／0 個・全部／個数が多すぎると `RangeError`／`() => 0` でも重ならない／同じシードで同じ結果 |

### 7.3 `NumberKeypad.test.ts`

| 確かめること |
|---|
| ボタンの並び：7 8 9／4 5 6／1 2 3／0・1つ けす・ぜんぶ けす の順 |
| 数字を押すと `update:modelValue` に `appendDigit` の結果が出る（「27」で 0 → 「270」） |
| 「1つ けす」で最後の 1 けたを消す／「ぜんぶ けす」で空になる |
| `modelValue` が空のとき「1つ けす」「ぜんぶ けす」が押せない |
| `disabled` のとき、すべてのボタンが押せず、何も出さない |
| `role="group"` と `aria-label` がある |

### 7.4 `MoneyCalcPlay.test.ts`

`ClockReadingPlay.test.ts` と同じ方法（`mount` ＋ 偽のタイマーで `BigButton` の押下表示・ロックの時間を進める。問題は値札の文字から読み取る）で確かめる。

| 確かめること |
|---|
| 合計の問題は値札 2 枚と「あわせて いくら ですか？」、おつりの問題は値札 1 枚と「1000円 を だしました」（easy は「100円」）と「おつりは いくら ですか？」 |
| こたえ欄が空のとき「こたえる」は押せない。数字を入れると押せる |
| 1 回目で正解：`answer(true)` が 1 回／「○ 正解です！」／テンキーが押せない／「次へ」が出る |
| 1 回目で不正解：`answer(false)` が 1 回／「もう一度 計算してみましょう」／こたえ欄が空に戻る／テンキーは押せる／「次へ」は出ない |
| 1 回目不正解 → 2 回目正解：`answer` は 1 回だけ（false のまま） |
| 2 回とも不正解：`answer` は 1 回だけ／「正解は「（答え）円」です」と式が出る |
| 最後の問題は「結果を見る」になり、押すと `finish` が 1 回。もう一度押しても 1 回のまま |
| 次の問題に進むと、こたえ欄・正誤の表示・回数がリセットされる |
| `level` が null でも動く（やさしいになる） |
| こたえ欄の置き場所：`matchMedia` の結果が「縦」なら中央の枠の中、「横」なら下の段に 1 つだけ出る |

### 7.5 画面の確認

- `elderly-ui-check` スキルのチェックリストで確認する
- ヘッドレス Chrome での実測（6.5）
- 実機（Android の Chrome）で、テンキーを続けて押したときの入りやすさ（8 章のロックの時間）、「1つ けす」「ぜんぶ けす」と数字の押しまちがえがないかを確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| **要件書の図とテンキーの並びがちがう**（要件書 3.2 の図は「1つ けす」「ぜんぶ けす」を 4 列目に置いている） | 要件の確認でユーザーが選んだテンキーの見本（0 の段の右に置く）に合わせた。4 列目に置くと基準の端末で値札が入らない（6.5）。**ユーザーの確認を受けて要件書 3.2 の図を直す** |
| `BigButton` の連打防止で、同じ数字を速く続けて押すと 2 回目が入らない（押してから約 0.5 秒は次を受け付けない。「770」の 7 を 2 回など） | 手の震えで 2 回入るのを防ぐため（要件 7 章）、まずは共通の時間のままにする。押した数字はすぐこたえ欄に出るので、入らなかったことは見てわかる。試用で入れにくければ、`BigButton` にロックの短い使い方（例：`quick` で 押下表示 120ms・ロック 150ms）を足す（共通部品の変更なので、そのときに確認する） |
| 「こたえる」と「次へ」が同じ場所なので、2 回押すと次の問題に進んでしまう | 2 回目は `useTapGuard` のロック中なので受け付けない。さらに、正誤の表示が出てから「次へ」に変わるので、押したあとの見た目で気づける。試用で問題が出れば、「次へ」を正誤の表示の下（左の列）に移す |
| 縦向き・スマホで、テンキーを押している間にこたえ欄が画面の外に出る（スマホの横向きなど、テンキーだけで画面より高い場合） | テンキーは小さくしない（確認事項 #15）。こたえ欄をテンキーのすぐ上に置き、テンキーの上の段を押すときは見えるようにする。試用で見づらければ、低い画面だけこたえ欄をテンキーの横に置く案を検討する |
| hard の値段の組（約 13 万通り）を作るのに時間とメモリがかかる | 数 1 つに詰めて持ち（4.2）、レベルごとに 1 回だけ作る。13 万回の計算は数ミリ秒。重い場合は、`randomInt` で選んで重なったら選び直す方法に変える（その場合、乱数の端の値のテストの扱いを決め直す） |
| 品物の名前と値段が実際の値段と合わず、ふしぎに感じる（「すいか 10円」など） | 要件（確認事項 #8）で実際の値段に合わせないと決めた。試用で気になれば、品物ごとに値段の範囲を持たせる |
| 1024×768 で、こたえ欄と「こたえる」の下の段が少しでも高くなると、テンキーが入らない（余裕 約 44px） | こたえ欄の高さを下の段の最小の高さ（100.5px）以下に保つ（約 87px）。実測ではみ出す場合は (1) `--font-size-keypad` を 48px 固定、(2) けすボタンの文字を 1 行にする（`--keypad-key-width` を広げる）の順で調整する（48px・ボタンの高さ 80px・間隔 24px は下げない） |
| 縦向きのとき、こたえ欄が `useMediaQuery` で置き場所を変えるため、向きを変えた瞬間に入れていた数字がどうなるか | 入力は `MoneyCalcPlay` の `input` で持ち、こたえ欄は表示だけなので、向きを変えても数字は消えない（テストで確かめる） |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 記号はテンキーにかからないよう、中央の枠全体ではなく左の列（問題と計算の式）の真ん中に重ねる。縦向きなど 1 列のときは中央の枠全体の真ん中
- 1 回目の不正解：△ を少しだけ出して消す。2 回とも不正解：△ の下に正解の金額を出し、計算の式は左の列の下に出す
- テンキーは中央の枠の中にあるので消さない（押せなくするだけ）。下の段の「こたえる」と「次へ」はこれまでどおり入れかえる

## 変更（2026-12-22・ユーザーの指示）：お札・硬貨の絵

テンキーの左の問題の場所を広くわかりやすく使うため、値段を硬貨・お札の絵でも見せる（要件書の確認事項 #16・#17）。

### ファイル

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/money-calc/components/MoneyPieceIcon.vue` | 新規 | お札・硬貨 1 枚の絵（自作の SVG。`aria-hidden`） |
| `src/games/money-calc/components/MoneyBreakdown.vue` | 新規 | 金額ぶんのお札・硬貨の絵と「×3」の枚数。まとめて読み上げる（`role="img"`・`aria-label`） |
| `src/games/money-calc/components/PriceTag.vue` | 変更 | 値段の下に `MoneyBreakdown` を出す（props `coinColumns` を追加） |
| `src/games/money-calc/MoneyCalcPlay.vue` | 変更 | 出したお金の上に `MoneyBreakdown` を出す。値札と出したお金で左の列を半分ずつ使う |
| `src/games/money-calc/types.ts`・`logic.ts`・`logic.test.ts` | 変更 | 額面の型と、金額を分ける関数（下の表） |
| `src/assets/styles/tokens.css` | 変更 | 硬貨の大きさの範囲・硬貨とお札の色 |
| `docs/licenses.md` | 変更 | お札・硬貨の絵（自作）を記録 |

### 型と関数

- `YenDenomination = 1000 | 500 | 100 | 50 | 10 | 5 | 1`、`MoneyPieceCount { value; count }`（`types.ts`）

| 関数 | 内容 |
|---|---|
| `breakDownYen(amount)` | いちばん少ない枚数に分ける（大きい順・0 枚の額面は含めない）。マイナス・小数は `RangeError` |
| `pieceName(value)`・`formatPieces(pieces)` | 読み上げの文字（「100円玉 1まい、10円玉 2まい」「1000円札 1まい」） |
| `pieceKindsOf(question)` | 問題に出る金額（値段・出したお金）のうち、額面の種類がいちばん多いものの種類の数（最大 6） |
| `coinColumnsOf(question)` | 横向きで横に並べる枚数。種類が 4 つまでなら 2、5 つ以上なら 3（どちらも 2 段まで） |

### 見せ方

- 同じ額面は 1 枚だけ描き、下に「×3」（28px）と枚数を書く。額面は大きい順（500 → 100 → 50 → 10 → 5 → 1）
- 絵は本物の図柄をまねず、色（金・銀・銅・黄・白）・穴の有無（5円・50円）・中の数字で見分ける。1000円札は薄い青の長方形に「1000円」と書く（肖像などは描かない）。数字を大きく書けるよう、穴は真ん中より少し下に開ける
- 値段・出したお金は、これまでどおり文字でも書く（絵だけで金額を伝えない）
- 1 問の中では硬貨の大きさをそろえる（並べる枚数を問題ごとに 1 つに決めて、値札と出したお金に渡す）
- 硬貨の大きさは置き場所の幅で決める（`MoneyBreakdown` を `container-type: inline-size` にし、`100cqi` を並べる枚数で割る）。範囲は `--money-coin-min-size`（40px）〜`--money-coin-max-size`
- 値札・出したお金は `flex: 1 1 0` で左の列を半分ずつ使う。名前・値段が入らないほどせまいとき（スマホ）は折り返して 1 枚ずつ並べる

| 画面 | 横に並べる枚数 | 硬貨の最大の大きさ |
|---|---|---|
| 基準の端末（横向き） | `coinColumnsOf`（2 または 3。2 段まで） | `min(96px, 12vh)`（768 で 92px） |
| 縦向き・幅 999px 以下 | `pieceKindsOf`（1 段に並べ、値札の高さを抑える） | `min(64px, 12vh)` |

### 実測（ヘッドレス Chrome）

- 1024×768・1280×800：答える前・1 回目の不正解のあと・2 回目も不正解のあとの、どれもスクロールなし。値札の高さは最大 394px（1024×768。左の列 466px のうち、計算の式の場所 69px を残して収まる）
- 800×1280（縦向き）：答える前に 11〜19px、答えたあとに 53〜61px スクロールする（変更の前は答える前は収まっていた）
- スマホ（360×740・740×360）：横へのはみ出し・文字の切れなし。縦にスクロールする（変更の前と同じ）

### リスク

| リスク | 対策・代替案 |
|---|---|
| 硬貨の中の数字が小さい（硬貨 60px で約 20px。本文の 28px より小さい） | 絵の一部として扱い、金額は値札の文字（48px 以上）で必ず書く。読みにくければ、硬貨の下に「100円」と書く案に変える |
| 2 回とも不正解のとき、正解の金額の表示が硬貨の絵に重なる | 正誤の記号は問題の真ん中に重ねる決まり（全体のルール）。計算の式は左の列の下に出るので、値段はそちらでも読める |
| 硬貨を数えれば答えに近づける（ヒントになる） | ユーザーの依頼で、お金の絵で考えられるようにした（確認事項 #16） |
