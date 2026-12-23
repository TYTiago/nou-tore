# 設計書：まちがいさがし（`spot-the-difference`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/spot-the-difference.md`（確定。確認事項 #1〜#18 回答済み）
- 状態：確定

## 0. 前提

- 絵はユーザーが Gemini の画像生成で作った 72 組（各レベル 24 組）。元の JPEG は 1344×756 で、1 まいに A・B のパネル（枠線つき）とタイトル・「まちがいは ○つ あるよ！」の文字が入っている
- ゲームでは A・B のパネルを別々の画像に切り出して軽くする（WebP）。元の JPEG はリポジトリに入れない（要件書 #6・#14）
- ちがいの一覧は要件書 10 章（やさしい 3〜5／ふつう 5〜6／むずかしい 7〜12）。当たりの範囲は実装のときに Claude が A・B の差分から作り、確認用の画像でユーザーが確かめる（#16）
- 遊び方は「タップで見つける」。ちがいではない所をタップしても何も起きない。「こたえを 見る」を押さずにぜんぶ見つけたら「クリア」（#1・#5・#8）

## 1. 作成・変更するファイル一覧

### 1.1 プログラム

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/spot-the-difference/types.ts` | 新規 | レベル・絵の組（問題）・ちがい・タップの結果の型（3 章） |
| `src/games/spot-the-difference/constants.ts` | 新規 | 出題数・レベルごとのちがいの数の範囲・当たりの範囲の広げ方・文言・画像の置き場所 |
| `src/games/spot-the-difference/data.ts` | 新規 | 72 組の絵の組とちがいの一覧（位置・大きさ）。`PUZZLES` |
| `src/games/spot-the-difference/logic.ts` | 新規 | 出題・当たり判定・数の表記などの純粋関数（4 章） |
| `src/games/spot-the-difference/logic.test.ts` | 新規 | logic のテスト（先に書く） |
| `src/games/spot-the-difference/data.test.ts` | 新規 | 問題データの検査（数・範囲・重なり・画像ファイルがあるか） |
| `src/games/spot-the-difference/index.ts` | 新規 | ゲームの定義（`spotTheDifferenceGame`） |
| `src/games/spot-the-difference/SpotTheDifferencePlay.vue` | 新規 | 問題画面 |
| `src/games/spot-the-difference/SpotTheDifferencePlay.test.ts` | 新規 | 問題画面の流れのテスト（7 章） |
| `src/games/spot-the-difference/components/SpotPictures.vue` | 新規 | A・B の 2 まいを並べる置き場所。画面に合わせた大きさの計算（6 章） |
| `src/games/spot-the-difference/components/SpotPicture.vue` | 新規 | 1 まいの絵と ○ の印。タップした位置を絵の中の割合で知らせる |
| `src/games/index.ts` | 変更 | `GAMES` に `spotTheDifferenceGame` を追加（お金の計算の後。はこを かぞえようが先に入っていればその後） |
| `src/assets/styles/tokens.css` | 変更 | まちがいさがしのトークン（印の色・太さ、絵の最小の高さ、2 まいの間） |
| `vite.config.ts` | 変更 | `workbox.globPatterns` に `webp` を足し、絵をオフラインでも出す |

### 1.2 画像・素材

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `public/img/spot-the-difference/<easy\|normal\|hard>/<1〜6>-a.webp` | 新規（18） | A のパネルの切り出し（1.4 の決まりで作る） |
| `public/img/spot-the-difference/<easy\|normal\|hard>/<1〜6>-b.webp` | 新規（18） | B のパネルの切り出し |
| `public/img/spot_the_difference/`（元の JPEG） | 移動 | `originals/spot_the_difference/` に移す（公開されないよう `public/` から外す。消さない） |
| `.gitignore` | 変更 | `originals/` を足す（元の JPEG をリポジトリに入れない） |
| `docs/licenses.md` | 変更 | 「まちがいさがしの絵（18 組）／`public/img/spot-the-difference/`／ユーザーが Gemini（Google）の画像生成で作成／Google は生成物の所有権を主張しない（Gemini の規約）／2026-12-22」を追加 |

### 1.3 文書・ルール

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `.claude/rules/elderly-ui.md` | 変更 | 「ゲームの盤（…）は、どの端末でも 1 画面に収める」の一覧に「まちがいさがしの 2 まいの絵」を足す（全体要件 3.1.1 と合わせる） |
| `.claude/skills/add-game/SKILL.md` | 変更なし | — |

- 切り出し・WebP への変換・当たりの範囲の確認用の画像は、実装のときにスクラッチパッドの使い捨てのスクリプト（ImageMagick）で作る。スクリプトはリポジトリに入れない（元の JPEG がリポジトリにないため、入れても動かせない）。切り出した範囲は `data.ts` の各組のコメントに残す（作り直すときのため）

### 1.4 画像の切り出しの決まり（実装で使う）

1. A のパネルの範囲を決める：枠線の外側（線を含む）と、パネルの「A」の印（枠の上にかかる丸・枠の上の文字・枠の中の左上の四角）を **欠けずに** 含む最小の長方形。B は同じ大きさで、A から右へずらした所（ずれは画像ごとに 648〜658px。付録 A）
2. A と B は **同じ幅・高さ** で切り出す（同じ所をタップしたら同じ物に当たるように）。2 つのパネルの大きさが 1〜2px ちがうときは小さいほうに合わせる
3. 範囲の中にタイトルや「まちがいは ○つ あるよ！」の文字の一部が入る場合は、その部分を周りの背景の色（無地）で塗りつぶす（例：normal/2 は「A」の印の右に文字がかかる）
4. 拡大はしない（元の大きさのまま。おおよそ 620〜640 × 490〜600px）。WebP（画質 80 前後）で保存し、1 まい 120KB 以下・全部で 4MB 以下を目安にする
5. 「A」「B」の印は絵の一部として残す（ゲームの側では A・B の見出しを描かない。印の形が絵ごとに少しちがうが、どれも A・B がはっきり読める）

## 2. コンポーネント構成

```
SpotTheDifferencePlay.vue
├── QuestionFrame（共通）……指示文「ちがう ところを タッチしよう」
│   ├── （default）
│   │   ├── p.count ……「ちがいは 5つ」「みつけた 2 / 5」（aria-live）
│   │   └── SpotPictures ……A・B の置き場所（container-type: size）
│   │       ├── SpotPicture（A）……img＋SVG の印
│   │       └── SpotPicture（B）
│   ├── #feedback ── AnswerFeedback（共通）……ぜんぶ見つけた ○（こたえを見たときは出さない。要件書 #21）
│   └── #answer ── BigButton（共通）……「こたえを 見る」→「次へ」「結果を見る」
└── ConfirmDialog（共通）……「こたえを 見ますか？」（見る／もどる）
```

- 新しい共通部品は作らない。正誤の表示（`AnswerFeedback`）・確認ダイアログ（`ConfirmDialog`）・ボタン（`BigButton`）・問題の枠（`QuestionFrame`）をそのまま使う
- `useRevealInView`（共通）：クリア・こたえを見たあと、正誤の記号と「次へ」が画面の外なら見える所までスクロールする（スマートフォン）
- `useTapGuard` は絵のタップには使わない（見つけたらすぐ ○ が出ることが押した反応になり、続けて別の所を探せるようにするため。同じちがいを何度押しても数は増えないので、連打の害がない）。ボタンは `BigButton` の中で使われる

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `SpotTheDifferencePlay` | `GamePlayProps`（`level`・`questionCount`） | `GamePlayEmits`（`answer`・`finish`） |
| `SpotPictures` | `puzzle: SpotPuzzle`、`foundIds: readonly string[]`、`revealed: boolean`、`disabled: boolean` | `tap: [point: RelativePoint]` |
| `SpotPicture` | `src: string`、`alt: string`、`width: number`、`height: number`、`found: readonly RelativeRect[]`、`missed: readonly RelativeRect[]`、`disabled: boolean` | `tap: [point: RelativePoint]` |

- `SpotPictures` は A・B に同じ `found`（見つけたちがいの範囲）と `missed`（`revealed` のときだけ、まだ見つけていないちがいの範囲）を渡す。どちらの絵のタップも同じ `tap` で親に上げる（A・B は同じ座標なので区別しない）
- `SpotPicture` はタップ（`click`）の位置を、絵の表示の枠（`getBoundingClientRect()`）に対する割合（0〜1）にして知らせる。変換は `logic.ts` の `toRelativePoint`。`disabled` のときは何もしない
- `click` を使う（指・タッチペン・マウスのどれでも動く。スマートフォンで画面を指でスクロールしたときは `click` が出ないので、スクロールでちがいを「見つけた」にならない）。`touch-action` は変えない（絵の上からも画面をスクロールできる）

## 3. 型定義

```ts
// src/games/spot-the-difference/types.ts
import type { Point } from '@/utils/pointer'

