# 設計書：絵あわせ（`picture-match`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/picture-match.md`
- 状態：確定（2026-12-22 実装。設計からの変更は 9 章）

## 0. 前提

### 0.1 要件書の確認事項の扱い

#5〜#12 は、ユーザーが案を見たうえで設計へ進んだため、**案のとおり** として設計する。

| # | 内容 | 設計での扱い |
|---|---|---|
| 5 | ちがう絵のときに △ を出さない | `AnswerFeedback` は全部そろったときの ○ だけに使う |
| 6 | ちがう絵の 2 まいを約 2 秒見せる | `MISMATCH_SHOW_MS = 2000` |
| 7 | 出題数は 1問／3問／5問 | `QUESTION_COUNTS = [1, 3, 5]` |
| 8 | 絵は端末の絵文字 | `data.ts` の `emoji`。`--font-family-emoji` で表示する |
| 9 | トップ画面の絵はカード 4 まい | `PictureMatchPicture.vue` |
| 10 | 絵の下に名前を書く | 全レベルで 28px 以上 |
| 11 | 向きを変えたら並べ直してよい | 縦と横を入れかえるだけにし、となりどうしの関係を保つ（6.2） |
| 12 | 助けのボタンは置かない | なし |

### 0.2 設計で決めたこと（要件書に足りない・ちがう点）

| 内容 | 理由 |
|---|---|
| 「おぼえた」は、問題が出てから 1.5 秒間は灰色（押せない）にする | 前の問題の「次へ」と同じ場所に出るため、2 回押しで絵を見ないまま裏に返るのを防ぐ。一度返すと見直せないので、ほかのボタンより慎重にする |
| 全部そろったときの読み上げは「正解です」（要件書は「できました！」） | 共通部品 `AnswerFeedback` の文言をそのまま使い、数字タッチなどとそろえる |
| 1 まい目をめくったとき、絵の名前を読み上げる | 要件書に書かれていないが、読み上げで使う方にめくった絵を伝えるため |
| 指示文が変わっても、カードの位置と大きさを変えない | 1 行と 2 行で上の段の高さが変わると、おぼえた場所がずれて見えるため（2.2） |

読み上げの 2 点は、`/implement` の最初に要件書へ反映する。

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/picture-match/index.ts` | 新規 | ゲームの定義 `pictureMatchGame` |
| `src/games/picture-match/types.ts` | 新規 | 型（3 章） |
| `src/games/picture-match/constants.ts` | 新規 | レベルの設定・出題数・時間・指示文 |
| `src/games/picture-match/data.ts`・`data.test.ts` | 新規 | 絵の一覧 22 個、一緒に出さない組。その検証 |
| `src/games/picture-match/logic.ts`・`logic.test.ts` | 新規 | 問題生成・めくったときの判定。テストを先に書く |
| `src/games/picture-match/PictureMatchPlay.vue`・`.test.ts` | 新規 | 問題画面の進行 |
| `src/games/picture-match/PictureMatchPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/picture-match/components/PictureMatchBoard.vue`・`.test.ts` | 新規 | カードの盤 |
| `src/games/index.ts` | 変更 | `GAMES` の最後に登録する（「おまかせ」の対象にも自動で入る） |
| `src/components/QuestionFrame.vue`・`.test.ts` | 変更 | 任意の prop `reserveInstruction` を足す（2.2） |
| `src/assets/styles/tokens.css` | 変更 | 絵あわせのトークン（6.4） |
| `docs/requirements/picture-match.md` | 変更 | 確認事項 #5〜#12 の回答と、0.2 の内容を反映 |
| `docs/design/game-picture.md` | 変更 | 2.2 の表に絵あわせの行を足す |
| `docs/licenses.md` | 変更 | 端末の絵文字の説明に、絵あわせの絵を足す |

共通の型・`GamePlayView`・共通画面は変更しない。

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── PictureMatchPlay.vue … 進行・タイマー・通知
    └── QuestionFrame（共通）
        ├── [default] PictureMatchBoard.vue … カードを並べて表示する
        │   ├── めくれる裏のカード → BigButton（共通。primary）
        │   └── それ以外のカード   → div（表・そろった・めくれない裏）
        │   ＋ 読み上げ用の文（sr-only・role="status"）
        ├── [feedback] AnswerFeedback（共通）… 全部そろったときの ○
        └── [answer]   BigButton（共通）… 「おぼえた」（accent）／「次へ」「結果を見る」（primary）
```

