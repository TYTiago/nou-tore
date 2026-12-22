# 設計書：はこを かぞえよう（`box-count`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/box-count.md`（確定）
- 状態：確認中（9 章の確認事項が回答待ち）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/box-count/index.ts` | 新規 | ゲームの定義（`GameDefinition`。レベル 3 つ） |
| `src/games/box-count/types.ts` | 新規 | レベル・レベルの決まり・積み方・箱の位置・問題の型 |
| `src/games/box-count/geometry.ts` | 新規 | 箱の絵の座標の純粋関数（斜めから見た図への写し方・面の形・描く順・見えるかどうか）。4.3 |
| `src/games/box-count/geometry.test.ts` | 新規 | `geometry.ts` のテスト（先に書く） |
| `src/games/box-count/logic.ts` | 新規 | レベルの決まり・積み方の条件・答えの数の並び・問題生成・段ごとの数・判定の純粋関数 |
| `src/games/box-count/logic.test.ts` | 新規 | `logic.ts` のテスト（先に書く） |
| `src/games/box-count/BoxCountPicture.vue` | 新規 | トップ画面の絵（積み重なった箱を簡単にした絵。`GameDefinition` の `picture`。`docs/design/game-picture.md` の 2.1 の約束に従う） |
| `src/games/box-count/BoxCountPlay.vue` | 新規 | 問題画面（進行・判定・箱の絵／こたえ欄／テンキー／説明の置き場所・「こたえる」／「次へ」） |
| `src/games/box-count/BoxCountPlay.test.ts` | 新規 | 問題画面の進行と `answer`・`finish` の通知回数のテスト |
| `src/games/box-count/components/BoxStackFigure.vue` | 新規 | 積み重なった箱の絵（自作の SVG）。かくれていた箱を点線で重ねる表示つき |
| `src/games/box-count/components/BoxStackFigure.test.ts` | 新規 | 絵の箱の数・点線の箱の出し分けのテスト |
| `src/games/box-count/components/BoxCountExplanation.vue` | 新規 | 2 回目も不正解のときの説明（段ごとの数・点線の見本と「てんせんの はこが…」） |
| `src/components/NumberAnswerBox.vue` | 新規（共通部品） | こたえ欄（「こたえ ［ 7 ］ こ」）。単位とけた数を props で変える。2.3・9 章 #1 |
| `src/games/index.ts` | 変更 | `boxCountGame` を `moneyCalcGame` の後（`spotTheDifferenceGame` の前）に登録（全体要件 3.2 の順） |
| `src/assets/styles/tokens.css` | 変更 | 箱の絵の色・大きさ・メッセージの場所の高さのトークンを追加（6.4） |
| `.claude/rules/vue.md`・`.claude/skills/add-game/SKILL.md` | 変更 | 共通部品の一覧に「こたえ欄（`NumberAnswerBox`）」を足す |

- 問題（積み方）はすべて自動生成。`data.ts` は作らない
- 箱の絵はプログラムで描く SVG。画像・フォント・音は使わないので、`docs/licenses.md` は変えない
- 共通画面・`GamePlayView`・既存の共通部品（`QuestionFrame`・`BigButton`・`AnswerFeedback`）は **変更しない**

### 1.1 お金の計算（`money-calc`）との関係

このゲームは、お金の計算の設計書（`docs/design/money-calc.md`）で作る次のものを **そのまま使う**。

| 使うもの | お金の計算の設計書 |
|---|---|
| テンキー `src/components/NumberKeypad.vue`（`v-model`・`maxDigits`・`disabled`） | 2.2・6.3 |
| テンキーの入力の純粋関数 `src/utils/numberInput.ts`（作成済み） | 4.5 |
| `STACKED_LAYOUT_QUERY`（`src/composables/useMediaQuery.ts`。縦向き・幅 999px 以下） | 6.2 |
| テンキーのトークン（`--font-size-keypad`・`--keypad-key-width`・`--keypad-gap`・`--keypad-width`）と `--font-size-money` | 6.4 |

- **お金の計算を先に実装する**（同じブランチで実装中）。このゲームの実装を先に始める場合は、上の表のものをお金の計算の設計書どおりに先に作る
- お金の計算の設計のこたえ欄 `MoneyAnswerBox`（ゲームの中の部品）は、このゲームでも同じ見た目で使うため、共通部品 `NumberAnswerBox` にまとめたい（9 章 #1）

### 1.2 既存のものを再利用する範囲

| 再利用するもの | 使い方 |
|---|---|
| `QuestionFrame`（`spaced`） | 上：問題番号・指示文・「やめる」／中央：箱の絵・メッセージ・テンキー／下：こたえ欄（横向き）と「こたえる」／「次へ」 |
| `BigButton` | 「こたえる」（`accent`）・「次へ」（`primary`）。テンキーの中のボタンも `NumberKeypad` が使う |
| `NumberKeypad`（お金の計算で作る共通部品） | `maxDigits` を `2` にして使う |
| `AnswerFeedback` | 「○ 正解です！」「△ おしい！ もう一度 かぞえてみましょう」（`detail`）「△ おしい！ 正解は「7こ」です」（`correct-answer`） |
| `AttemptOutcome`（`src/types/game.ts`） | 1 問の中での回答の結果 |
| `useRevealInView` | 答えたあと、正誤の表示・説明・「次へ」を画面に入れる |
| `useMediaQuery`（`STACKED_LAYOUT_QUERY`） | こたえ欄の置き場所を変える（お金の計算と同じ） |
| `src/utils/random.ts`（`RandomFn`・`randomInt`・`shuffle`・`pickOne`） | 乱数 |
| 進行のコード | `MoneyCalcPlay` とほぼ同じ形（`phase`・`attempt`・`input`・`finished`）。ちがいは 5.2 |

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── BoxCountPlay.vue
    └── QuestionFrame（共通・既存）… 上：問題番号・「はこは ぜんぶで いくつ ありますか？」・「やめる」
        ├── [default スロット] .stage
        │   ├── .figure-area … 箱の絵の置き場所（container-type: size）
        │   │   └── BoxStackFigure.vue … 箱の絵（revealed のとき、かくれていた箱を点線で重ねる）
        │   ├── .note … 「下に かくれている はこも かぞえます」（ふつう・むずかしいで、答える前だけ）
        │   ├── .feedback … 判定後の正誤
        │   │   └── AnswerFeedback（共通・既存）
        │   ├── NumberAnswerBox（共通・新規）… こたえ欄（縦向き・幅 999px 以下のときだけ、ここに出す）
        │   ├── NumberKeypad（共通・お金の計算で作る）… correct まではここ
        │   └── BoxCountExplanation.vue … revealed のときはテンキーの代わりにここ
        └── [answer スロット] .answer-row
            ├── NumberAnswerBox（共通・新規）… こたえ欄（基準の端末など、横に並べるときはここに出す）
            └── BigButton（共通・既存）… 「こたえる」（accent）→ 判定後は「次へ」／「結果を見る」（primary）
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `BoxCountPlay` | `GamePlayProps`（`level: string \| null`、`questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `BoxStackFigure` | `heights: StackHeights`、`rule: BoxCountLevelRule`（床の広さ・高さ。絵の大きさをレベルでそろえるため）、`hiddenBoxes: readonly BoxPosition[]`、`showHidden: boolean` | なし（表示だけ。さわっても何も起きない） |
| `BoxCountExplanation` | `layerCounts: readonly number[]`、`hasHidden: boolean` | なし（表示だけ） |
| `NumberAnswerBox` | `value: string`（入れた数字。空文字は未入力）、`unit: string`（「こ」「円」）、`maxDigits: number`（枠の幅を決める） | なし（表示だけ） |

