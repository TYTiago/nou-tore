# 設計書：なかまはずれ（`odd-one-out`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/odd-one-out.md`
- 状態：確認中（要件書の確認事項 #6〜#8 は未回答のため、案のとおりとして設計する。どれもことばのデータと文言だけの変更で済み、構成には影響しない）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/odd-one-out/types.ts` | 新規 | レベル・ことば・グループ・問題の型 |
| `src/games/odd-one-out/data.ts` | 新規 | ことばのグループと、レベルごとの組み合わせ（要件書 5 章） |
| `src/games/odd-one-out/data.test.ts` | 新規 | データの条件のテスト |
| `src/games/odd-one-out/logic.ts` | 新規 | 問題生成・正誤判定 |
| `src/games/odd-one-out/logic.test.ts` | 新規 | 上のテスト（先に書く） |
| `src/games/odd-one-out/OddOneOutPlay.vue` | 新規 | 問題画面 |
| `src/games/odd-one-out/OddOneOutPlay.test.ts` | 新規 | 画面の流れのテスト |
| `src/games/odd-one-out/OddOneOutPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/odd-one-out/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | `GAMES` の最後に `oddOneOutGame` を追加 |
| `src/assets/styles/tokens.css` | 変更 | なかまはずれのトークンを追加（6.2） |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵の行を追加（実装のとき） |

- `docs/licenses.md` は変更しない（トップ画面の絵は「トップ画面のゲームの絵」の行に含まれる。ほかの素材は使わない）
- 共通部品・composable・共通画面は変更しない

## 2. コンポーネント構成

```
OddOneOutPlay.vue
└── QuestionFrame（共通。spaced）
    ├── default スロット
    │   └── div.board（幅を測るコンテナ）
    │       ├── p.group-name（仲間の名前。場所は最初から取る）
    │       └── div.words
    │           └── BigButton（共通。secondary）× 4
    ├── feedback スロット
    │   └── AnswerFeedback（共通）
    └── answer スロット
        └── BigButton（共通）「次へ」／「結果を見る」
```

- 新しい共通部品は作らない。ゲーム専用の部品も作らない（ボタン 4 つを並べるだけのため）
- 使う composable：`useAutoNext`・`useRevealInView`（連打防止は `BigButton` の中の `useTapGuard`）
- 正解の印は `BigButton` の `marked`（太い枠と輪）を使う

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `OddOneOutPlay` | `GamePlayProps`（共通） | `GamePlayEmits`（共通） |
| `OddOneOutPicture` | なし | なし |

### 2.1 画面の状態

`Phase` はほかの選択式のゲームと同じ 4 つ。

| Phase | ことばのボタン | 仲間の名前 | 正誤の記号 | 次へ |
|---|---|---|---|---|
| `answering` | 4 つとも押せる | なし（場所だけ） | なし | なし（場所だけ） |
| `retry` | 選んだ 1 つは灰色。残り 3 つは押せる | なし（場所だけ） | △（`auto-hide`） | なし（場所だけ） |
| `correct` | すべて押せない。正解は `marked` | 出す | ○ | 出す |
| `revealed` | すべて押せない。正解は `marked` | 出す | △（`auto-hide`） | 出す |

- **`revealed` の △ も `auto-hide` にする**：ほかのゲームでは △ を出したままにするが、このゲームでは △ の線がことばに重なり続け、正解と仲間を見くらべにくい（要件書 8 章）。約 1.5 秒で消し、正解の輪と仲間の名前は残す
- `correct` でも正解に `marked` を付ける：ボタンがすべて灰色になると、どれを選んだかわからなくなるため
- 「次へ」は `visibility: hidden` で場所だけ取り、出たときに画面が動かないようにする
- 記号は `retry` → `revealed` で部品を分け（`v-if`／`v-else-if`）、2 回目の △ も新しく出るようにする（`auto-hide` のタイマーも新しくなる）

### 2.2 読み上げ

- `AnswerFeedback` の読み上げは共通のまま（「正解です」「おしい！」）。`answer` は渡さない（正解は盤に出るため）
- `p.group-name` に `role="status"` を付け、正誤が決まったら読み上げる
  - 正解：「のこりは くだもの」
  - 2 回とも不正解：見えない文字（`sr-only`）で「正解は「えんぴつ」です。」を前に足す
- 要件書 7 章の「もう一度やってみましょう」は、共通部品に合わせて「おしい！」だけにする

## 3. 型定義

```ts
// src/games/odd-one-out/types.ts

export type OddOneOutLevelId = 'easy' | 'normal' | 'hard'

/** 季節のことばの分類。別の見方で答えが 2 通りになる問題を除くために使う（画面には出さない） */
export type WordKind = 'plant' | 'creature' | 'event' | 'thing'