- 盤は表示とタップの通知だけを受け持つ。同じ絵かどうかは `logic.ts` が判定する
- **めくれないときのカードはボタンにしない**（順番おぼえと同じ）。ちがう絵の 2 まいを見せている間は、残りの裏のカードも影のない平らな `div` にする。押せそうなのに反応しない、という状態を作らない
- `BigButton` と `div` は同じ大きさ・同じ位置にし、切り替わっても動かないようにする
- 押下表示と連打防止は `BigButton`（`useTapGuard`）に任せる

### 2.1 再利用するもの

| もの | 使い方 |
|---|---|
| `useAutoNext` | 全部そろったら約 2 秒で次へ進む |
| `useGameSession().paused` | 「やめる」の確認中は、カードを裏に戻すタイマーを止める |
| `useRevealInView` | スマートフォンで、盤・○・「次へ」を画面に入れる |
| `src/utils/random.ts` の `shuffle` | 絵を選ぶ・カードを並べる |

### 2.2 `QuestionFrame` に足す機能

`reserveInstruction?: string`：この文が入る高さを、指示文の場所に先に取っておく。

- 指示文と同じ場所に、同じ文字の設定の文を `visibility: hidden`・`aria-hidden="true"` で重ねる（CSS Grid の同じマスに置く）。高いほうに合わせて高さが決まる
- 絵あわせでは、いちばん長い「おなじ えを 2まい めくってください」を渡す
- 共通部品に足すのは、上の段の高さを `QuestionFrame` が持っていて、ゲーム側からは固定できないため
- 省略したときは要素を増やさない。ほかのゲームの見た目は変わらない

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `PictureMatchPlay` | `GamePlayProps`（共通） | `GamePlayEmits`（共通） |
| `PictureMatchBoard` | `cards: readonly MatchCard[]`、`views: readonly CardView[]`（`cards` と同じ順）、`cols: number`・`rows: number`（横向きのとき）、`interactive: boolean` | `flip: [cardId: number]` |
| `PictureMatchPicture` | なし | なし |

## 3. 型定義

```ts
export type PictureMatchLevelId = 'easy' | 'normal' | 'hard'

export interface PictureMatchLevelSetting {
  /** 絵の種類（組の数）。カードはこの 2 倍 */
  readonly pairs: number
  /** 横向きのときの並び。縦向きでは入れかえる */
  readonly cols: number
  readonly rows: number
}

export interface PictureItem {
  /** 英字の ID（kebab-case） */
  readonly id: string
  /** 画面に出す名前（ひらがな 3 文字まで） */
  readonly name: string
  /** 端末の絵文字フォントで表示する */
  readonly emoji: string
}

export interface MatchCard {
  /** 並び順（0 から） */
  readonly id: number
  readonly item: PictureItem
}

export interface MatchQuestion {
  readonly cards: readonly MatchCard[]
}

/** めくっている途中の状態 */
export interface MatchState {
  /** 表にしている、まだそろっていないカードの ID（0〜2 まい） */
  readonly open: readonly number[]
  /** そろった絵の ID */
  readonly matched: readonly string[]
}

export type FlipResult =
  /** めくれないカード（表のカード・2 まい見せている間・存在しない ID） */
  | { readonly kind: 'ignored' }
  /** opened：1 まい目／matched：そろった／cleared：全部そろった／mismatched：ちがう絵 */
  | {
      readonly kind: 'opened' | 'matched' | 'cleared' | 'mismatched'
      readonly state: MatchState
    }

/** カードの見た目 */
export type CardView = 'back' | 'open' | 'matched'
```

## 4. ゲームロジック（純粋関数）の仕様

### 4.1 定数（`constants.ts`）