### 2.1 箱の絵（`BoxStackFigure`）

- 座標の計算（写し方・面の形・描く順）は `geometry.ts` の純粋関数で行い、部品はその結果を `<polygon>` で描くだけにする（`ClockFace` と同じく、絵の部品にロジックを書かない）
- 描く順（奥から手前へ。4.3）
  1. 床：レベルの床の広さ（`floorWidth × floorDepth`）の平行四辺形と、ます目の線
  2. 箱：`drawOrder` の順に、1 つの箱ごとに「前の面 → 右の面 → 上の面」を塗り、輪郭線を引く
  3. `showHidden` のとき：かくれていた箱の輪郭（9 本の辺）を、白いふち（太い白線）の上に点線で重ねる（すべての箱のあと＝いちばん手前に描く）
- 絵の大きさはレベルの床の広さと高さで決める（積み方によって箱の大きさが変わらないように。6.3）
- 読み上げ：`role="img"`・`aria-label="つみかさなった はこ"`。答えになる数は読み上げに出さない（`ClockFace` と同じ）
- アニメーションは使わない（点線の箱も一度に出す）

### 2.2 説明（`BoxCountExplanation`）

```
  1だんめ  5こ
  2だんめ  2こ
  ┄┄┄（点線の箱の見本）  てんせんの はこが
                         かくれて いた はこ です
```

- 段ごとの数を 1 段 1 行で、下の段（1だんめ）から順に書く（要件 3.4 の例の順）。数の列をそろえる（`tabular-nums`）
- `hasHidden` のときだけ、点線の見本（小さな SVG の四角）と「てんせんの はこが かくれて いた はこ です」を出す（やさしいは、かくれた箱がないので出さない）
- 文字は `--font-size-body`。読み上げは文字のまま（見本の SVG は `aria-hidden`）

### 2.3 こたえ欄を共通部品にする理由（`NumberAnswerBox`）

- お金の計算の `MoneyAnswerBox`（「こたえ ［ 270 ］ 円」）と、このゲームのこたえ欄（「こたえ ［ 7 ］ こ」）は、単位と枠の幅だけがちがう同じ部品。ゲームの中で作り直さず共通部品にする（`.claude/rules/vue.md`「同等の部品をゲーム内で作り直さない」）
- 見た目はお金の計算の設計書 6.1・6.4 のこたえ欄のとおり（地は `--color-answer-box-bg`、数字は `--font-size-money`・`tabular-nums`）。枠の内側の幅は `calc(var(--answer-box-digit-width) * maxDigits + 余白)`（2 けたなら 2 けた分）
- お金の計算より先に作る場合も、このゲームで共通部品として作る

## 3. 型定義

```ts
// src/games/box-count/types.ts
/** レベル（やさしい／ふつう／むずかしい） */
export type BoxCountLevelId = 'easy' | 'normal' | 'hard'

/** レベルごとの積み方の決まり（要件 4 章） */
export interface BoxCountLevelRule {
  /** 床のます目の数（よこ・おく） */
  readonly floorWidth: number
  readonly floorDepth: number
  /** 積める高さ（段の数）の上限 */
  readonly maxHeight: number
  /** 箱の数の範囲 */
  readonly minBoxes: number
  readonly maxBoxes: number
  /** かくれる箱：'none' は 1 こも出さない、'required' は 1 こ以上出す */
  readonly hidden: 'none' | 'required'
  /** いちばん高い列の高さがこれ以上（レベルの差をはっきりさせるため。4.1） */
  readonly minTallest: number
}

/**
 * 積み方。床のます目ごとの箱の高さ（0 は箱なし）。
 * heights[y][x]：y は手前から奥へ 0, 1, …、x は左から右へ 0, 1, …
 * 箱は床から隙間なく積む（宙に浮いた箱は表せない）
 */
export type StackHeights = readonly (readonly number[])[]

/** 1 つの箱の位置（ます目の x・y と、下から何段目か z。z は 0 から） */
export interface BoxPosition {
  readonly x: number
  readonly y: number
  readonly z: number
}

/** 1 問分のデータ */
export interface BoxCountQuestion {
  readonly heights: StackHeights
  /** 箱の数（かくれた箱を含む） */
  readonly answer: number
  /** かくれて見えない箱（2 回目も不正解のとき点線で見せる） */
  readonly hiddenBoxes: readonly BoxPosition[]
  /** 段ごとの箱の数（[1だんめ, 2だんめ, …]） */
  readonly layerCounts: readonly number[]
}
```

```ts
// src/games/box-count/geometry.ts の型（このファイルの中だけで使うので geometry.ts に置く）
/** 絵の上の点（SVG の座標。右が x の正、下が y の正。単位は箱の 1 辺 = 1） */
export interface Point2 { readonly x: number; readonly y: number }
/** 凸多角形（頂点を順に並べたもの） */
export type Polygon = readonly Point2[]
/** 箱の見える 3 つの面 */
export interface BoxFaces { readonly front: Polygon; readonly right: Polygon; readonly top: Polygon }
```

- 問題を作るときに `answer`・`hiddenBoxes`・`layerCounts` を計算して持つ（表示・判定・説明で同じ値を使う）

## 4. ゲームロジック（純粋関数）の仕様

