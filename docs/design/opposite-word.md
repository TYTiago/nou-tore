# 設計書：はんたい ことば（`opposite-word`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/opposite-word.md`
- 状態：確認中（要件書の確認事項 #5〜#8 は未回答のため、案のとおりに設計した。どれもことばのリスト・文言だけの変更で済む）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/opposite-word/types.ts` | 新規 | レベル・ことば・組・問題の型 |
| `src/games/opposite-word/data.ts` | 新規 | 反対ことばの組とまちがいの選択肢（要件書 5 章。68 組） |
| `src/games/opposite-word/data.test.ts` | 新規 | データの条件のテスト |
| `src/games/opposite-word/logic.ts` | 新規 | 問題生成・正誤判定・ふりがなの分割 |
| `src/games/opposite-word/logic.test.ts` | 新規 | ロジックのテスト（先に書く） |
| `src/games/opposite-word/components/FuriganaWord.vue` | 新規 | ふりがな付きのことば 1 つの表示 |
| `src/games/opposite-word/components/FuriganaWord.test.ts` | 新規 | 表示と読み上げのテスト |
| `src/games/opposite-word/OppositeWordPlay.vue` | 新規 | 問題画面 |
| `src/games/opposite-word/OppositeWordPlay.test.ts` | 新規 | 問題画面の流れのテスト |
| `src/games/opposite-word/OppositeWordPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/opposite-word/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | `GAMES` の最後（なかまはずれの次）に追加 |
| `src/components/AnswerFeedback.vue` | 変更 | 正解の表示を差し替えられるスロットを足す（2.2） |
| `src/components/AnswerFeedback.test.ts` | 変更 | スロットのテストを足す |
| `src/assets/styles/tokens.css` | 変更 | 「はんたい ことば」のトークンを足す（6.2） |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵の行を足す |
| `docs/licenses.md` | 変更なし | トップ画面の絵は、全ゲームをまとめた既存の行に含まれる |
| `.claude/skills/problem-data/SKILL.md` | 変更 | 「ひらがなで統一」に、このゲームだけ漢字とふりがなで書く例外を足す |

共通画面（トップ・レベル選択・出題数選択・結果・今日の成果）のコードは変更しない。

## 2. コンポーネント構成

```
OppositeWordPlay.vue
└── QuestionFrame（共通）
    ├── default スロット
    │   └── div.stage
    │       └── FuriganaWord（問題のことば）
    ├── feedback スロット
    │   └── AnswerFeedback（共通）
    │       └── FuriganaWord（2 回とも不正解のときの正解）
    └── answer スロット
        ├── BigButton × 3（共通。選択肢。中に FuriganaWord）
        └── BigButton（共通。「次へ」／「結果を見る」）
```

画面の流れ・状態の持ち方は、同じ 3 択の `ClockReadingPlay.vue` にそろえる。`useAutoNext`・`useRevealInView` も同じように使う。

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `OppositeWordPlay` | `GamePlayProps`（`level`・`questionCount`） | `GamePlayEmits`（`answer`・`finish`） |
| `FuriganaWord` | `word: WordEntry` | なし |
| `OppositeWordPicture` | なし | なし |

### 2.1 `FuriganaWord`

- `splitFurigana` で「漢字」「ふりがな」「送りがな」に分け、2 行 × 2 列のグリッド（`inline-grid`）に置く

  ```
  ┌──────┬──────┐
  │ さむ │      │  ← ふりがなの行（漢字がないことばでも高さを取る）
  ├──────┼──────┤
  │  寒  │  い  │
  └──────┴──────┘
  ```

- **`<ruby>` 要素は使わない**。「ほどく」のように漢字がないことばでは行の高さが変わり、選択肢の文字の下の線がそろわないため。また、長いふりがなが送りがなの上にはみ出すかどうかがブラウザ任せになるため
- 列の幅は漢字とふりがなの長いほうに合わせ、どちらも列の中央に置く。となりの文字と重ならない。`white-space: nowrap` で途中で改行しない
- 文字の大きさは親から受け継ぐ。ふりがなは `max(var(--font-size-small), 0.45em)`（必ず 28px 以上）。行の高さはどちらの行も 1.2
- 読み上げ：見える文字全体を `aria-hidden="true"` にし、`sr-only` で `reading` を 1 回だけ出す。ボタンの読み上げの名前は「あつい」になる
- `<button>` の中にも置くので、要素は `span` だけを使う
- 今はこのゲームでしか使わないので、ゲームのフォルダに置く。ほかのゲームでも使うことになったら `src/components/` へ移す

### 2.2 `AnswerFeedback` の変更

`answer` は文字列だけなので、ふりがなを付けられない。default スロットを足し、見た目だけを差し替えられるようにする。

```vue
<span v-if="answer" class="answer" aria-hidden="true"><slot>{{ answer }}</slot></span>
```

- 読み上げは今と同じく `answer` を使う。このゲームでは `reading` を渡す（「おしい！ 正解は「あつい」です」）
- スロットを使わない既存のゲームの表示は変わらない

```vue
<AnswerFeedback :correct="false" :answer="current.answer.reading">
  <FuriganaWord :word="current.answer" />