export interface WordEntry {
  /** ひらがな */
  readonly text: string
  /** 季節のグループだけに付ける */
  readonly kind?: WordKind
}

export type WordGroupId =
  | 'fruit' | 'vegetable' | 'animal' | 'bird' | 'fish' | 'insect' | 'flower'
  | 'kitchen' | 'stationery' | 'clothes' | 'vehicle'
  | 'spring' | 'summer' | 'autumn' | 'winter'
  | 'sea-animal' | 'mountain-animal'
  | 'root-vegetable' | 'above-ground-vegetable'
  | 'cleaning' | 'sewing'

export interface WordGroup {
  /** 画面に出す仲間の名前（例：「くだもの」「はるの もの」） */
  readonly label: string
  readonly words: readonly WordEntry[]
}

/** 組み合わせてよい 2 つのグループ（向きなし） */
export type GroupPair = readonly [WordGroupId, WordGroupId]

/** 出題の型（仲間の側と、正解の側） */
export interface QuestionPattern {
  readonly memberGroup: WordGroupId
  readonly oddGroup: WordGroupId
}

/** 1 問分のデータ */
export interface OddOneOutQuestion extends QuestionPattern {
  /** ボタンに出す 4 つのことば（表示順） */
  readonly choices: readonly string[]
  /** 正解（仲間ではないことば） */
  readonly answer: string
}
```

### データ（`data.ts`）

```ts
export const WORD_GROUPS: Readonly<Record<WordGroupId, WordGroup>> = {
  fruit: { label: 'くだもの', words: [{ text: 'りんご' } /* … */] },
  spring: { label: 'はるの もの', words: [{ text: 'さくら', kind: 'plant' } /* … */] },
  // …
}

/** レベルごとの組み合わせ。どちらを仲間の側にしてもよい */
export const LEVEL_PAIRS: Readonly<Record<OddOneOutLevelId, readonly GroupPair[]>> = { /* … */ }
```

- 中身は要件書 5.1・5.2 の表のとおり。組の数は、やさしい 14・ふつう 9・むずかしい 9（向きを入れると 28・18・18）

## 4. ゲームロジック（純粋関数）の仕様

### 定数（`logic.ts`）

| 定数 | 値 | 内容 |
|---|---|---|
| `MEMBER_COUNT` | 3 | 仲間のことばの数 |
| `MAX_ATTEMPTS` | 2 | 1 問あたりの回答の回数 |
| `MAX_SAME_POSITION_IN_A_ROW` | 2 | 正解が同じ位置に続いてよい数 |
| `MAX_WORD_LENGTH` | 7 | いちばん長いことばの文字数。文字の大きさの計算に使う（6.2） |

### 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toOddOneOutLevel` | `level: string \| null` | `OddOneOutLevelId` | 不正な値・null は `easy` |
| `listPatterns` | `level` | `QuestionPattern[]` | `LEVEL_PAIRS` の各組を、向きを変えた 2 通りにする |
| `hasAnotherAnswer` | `members: readonly WordEntry[], odd: WordEntry` | `boolean` | 分類で見ると別の答えがあるか。`odd` に `kind` があり、仲間のうちちょうど 2 つが `odd` と同じ `kind`、残り 1 つがちがう `kind` なら true。`kind` のないことばは false |
| `listMemberSets` | `group: WordGroup, odd: WordEntry` | `WordEntry[][]` | グループから 3 つを選ぶ組をすべて挙げ、`hasAnotherAnswer` が true のものを除く（6〜7 語なので最大 35 組） |
| `generateQuestions` | `level, count, random: RandomFn = Math.random` | `OddOneOutQuestion[]` | 下の手順。`count` が 0 以上の整数でない・型の数より多いときは `RangeError` |
| `isCorrect` | `question, choice: string` | `boolean` | `choice === question.answer` |
| `evaluateAttempt` | `question, choice, attempt: number` | `AttemptOutcome` | 正解 → `correct`（`firstTry` は 1 回目か）。不正解 → 1 回目は `retry`、2 回目は `reveal` |

### `generateQuestions` の手順

1. `sample(listPatterns(level), count, random)` で、重ならない型を `count` 個選ぶ
2. 型ごとに、正解のグループから、まだ正解に使っていないことばを `pickOne` で 1 つ選ぶ
3. `listMemberSets` から `pickOne` で仲間の 3 つを選ぶ
4. 正解の位置（0〜3）を `pickOne` で選ぶ。直前の 2 問が同じ位置なら、その位置を候補から外す
5. 仲間を `shuffle` して、4 の位置に正解を入れる

**必ず作れること**（やり直しのくり返しは使わない。乱数が固定値でも止まらない）：