`logic.ts`・`geometry.ts` とも Vue・DOM に依存しない。乱数は `RandomFn` を引数で受け取る。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `MAX_ATTEMPTS` | `2` | 1 問あたりの回答の回数（要件 3.4） |
| `MAX_ANSWER_DIGITS` | `2` | こたえ欄に入れられるけた数（答えの最大は 15。要件 3.3） |
| `ANSWER_UNIT` | `'こ'` | こたえ欄の単位 |
| `MAX_GENERATE_TRIES` | `300` | 1 問の積み方をランダムに作り直す回数の上限（4.5） |
| `LEVEL_RULES` | 下の表 | `Readonly<Record<BoxCountLevelId, BoxCountLevelRule>>` |

| レベル | `floorWidth` × `floorDepth` | `maxHeight` | `minBoxes`〜`maxBoxes` | `hidden` | `minTallest` |
|---|---|---|---|---|---|
| `easy` | 3 × 2 | 2 | 3〜6 | `'none'` | 1 |
| `normal` | 3 × 3 | 2 | 5〜10 | `'required'` | 2 |
| `hard` | 4 × 3 | 3 | 8〜15 | `'required'` | 3 |

- `minTallest`：ふつうは、かくれる箱があれば 2 段の列が必ずある（値は条件の確認のため）。むずかしいは 3 段の列を 1 つ以上ふくめ、ふつうとの差をはっきりさせる（要件は「3 段まで」。設計で足した条件。9 章 #2）

`geometry.ts` の定数

| 定数 | 値 | 意味 |
|---|---|---|
| `DEPTH_RATIO` | `0.6` | 奥行きの長さの縮め方（箱の 1 辺を 1 として、奥へ 1 ます進むと 0.6 の長さ） |
| `DEPTH_ANGLE_DEG` | `45` | 奥行きの向き（右上へ 45 度） |
| `DEPTH_DX`・`DEPTH_DY` | `DEPTH_RATIO × cos 45°`（約 0.424） | 奥へ 1 ます進んだときの、絵の上での右・上へのずれ |
| `FACE_SAMPLE_GRID` | `5` | 面が見えるかを調べる点の数（1 つの面を 5 × 5 の点で調べる。4.3） |
| `MIN_VISIBLE_RATIO` | `0.3` | 「見えている」とする面の見える割合の下限 |
| `FIGURE_PADDING` | `0.08` | 絵のまわりの余白（線が切れないように） |

### 4.2 見え方の考え方（斜めから見た図）

- 学校の「見取図」と同じ **斜投影**（前の面は正方形のまま、奥行きは右上へ 45 度・長さ 0.6 で描く）にする。右前の斜め上から見た絵になり、前・右・上の 3 つの面が見える（要件 3.2・確認事項 #5）
- 前の面が正方形のまま描かれるので、手前の列の箱を数えやすい
- 等角投影（3 つの面が同じ形のひし形）にしない理由：等角投影では、右前の斜め上に 1 つずつずれた箱（`(x+1, y−1, z+1)`）がもとの箱とぴったり重なって描かれ、絵から位置が 1 つに決まらないことがある。斜投影（ずれが約 0.424 で整数の比にならない）では、2 つの箱がぴったり重なることがない
- 写し方：箱の角 `(x, y, z)`（ます目の座標。z は高さ）→ 絵の点 `(x + DEPTH_DX × y, −(z + DEPTH_DY × y))`（SVG は下が正なので高さを負にする）

### 4.3 `geometry.ts` の関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `project` | `x, y, z` | `Point2` | 4.2 の写し方 |
| `boxFaces` | `box: BoxPosition` | `BoxFaces` | 前の面（y の手前の面）・右の面（x+1 の面）・上の面（z+1 の面）の 4 つの頂点 |
| `boxOutline` | `box` | `Polygon` | 箱の絵の外形（6 角形）。ほかの箱を隠す範囲 |
| `boxEdges` | `box` | `readonly (readonly [Point2, Point2])[]` | 見える 9 本の辺（点線で重ねるときに使う） |
| `drawOrder` | `boxes: readonly BoxPosition[]` | `BoxPosition[]` | 奥から手前へ描く順：y の大きい順 → x の小さい順 → z の小さい順。この順で後に描く箱が前の箱を隠す（斜め上・右前から見るため）。引数は書き換えない |
| `polygonsOverlap` | `a: Polygon, b: Polygon` | `boolean` | 2 つの凸多角形が **面積をもって** 重なるか（分離軸の方法。辺が触れているだけ・角が触れているだけは重ならないとする。計算の誤差は `EPSILON = 1e-9` で吸収） |
| `pointInPolygon` | `p, polygon` | `boolean` | 凸多角形の内側か（辺の上は内側に入れない） |
| `faceVisibleRatio` | `face: Polygon, coverers: readonly Polygon[]` | `number` | 面の中に `FACE_SAMPLE_GRID × FACE_SAMPLE_GRID` 個の点を均等に置き（平行四辺形の (i+0.5)/5・(j+0.5)/5 の位置）、どの `coverers` にも入らない点の割合（0〜1） |
| `analyzeVisibility` | `heights: StackHeights` | `VisibilityReport` | 下の表 |
| `figureViewBox` | `rule: BoxCountLevelRule` | `{ minX, minY, width, height }` | 床 `floorWidth × floorDepth`・高さ `maxHeight` が入る範囲＋ `FIGURE_PADDING`。幅 `floorWidth + DEPTH_DX × floorDepth`、高さ `maxHeight + DEPTH_DY × floorDepth`（積み方によらず同じ。2.1） |
| `floorPolygon`・`floorGridLines` | `rule` | `Polygon`・線の一覧 | 床の平行四辺形と、ます目の線 |

`VisibilityReport`（`analyzeVisibility` の結果）

| 項目 | 内容 |
|---|---|
| `boxes` | すべての箱（`drawOrder` の順） |
| `hidden` | どの面も見えない箱（3 つの面の `faceVisibleRatio` がすべて 0） |
| `ambiguous` | 少しだけ見える箱（いちばん見える面の割合が 0 より大きく `MIN_VISIBLE_RATIO` 未満）。見る人によって数えるかどうかが分かれるので、こういう箱がある積み方は出さない |
| `topsFullyVisible` | どの列も、いちばん上の箱の上の面が、後に描く箱の外形と **少しも重ならない**（`polygonsOverlap` で正確に調べる） |

- 隠すのは「その箱より後に描く箱」だけ（`drawOrder`）。箱ごとに、後に描く箱の外形を `coverers` にする
- 列のいちばん上の上の面がすべて見えていれば、かくれた箱はすべて「見えている上の箱の下で、その箱を支えている箱」になる（列のいちばん上は隠れないため。要件 3.2 のかくれる箱のきまり）