</AnswerFeedback>
```

### 2.3 状態と表示

| 状態 | 選択肢 | 正誤の記号 | 「次へ」 |
|---|---|---|---|
| `answering` | 3 つとも押せる | なし | かくす |
| `retry` | 選んだ 1 つだけ灰色 | △（`auto-hide`） | かくす |
| `correct` | かくす | ○ | 出す（約 2 秒で自動でも進む） |
| `revealed` | かくす | △ と正解のことば（出したまま） | 出す（押すまで待つ） |

- `revealed` では、問題のことばを `.stage` の上に寄せる。中央のままだと、△ の下の正解の枠が問題のことばに重なり、「寒い」と「暑い」を見くらべられないため（6.3）

### 2.4 トップ画面の絵

`viewBox="0 0 320 180"` の SVG。角の丸い四角のカード 2 枚に「大」「小」を書き、間に左右の向きの矢印（`path`）を描く。色は `--color-card-bg`・`--color-card-border`・`--color-text`、矢印は `--color-primary`。約束は `game-picture.md` の 2.1 に従う。

## 3. 型定義

```ts
export type OppositeWordLevelId = 'easy' | 'normal' | 'hard'

export interface WordEntry {
  /** 画面に出す書き方（漢字と送りがな。例：「寒い」。漢字のないことばはひらがなだけ） */
  readonly text: string
  /** 読み（ひらがな。例：「さむい」） */
  readonly reading: string
}

/** 反対ことばの組と、まちがいの選択肢 */
export interface OppositePair {
  /** 反対の 2 語。一方の向きだけで出すレベルでは [問題, 正解] の順 */
  readonly words: readonly [WordEntry, WordEntry]
  /** どちらの語の反対とも取れないことば */
  readonly distractors: readonly [WordEntry, WordEntry]
}

export interface OppositeWordLevel {
  readonly pairs: readonly OppositePair[]
  /** 両方の向きで出すか（むずかしいは false） */
  readonly reversible: boolean
}

/** 1 問分のデータ */
export interface OppositeWordQuestion {
  readonly prompt: WordEntry
  readonly answer: WordEntry
  /** ボタンに出す 3 つのことば（表示順） */
  readonly choices: readonly WordEntry[]
}

/** ふりがなを付けるために分けたことば（例：寒・さむ・い） */
export interface FuriganaParts {
  readonly base: string
  readonly ruby: string
  readonly okurigana: string
}
```

`data.ts` は `OPPOSITE_WORD_LEVELS: Readonly<Record<OppositeWordLevelId, OppositeWordLevel>>`。68 組 × 4 語を読みやすく書くため、ファイルの中だけで使う短い関数で作る。

```ts
const word = (text: string, reading: string): WordEntry => ({ text, reading })

{ words: [word('寒い', 'さむい'), word('暑い', 'あつい')],
  distractors: [word('涼しい', 'すずしい'), word('冷たい', 'つめたい')] },
```

## 4. ゲームロジック（純粋関数）の仕様

定数：`CHOICE_COUNT = 3`、`MAX_ATTEMPTS = 2`、`MAX_SAME_POSITION_IN_A_ROW = 2`

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toOppositeWordLevel` | `level: string \| null` | `OppositeWordLevelId` | `normal`・`hard` 以外は `easy` |
| `splitFurigana` | `word: WordEntry` | `FuriganaParts` | `text` の終わりに続くひらがなを `okurigana`、その前を `base` とし、`reading` の終わりから `okurigana` の長さを除いた残りを `ruby` にする。漢字がなければ `base`・`ruby` は空 |
| `generateQuestions` | `level, count, random: RandomFn = Math.random` | `OppositeWordQuestion[]` | 下の手順 |
| `isCorrect` | `question, choice: WordEntry` | `boolean` | `choice.text === question.answer.text` |
| `evaluateAttempt` | `question, choice, attempt: number` | `AttemptOutcome` | 正解なら `correct`、1 回目の不正解は `retry`、2 回目の不正解は `reveal`（ほかのゲームと同じ） |