export type SpotLevelId = 'easy' | 'normal' | 'hard'

/** 絵の中の位置（絵の幅・高さに対する割合 0〜1。左上が 0,0） */
export type RelativePoint = Point

/** 絵の中の長方形（割合 0〜1） */
export interface RelativeRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** ちがい 1 つ */
export interface SpotDifference {
  /** 組の中で重ならない ID（例：'cat'） */
  readonly id: string
  /** どこが何にちがうか（要件書 10 章の文。画面には出さない。データの確認とテストの失敗の表示に使う） */
  readonly label: string
  /** ちがう物を囲む長方形（○ の印はこれを囲む。当たりの範囲はこれを広げて作る） */
  readonly area: RelativeRect
}

/** 絵の組 1 つ（1 問） */
export interface SpotPuzzle {
  /** 例：'easy-1'（レベルと元の画像の番号） */
  readonly id: string
  readonly level: SpotLevelId
  /** 場面（例：'和室でお茶とおだんご'）。絵の代わりの文（alt）に使う */
  readonly scene: string
  /** 画像のパス（BASE_URL からの相対。例：'img/spot-the-difference/easy/1-a.webp'） */
  readonly imageA: string
  readonly imageB: string
  /** 切り出した画像の大きさ（px。A・B 同じ）。縦横の比に使う */
  readonly width: number
  readonly height: number
  readonly differences: readonly SpotDifference[]
}