### 4.4 `logic.ts` の関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toBoxCountLevel` | `level: string \| null` | `BoxCountLevelId` | `'easy'`・`'normal'`・`'hard'` ならそのまま。それ以外（null を含む）は `'easy'`（add-sub と同じ） |
| `listBoxes` | `heights` | `BoxPosition[]` | 積み方のすべての箱 |
| `countBoxes` | `heights` | `number` | 箱の数（高さの合計） |
| `layerCounts` | `heights` | `number[]` | 段ごとの数 `[1だんめ, 2だんめ, …]`（いちばん高い段まで） |
| `isConnected` | `heights` | `boolean` | 箱のあるます目が、上下左右のとなりでつながって 1 つのかたまりか（要件 3.2） |
| `stackKey` | `heights` | `string` | 同じ積み方を見分けるための文字列。箱のある範囲だけを切り出してから作る（床の上で位置をずらしただけの積み方も同じとする。要件 4 章「同じ積み方を 2 回出さない」） |
| `checkStack` | `heights, rule` | `boolean` | 4.6 の条件をすべて満たすか |
| `answerSequence` | `level, count, random` | `number[]` | 各問題の箱の数。`minBoxes`〜`maxBoxes` を `shuffle` した並びを、出題数に足りるまでくり返してつなぐ（同じ数ばかりにならないように。要件 4 章） |
| `growStack` | `rule, target, random` | `StackHeights` | 箱を 1 つずつ足して `target` 個の積み方を作る（4.5）。条件は調べない |
| `findStackByScan` | `rule, target, usedKeys, start` | `StackHeights \| null` | 積み方をきまった順にすべて調べ、`checkStack` を満たし `usedKeys` にない最初のものを返す（4.5） |
| `generateQuestions` | `level, count, random = Math.random` | `BoxCountQuestion[]` | 4.5 |
| `isCorrect` | `question, input: number` | `boolean` | `input === question.answer` |
| `evaluateAttempt` | `question, input, attempt` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < MAX_ATTEMPTS` → `retry`、それ以外 → `reveal`（money-calc と同じ） |
| `formatCount` | `n` | `string` | `` `${n}こ` `` |
| `formatLayerLine` | `layer: number（1 から）, n` | `string` | 「1だんめ 5こ」 |

- すべて引数を書き換えない。同じ引数（同じシードの乱数）なら同じ結果を返す

### 4.5 問題生成（`generateQuestions`）

1. `count` が負・小数のとき `RangeError`。`count` が 0 なら空の配列
2. `answerSequence(level, count, random)` で各問題の箱の数を決める
3. 1 問ずつ、`target` 個の積み方を作る
   1. `growStack` で作り、`checkStack` を満たし、`stackKey` がそれまでの問題と重ならなければ採用。だめなら作り直す（`MAX_GENERATE_TRIES` 回まで）
   2. それでも見つからないときは `findStackByScan(rule, target, usedKeys, start)`（`start` は `randomInt(0, 積み方の総数 − 1)`）。見つからなければ `RangeError`（レベルの範囲の数なら必ず見つかることをテストで確かめる）
4. `answer = target`、`hiddenBoxes = analyzeVisibility(heights).hidden`、`layerCounts = layerCounts(heights)` を付ける

`growStack` の作り方

1. 床のます目を 1 つ `randomInt` で選んで箱を 1 つ置く
2. 次のどちらかの候補をすべて集め、`pickOne` で 1 つ選んで箱を足す。これを `target` 個になるまでくり返す
   - 箱のあるます目の上下左右のとなりで、床の中の空いたます目（床に置く）
   - 高さが `maxHeight` 未満の、箱のあるます目（上に積む）
3. 候補がなくなったら（床がいっぱい・高さもいっぱい）、そこで終わる（`checkStack` の箱の数の条件で落ちる）

`findStackByScan` の調べ方

- 積み方を「ます目ごとの高さ（0〜`maxHeight`）を並べた数」とみなし、`start` 番目から順に（最後まで行ったら 0 番目に戻って）調べる。総数は easy 3⁶ ＝ 729・normal 3⁹ ＝ 19,683・hard 4¹² ＝ 約 1,678 万
- 箱の数が `target` でないもの（足し算だけで分かる）はすぐ飛ばし、重い見え方の計算は箱の数が合うものだけにする
- 乱数が同じ値しか返さない場合（テストの `() => 0` など）でも、条件を満たし、重ならない問題を作れるようにするためのもの。ふつうの乱数ではほとんど使われない

### 4.6 積み方の条件（`checkStack`）

| # | 条件 | 要件 |
|---|---|---|
| 1 | 床の広さ `floorWidth × floorDepth` の中、各列の高さが 0〜`maxHeight` | 4 章 |
| 2 | 箱の数が `minBoxes`〜`maxBoxes` | 4 章 |
| 3 | いちばん高い列が `minTallest` 以上 | 4.1 |
| 4 | 箱のあるます目がつながっている（`isConnected`） | 3.2 |
| 5 | `topsFullyVisible`（どの列も、いちばん上の箱の上の面が少しも隠れない） | 3.2 |
| 6 | `ambiguous` が 0 こ（少しだけ見える箱がない） | 3.2・7 章「見る人によって答えが変わる絵にしない」 |
| 7 | `hidden: 'none'` なら `hidden` が 0 こ、`'required'` なら 1 こ以上 | 3.2・4 章 |

- 宙に浮いた箱は `StackHeights` では表せない（床から隙間なく積む）ので、条件にしなくてよい

## 5. 画面の進行と状態管理

### 5.1 `BoxCountPlay` の状態

| 状態 | 内容 |
|---|---|
| `level`・`rule` | `toBoxCountLevel(props.level)`・`LEVEL_RULES[level]` |
| `questions` | `generateQuestions(level, props.questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `attempt` | 回答の回数（1 から） |
| `phase` | `'answering'`／`'retry'`／`'correct'`／`'revealed'`（money-calc と同じ） |
| `input` | こたえ欄の数字（文字列。`NumberKeypad` の `v-model`） |
| `finished` | 「結果を見る」を押した（2 回目の `finish` を出さない） |
| `isStacked` | `useMediaQuery(STACKED_LAYOUT_QUERY)`（こたえ欄の置き場所。6.2） |

### 5.2 状態の移り変わり

```
answering ──「こたえる」──▶ 正解 ─────────────────▶ correct ──次へ──▶ 次の問題の answering
    │                        （answer(true) を通知）
    └──「こたえる」──▶ 不正解（answer(false) を通知）──▶ retry（input を空に戻す）

retry ─────「こたえる」──▶ 正解 ──▶ correct（通知しない）
    └──「こたえる」──▶ 不正解 ─▶ revealed（通知しない。点線の箱と説明を出す）

correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- money-calc と同じ進行。ちがいは (1) revealed のとき、絵にかくれていた箱を点線で重ね（`showHidden`）、テンキーの代わりに説明（`BoxCountExplanation`）を出す、(2) 答える前は、正誤の表示の場所に指示文の補足を出す（6.1）、(3) 指示文は毎問同じ
- 「こたえる」を受け付けるのは `answering`・`retry` で、`parseDigits(input)` が null でないときだけ
- `answer` は 1 問につき 1 回だけ（1 回目の回答のとき）。正答数 ＝ 1 回目で正解した数（要件 5 章）
- 1 回目で不正解のときは `input` を空に戻す（要件 3.4）
- 次の問題に進むとき、`attempt = 1`・`phase = 'answering'`・`input = ''` に戻す
- 答えたあと `useRevealInView().reveal(() => [feedbackElement, answerRowElement], { prefer: retry なら 'top'、それ以外は 'bottom' })`（money-calc と同じ）
- 押下表示・連打防止は `BigButton`（`useTapGuard`）に任せる

### 5.3 ボタンと表示

| 状態 | 箱の絵 | 正誤の場所 | テンキーの場所 | 下の段のボタン |
|---|---|---|---|---|
| answering（空） | 積み方だけ | 補足「下に かくれている はこも かぞえます」（ふつう・むずかしい。やさしいは空） | テンキー（「1つ けす」「ぜんぶ けす」は押せない） | 「こたえる」押せない（灰色） |
| answering（入力あり） | 同上 | 同上 | テンキー（すべて押せる） | 「こたえる」押せる（オレンジ `accent`） |
| retry | 同上 | 「△ おしい！ もう一度 かぞえてみましょう」 | テンキー（こたえ欄は空） | 空なので「こたえる」は押せない |
| correct | 同上 | 「○ 正解です！」 | テンキー（すべて押せない） | 「次へ」（青 `primary`。最後は「結果を見る」） |
| revealed | **かくれていた箱を点線で重ねる** | 「△ おしい！ 正解は「7こ」です」 | **説明**（段ごとの数・点線の見本と文） | 「次へ」／「結果を見る」 |

- revealed でテンキーを説明に入れかえるのは、判定のあとはテンキーを押さないため、その場所に説明を出せば箱の絵を小さくしなくて済むから（6.5）
- 入れた数字はそのまま残す（赤くしたり「×」を付けたりしない）

### 5.4 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

### 5.5 ゲームの定義（`index.ts`）

```ts
export const boxCountGame: GameDefinition = {
  id: 'box-count',
  title: 'はこを かぞえよう',
  description: 'つみかさなった はこの かずを かぞえます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '3〜6こ\nぜんぶ 見える' },
    { id: 'normal', label: 'ふつう', description: '5〜10こ\nかくれる はこ あり' },
    { id: 'hard', label: 'むずかしい', description: '8〜15こ\n3だんまで' },
  ],
  component: () => import('./BoxCountPlay.vue'),
}
```

- 出題数は共通（`questionCounts` を指定しない → 5問／10問／15問）
- 指示文は「はこは ぜんぶで いくつ ありますか？」。分かち書きなので `spaced` を付ける
- レベルの補足文（`description`）は案。実装のあと、レベル選択画面で見て確かめる

## 6. 画面レイアウト

### 6.1 基準の端末（横向き 1024×768〜1280×800）

```
┌──────────────────────────────────────────────────────┐
│ [3問目／10問]  はこは ぜんぶで             [やめる]    │ ← QuestionFrame（既存）
│                いくつ ありますか？                     │   1024 では 2 行
├──────────────────────────────────────────────────────┤
│        ┌─┐                    │  [ 7 ]  [ 8 ]  [ 9 ]   │
│      ┌─┼─┤                    │                        │
│    ┌─┼─┼─┼─┐   （箱の絵）     │  [ 4 ]  [ 5 ]  [ 6 ]   │
│    └─┴─┴─┴─┘                  │                        │
│  ═══════════ 床                │  [ 1 ]  [ 2 ]  [ 3 ]   │
│ ┌──────────────────────────┐ │                        │
│ │ 下に かくれている          │ │  [ 0 ] [1つ  ] [ぜんぶ] │
│ │ はこも かぞえます          │ │        [けす ] [けす  ] │ ← revealed ではここが説明
│ └──────────────────────────┘ │                        │
├──────────────────────────────────────────────────────┤
│               こたえ ［  7 ］ こ │ [   こたえる   ]     │ ← answer スロット
└──────────────────────────────────────────────────────┘
```

- **中央（`.stage`）**：格子 `grid-template-columns: minmax(0, 1fr) var(--keypad-width)`、`grid-template-areas: 'figure keypad' 'message keypad'`、`grid-template-rows: minmax(var(--box-figure-min-height), 1fr) var(--box-message-height)`、間隔 `--space-m`（行の間は `--space-s`）。`.stage` は中央の枠いっぱいに伸ばす（`flex: 1`・`align-self: stretch`）
  - **箱の絵（左上 `figure`）**：`.figure-area` に `container-type: size`。絵はその中で縦横比を保って最大に描く（6.3）
  - **メッセージ（左下 `message`）**：高さ `--box-message-height`（2 行の `AnswerFeedback` が入る高さ）を **いつも取っておく**。答える前は補足（`.note`）、答えたあとは正誤の表示（`.feedback`）を、同じ場所に出す（`v-if` でどちらか一方）。表示が変わっても箱の絵の大きさは変わらない（1 回目の不正解のあと、同じ大きさの絵で数え直せる）
  - **テンキー（右 `keypad`）**：`NumberKeypad`。revealed のときは同じ場所に `BoxCountExplanation`（上そろえ）
- **下の段（answer スロットの `.answer-row`）**：money-calc と同じ 2 列（`minmax(0, 1fr) var(--keypad-width)`）。左：こたえ欄（右寄せ）、右：「こたえる」／「次へ」
- 補足を上の段（指示文）に入れない理由：1024×768 では指示文だけで 2 行になり（6.5）、補足を足して 3〜4 行にすると、中央がテンキー（約 422px）より低くなって収まらない。補足は答える前に読めればよいので、正誤の表示の場所を使う（9 章 #3）
- 補足の見た目：`AnswerFeedback` と区別するため、枠も記号も付けず、文字だけ（`--font-size-body`・`--color-text`）で、左に「※」を付ける案

### 6.2 縦向き・幅 999px 以下（`STACKED_LAYOUT_QUERY`）

```
┌──────────────────────────┐
│ [3問目／10問]      [やめる] │
│ はこは ぜんぶで             │
│ いくつ ありますか？          │
├──────────────────────────┤
│        （箱の絵）           │ ← 高さ --box-figure-stacked-height
│ ※ 下に かくれている         │ ← 補足（答える前だけ）
│    はこも かぞえます         │
│   こたえ ［  7 ］ こ         │ ← こたえ欄（ここに移す）
│     [7]  [8]  [9]          │
│     [4]  [5]  [6]          │ ← テンキー
│     [1]  [2]  [3]          │
│     [0] [1つけす][ぜんぶけす]│
│ ( △ おしい！ … )            │ ← 正誤の表示（retry）
├──────────────────────────┤
│        [ こたえる ]         │
└──────────────────────────┘
```

- 中央を 1 列にする。答える前・retry：`grid-template-areas: 'figure' 'note' 'answer-box' 'keypad' 'feedback'`（要件 3.1：指示文 → 箱の絵 → こたえ欄 → テンキー）
  - 正誤の表示をテンキーの下に置くのは、1 回目の不正解のあとにテンキーが下にずれないようにするため（money-calc と同じ）
  - メッセージの高さは取っておかない（縦は高さに余裕があるので、横向きと同じ取り方をすると全体が長くなるだけのため）
- correct・revealed（判定のあと）：`grid-template-areas: 'figure' 'answer-box' 'feedback' 'keypad'`（`.stage--decided`）。テンキーはもう押さないので、正誤の表示をテンキー（revealed では説明）の上に上げ、「正解は「7こ」です」→ 段ごとの数 の順に読めるようにする
- 箱の絵の置き場所：`height: var(--box-figure-stacked-height)`（`clamp(240px, 30svh, 400px)`、`--board-max-height` 以下）、`container-type: size`
- こたえ欄の置き場所の切りかえは money-calc と同じ（`isStacked` で中央の枠／下の段のどちらか一方に出す）
- 縦向きのタブレット（800×1280）は、箱の絵（384px）＋テンキーなどで画面より少し高くなり、画面全体を縦にスクロールする（収まらないときだけのスクロール。要件 7 章・`elderly-ui.md`）。箱の絵とテンキーはそれぞれ 1 画面に収まる
- スマホ（縦・横）も画面全体を縦にスクロールする。テンキーは小さくしない（要件 7 章・確認事項 #12）。テンキーのせまい画面の並びは money-calc の設計書 6.3 のとおり

### 6.3 箱の絵の大きさ

- SVG の `viewBox` は `figureViewBox(rule)`（レベルで決まる。積み方によらない）。`preserveAspectRatio` は既定（`xMidYMid meet`）で、置き場所の中に縦横比を保って最大に描く
- 箱が大きくなりすぎないよう、箱の 1 辺の上限 `--box-edge-max`（120px）を付ける：SVG の幅 `min(100cqw, 100cqh × 幅の単位 ÷ 高さの単位, var(--box-edge-max) × 幅の単位)`。幅と高さの単位（`figureViewBox` の `width`・`height`）は、部品から CSS 変数（`--figure-units-x`・`--figure-units-y`）で渡し、`aspect-ratio` にも使う
- 線の太さは画面の px で決める（`vector-effect: non-scaling-stroke`。絵が小さくなっても線が細くなりすぎないように）
  - 箱の輪郭：`--box-edge-width`（3px）
  - 床のます目：2px
  - かくれていた箱の点線：白いふち 9px の上に、`--box-hidden-edge-width`（4px）・点線（線 12px・すき間 8px の案）

### 6.4 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--color-box-top` | `#f6e7c8` | 箱の上の面（いちばん明るい。上から光が当たる見え方） |
| `--color-box-front` | `#ddb97f` | 箱の前の面（段ボールのような明るい茶色。確認事項 #6） |
| `--color-box-side` | `#bf9257` | 箱の右の面（いちばん暗い） |
| `--color-box-edge` | `#3b2a1a` | 箱の輪郭線。上の面と 11:1、前の面と 7.3:1、右の面と 4.8:1（3:1 以上。明るさの違いだけに頼らず、線で境目を見せる） |
| `--color-box-floor` | `#ece8de` | 床 |
| `--color-box-floor-line` | `#857f71` | 床のます目の線（床と 3.3:1） |
| `--color-box-hidden-edge` | `var(--color-primary)` | かくれていた箱の点線。白いふちの上に描くので、どの面の上でも白とのコントラスト 6.4:1 で見える（ふちがないと右の面の上で 2.1:1 しかない） |
| `--color-box-hidden-halo` | `var(--color-surface)` | 点線の白いふち |
| `--box-edge-width` | `3px` | 箱の輪郭の太さ |
| `--box-hidden-edge-width` | `4px` | 点線の太さ（輪郭より太くして目立たせる） |
| `--box-edge-max` | `120px` | 箱の 1 辺の上限（やさしいで箱が大きくなりすぎないように） |
| `--box-figure-min-height` | `min(240px, var(--board-max-height))` | 箱の絵の置き場所の最小の高さ（置き場所は内容の高さを持たないため。`vue.md`） |
| `--box-figure-stacked-height` | `min(clamp(240px, 30svh, 400px), var(--board-max-height))` | 縦に並べるときの箱の絵の高さ |
| `--box-message-height` | `calc(var(--font-size-heading) * 1.2 + var(--font-size-body) * var(--line-height) * 2 + var(--space-xs) * 2 + var(--button-border-width) * 2)` | メッセージの場所の高さ（「おしい！」＋ 2 行の補足文の `AnswerFeedback`。768 で約 152px）。実測で合わせる |
| `--answer-box-digit-width` | `0.6em` | こたえ欄の 1 けたの幅（`NumberAnswerBox`。`--money-answer-box-width` を共通にしたもの。9 章 #1） |