`generateQuestions` の手順：

1. `sample(pairs, count, random)` で、重ならない組を `count` 個選ぶ（組の数より多い・正しくない `count` は `sample` が `RangeError` を投げる）
2. `reversible` なら乱数で向きを決める。そうでなければ `words[0]` を問題、`words[1]` を正解にする
3. 正解の位置を 0〜2 から選ぶ。直前の 2 問が同じ位置なら、その位置を除いて選ぶ
4. まちがいの 2 つを `shuffle` し、正解を 3 の位置に入れる

正誤は `reading` ではなく `text` でくらべる（「暑い」「熱い」「厚い」は読みが同じため）。

## 5. 状態管理（Pinia）との関わり

- ストア・`sessionStorage`・ルーターは直接さわらない。記録は共通基盤（`GamePlayView`）が行う
- `answer` は 1 回目の回答のときに 1 回だけ出す（正解なら `true`）。2 回目の結果は知らせない
- `finish` は、最後の問題で「結果を見る」を押したとき、または正解して自動で進むときに 1 回だけ出す（`finished` で二重を防ぐ）

ゲームの定義：

| 項目 | 値 |
|---|---|
| `id`／`title` | `opposite-word`／はんたい ことば |
| `description` | はんたいの いみの ことばを えらびます |
| `levels` | やさしい（みじかい ことば）／ふつう（うごきの ことばも でます）／むずかしい（にた ことばが まざります） |
| `questionCounts`・`scoreLabel` | 省略（5／10／15問・「正解」） |

## 6. 画面レイアウト（上から下への配置）

```
┌───────────────────────────────────────────────┐
│ 3問目／10問  はんたいの ことばを えらんで       │
│              ください                   [やめる]│
├───────────────────────────────────────────────┤
│                    さむ                        │
│                    寒い                        │
├───────────────────────────────────────────────┤
│   [ 涼しい ]     [ 暑い ]      [ 冷たい ]       │
└───────────────────────────────────────────────┘
```

指示文は `spaced` を付け、空白の所だけで改行する。

### 6.1 大きさの確認（基準の端末）

1024×768 のときの高さの配分（計算値。実装のときに実際の画面で確かめる）：

| 領域 | 高さ |
|---|---|
| 上下の余白・段の間 | 約 31 ＋ 32 |
| 上の段（指示文が 2 行） | 約 96 |
| 選択肢 | 約 154 |
| 問題の枠（残り） | 約 455（内側は約 400） |

- 問題のことばは約 123px。ふりがなの行と合わせて約 214px で、内側に収まる
- 選択肢の幅は約 297px、余白と線を除いて約 259px。いちばん幅を取る「柔らかい」（文字 約 55px）で約 221px、ふりがなが 6 文字のことば（「給料」「出張」「縮小」など）で約 168px なので、1 行に入る

### 6.2 追加するトークン

| トークン | 値 | 用途 |
|---|---|---|
| `--font-size-opposite-prompt` | `clamp(72px, 16vh, 144px)`、横向きの幅 999px 以下は `72px`、縦向きは `clamp(56px, 18vw, 144px)` | 問題のことば。縦長の画面では幅で決める（幅 360px で「柔らかい」が入る） |
| `--font-size-opposite-choice` | `clamp(48px, 5.4vw, 64px)` | 選択肢のことば |
| `--opposite-choice-height` | `clamp(128px, 20vh, 180px)`、縦向きは `128px`、せまい画面は `112px` | 選択肢のボタン。ふりがなの行を含む |
| `--opposite-revealed-min-height` | 問題のことばと正解の枠の高さの合計（文字の大きさから計算） | 正解を見せるときの `.stage` の最小の高さ |

選択肢は 3 つとも同じ幅（`repeat(3, minmax(0, 1fr))`）、間隔は `--space-button-gap`、左右の余白は `--space-s`。

### 6.3 正解を見せるとき（`revealed`）

- 1024×768 では、△（約 240px）と正解の枠（約 115px）が問題の枠の中央に縦に並び、正解の枠は内側の上から約 270px より下に来る。上に寄せた問題のことば（約 214px）とは重ならない。△ の線は重なるが、下の文字が透けて見える
- 高さの足りない画面でも重ならないよう、`revealed` のときだけ `.stage` に `--opposite-revealed-min-height` を付ける

### 6.4 ほかの端末・向き

| 区分 | 並び方 |
|---|---|
| 縦向き・幅 999px 以下 | 選択肢を縦 1 列にし、幅は `min(100%, var(--stacked-button-max-width))`（とけいよみと同じ） |
| せまい画面（幅 599px 以下） | 選択肢と「次へ」を幅いっぱいにする |
| 低い画面（高さ 559px 以下） | 並び方は同じ。画面全体を縦にスクロールする |