/** 絵をタップした結果 */
export type SpotTapResult =
  /** ちがいではない所（何も起きない） */
  | { readonly kind: 'miss' }
  /** もう見つけたちがい（何も起きない） */
  | { readonly kind: 'already'; readonly id: string }
  /** 新しく見つけた。cleared：これでぜんぶ見つけた */
  | { readonly kind: 'found'; readonly id: string; readonly foundIds: readonly string[]; readonly cleared: boolean }
```

- 画面の状態（`SpotTheDifferencePlay` の中だけ）：`type Phase = 'searching' | 'cleared' | 'revealed'`、`foundIds: string[]`、`confirmOpen: boolean`、`finished: boolean`

## 4. ゲームロジック（純粋関数）の仕様

`logic.ts` は Vue・DOM に依存しない。座標はすべて絵に対する割合（0〜1）。

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toSpotLevel` | `level: string \| null` | `SpotLevelId` | `'normal'`・`'hard'` はそのまま、それ以外は `'easy'`（すうじタッチと同じ） |
| `generateQuestions` | `level: SpotLevelId`、`count: number`、`random: RandomFn = Math.random`、`puzzles: readonly SpotPuzzle[] = PUZZLES` | `SpotPuzzle[]` | そのレベルの組から `count` 組を **重ならないように** ランダムに選ぶ（`sample` を使う）。`count` がそのレベルの組の数より多いときは組の数だけ返す（各組 1 回まで）。`count` が 0 以下・整数でないときは `RangeError` |
| `hitRect` | `area: RelativeRect` | `RelativeRect` | 当たりの範囲。`area` を上下左右に `HIT_PADDING`（幅 0.02・高さ 0.025）ずつ広げ、さらに幅 `MIN_HIT_WIDTH`（0.16）・高さ `MIN_HIT_HEIGHT`（0.18）より小さければ中心を変えずにそこまで広げる。絵の外（0 未満・1 より大）にはみ出す分は切る |
| `findDifferenceAt` | `differences: readonly SpotDifference[]`、`point: RelativePoint` | `SpotDifference \| null` | ①押した所がちがう物そのもの（`area`）の中なら、その物（いくつもあれば `area` の小さいほう。敷物の上のバンダナなど）。②物の外でも `hitRect` に入れば、**当たりの範囲がいちばん小さいもの**。どちらも面積が同じなら中心に近いほう。どれにも入らなければ `null`（①は 2026-12-22 ユーザー了承で追加。hard/2 の漁船のすぐ下のカモメのように、小さい物の広げた範囲にとなりの物を取られないため） |
| `evaluateTap` | `puzzle: SpotPuzzle`、`foundIds: readonly string[]`、`point: RelativePoint` | `SpotTapResult` | `findDifferenceAt` で当たったちがいが、なし → `miss`、見つけ済み → `already`、まだ → `found`（`foundIds` に足した新しい配列。引数は書き換えない。`cleared` はちがいの数と同じになったら true） |
| `remainingDifferences` | `puzzle: SpotPuzzle`、`foundIds: readonly string[]` | `SpotDifference[]` | まだ見つけていないちがい（データの順）。「こたえを 見る」で出す印に使う |
| `formatDifferenceCount` | `count: number` | `string` | ちがいの数の書き方。1〜9 は「5つ」、10 以上は「10こ」（「10つ」と言わないため。要件書 6 章） |
| `toRelativePoint` | `point: Point`（画面上の px）、`rect: Rect`（絵の表示の枠） | `RelativePoint \| null` | 枠の左上からの位置を幅・高さで割る。枠の外、または幅・高さが 0 のときは `null` |