### 6.5 収まることの根拠

**高さ（中央の内側）**：money-calc の設計書 6.5 の値を使う（1024×768 で約 466px、1280×800 で約 490px）。1024 では指示文が 2 行（36.9px × 1.3 × 2 ＝ 約 96px）になり、上の段が約 11.5px 高くなるので **約 454px**

- 指示文の幅：1024 では 952 −（問題番号 約 250）−（やめる 約 172）− 間隔 48 ＝ 約 482px に、「はこは ぜんぶで いくつ ありますか？」（36.9px × 18 文字 ＝ 約 664px）が入らず、空白の所で 2 行になる。1280 では約 720px に入り 1 行

**高さ（右の列）**：テンキー 4 段 約 422px（money-calc 6.5）≦ 454px。revealed の説明（3 段 × 約 43px ＋ 点線の文 2 行 約 86px ＋ 間隔 ＝ 約 260px）も入る

**高さ（左の列）と箱の 1 辺**

| 画面 | 左の列の幅 | 左の列の高さ | メッセージ ＋ 間隔 | 箱の絵の高さ | easy（幅 3.85・高さ 2.85） | normal（4.27・3.27） | hard（5.27・4.27） |
|---|---|---|---|---|---|---|---|
| 1024×768 | 約 457px | 約 454px | 約 152 ＋ 16px | **約 286px** | 約 100px | 約 87px | **約 67px** |
| 1280×800 | 約 644px | 約 490px | 約 155 ＋ 16px | **約 319px** | 約 112px | 約 98px | 約 75px |