- 基準の端末では、選択肢と「次へ」を同じ場所に重ね、`visibility` で入れかえる（とけいよみと同じ。まわりが動かない）
- **縦 1 列のときは、正誤が決まったら選択肢を `display: none` にする**。縦 3 つ分の場所が空いて問題の枠が広がり、スマートフォンの縦向きでも、問題のことば・△・正解・「次へ」が 1 画面に入る
- 高さ 640px ほどの小さいスマートフォンの縦向きでは、答える前の画面が 1 画面に収まらず、縦にスクロールする（全体要件で認めている範囲）。答えたあとは `useRevealInView` で正誤の記号と「次へ」を画面に入れる

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | 組の数が 20・24・24 で、どのレベルも出題数の最大（15）以上ある |
| 〃 | `reading` がひらがなだけ。`text` が「漢字だけ ＋ ひらがなだけ」の形で、送りがなが `reading` の終わりと同じ |
| 〃 | 1 組の 4 語が、書き方も読みも重ならない。同じレベルに同じ組（向きちがいも含む）がない |
| 〃 | まちがいの選択肢が、同じレベルの別の組で問題のことばの反対になっていない |
| 〃 | 組になっていなくても反対とも取れることば（「寒い」と「暖かい」など）が、まちがいの選択肢に入っていない |
| 〃 | 同じ `text` には、いつも同じ `reading` が付いている |
| `logic.test.ts` | `splitFurigana`：「寒い」「増加」「柔らかい」「ほどく」 |
| 〃 | `generateQuestions`（複数のシード × 全レベル × 5・10・15問）：問題の数、組が重ならない、選択肢が 3 つで正解を 1 つ含む、正解の位置が 3 問続かない |
| 〃 | やさしい・ふつうは両方の向きが出る。むずかしいは表の向きだけ |
| 〃 | 組の数と同じ出題数で作れる。1 つ多いと `RangeError`。同じシードなら同じ問題 |
| 〃 | `isCorrect`・`evaluateAttempt`（1 回目・2 回目 × 正解・不正解）、`toOppositeWordLevel`（`null`・知らない値） |
| `FuriganaWord.test.ts` | 見える文字が `aria-hidden` で、読みが 1 回だけ出る。漢字がないことばでもふりがなの行がある |
| `AnswerFeedback.test.ts` | スロットで表示を差し替えても、読み上げは `answer` を使う |
| `OppositeWordPlay.test.ts` | 1 回目で正解 → `answer(true)` が 1 回、約 2 秒で次へ進む |
| 〃 | 1 回目で不正解 → `answer(false)`、そのボタンだけ押せない。2 回目で正解しても `answer` は増えない |
| 〃 | 2 回とも不正解 → 正解のことばが出て、「次へ」を押すまで進まない |
| 〃 | 最後の問題で `finish` が 1 回だけ出る |

画面は 1024×768・1280×800・768×1024・360×640・360×800・800×360 で、文字の重なりとはみ出し・スクロールの有無を確かめる。見るのは、長いことば（柔らかい・新しい）、ふりがなが 6 文字のことば、「ほどく」が選択肢に出る問題、`revealed` の表示。

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| ことばのリストが確認中で、あとから変わる | データは `data.ts` だけに置く。組を減らしても、各レベル 15 組以上あれば動く |
| 答えが 2 通りに取れる組が残っている | 意味の判断はテストではできない。実装のあと、セラピスト（ユーザー）に全部の組を見てもらう |
| 28px のふりがなが、48px の漢字にくらべて大きく見える | 読みやすさのルール（28px 以上）を優先する。漢字とまぎらわしければ、ふりがなだけ太字をやめる |
| 縦 1 列のとき、正誤が決まると画面の並びが変わる | 押した直後の誤タップは `BigButton` の連打防止で防ぐ。試用でとまどう方がいれば、`visibility` での入れかえに戻す（その分スクロールが増える） |
| `AnswerFeedback` の変更が、ほかのゲームに影響する | スロットを省略したときの表示は今と同じ。既存のテストで確かめる |
| 正解の位置を選ぶ処理が、なかまはずれとほぼ同じになる | 選択肢の数がちがう短い処理なので、今回は共通化しない。3 つ目のゲームで必要になったら `src/utils/` に移す |
| `tokens.css`・`src/games/index.ts`・`game-picture.md` に、なかまはずれの未コミットの変更がある | 上書きせずに追記する。できれば、なかまはずれを先にコミットしてから実装する |