- 1 つのグループが正解の側になる回数は、最大でやさしい 4・ふつう 3・むずかしい 3。どれもグループの語数（6〜7）より少ないので、手順 2 で足りなくならない
- 1 つのレベルの中では、グループどうしでことばが重ならない（`data.test.ts` で確かめる）
- 季節は、どの正解を選んでも仲間の組が 1 つ以上残る（`logic.test.ts` ですべての組を調べる）

## 5. 状態管理（Pinia）との関わり

- ゲームからストア・`sessionStorage`・ルーターは触らない
- 1 回目の回答で `answer` を 1 回だけ出す（正解なら true）。2 回目の結果は通知しない
- 最後の問題で「結果を見る」を押したとき、または正解して自動で進むときに `finish` を 1 回だけ出す（`finished` で二重を防ぐ）
- 記録・結果画面への移動・「やめる」は共通基盤が行う
- `useAutoNext(() => phase.value === 'correct', next)`。`revealed` では自動で進まない

## 6. 画面レイアウト（上から下への配置）

### 6.1 配置

```
┌───────────────────────────────────────────────┐
│ 3問目／10問   なかまでは ない ものを              │ 上
│               1つ えらんでください       [やめる] │
├───────────────────────────────────────────────┤
│              のこりは くだもの                   │ 中央
│      [  りんご  ]        [  みかん  ]            │
│      [ ◯えんぴつ ]        [  ぶどう  ]            │
├───────────────────────────────────────────────┤
│                  [ 次へ ]                       │ 下
└───────────────────────────────────────────────┘
```

| 画面の区分 | ことばの並び |
|---|---|
| 基準（横向き） | 2 列 × 2 段 |
| 縦向き `(orientation: portrait)`・せまい画面 `(max-width: 599px)` | 1 列 × 4 段（2 列だと文字が 48px を大きく下回るため） |
| 低い画面 `(max-height: 559px)` | 2 列 × 2 段。間隔を詰める |

- 書く順番は、縦向き・せまい画面 → 低い画面（重なるときは後が優先）
- 読む順番は、2 列のとき左上 → 右上 → 左下 → 右下。DOM の順番と同じ

### 6.2 大きさ

`tokens.css` に追加するもの：

```css
/* ---- なかまはずれ ---- */
/* ことばの文字（問題文の基準 48px 以上）。幅が足りないときは盤の中の下限まで縮む（OddOneOutPlay） */
--font-size-odd-word: clamp(48px, 5.4vw, 64px);
/* ことばのボタンの高さ。仲間の名前と 2 段が 1 画面に収まる高さ */
--odd-word-height: clamp(80px, 16vh, 160px);
/* 1 列に並べるときのボタンの最大の幅 */
--odd-word-stacked-max-width: 640px;

/* 縦向き・せまい画面（1 列 × 4 段）：4 段が 1 画面に収まる高さにする */
@media (orientation: portrait), (max-width: 599px) {
  :root {
    --odd-word-height: clamp(80px, 9vh, 120px);
  }
}
```

文字の大きさは、いちばん長い 7 文字が 1 行に入るように決める。`.board` を `container-type: inline-size` にし、中の `.words` で計算する。

```
列の幅   = (100cqw − 列の間隔 ×（列の数 − 1）) ÷ 列の数
文字     = max(--board-font-min, min(--font-size-odd-word, (列の幅 − 左右の余白 − 枠線) ÷ MAX_WORD_LENGTH))
```

- 4 つとも同じ大きさにする（ことばごとに変えない）。`MAX_WORD_LENGTH` は CSS 変数で渡す
- ボタンの左右の余白は `--space-s`。`white-space: nowrap`
- 縦向きは列の幅を `--odd-word-stacked-max-width` までにする

| 画面 | 列 | 文字の大きさ（計算） |
|---|---|---|
| 1024×768 | 2 | 約 55px |
| 1280×800 | 2 | 64px |
| 768×1024（縦） | 1 | 48px |
| 360×640（スマホ縦） | 1 | 約 39px（幅が足りないときの例外） |
| 640×360（スマホ横） | 2 | 約 33px（同上） |

### 6.3 1 画面に収まる根拠（基準の端末）

1024 では指示文が 2 行になる前提で計算する（単位 px、およその値）。

| 領域 | 1024×768 | ブラウザのバーで高さ 670 のとき |
|---|---|---|
| 上下の余白 | 31 | 27 |
| 上の段 | 96 | 96 |
| 段の間（2 つ） | 32 | 32 |
| 下の段（次へ） | 100 | 96 |
| 問題の枠の余白と線 | 54 | 54 |
| **中央に使える高さ** | **455** | **365** |
| 仲間の名前＋間隔 | 79 | 79 |
| ボタン 2 段＋間隔 | 123×2＋31＝277 | 107×2＋31＝245 |
| **中央に必要な高さ** | **356** | **324** |