- 乱数は `generateQuestions` だけが使う（`RandomFn` を引数で受け取る）
- 当たりの範囲の数値（`HIT_PADDING`・`MIN_HIT_WIDTH`・`MIN_HIT_HEIGHT`）は `constants.ts` に置く。`MIN_HIT_*` は、絵がいちばん小さく出る縦向きのタブレット（約 309×264px）・スマホの縦向き（幅 約 314px）でも約 49×48px になる値（指先が入る大きさ。UI レビューで 0.14・0.16 から変更）
- 問題データ（`data.ts`）
  - `PUZZLES: readonly SpotPuzzle[]`（`as const satisfies`）。順番はレベル（やさしい→ふつう→むずかしい）・元の画像の番号の順
  - ちがいの並びと `label` は要件書 10 章のとおり。`area` は実装のときに作る（#16）
  - 各組に、元の JPEG から切り出した範囲をコメントで書く（例：`// 元：easy/1.jpeg A x37 y178 w622 h552、B は x+648`）

## 5. 状態管理（Pinia）との関わり

- ストアは直接さわらない（ほかのゲームと同じ）。正答数の集計・今日の成果への記録・結果画面への移動は `GamePlayView` が行う
- `answer` は 1 問につき 1 回だけ出す
  - ぜんぶ見つけたとき：`answer(true)`
  - 「こたえを 見る」で「見る」を選んだとき：`answer(false)`
- 最後の問題で「結果を見る」を押したら `finish` を 1 回だけ出す（`finished` で二重に出さない）
- ゲームの定義（`index.ts`）

```ts
export const spotTheDifferenceGame: GameDefinition = {
  id: 'spot-the-difference',
  title: 'まちがいさがし',
  description: '2まいの えの ちがう ところを さがします',
  levels: [
    { id: 'easy', label: 'やさしい', description: 'ちがいは 3〜5つ' },
    { id: 'normal', label: 'ふつう', description: 'ちがいは 5〜6つ' },
    { id: 'hard', label: 'むずかしい', description: 'ちがいは 7〜12こ' },
  ],
  questionCounts: QUESTION_COUNTS, // [1, 3, 5]
  scoreLabel: 'クリア',
  component: () => import('./SpotTheDifferencePlay.vue'),
}
```

### 5.1 問題画面の動き

| 場面 | 動き |
|---|---|
| 始まり | `generateQuestions(toSpotLevel(level), questionCount)`。`phase = 'searching'`・`foundIds = []` |
| 絵をタップ（`searching`） | `evaluateTap`。`found` なら `foundIds` を更新し、A・B に ○。`cleared` なら `phase = 'cleared'`・`answer(true)`・○ の大きな記号・「次へ」を出し、`reveal` で画面に入れる。`miss`・`already` は何もしない |
| 「こたえを 見る」 | `confirmOpen = true`（`ConfirmDialog`：「こたえを 見ますか？」／見る／もどる） |
| 「見る」 | `confirmOpen = false`・`phase = 'revealed'`・`answer(false)`。まだ見つけていないちがいに点線の印と「次へ」を出し、`reveal`（大きな △ は出さない。要件書 #21） |
| 「もどる」・戻るキー | `confirmOpen = false`（さがす続き） |
| 「次へ」 | 次の組へ。`foundIds = []`・`phase = 'searching'`。`SpotPictures` は `:key` で作り直す |
| 「結果を見る」 | `finish` |
| `cleared`・`revealed` のあと | 絵のタップは受け付けない（`disabled`） |

- 「こたえを 見る」は `variant="secondary"`（白地に青。ほかの操作と区別し、主な操作には見せない）。「次へ」「結果を見る」は `primary`。正誤が決まったら「こたえを 見る」を消して同じ場所に「次へ」を出す（入れかえる）
- 見つけた数の行は `aria-live="polite"` にし、見つけるたびに「みつけた 3 / 5」が読み上げられるようにする
- 絵の代わりの文（`alt`）：「A の え：（場面）」「B の え：（場面）」

### 5.2 印の描き方（`SpotPicture`）