- 箱の 1 辺 ＝ min（絵の幅 ÷ 幅の単位, 絵の高さ ÷ 高さの単位, 120px）。むずかしいでも 1 辺 約 67px（盤のマスの下限 48px より大きい）で、上の面（約 67 × 28px の平行四辺形）も見分けられる
- メッセージの場所（約 152px）に、いちばん高い表示が入る：retry の「△ おしい！ もう一度 かぞえてみましょう」は、左の列 457px で補足文が 2 行（約 146px）。revealed の「正解は「15こ」です」は 1 行。補足「※ 下に かくれている はこも かぞえます」（28.7px × 18 文字 ＝ 約 517px）は 2 行（約 86px）
- 説明（段ごとの数）を左の列に入れないのは、入れると箱の絵が約 140px（むずかしいで 1 辺 約 33px）まで小さくなり、点線の箱が見分けにくくなるため。テンキーの場所に出す（5.3）

**横幅（下の段）**：こたえ欄（「こたえ」57px ＋ 間 16px ＋ 枠 2 けた 約 65px ＋ 余白 32px ＋ 線 6px ＋ 間 16px ＋「こ」54px ＝ 約 246px）は左の列（457px）に入る

- 実装後、ほかのゲームと同じくヘッドレス Chrome で 1024×768・1280×800 × 5 状態（回答前・1 回目のあと・正解・2 回目も不正解（かくれた箱あり）・やさしいの 2 回目も不正解）× 3 レベルを実測し、はみ出し・スクロールがないことと、箱の 1 辺の大きさを確かめる。縦向き（800×1280）・スマホ（360×740・412×915・740×360）・960×600 で、横にはみ出さないこと・並び順・箱の絵が 1 画面に収まることを確かめる

