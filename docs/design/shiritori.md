# 設計書：三文字 しりとり（`shiritori`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/shiritori.md`
- 状態：確認中（文字のボタンの数は、押しまちがいを減らすため **18 個** と決定（2026-12-22 ユーザーの回答。はじめの設計は 36 個。6.2）。要件書の確認事項 #6〜#8 は未回答のため、案のとおりとして設計する。どれもデータ・文言・並べ替えの変更で済み、構成には影響しない）

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/shiritori/types.ts` | 新規 | 問題データ・1 問分の型 |
| `src/games/shiritori/data.ts` | 新規 | 問題リスト 30 問（要件書 5.2）と、ボタンに使う文字の一覧 |
| `src/games/shiritori/data.test.ts` | 新規 | データの条件のテスト |
| `src/games/shiritori/logic.ts` | 新規 | 問題生成・文字のボタンの生成・正誤判定 |
| `src/games/shiritori/logic.test.ts` | 新規 | 上のテスト（先に書く） |
| `src/games/shiritori/ShiritoriPlay.vue` | 新規 | 問題画面 |
| `src/games/shiritori/ShiritoriPlay.test.ts` | 新規 | 画面の流れのテスト |
| `src/games/shiritori/components/WordChain.vue` | 新規 | しりとりの 3 つのことばと □ |
| `src/games/shiritori/components/LetterBoard.vue` | 新規 | 文字のボタン 18 個の盤 |
| `src/games/shiritori/ShiritoriPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/shiritori/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | `GAMES` の最後に `shiritoriGame` を追加 |
| `src/assets/styles/tokens.css` | 変更 | しりとりのトークンを追加（6.3） |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵の行を追加（実装のとき） |
| `docs/requirements/shiritori.md` | 変更 | 4.2 のボタンの数を 18 に直す（実装のとき） |

- 共通部品・composable・共通画面は変更しない
- `docs/licenses.md` は変更しない（トップ画面の絵は「トップ画面のゲームの絵」の行に含まれる。ほかの素材は使わない）
- `src/games/index.ts`・`tokens.css`・`game-picture.md` は「なかまはずれ」「はんたい ことば」の作業でも変わる。実装の直前に最新の中身を読み、追記だけにする

## 2. コンポーネント構成

```
ShiritoriPlay.vue
└── QuestionFrame（共通。spaced）
    ├── default スロット
    │   └── WordChain（たぬき → き□ね → ねこ）
    ├── feedback スロット
    │   └── AnswerFeedback（共通）
    └── answer スロット
        └── div.answer-area（文字の盤と「次へ」を同じ場所に重ねる）
            ├── LetterBoard
            │   └── BigButton（共通。secondary）× 18
            └── BigButton（共通）「次へ」／「結果を見る」
```

- 新しい共通部品は作らない。`NumberKeypad` は数字と「けす」専用で、1 文字を押したらすぐ判定するこのゲームには合わないため使わない
- 使う composable：`useAutoNext`・`useRevealInView`（連打防止は `BigButton` の中の `useTapGuard`）

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `ShiritoriPlay` | `GamePlayProps`（共通。`level` は使わない） | `GamePlayEmits`（共通） |
| `WordChain` | `previous: string`、`word: string`、`next: string`、`revealed: boolean`（□ に正解の文字を入れる） | なし |
| `LetterBoard` | `letters: readonly string[]`、`triedLetters: readonly string[]`、`disabled: boolean` | `select: [letter: string]` |
| `ShiritoriPicture` | なし | なし |

### 2.1 画面の状態

`Phase` はほかの選択式のゲームと同じ 4 つ。

| Phase | □ | 文字の盤 | 正誤の記号 | 次へ |
|---|---|---|---|---|
| `answering` | 空 | 18 個とも押せる | なし | 見えない |
| `retry` | 空 | 選んだ 1 つは灰色。残りは押せる | △（`auto-hide`） | 見えない |
| `correct` | 正解の文字 | 見えない | ○ | 出す。約 2 秒で自動で進む |
| `revealed` | 正解の文字 | 見えない | △（`auto-hide`） | 出す。押すまで進まない |

- `revealed` の △ も少しで消す。記号が完成したことばに重なったままだと、正解を読みにくいため（なかまはずれと同じ）
- 文字の盤と「次へ」は同じグリッドのマスに重ね、使わないほうを `visibility: hidden` にする。場所は取ったままなので、正誤が決まってもことばの位置が動かない。見えないほうは押せず、読み上げにも出ない
- 次の問題に進むとき：`attempt`・`phase`・`triedLetters` を最初に戻す
- `select` を受けた側（`ShiritoriPlay`）でも、押せる状態か・選びずみの文字でないかを確かめてから判定する