- 絵の上に、絵と同じ大きさの SVG（`viewBox="0 0 1 1"`・`preserveAspectRatio="none"`・`pointer-events: none`）を重ね、ちがいの `area` を少し広げた（`MARK_PADDING` 0.01）楕円で囲む。線の太さは `vector-effect: non-scaling-stroke` で絵の大きさによらず同じにする
- 見つけた印：白い太い線（`--spot-mark-halo-width`）の上に、赤い実線（`--color-spot-found`・`--spot-mark-width`）を重ねる（どんな色の絵の上でも見えるように）。塗りつぶさない
- こたえを見たときの印：同じく白い線の上に、青い **点線**（`--color-spot-missed`）。見つけた ○ と色だけでなく線の形でも区別する
- 印はアニメーションなしで出す

## 6. 画面レイアウト（上から下への配置）

### 6.1 配置

```
基準の端末（横向き）
┌──────────────────────────────────────────────────────┐
│ 2問目／3問  ちがう ところを タッチしよう         [やめる]│  QuestionFrame の上の段
├──────────────────────────────────────────────────────┤
│        ちがいは 5つ      みつけた 2 / 5               │  p.count（1 行）
│  ┌───────Ⓐ──────────┐     ┌───────Ⓑ──────────┐     │
│  │                   │     │                   │     │  SpotPictures
│  │   （A の絵）  ◯   │     │   （B の絵）  ◯   │     │  （残りの高さいっぱい）
│  │         ◯         │     │         ◯         │     │
│  └───────────────────┘     └───────────────────┘     │
├──────────────────────────────────────────────────────┤
│                                    [ こたえを 見る ]  │  answer スロット
└──────────────────────────────────────────────────────┘
```

| 画面の区分（responsive-layout 6.1） | A・B の並べ方 | 理由 |
|---|---|---|
| 基準の端末（横向き） | 横（左 A・右 B） | 要件書 3.1 |
| 縦向き（タブレット） | **縦**（上 A・下 B） | 余白と下の段をなくしたので、縦のほうが大きい（768×930 で約 442×401px。横に並べると幅は最大 372px）。2026-12-23 変更 |
| せまい画面（スマホの縦向き） | **縦**（上 A・下 B） | 横では 1 まいが幅 150px 前後になり小さすぎる。縦なら幅 320px 前後 |
| 低い画面（スマホの横向き） | 横 | 高さが足りないため |

- 上から「問題番号・指示文 → ちがいの数 → 絵 → ボタン」の順はどの区分でも変えない
- ちがいの数の行（`p.count`）：「ちがいは 5つ」と「みつけた 2 / 5」を 1 行に並べ、数字を太くする（`--font-size-body`・行の高さ 1.2）。せまい画面で 1 行に入らなければ 2 行に折り返す

### 6.2 絵の大きさの式（`SpotPictures`）

`SpotPictures` の要素に `container-type: size` を付け、その幅・高さ（`cqw`・`cqh`）から 1 まいの幅を決める（点図形のまねと同じやり方）。縦横の比 `--spot-aspect`（`width / height`）は組ごとに style で渡す（約 1.05〜1.3）。

```
横に並べる：--w = min((100cqw - var(--spot-gap)) / 2, 100cqh * var(--spot-aspect))
縦に並べる：--w = min(100cqw, (100cqh - var(--spot-gap)) / 2 * var(--spot-aspect))
各 SpotPicture：width: var(--w); aspect-ratio: var(--spot-aspect)
```

- `SpotPictures` は `flex: 1`・`align-self: stretch` で残りの高さいっぱいに広がる。`container-type: size` は内容の高さを持たないため、最小の高さを付ける
  - 横：`min-height: min(var(--spot-picture-min-height), var(--board-max-height))`
  - 縦：`min-height: min(2 * var(--spot-picture-min-height) + var(--spot-gap), var(--board-max-height))`
  - `--spot-picture-min-height: 280px`（どの区分でも 1 まいの高さ 280px は確保したい。入らない画面では盤の上限 `--board-max-height` まで縮む）
- 上限は `--board-max-height` の中に収まる（2 まいがいつも同時に 1 画面に見える）
- 絵は拡大しないで表示したほうがきれいだが、表示の大きさは画面で決める（元の大きさ約 630px より大きく出す画面では少しぼやける。タブレットの画素の密度では問題にならない見込み）

高さの配分（基準の端末。数値は目安）