## 7. テスト方針

### 7.1 `geometry.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `project` | 床の左手前の角 `(0,0,0)` → `(0,0)`／`(1,0,0)` → `(1,0)`／`(0,0,1)` → `(0,−1)`／`(0,1,0)` → `(DEPTH_DX, −DEPTH_DY)` |
| `boxFaces`・`boxOutline`・`boxEdges` | 頂点の数（面 4・外形 6）・辺 9 本／前の面が 1 × 1 の正方形 |
| `drawOrder` | 奥（y 大）→ 左（x 小）→ 下（z 小）の順／引数を書き換えない |
| `polygonsOverlap` | 重なる・離れている・辺だけ触れる（重ならない）・角だけ触れる（重ならない）・一方が他方を含む |
| `faceVisibleRatio` | 隠すものなし → 1／前の箱にすっかり隠れる → 0／半分ほど隠れる → 0 と 1 の間 |
| `analyzeVisibility` | 箱 1 こ：かくれた箱なし・上の面が見える／2 段の列の前に同じ高さの列・右に同じ高さの列があるとき、下の段の箱が `hidden`／手前の列が奥の列より高いと `topsFullyVisible` が false |
| `figureViewBox` | 3 レベルの幅・高さが 6.5 の表の値（余白を除く）／積み方によらない |

### 7.2 `logic.test.ts`（先に書く）

| 対象 | 確かめること |
|---|---|
| `toBoxCountLevel` | `'easy'`・`'normal'`・`'hard'` はそのまま／null・知らない ID は `'easy'` |
| `countBoxes`・`layerCounts`・`listBoxes` | 例の積み方で、数・段ごとの数・箱の位置が合う／段ごとの数の合計 ＝ 箱の数 |
| `isConnected` | つながっている・斜めだけでつながる（false）・離れたかたまり（false）・箱 1 こ（true） |
| `stackKey` | 床の上でずらしただけの積み方は同じキー／ちがう積み方はちがうキー |
| `checkStack` | 4.6 の条件ごとに、満たさない例が false になる |
| `answerSequence` | 3 レベル × 出題数（0・1・5・10・15）× 100 個のシードで：数が指定どおり／すべて範囲内／範囲の数がすべて出るまで同じ数をくり返さない |
| `generateQuestions` | 3 レベル × 出題数（0・1・5・10・15）× 100 個のシードで：指定数／**すべての積み方が `checkStack` を満たす**（床の広さ・高さ・箱の数・つながり・上の面・少しだけ見える箱なし・かくれる箱の有無）／`answer` ＝ 箱の数／`hiddenBoxes` ＝ `analyzeVisibility` の `hidden`／`layerCounts` の合計 ＝ `answer`／**同じ積み方（`stackKey`）が 2 回出ない**／むずかしいに 3 段の列がある／負・小数で `RangeError`／同じシードで同じ結果／乱数の端の値（`() => 0`・`() => 0.9999999`）でも条件を満たし重ならない（`findStackByScan` を通る） |
| `findStackByScan` | 3 レベルの範囲の数すべてで見つかる／`usedKeys` にあるものは返さない |
| 時間 | hard・15 問を `() => 0`（すべて `findStackByScan`）で作っても 1 秒以内（8 章） |
| `isCorrect`・`evaluateAttempt` | 正解・不正解／1 回目正解（`firstTry: true`）・1 回目不正解（`retry`）・2 回目正解（`firstTry: false`）・2 回目不正解（`reveal`） |
| `formatCount`・`formatLayerLine` | 「7こ」／「1だんめ 5こ」 |
| ゲームの定義 | `index.ts` のレベル ID がすべて `toBoxCountLevel` でそのまま通る／選べる出題数の最大で 3 レベルとも問題が作れる |