| 定数 | 値 |
|---|---|
| `LEVEL_SETTINGS` | easy：3 組・3×2／normal：4 組・4×2／hard：6 組・4×3（横×縦） |
| `QUESTION_COUNTS` | `[1, 3, 5]` |
| `MISMATCH_SHOW_MS` | `2000`（ちがう絵の 2 まいを見せる時間） |
| `MEMORIZE_LOCK_MS` | `1500`（「おぼえた」を押せるようにするまで） |
| `INSTRUCTION_MEMORIZE` | えの ばしょを おぼえてください |
| `INSTRUCTION_FLIP` | おなじ えを 2まい めくってください |

### 4.2 関数（`logic.ts`）

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toPictureMatchLevel` | `level: string \| null` | `PictureMatchLevelId` | 知らない値・`null` は `'easy'` |
| `isConflicting` | `a: string, b: string` | `boolean` | 一緒に出さない組か。順番は問わない |
| `pickItems` | `count, excludedIds, random` | `PictureItem[]` | 下の手順。足りなければ `RangeError` |
| `generateQuestions` | `level, count, random = Math.random` | `MatchQuestion[]` | `count` が負・小数なら `RangeError`、0 なら空。前の問題の絵を `excludedIds` に渡す |
| `initialState` | なし | `MatchState` | `open`・`matched` とも空 |
| `flipCard` | `question, state, cardId` | `FlipResult` | 下の表 |
| `closeOpenCards` | `state` | `MatchState` | `open` を空にする。`matched` はそのまま |
| `cardViews` | `question, state` | `CardView[]` | そろった絵は `matched`、`open` にあれば `open`、ほかは `back` |

**`pickItems` の手順**：`excludedIds` を除いた絵をシャッフルし、前から見て、選んだ絵と `isConflicting` でなければ選ぶ。`count` 個になったら終わる。

- やり直しなしで必ず足りる。22 個のうち、どの組にも入らない絵が 14 個ある。前の問題で最大 6 個を除いても 8 個残り、むずかしいの 6 個を上回る

**`flipCard` の結果**

| 条件（上から順に見る） | `kind` | 新しい状態 |
|---|---|---|
| ID がない／`open` が 2 まい／すでに `open`／すでにそろった絵 | `ignored` | なし |
| `open` が 0 まい | `opened` | `open` に足す |
| 1 まい目とちがう絵 | `mismatched` | `open` が 2 まいになる |
| 同じ絵で、全部の組がそろった | `cleared` | `open` を空にし、`matched` に足す |
| 同じ絵で、まだ残っている | `matched` | 同上 |

### 4.3 絵の一覧（`data.ts`）

- `PICTURE_ITEMS`：要件書 5.1 の 22 個
- `CONFLICTING_PAIRS`：要件書 5.2 の 6 組（りんご・みかん／りんご・もも／もも・さくら／いぬ・ねこ／いぬ・うし／ねこ・うさぎ）を ID の組で持つ
- ☂️・✂️ は、白黒の記号で出ないようカラー表示の指定（U+FE0F）を付ける（てんびんと同じ）
- てんびんの一覧とは共有しない。あちらは重さを持ち、名前の長さの決まりもちがう（じどうしゃ など）

## 5. 画面の進行と状態管理

### 5.1 段階

```ts
type Phase = 'memorizing' | 'flipping' | 'cleared'
```

```
memorizing ──「おぼえた」──▶ flipping ──全部そろった──▶ cleared
     ▲                       │    ▲                     │
     │                       └────┘                     │
     │              ちがう絵：2 秒後に裏へ戻す             │
     └──────────「次へ」、または約 2 秒で自動 ─────────────┘
                                  （最後の問題は finish）