| 項目 | 1024×768 | 1024×670（ブラウザのバーあり） | 1280×800 |
|---|---|---|---|
| 上下の余白（`--space-page-y`×2） | 30 | 26 | 32 |
| 上の段（指示文 2 行） | 約 100 | 約 100 | 約 100（指示文 1〜2 行） |
| 枠の間（`gap`×2） | 32 | 32 | 32 |
| 中央の枠の余白と線 | 54 | 54 | 54 |
| ちがいの数の行＋間 | 約 65 | 約 65 | 約 65 |
| 下の段（ボタン 80〜100＋16） | 約 100 | 約 96 | 約 104 |
| **絵の高さに使える残り** | **約 390** | **約 297** | **約 413** |
| 1 まいの幅の上限（横幅から） | 約 437 | 約 437 | 約 553 |
| → 1 まいの大きさ（比 1.17 のとき） | 約 437×373 | 約 347×297 | 約 483×413 |

- どの場合も 2 まいとボタンがスクロールなしで収まる。いちばん小さくなる 1024×670 でも 1 まい約 350×300px（当たりの範囲の最小が約 49×48px）

### 6.3 トークン（`tokens.css` に追加）

| トークン | 値（案） | 用途 |
|---|---|---|
| `--spot-gap` | `var(--space-m)` | A と B の間 |
| `--spot-picture-min-height` | `280px` | 1 まいの最小の高さ（6.2） |
| `--color-spot-found` | `#d1001c` | 見つけた ○（白い線の上で 5:1 以上。赤ペンの丸の色） |
| `--color-spot-missed` | `var(--color-primary)` | こたえを見たときの点線の印 |
| `--color-spot-halo` | `#ffffff` | 印の下に敷く白い線 |
| `--spot-mark-width` | `6px` | 印の線の太さ |
| `--spot-mark-halo-width` | `12px` | 白い線の太さ |
| `--spot-mark-dash` | `14 10` | 点線の間かく（`stroke-dasharray`） |

- せまい画面（`max-width: 599px`）では `--spot-gap: var(--space-s)`・`--spot-mark-width: 5px`・`--spot-mark-halo-width: 10px`

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `toSpotLevel` | `'easy'`・`'normal'`・`'hard'` はそのまま、`null`・知らない値は `'easy'` |
| `generateQuestions` | シード 1〜100 で、出した組のレベルがすべて指定どおり／1 回の中で同じ組がない／`count` 個（1・3・5）／`count` がレベルの組の数（6）より多いと 6 組／0・小数で `RangeError`／同じシードで同じ結果 |
| `hitRect` | 広げたぶん大きくなる／小さい物は最小の大きさになり中心が変わらない／絵のはしの物は 0〜1 に切られる／大きい物は最小の大きさで縮まない |
| `findDifferenceAt` | 範囲の中・広げた所（物の外だが当たりの範囲の中）で当たる／範囲の外で `null`／2 つの範囲が重なる所では小さいほう／絵のはし（0・1）でも動く |
| `evaluateTap` | `miss`・`already`・`found` の 3 とおり／最後の 1 つで `cleared: true`、それまでは false／引数の `foundIds` を書き換えない |
| `remainingDifferences` | 見つけていないものだけをデータの順で返す／ぜんぶ見つけたら空 |
| `formatDifferenceCount` | 3 →「3つ」、9 →「9つ」、10 →「10こ」 |
| `toRelativePoint` | 枠の左上 → (0,0)、右下 → (1,1)、中 → 割合、枠の外 → `null`、幅 0 → `null` |
| 問題データ（`data.test.ts`） | 各レベル 24 組／ちがいの数がレベルの範囲（やさしい 3〜5・ふつう 5〜6・むずかしい 7〜12）で、要件書 10 章の数と同じ（組ごとの数を表で持って比べる）／組の ID・組の中のちがいの ID が重ならない／`area` が 0〜1 の中で幅・高さが 0 より大きい／**どのちがいも、`area` の真ん中をタップするとそのちがいが見つかる**（広い物の上に小さい物が重なっていても、どれも見つけられるため。2026-12-22 ユーザー了承で「`area` が重ならない」から変更）／`imageA`・`imageB` のファイルが `public/` にある（`node:fs` で確かめる）／`width`・`height` が正の整数 |
| `SpotTheDifferencePlay`（コンポーネント） | ちがいの中心をタップすると「みつけた」が 1 増え、A・B の両方に印が出る／ちがいではない所では何も変わらない／ぜんぶ見つけると `answer(true)` が 1 回だけ出て「次へ」に入れかわり、絵をタップしても変わらない／「こたえを 見る」→「見る」で `answer(false)` が 1 回だけ、点線の印と「次へ」が出る／「もどる」では何も変わらない／最後の問題の「結果を見る」で `finish` が 1 回だけ（`getBoundingClientRect` はテストで差し替え、`Math.random` は `vi.spyOn` で固定） |