### 7.3 `BoxStackFigure.test.ts`

| 確かめること |
|---|
| 箱の数 × 3 つの面の `polygon` が描かれる／床が描かれる |
| `showHidden` が false のとき点線の線はない。true のとき、かくれた箱 × 9 本の点線が出る |
| `role="img"` と `aria-label` があり、答えの数を読み上げに出さない |

### 7.4 `BoxCountPlay.test.ts`

`MoneyCalcPlay.test.ts` と同じ方法（`mount` ＋ 偽のタイマーで `BigButton` の押下表示・ロックの時間を進める）。答えは描かれた箱の数ではなく、`generateQuestions` をシード付き乱数で差しかえて（`vi.mock` で `Math.random` を固定）読み取る。

| 確かめること |
|---|
| 指示文「はこは ぜんぶで いくつ ありますか？」／ふつう・むずかしいは答える前に補足が出る、やさしいは出ない |
| こたえ欄が空のとき「こたえる」は押せない。数字を入れると押せる。3 けた目は入らない |
| 1 回目で正解：`answer(true)` が 1 回／「○ 正解です！」／テンキーが押せない／補足が消える／「次へ」が出る |
| 1 回目で不正解：`answer(false)` が 1 回／「もう一度 かぞえてみましょう」／こたえ欄が空に戻る／テンキーは押せる／点線の箱は出ない |
| 1 回目不正解 → 2 回目正解：`answer` は 1 回だけ（false のまま） |
| 2 回とも不正解：`answer` は 1 回だけ／「正解は「（答え）こ」です」／テンキーの代わりに段ごとの数が出る／かくれた箱があれば点線の箱と「てんせんの はこが…」が出る（やさしいは出ない） |
| 最後の問題は「結果を見る」になり、押すと `finish` が 1 回。もう一度押しても 1 回のまま |
| 次の問題に進むと、こたえ欄・正誤の表示・回数・点線の箱・テンキーが元に戻る |
| `level` が null でも動く（やさしいになる） |
| こたえ欄の置き場所：`matchMedia` の結果で中央の枠の中／下の段に 1 つだけ出る |

### 7.5 画面の確認

- `elderly-ui-check` スキルのチェックリストで確認する
- ヘッドレス Chrome での実測（6.5）。あわせて 3 レベルの積み方を何問か画像で見て、数えやすさ（上の面の見え方・かくれた箱の分かりやすさ・点線の見え方）を確かめる
- 実機（Android の Chrome）で、箱の境目と点線が見分けられるかを確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 斜投影の奥行き（`DEPTH_RATIO` 0.6）では、上の面が細く（1 辺 67px の箱で高さ約 28px）、上の面の数をつかみにくい | 実装後に画像で見て、0.5〜0.7 の間で調整する（定数 1 つ）。大きくすると絵の高さの単位が増えて箱は小さくなるので、6.5 の箱の 1 辺とあわせて決める |
| 斜めから見た絵は、高齢の方には立体に見えにくいことがある | 面ごとの明るさと輪郭線・床のます目で立体を伝える。試用で分かりにくければ、床に箱の影を付ける・前の面の色を濃くするなど、色の調整で対応する |
| 「少しだけ見える箱」の判定（`MIN_VISIBLE_RATIO` 0.3・点 5 × 5）が、人の感じ方と合わない | 定数で調整できるようにする。テストの積み方の画像を見て決め直す。点の数を増やすと正確になるが、問題生成が遅くなる（下の行） |
| 条件の厳しい積み方（上の面がすべて見える・少しだけ見える箱がない）がなかなか作れず、作り直しが多い | `growStack` の作り直しは 1 問 300 回まで。それでもだめなら `findStackByScan` で必ず見つける。hard の積み方の総数は約 1,678 万だが、箱の数の合わないものは足し算だけで飛ばす。`() => 0` で 15 問作る時間をテストで測り（1 秒以内）、遅ければ `growStack` で「手前の列を奥の列より高くしない」候補だけを選ぶようにして、条件を満たしやすくする |
| 積み方がいつも似た形（奥が高く手前が低い階段）になりやすい | 上の面がすべて見える条件のため、ある程度は似る。`answerSequence` で数をばらつかせ、`stackKey` で同じ形を出さない。試用で単調なら、左右の向き（左が高い／右が高い）を交互にするなどを検討する |
| `vector-effect: non-scaling-stroke` のとき、点線の長さ（`stroke-dasharray`）が画面の px にならない場合がある | 実装のときに Chrome で確かめる。合わなければ、点線の長さを `viewBox` の単位で計算して渡す（箱の 1 辺に対する割合） |
| 補足（「下に かくれている はこも かぞえます」）を正誤の表示の場所に出すため、答えたあとは消える | 1 回目の不正解のあとは「もう一度 かぞえてみましょう」で数え直しをうながす。指示文の場所に置くと基準の端末で収まらない（6.5）。9 章 #3 で確認する |
| お金の計算の実装が終わる前にこのゲームを実装すると、テンキー・こたえ欄・トークンを二重に作ってしまう | お金の計算を先に実装する（1.1）。先にする場合は、お金の計算の設計書どおりに共通のものを作り、お金の計算の実装ではそれを使う |
| 縦向きのタブレット（800×1280）で画面全体のスクロールになる | テンキーを小さくしない決まり（確認事項 #12）と箱の絵の大きさを両立させるため。箱の絵・テンキーはそれぞれ 1 画面に収まり、答えたあとは `reveal` で正誤の表示を画面に入れる |

## 9. 確認事項

| # | 確認したいこと | 回答 |
|---|---|---|
| 1 | お金の計算の設計のこたえ欄 `MoneyAnswerBox`（ゲームの中の部品）を、共通部品 `NumberAnswerBox`（単位・けた数を props で変える）にまとめ、両方のゲームで使ってよいか。よければ、お金の計算の設計書（1 章・2 章・6.4 の `--money-answer-box-width`）も直す | |
| 2 | むずかしいは「3 段の列を 1 つ以上ふくむ」としてよいか（要件は「3 段まで」。ふつうとの差をはっきりさせるため、設計で足した条件） | |
| 3 | 補足「下に かくれている はこも かぞえます」を、指示文の下ではなく、箱の絵の下（答えたあとに正誤の表示が出る場所）に、答える前だけ出してよいか（基準の端末の高さに収めるため。6.1・6.5） | |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 実装するときは、この変更に合わせる（正誤の文言は画面に出さず、2 回とも不正解のときは △ の下に正解の数を出す。段ごとの数の出し方は実装の前に確認する）