- 1280×800 は横幅に余裕があり、高さも 768 より広いので収まる
- 縦向きは 1 列 4 段になるため、ボタンの高さを 9vh（80〜120px）に下げて収める（実装時に変更。16vh のままでは 768×1024 で約 210px スクロールになった）
- スマートフォンでは画面全体を縦にスクロールすることがある（要件どおり。横スクロールはしない）。`.board` の高さは固定せず、内容に合わせて伸ばす

### 6.4 答えたあとの表示

- 仲間の名前の行は、1 行分の高さ（せまい画面は「のこりは つちの うえの やさい」が折り返すため 2 行分）を最初から取る
- 文字は `--font-size-heading`（縦向き・せまい画面は `--font-size-body`。幅 600px の縦向きで折り返さないように、実装時に変更）、太字。分かち書きの空白だけで改行する（`word-break: keep-all`）
- 答えたら `useRevealInView` で見える所まで動かす
  - `retry`：盤（`prefer: 'top'`）
  - `correct`・`revealed`：盤と「次へ」（`prefer: 'bottom'`）
- `BigButton` の大きさ・文字は、ほかのゲームと同じく詳細度を上げて上書きする（`.words > .word`）

### 6.5 トップ画面の絵

- 2 × 2 のカードに「もも」「みかん」「ふで」「ぶどう」を書いた SVG（`viewBox="0 0 320 180"`、角の丸い四角、文字は太字）
- 正解の印は付けない。色は `WordSortPicture` と同じトークンを使う

### 6.6 ゲームの定義（`index.ts`）

| 項目 | 値 |
|---|---|
| `id`／`title` | `odd-one-out`／なかまはずれ |
| `description` | ちがう なかまを 1つ えらびます |
| レベル | やさしい「ぜんぜん ちがう なかま」／ふつう「すこし にている なかま」／むずかしい「きせつや ばしょで わける」 |
| `questionCounts`・`scoreLabel` | 省略（共通の 5・10・15 問、「正解」） |

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | すべてひらがな／7 文字以内／グループの中で重複なし／同じレベルで使うグループどうしでことばが重ならない／季節のことばすべてに `kind` がある／同じ組が 2 回ない（向きちがいも含む）／どのレベルも型が 15 以上 |
| `listPatterns` | 28・18・18 通り。両方の向きがある |
| `hasAnotherAnswer` | さくら・たんぽぽ・ひなまつり＋ひまわり → true／さくら・たんぽぽ・つくし＋もみじ → false／`kind` なし → false |
| `listMemberSets` | むずかしいのすべての型・すべての正解のことばで、1 組以上ある |
| `generateQuestions` | レベル 3 つ × 出題数 5・10・15 × シード 100 個で：問題数／ことばが 4 つで重複なし／3 つが仲間・1 つが正解のグループ／型が重ならない／正解のことばが重ならない／同じ位置が 3 問続かない／別の答えがない。同じシードなら同じ結果。0 問は空。型の数をこえる・負・小数は `RangeError`。乱数が 0 固定・0.999 固定でも作れる |
| `evaluateAttempt` | 1 回目正解・1 回目不正解・2 回目正解・2 回目不正解 |
| `OddOneOutPlay.test.ts` | 1 回目で正解 → `answer(true)` が 1 回・仲間の名前と「次へ」が出る・約 2 秒で次へ進む |
| 〃 | 1 回目で不正解 → `answer(false)`・そのボタンだけ押せない・仲間の名前は出ない。2 回目で正解しても `answer` は増えない |
| 〃 | 2 回とも不正解 → 正解に印・ことばが 4 つ残る・△ が消える・時間がたっても自動で進まない |
| 〃 | 最後の問題で `finish` が 1 回だけ出る（ボタンを押したとき・自動で進んだとき） |
| 画面の確認 | `responsive-layout.md` の大きさで、横にはみ出さない・7 文字が 1 行に入る。基準の端末と高さ 670px でスクロールしない |

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 分類（`kind`）以外の見方で、別の答えに見える問題が残る（例：色・大きさ・食べ方） | テストでは見つけられない。実装のあと、レベルごとに問題の例を出してセラピストに見てもらい、迷うことばを差し替える |
| ○ の線がことばに重なる | 線だけの記号で、下の文字が透けて見える（共通部品）。約 2 秒で次へ進む。△ は 1.5 秒で消す |
| 2 回目も不正解のときの △ が消えるのは、ほかのゲームとちがう | このゲームだけの理由（ことばを見くらべる）による。そろえたい場合は `auto-hide` を外すだけで戻せる |
| 高さ 600px ほどの小さいタブレットの横向きで、少しスクロールになる（960×600 で 40px） | 基準の端末の外なので受け入れる。「次へ」は `useRevealInView` で画面に入れる |
| ことばのリストの変更で 8 文字以上のことばが入り、文字がはみ出す | `data.test.ts` で 7 文字以内を確かめる |