- `logic.test.ts` を先に書き、データは `data.ts` ができる前はテスト用の小さな組（2〜3 組）で確かめる（`generateQuestions` の `puzzles` 引数）

### 7.1 当たりの範囲の確かめ方（#16。自動テストの外）

1. 実装のときに、A・B の差分（前回の要件作りで使った ImageMagick の差分画像）と要件書 10 章を見ながら、ちがいごとに `area` の案を作る
2. 確認用の画像を作る：切り出した A・B を並べ、`area`（実線）と `hitRect`（うすい塗り）・ちがいの番号を重ねたもの（18 組。スクラッチパッドに置き、リポジトリには入れない）
3. ユーザーに確認用の画像を見てもらい、直す所を反映する。そのあと実機（または開発者ツールの端末表示）で、各組のちがいをタップして確かめる

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 1024×670（ブラウザのバーあり）で 1 まいが約 350×300px になり、小さいちがい（小鳥・時計の針・看板の文字）が見つけにくい | 当たりの範囲は最小約 50px にする。それでも見にくければ、①指示文を短くして上の段を 1 行にする（例：「ちがう ところを タッチしよう」）、②ちがいの数の行を下の段（ボタンの左）に移す、のどちらかで高さを約 50〜60px ふやす（ユーザーに確認してから） |
| スマートフォンでは絵が小さく（縦向きで幅約 320px）、見くらべにくい | 要件どおり拡大の操作は作らない。基準の端末はタブレットのため、スマートフォンは「できる」程度とする。試用で困るようなら拡大の要否を要件から見直す |
| 当たりの範囲の位置がずれる（手作業の座標のため）・答えにないちがいが残っている | 7.1 の確認用の画像でユーザーが確かめる。`data.test.ts` で範囲の重なり・数の食い違いを検出する。見落としが見つかったら要件書 10 章とデータを直す |
| A と B が数 px ずれて生成されている（AI の画像のため、パネルの中の絵がぴったり重ならない） | 当たりの範囲は A・B 共通。ずれは数 px（差分の計算で 2px 前後）で、当たりの範囲の広げ方（幅 2%）より小さいので問題にならない |
| 画像の読み込みが遅く、絵が出る前にタップされる・高さが跳ねる | 絵の箱は `aspect-ratio` で先に大きさを決めておく（読み込み中も高さが変わらない）。画像は PWA で先に保存しておく（2 回目以降はすぐ出る）。読み込み前のタップは割合の計算が箱で行われるので、正しく判定される |
| PWA の最初の読み込みが重くなる（約 4MB 増える） | WebP にして全部で 4MB 以下を目安にする。足りなければ画質を 70 に下げる。それでも重ければ、絵だけ実行時にキャッシュする方式（`runtimeCaching`）に変える（ただし一度も開いていない絵はオフラインで出ない） |
| 元の画像の「A」「B」の印の形が絵ごとにちがう（丸・四角・文字だけ） | どれも A・B ははっきり読めるので、そのまま使う（1.4 の 5）。そろえたい場合は、印を含めずに切り出してゲームの側で見出しを描く方式に変える（そのぶん絵の上に約 40px 使う） |
| タイトルの文字の塗りつぶしが絵の背景と合わない | 文字がかかるのは無地の背景の所だけ（normal/2 など）。合わなければ切り出しの上の端を下げて文字を含めない（そのとき「A」の印が欠ける組は、ゲームの側で見出しを描く） |
| 元の JPEG を `originals/` に移したあと、誤ってコミットする | `.gitignore` に `originals/` を入れる。コミットの前の確認（`.claude/rules/git.md`）でも確かめる |

## 付録 A：元の画像のパネルの位置（測った値。px）

枠線の外側の位置（濃い線の中心を測った値。「A」の印が枠の上に出ている組は、切り出しの上の端をそのぶん上げる）。B の x は A の x にずれを足した位置。