```

| 段階 | 指示文 | カード | 下の段 |
|---|---|---|---|
| `memorizing` | `INSTRUCTION_MEMORIZE` | 全部 `open`。押せない | 「おぼえた」。はじめの 1.5 秒は `disabled` |
| `flipping` | `INSTRUCTION_FLIP` | `cardViews` のとおり。`open` が 2 まいの間は `interactive = false` | なし（高さは残す） |
| `cleared` | `INSTRUCTION_FLIP` | 全部 `matched`。○ を重ねる | 「次へ」／「結果を見る」 |

### 5.2 `PictureMatchPlay` の状態

| 状態 | 内容 |
|---|---|
| `questions`・`index`・`finished` | ほかのゲームと同じ |
| `phase` | 上の 3 つ |
| `state` | `MatchState` |
| `canStart` | 「おぼえた」を押せるか |
| `announcement` | 読み上げ用の文 |

### 5.3 タイマー

- **裏に戻す**：「`flipping` で、`open` が 2 まいで、`paused` ではない」を computed にして監視する。`true` になったら `MISMATCH_SHOW_MS` 後に `closeOpenCards`。`false` になったら取り消す。「やめる」の確認を閉じると、最初から 2 秒数え直す（`useAutoNext` と同じ作り）
- **「おぼえた」を押せるようにする**：問題が出るたびに `canStart = false` にし、`MEMORIZE_LOCK_MS` 後に `true` にする
- どちらも、画面が外れたら `onScopeDispose` で止める

### 5.4 通知・読み上げ・スクロール

- `answer(true)`：`cleared` になったときに 1 回だけ。`answer(false)` は出さない
- `finish`：最後の問題で 1 回だけ（`finished` で防ぐ）
- 読み上げ（`announcement`）：
  - `opened`：「りんご」
  - `matched`：「りんごが そろいました」
  - `mismatched`：「りんごと かさ でした」
  - `cleared`：空にし、`AnswerFeedback` の「正解です」に任せる
- スクロール（基準の端末では動かない）：
  - 問題が出たとき：いちばん上から（`QuestionFrame` の動き）
  - 「おぼえた」を押したとき：盤全体を画面に入れる（`instant`）
  - `cleared`：○ と「次へ」を画面に入れる（`prefer: 'bottom'`）

### 5.5 Pinia との関わり

ストア・`sessionStorage`・ルーターは直接触らない。集計・記録・画面の移動は `GamePlayView` が行う。`scoreLabel` は「クリア」。

## 6. 画面レイアウト（上から下への配置）

```
┌──────────────────────────────────────────────────┐
│ [2問目／3問]  おなじ えを 2まい           [やめる] │
│               めくってください                     │
├──────────────────────────────────────────────────┤
│    ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐        │
│    │  🍎  │  │ ┌──┐ │  │ ┌──┐ │  │  ☂️  │        │
│    │りんご│  │ └──┘ │  │ └──┘ │  │ かさ │        │
│    └──────┘  └──────┘  └──────┘  └──────┘        │
│       （むずかしいは 4 × 3）                       │
├──────────────────────────────────────────────────┤
│        [ おぼえた ] → なし → [ 次へ ]              │
└──────────────────────────────────────────────────┘
```

### 6.1 カードの見た目

| 状態 | 見た目 |
|---|---|
| 裏（めくれる） | `BigButton` の `primary`（青地・下の影）。内側に白い線の四角の模様 |
| 裏（めくれない） | 同じ青地と模様。影なし |
| 表（`open`） | 白地・灰色の枠 3px。上に絵、下に名前 |
| そろった（`matched`） | 正解の色の太い枠 6px・うすい緑の地。絵と名前はそのまま（薄くしない） |

- 太い枠はカードの内側に描き、カードの大きさを変えない
- 表と裏はパッと切り替える。回る動きは付けない
- 読み上げ：裏は「〇ばんめの カード、うらむき」、表は名前、そろったカードは「（名前）、そろいました」。絵文字は `aria-hidden`

### 6.2 並べ方

- 横向き：`cols` 列で、左上から右へ並べる
- 縦向き（`orientation: portrait`）：列と段の数を入れかえ、`grid-auto-flow: column` で上から下へ並べる。CSS だけで行う
  - 向きを変えたとき、カードの縦と横が入れかわるだけになる。**となりどうしだったカードは、となりどうしのまま** で、左上と右下のカードは動かない

### 6.3 カードの大きさ

盤の置き場所を `container-type: size` にして、置き場所の大きさから決める。`--cols`・`--rows` は、縦向きでは入れかえた値を使う。

```css
.board-area {
  /* 中身が高さを持たないので、最小の高さを flex-basis にも入れる（数字タッチと同じ） */
  --area-min-height: min(
    var(--rows) * var(--picture-match-card-min-height) + (var(--rows) - 1) * var(--space-m),
    var(--board-max-height)
  );
  flex: 1 0 var(--area-min-height);
  min-height: var(--area-min-height);
  align-self: stretch;
  container-type: size;
}
.board {
  /* 間隔：ふだんは 40px。入らないときだけ 8px まで狭くする */
  --gap-x: clamp(
    var(--board-gap-min),
    (100cqw - var(--cols) * var(--picture-match-card-min-width)) / (var(--cols) - 1),
    var(--picture-match-gap)
  );
  --gap-y: /* 同じ式を cqh・rows・card-min-height で */;
  --fit-w: calc((100cqw - var(--gap-x) * (var(--cols) - 1)) / var(--cols));
  --fit-h: calc((100cqh - var(--gap-y) * (var(--rows) - 1)) / var(--rows));
  /* 細長くなりすぎないよう、縦横の比を 1.3 倍までにする */
  --card-w: min(var(--fit-w), var(--fit-h) * 1.3, var(--picture-match-card-max));
  --card-h: min(var(--fit-h), var(--fit-w) * 1.3, var(--picture-match-card-max));
}
```

- 名前の文字：`clamp(--board-font-min, min(カードの幅 × 0.28, カードの高さ × 0.2), --font-size-heading)`。行の高さは 1.2
- 絵文字：`min(カードの高さ × 0.5, カードの幅 × 0.6)`
- 当たり判定の広げ方：`min(--hit-area-extra, 狭いほうの間隔 × 0.4)`。となりのカードと重ならない

### 6.4 追加するトークン（`tokens.css`）

| トークン | 値 | 用途 |
|---|---|---|
| `--picture-match-card-min-width` | `96px` | ひらがな 3 文字（28px × 3 ＝ 84px）と枠が入る幅 |
| `--picture-match-card-min-height` | `88px` | 絵（44px）・名前（34px）・枠（6px）が入る高さ |
| `--picture-match-card-max` | `220px` | カードが大きくなりすぎないための上限 |
| `--picture-match-gap` | `calc(var(--hit-area-extra) * 2 + var(--space-m))`（40px） | 広げた当たり判定どうしの間が 24px 残る間隔 |

色は既存のトークンを使う。

### 6.5 収まることの見積もり

基準の端末で使える広さは、順番おぼえの設計書 6.2 の計測値（指示文 2 行・下の段がボタン 1 つ分）を使う。

| 画面 | レベル | 置き場所（幅 × 高さ） | 間隔（横・縦） | カード（幅 × 高さ） |
|---|---|---|---|---|
| 1024×768 | やさしい 3×2 | 898 × 455 | 40・40 | 220 × 約 207 |
| 1024×768 | ふつう 4×2 | 898 × 455 | 40・40 | 約 194 × 207 |
| 1024×768 | むずかしい 4×3 | 898 × 455 | 40・40 | 約 162 × 125 |
| 1280×800 | むずかしい 4×3 | 1136 × 458 | 40・40 | 約 163 × 126 |
| 640×360（スマートフォン横） | むずかしい 4×3 | 約 570 × 312 | 40・24 | 約 112 × 88 |
| 360×640（スマートフォン縦） | むずかしい 3×4 | 約 314 × 424 | 13・24 | 約 96 × 88 |

- 基準の端末では、どのレベルもスクロールなしで収まり、カードは 80px 以上、間隔は 24px 以上
- ブラウザのバーで高さが 640px ほどに減っても、むずかしいの最小の高さは 312px（88 × 3 ＋ 24 × 2）で、置き場所の見積もり約 335px に入る
- スマートフォンでは画面全体は縦にスクロールするが、盤は 1 画面に収まる（最小の高さが `--board-max-height` 以下）。小さい画面でもカードは 80px を下回らず、狭くなるのは間隔だけ

### 6.6 トップ画面の絵（`PictureMatchPicture.vue`）

`viewBox="0 0 320 180"` の SVG。縦長のカードを横に 4 まい並べ、1・3 まい目を表（白地に 🍎）、2・4 まい目を裏（青地に白い線の四角）にする。小さいので名前は書かない。

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.test.ts` | ID・名前・絵文字が重ならない／名前がひらがな 1〜3 文字／一緒に出さない組の ID が一覧にある／どの組にも入らない絵が、むずかしいの組の数の 2 倍以上ある（`pickItems` が必ず足りる条件） |
| `toPictureMatchLevel` | 3 つの ID はそのまま。`null`・知らない値は `easy` |
| `pickItems` | 個数どおり・重ならない・除いた絵が入らない・一緒に出さない組が入らない。足りないと `RangeError` |
| `generateQuestions` | シード 1〜200 × 各レベル × 5 問で：カードの枚数／同じ絵がちょうど 2 まい／ID が並び順／続く 2 問で同じ絵がない。同じシードで同じ結果。0 は空、負・小数は `RangeError` |
| `flipCard` | 4.2 の表のすべて。同じカードを 2 回めくると `ignored`。引数を書き換えない |
| `closeOpenCards`・`cardViews` | そろったカードは残り、めくったカードだけ裏に戻る |
| `LEVEL_SETTINGS` | `cols × rows ＝ pairs × 2` |
| `QuestionFrame` | `reserveInstruction` を渡すと見えない文が出て、読み上げの対象にならない。省略すると出ない |
| `PictureMatchBoard` | 裏のカードを押すと `flip` に ID が出る／`interactive` でないとボタンがない／裏のカードの読み上げに絵の名前が入らない |
| `PictureMatchPlay` | 下のとおり（`vi.useFakeTimers()`） |