### 2.2 読み上げ

- □ が空のとき：まん中のことばに「き、しかく、ね」のように読める文字を `sr-only` で付け、見た目の文字は `aria-hidden` にする。「→」も `aria-hidden`
- `revealed` のとき：「正解は「きつね」です。」を `role="status"` の `sr-only` で出す（`AnswerFeedback` の `answer` は、画面にも文字が出て二重になるため使わない）

## 3. 型定義

```ts
/** しりとりの 1 組（問題データ） */
export interface ShiritoriPuzzle {
  /** 前のことば（例：たぬき） */
  readonly previous: string
  /** まん中のことば。ちょうど 3 文字で、2 文字目が正解（例：きつね） */
  readonly word: string
  /** 後ろのことば（例：ねこ） */
  readonly next: string
  /** □ に入れると別のことばができるため、ボタンに出さない文字 */
  readonly excludedLetters: readonly string[]
}

/** 1 問分のデータ */
export interface ShiritoriQuestion extends ShiritoriPuzzle {
  /** 正解の文字（例：つ） */
  readonly answer: string
  /** ボタンに出す文字（表示順。五十音順） */
  readonly letters: readonly string[]
}
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 定数

| 定数 | 値 | 置き場所 | 内容 |
|---|---|---|---|
| `PUZZLES` | 30 問 | `data.ts` | 要件書 5.2 |
| `PLAIN_LETTERS` | 45 文字 | `data.ts` | 清音 44（「を」を除く）＋「ん」。五十音順 |
| `VOICED_LETTERS` | 18 文字 | `data.ts` | が行・ざ行・だ行・ば行から「ぢ」「づ」を除く。五十音順 |
| `PLAIN_LETTER_COUNT` | 12 | `logic.ts` | 1 問に出す清音・「ん」の数（6 列で 2 段分） |
| `VOICED_LETTER_COUNT` | 6 | `logic.ts` | 1 問に出す濁音の数（6 列で 1 段分） |
| `MAX_ATTEMPTS` | 2 | `logic.ts` | 1 問あたりの回答の回数 |

- 数はいつも清音 12・濁音 6 に固定する。数の違いから、正解が清音か濁音かわからないようにするため
- 「ぢ」「づ」は「じ」「ず」と同じ音で、「すづめ」のように迷わせるため使わない

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `getAnswer` | `puzzle` | `string` | まん中のことばの 2 文字目 |
| `createLetters` | `puzzle, random: RandomFn = Math.random` | `string[]` | 下の手順 |
| `generateQuestions` | `count, random: RandomFn = Math.random` | `ShiritoriQuestion[]` | `sample(PUZZLES, count, random)` で重複なしに選び、`answer`・`letters` を付ける。出題数が正しくない・30 をこえるときは `sample` が `RangeError` を投げる |
| `isCorrect` | `question, letter` | `boolean` | `letter === question.answer` |
| `evaluateAttempt` | `question, letter, attempt` | `AttemptOutcome`（共通の型） | 正解 → `correct`（`firstTry` は `attempt === 1`）／1 回目の不正解 → `retry`／2 回目の不正解 → `reveal` |

`createLetters` の手順：

1. 正解が清音側・濁音側のどちらの一覧にあるかを調べる
2. それぞれの一覧から、正解と `excludedLetters` を除いて候補にする
3. 正解のある側は「決まった数 − 1」、もう一方は決まった数だけ `sample` で選び、正解を加える
4. 清音側 → 濁音側の順につなぎ、一覧の順（五十音順）に並べて返す

- 候補はいちばん少ない場合でも清音 36・濁音 14 ほど残り、足りなくなることはない

## 5. 状態管理（Pinia）との関わり

- ゲームからストア・`sessionStorage`・ルーターは触らない。記録と画面の移動は共通基盤（`GamePlayView`）が行う
- `answer`：1 問につき 1 回だけ、1 回目の回答の結果で出す
- `finish`：最後の問題で「結果を見る」を押したとき、または正解して自動で進むときに 1 回だけ出す（`finished` で二重を防ぐ）
- ゲームの定義：`levels: []`（レベル選択をとばす）、`questionCounts`・`scoreLabel` は省略（共通の 5／10／15問・「正解」）

## 6. 画面レイアウト（上から下への配置）

### 6.1 配置（基準の端末）

```
┌──────────────────────────────────────────────┐
│ 3問目／10問  しりとりの □に 入る             [やめる]│
│              文字を えらんでください              │
├──────────────────────────────────────────────┤
│       たぬき  →  き [ □ ] ね  →  ねこ           │
├──────────────────────────────────────────────┤
│   [あ]   [う]   [か]   [く]   [さ]   [た]        │
│   [つ]   [な]   [ふ]   [み]   [や]   [ん]        │
│   [が]   [ご]   [ず]   [だ]   [ば]   [ぼ]        │
│   （正誤が決まったら、ここが「次へ」に入れかわる）    │
└──────────────────────────────────────────────┘
```

### 6.2 文字のボタンが 18 個の理由

- はじめは 80px のボタンで 1 画面に入る上限の 36 個（9 列 × 4 段）にしたが、ボタンの幅 約 1.7cm・間隔 約 0.5cm で、となりを押しまちがえやすい。2026-12-22 に 18 個（6 列 × 3 段）へ変えた
- 基準のタブレット（横 21cm・1024×768）では、ボタン 125 × 122px（約 2.6 × 2.2cm）・間隔 横 40px・縦 34px になる

ブラウザで測った大きさ（いちばん長い組。どれもスクロールなし）：

| 画面 | ボタン（幅 × 高さ） | 間隔（横・縦） | 盤の高さ |
|---|---|---|---|
| 1024×768 | 125 × 122px | 40・34px | 435px |
| 1280×800 | 165 × 128px | 40・38px | 460px |
| 1280×700 | 165 × 106px | 40・26px | 370px |
| 1024×700 | 125 × 106px | 40・26px | 370px |

### 6.3 追加するトークン

| トークン | 値（案） | 内容 |
|---|---|---|
| `--font-size-chain-word` | `clamp(48px, min(5.4vw, 6.8vh), 72px)` | 前後のことば（1280×700 で文字の盤と 1 画面に収まるよう、高さにも合わせる。実装時に変更） |
| `--font-size-chain-target` | `calc(var(--font-size-chain-word) * 1.25)` | まん中のことば |
| `--letter-key-width-min` | `80px` | 文字のボタンの幅の目安。入らなければ間隔から先に縮める |
| `--letter-key-height` | `clamp(var(--board-item-min), 24vh - 62px, 128px)` | 高さ 600px 以上で 80px 以上 |
| `--letter-key-column-gap-max` | `40px` | 横の間隔の上限 |
| `--letter-key-row-gap` | `clamp(var(--board-gap-min), 12vh - 58px, 40px)` | 高さ 700px 以上で 24px 以上 |
| `--font-size-letter-key` | `clamp(var(--board-font-min), var(--letter-key-height) * 0.6, 64px)` | 80px のボタンで 48px |

縦向き・せまい画面では、次の値にする。

| トークン | 縦向き（`orientation: portrait`） | せまい画面（幅 599px 以下） |
|---|---|---|
| `--letter-key-height` | `clamp(80px, 11vh, 128px)` | `clamp(56px, 9vh, 80px)` |
| `--letter-key-row-gap` | `clamp(24px, 3.4vh, 40px)` | `clamp(16px, 2.6vh, 24px)` |
| `--font-size-letter-key` | 変えない | `clamp(28px, 9vw, 40px)` |

### 6.4 文字の盤（`LetterBoard`）

- 幅を測るコンテナ（`container-type: inline-size`）の中に、`--columns` 列のグリッドを置く。列は `minmax(0, 1fr)`
- 列の数：どの向きでも 6 列 × 3 段（清音 2 段・濁音 1 段）
- 横の間隔：`clamp(8px, (100cqw − 80px × 列数) ÷ (列数 − 1), 40px)`
- `BigButton` の `min-width`・`min-height`・`padding`・文字の大きさを上書きする（なかまはずれと同じく詳細度を上げる）
- 当たり判定を広げる量 `--hit-area-extra` は、盤の中では「8px」と「間隔の半分」の小さいほうにする。間隔 8px のときに、となりのボタンと当たり判定が重ならないようにするため
- 清音と濁音の段は色や見出しで分けない（並びだけで見つけられるため）

### 6.5 しりとり（`WordChain`）

- 「→」と後ろのことばを 1 つの組にして、`flex-wrap` で並べる。ことばの途中では改行しない（`white-space: nowrap`）
- いちばん長い組（からす → すみれ → れいぞうこ、計 11 文字）は、1024px で文字 52px・全体約 780px となり、枠の内側 898px に 1 列で入る
- □ は太い枠の四角（`--color-slot-bg` の地）にする。正解の文字が入ったら枠を正解の色にし、四角の形は残す（どこに入ったかが色以外でもわかる）。□ の大きさは変えない

### 6.6 ほかの端末

| 端末 | しりとり | ボタン（幅 × 高さ） | 1 画面に収まるか（ブラウザの実測） |
|---|---|---|---|
| タブレット縦向き（768×1024） | 縦に 3 行 | 86 × 113px | 収まる |
| 小さいタブレット縦向き（600×960） | 縦に 3 行 | 80 × 106px（横の間隔 14px） | 収まる |
| 小さいタブレット横向き（960×600） | 横 1 列 | 115 × 82px（縦の間隔 14px） | 収まる |
| スマートフォン縦向き（390×844） | 縦に 3 行 | 54 × 76px（横の間隔 8px） | 収まる |
| スマートフォン縦向き（360×640） | 縦に 3 行 | 49 × 58px（横の間隔 8px） | 115px スクロールする。しりとりと盤（計 446px）は同時に見える |
| スマートフォン横向き（640×360） | 2 行 | 80 × 48px | 194px スクロールする。盤（160px）は 1 画面に収まる |

- 縦に並べるときは「→ きつね」のように、矢印をことばの左に置く
- 48px までの縮小は、盤の中のボタンの例外（`elderly-ui.md`）を使う。基準の端末では使わない
- スクロールする端末では `useRevealInView` を使う。`retry` ではしりとりと盤、正誤が決まったらしりとりと「次へ」を画面に入れる。「次へ」は、しりとりのすぐ下に来るよう場所の上端に寄せる

### 6.7 トップ画面の絵（`ShiritoriPicture`）

- 自作の SVG（320 × 180）。上に「き □ ね」のマス 3 つ（まん中は空）、下に小さい文字のボタン「つ」「さ」「み」の 3 つを並べる
- 約束は `docs/design/game-picture.md` の 2.1 に従う

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | 30 問ある／まん中のことばが重ならない／すべてひらがな／まん中はちょうど 3 文字で、小さい文字・「ー」を含まない |
| | 前の最後の文字＝まん中の最初の文字、まん中の最後の文字＝後ろの最初の文字／「ん」で終わることばがない |
| | 正解が文字の一覧にある／`excludedLetters` に正解が入っていない |
| | ある問題の □ に別の文字を入れて、リストのほかのまん中のことばになる場合は、その文字が `excludedLetters` に入っている |
| | 文字の一覧：45・18 文字で重複なし。「を」「ぢ」「づ」を含まない |
| `createLetters`（全 30 問 × 複数のシード） | 18 個で重複なし／正解をちょうど 1 つ含む／`excludedLetters` を含まない／清音 12・濁音 6／五十音順 |
| `generateQuestions`（複数のシード） | 出題数どおり（1・5・10・15・30）／同じ問題が出ない／同じシードなら同じ結果／31 問・0 未満は `RangeError`／`PUZZLES` を書き換えない |
| `evaluateAttempt` | 1 回目の正解・2 回目の正解・1 回目の不正解・2 回目の不正解 |
| `ShiritoriPlay.test.ts` | はじめは 18 個とも押せ、□ は空で「次へ」は見えない |
| | 正解で □ に文字が入り、盤が見えなくなって「次へ」が出る。約 2 秒で自動で進む |
| | 1 回目の不正解で、その文字だけ灰色になり、正解はまだ見えない |
| | 2 回とも不正解で正解が □ に入り、自動では進まない。△ は消える |
| | `answer` は 1 問 1 回（1 回目の結果）、`finish` は 1 回だけ |
| | 続けて 2 つ押しても 1 つだけ判定する／見えないボタン・選びずみの文字に press が届いても何も起きない |
| 画面（ブラウザで確認） | 1024×768・1280×800・1280×700 でスクロールしない。6.6 の端末で横にはみ出さず、盤が 1 画面に収まる。30 問すべてで、ことばが枠からはみ出さない |

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 数を減らした分、問題がやさしくなる | 試用で押しまちがいがなく、やさしすぎるとわかれば `PLAIN_LETTER_COUNT`・`VOICED_LETTER_COUNT` を増やす（24 個なら 8 列 × 3 段。列の数と大きさのトークンも見直す） |
| 実機の高さがブラウザの実測より小さい | ボタンの高さと間隔は画面の高さに合わせて縮むので、高さ 600px までは 80px 以上のまま収まる |
| 「出さない文字」の見落としで、ほかの正しいことばができる | テストで見つけられるのはリストの中のことばだけなので、要件書 5.2 をセラピストが確認する。見つかれば `excludedLetters` に足すだけで直せる |
| スマートフォンの縦向きは横の間隔が 8px で、となりを押しまちがえやすい | ボタンを縦に長くし、1 回目の不正解でも選び直せるようにする。押しまちがいが多ければ 3 列 × 6 段にする |
| ○ が完成したことばに重なる | 記号は線だけで下の文字が透ける。不正解の △ は少しで消す |
| 「ぢ」「づ」を出さないことは要件書に書かれていない | 迷わせないための設計上の判断。要件書 4.2 を直すときに一緒に書く |