| 組 | A の左 | A の右 | 上 | 下 | 幅 | 高さ | B のずれ |
|---|---|---|---|---|---|---|---|
| easy/1 | 37 | 658 | 197 | 729 | 621 | 532 | 648 |
| easy/2 | 38 | 653 | 176 | 729 | 615 | 553 | 652 |
| easy/3 | 26 | 660 | 185 | 730 | 634 | 545 | 657 |
| easy/4 | 38 | 655 | 195 | 717 | 617 | 522 | 650 |
| easy/5 | 39 | 655 | 196 | 717 | 616 | 521 | 649 |
| easy/6 | 26 | 660 | 186 | 729 | 634 | 543 | 657 |
| normal/1 | 35 | 657 | 205 | 728 | 622 | 523 | 651 |
| normal/2 | 27 | 659 | 197 | 730 | 632 | 533 | 657 |
| normal/3 | 37 | 651 | 227 | 719 | 614 | 492 | 655 |
| normal/4 | 25 | 660 | 184 | 735 | 635 | 551 | 658 |
| normal/5 | 26 | 660 | 178 | 731 | 634 | 553 | 657 |
| normal/6 | 34 | 659 | 163 | 731 | 625 | 568 | 650 |
| hard/1 | 27 | 660 | 175 | 730 | 633 | 555 | 657 |
| hard/2 | 37 | 656 | 233 | 718 | 619 | 485 | 650 |
| hard/3 | 26 | 659 | 164 | 730 | 633 | 566 | 658 |
| hard/4 | 27 | 660 | 189 | 729 | 633 | 540 | 657 |
| hard/5 | 26 | 661 | 180 | 731 | 635 | 551 | 657 |
| hard/6 | 26 | 659 | 180 | 729 | 633 | 549 | 658 |

- 縦横の比（幅÷高さ）は約 1.10（normal/6）〜1.28（hard/2）。組ごとに `width`・`height` を持ち、画面の式（6.2）に渡す
- 実装のときに、線の太さと「A」の印の位置を見て、切り出す範囲を 1〜数 px 単位で決め直す

## 実機確認のあとの変更（2026-12-22）

- 横向きのタブレット（`STACKED_LAYOUT_QUERY` に当たらない画面）では、「こたえを 見る」「次へ」を `QuestionFrame` の `actions` スロット（「やめる」の左）に置く。`answer` スロットを渡さないと下の段がなくなり、その高さも絵に使う。縦向き・幅 949px 以下は、上の段に入らないので今までどおり下に置く
- 絵 1 まいの実測（ヘッドレス Chrome）：960×517 で約 410×369px、1024×551 で約 440×403px、1280×689 で約 570×522px（どれもスクロールなし）

## 絵を大きくする変更（2026-12-23。ユーザー決定）

6 章・上の変更のうち、次と合わない所はこちらを優先する。

- `QuestionFrame` に `wide`（問題の白い枠をなくし、まわりの余白と段の間を 8px にする）と `note` スロット（指示文の下、入れば横に置く補足）を足した。使っているのはまちがいさがしだけで、ほかのゲームの見た目は変わらない
- ちがいの数・見つけた数（`p.count`）は `note` スロットに置く。文字は上の段と同じ `--font-size-frame-header`
- 「こたえを 見る」「次へ」は、せまい画面（`NARROW_SCREEN_QUERY`）だけ下の段、ほかは上の段（`actions` スロット）に置く
- 縦向き（`orientation: portrait`）は A を上・B を下に並べる。横向きは左右に並べる
- `--spot-gap` はどの画面でも 8px。せまい画面の `--spot-picture-min-height` は 360px（幅いっぱいになる高さ。2 まいは 1 画面に入る）
- 絵 1 まいの実測（ヘッドレス Chrome。組によって縦横の比が少しちがう）

| 画面 | 1 まいの大きさ | スクロール |
|---|---|---|
| 960×517 | 約 468×427px | なし |
| 1024×551 | 約 500×463px | なし |
| 1280×689 | 約 628×573px | なし |
| 768×930 | 約 442×401px | なし |
| 800×1046 | 約 506×459px | なし |
| 412×780（スマホ） | 約 396×355px | あり（2 まいは同時に見える） |

- 縦向きのタブレットで左右に余白が残るのは、2 まいを同時に 1 画面に収めるため（幅いっぱいにすると、B を見るのにスクロールが必要になる）

## 上の段を半分の高さにする変更（2026-12-23。ユーザー決定）

- せまい画面（`NARROW_SCREEN_QUERY`）以外で、上の段を高さ 32〜38px（`--frame-header-height`）・文字 20〜24px（`--font-size-frame-header`）にする（そのあと全ゲーム共通の大きさにした。`responsive-layout.md`）。ボタンの当たり判定は上下左右に 8px 広げたまま（約 48px 以上）
- 指示文「ちがう ところを タッチしよう」は画面に出さない（`QuestionFrame` の `hideInstruction`。読み上げ用には残す）
- 横向きのタブレットでは、絵は横幅いっぱいになっているので大きさは変わらない。縦向きとスマホの横向きでは、空いた高さの分だけ絵が大きくなる