`PictureMatchPlay` で確かめる流れ：

- はじめは全部が表。「おぼえた」は 1.5 秒間押せず、押すと全部が裏になる
- ちがう絵：2 秒間は 2 まいとも表でほかのカードを押せず、そのあと裏に戻る。△ は出ない
- ちがう絵を見せている間に `paused` になると戻らず、解除から 2 秒で戻る
- 同じ絵：時間がたっても表のまま
- 1 まい目だけめくったまま時間がたっても、裏に戻らない
- 全部そろうと ○ と「次へ」が出て、`answer(true)` が 1 回だけ出る。2 秒で次の問題へ進む
- 最後の問題では `finish` が 1 回だけ出る（ボタンと自動が重なっても 1 回）

画面の確認：1024×768・1280×800・800×1280・360×640・640×360 で、各レベルの大きさとはみ出しを測る。「おぼえた」を押す前後で、カードの位置が動かないことも測る。

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 「おぼえた」をまちがえて押すと、絵を見直せない | 1.5 秒の待ちで 2 回押しを防ぐ。めくれば必ず進める。困る様子があれば「もう一度見る」を足す（要件 #12 の見直し） |
| 2 秒ではおぼえきれない、または待つのが長い | `MISMATCH_SHOW_MS` だけで調整できる。試用で様子を見る |
| スマートフォンの縦向きでは、「おぼえた」がスクロールしないと見えないことがある | 指示文を先に読めるよう、いちばん上から表示する。画面全体のスクロールは要件の範囲内 |
| 途中で向きを変えると、場所の記憶がずれる | 縦と横の入れかえだけにして、となりどうしの関係を保つ（6.2）。向きの固定はしない |
| 端末によって絵文字の見た目がちがう | 名前を必ず書く。対象は Android の Chrome だけなので差は小さい。実機で見分けにくい絵は `CONFLICTING_PAIRS` に足すか、差し替える |
| `QuestionFrame` の変更が、ほかのゲームに影響する | 任意の prop にし、省略時は要素を増やさない。既存のテストで確かめる |
| 続けて速くめくると、押したカードが無視されることがある（`useTapGuard` の約 0.5 秒） | 誤タップ防止を優先する。時間は測らないので、急ぐ必要はない |

## 9. 設計からの変更（2026-12-22）

| 変更 | 理由 |
|---|---|
| Chrome のヘッダーで低くなったタブレットの横向き（`responsive-layout.md` 10 章）では、`--picture-match-card-min-height` を 88px → **80px** にする | 設計のあとに基準へ加わった画面。960×517 では盤に使える高さが約 295px で、88px のままだと 312px 必要になり、スクロールになるため（ユーザー了承済み） |
| この区分では、カードの間隔の上限が 32px になる（`--hit-area-extra` が 4px のため）。24px は下回らない | 共通のトークンの値に合わせる |
| 「次へ」「結果を見る」の文言は `useNextLabel` で決める | 「おまかせ」の中では、おまかせ全体の最後だけ「結果を見る」にするため |
