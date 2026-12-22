# 設計書：トップ画面のゲームの絵（`game-picture`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/game-picture.md`
- 状態：確定

要件書の確認事項 5（各ゲームの絵の内容）は、ユーザーが案を見たうえで設計へ進んだため、案のとおりとして設計する。

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/money-calc`・`number-touch`・`clock-reading` の `index.ts` | 変更 | タイトルを漢字にする：お買い物計算・数字タッチ・時計読み（2026-12-22 ユーザーの依頼） |
| `src/games/playSettings.test.ts` | 変更 | テストのゲームの定義に `picture` を足す（必須にしたため） |
| `src/types/game.ts` | 変更 | `GameDefinition` に `picture`（トップ画面の絵のコンポーネント）を必須で足す。`description` のコメントを「画面には出さない」に直す |
| `src/views/TopView.vue` | 変更 | 説明文をやめ、上に絵・下にタイトルのボタンにする。横 3 列（せまい画面は 1 列で、左に絵・右にタイトル） |
| `src/assets/styles/tokens.css` | 変更 | 絵の枠のトークン（縦横比・角の丸み・余白）を足す |
| `src/views/TopView.test.ts` | 新規 | タイトルと絵が出ること・説明文が出ないこと |
| `src/games/<ゲームID>/<Name>Picture.vue` | 新規（11 個） | 各ゲームの絵（2.2 の表） |
| `src/games/<ゲームID>/index.ts` | 変更（11 個） | `picture` に絵のコンポーネントを指定する |
| `docs/licenses.md` | 変更 | 「トップ画面のゲームの絵（自作の SVG）」の行を足す。まちがいさがしの絵の使用箇所にトップ画面を足す |
| `docs/requirements/00-overview.md` | 変更 | 3.1 の表のトップを「脳トレの種類を、絵とタイトルのボタンで選ぶ」にする。ゲームの登録の説明（「名前・説明・レベル・画面コンポーネント」）に「トップ画面の絵」を足す |
| `docs/design/responsive-layout.md` | 変更 | 6.4 の表のトップを「3 列／3 列／1 列（左に絵）」にし、本設計書を参照する一文を足す |
| `docs/design/box-count.md` | 変更 | 作成するファイルに `BoxCountPicture.vue`（積み重なった箱の絵）を足す（未実装のゲーム。実装のときに一緒に作る） |
| `.claude/skills/add-game/SKILL.md` | 変更 | サンプルゲームを削除したので「動く見本」の記述を直す。作る順番と完了チェックリストに「トップ画面の絵」を足す |

サンプルゲーム（`src/games/sample/`）は要件の確認時に削除済み。

## 2. コンポーネント構成

```
TopView.vue
└── PageLayout（共通）
    └── ul.game-list
        └── li × ゲームの数
            └── BigButton（共通。block）
                ├── span.game-picture（絵の枠。aria-hidden）
                │   └── <component :is="game.picture" />  … 各ゲームの <Name>Picture
                └── span.game-title（タイトル）
```

- 新しい共通部品は作らない。ゲームのボタンは今と同じ `BigButton`（押下表示・連打防止つき）
- 絵の枠（白地・縦横比・角の丸み）は `TopView` が持ち、各ゲームの絵は枠いっぱいに描くだけにする（絵ごとに枠の見た目がばらつかないため）
- 絵の枠に `aria-hidden="true"` を付ける。ボタンの読み上げはタイトルだけになる。中の `ClockFace`・`DotGridFigure` が持つ `role="img"` も読まれない
- `<button>` の中に置くため、絵のコンポーネントのいちばん外側の要素は `svg` か `span` にする（`div` は使わない）

### 2.1 絵のコンポーネントの約束

- props・emits なし。押せるものは置かない（ボタンの形を描かない）
- いちばん外側の要素は `width: 100%; height: 100%` で枠いっぱいに広がる。SVG は `viewBox` で描き、縦横比を保って枠の中央に収める（`preserveAspectRatio` は既定の `xMidYMid meet`）
- SVG で描く絵の `viewBox` は、枠と同じ縦横比の `0 0 320 180`（16:9）を基本にする
- 色はデザイントークンを使う（文字 `--color-text`・線 `--color-border`・強調 `--color-primary` など。順番おぼえの光るマスは `--order-memory-lit-bg`）
- 動かさない（アニメーション・`transition` なし）
- 絵の中の数字・定数は `<script setup>` に名前付きの定数で書く（座標の数値は、ほかの自作の絵と同じく、そのまま書いてよい）
- 絵の中の文字は、まわりの文字と同じ `--font-family`、太字
- SVG の中の文字の大きさ・線の太さは `viewBox` の単位なので、CSS に数値で書いてよい（画面の px ではない。`ClockFace` と同じ）

### 2.2 各ゲームの絵

| ゲーム | ファイル | 絵 | 使い回す部品 |
|---|---|---|---|
| 計算 | `add-sub/AddSubPicture.vue` | SVG の文字「3 ＋ 4 ＝ ？」 | なし |
| ことばにする | `word-sort/WordSortPicture.vue` | 角の丸い四角のカード 3 枚に「り」「ご」「ん」を横に並べる | なし（`LetterCard` はボタンなので使わない） |
| めいろ | `maze/MazePicture.vue` | 5×3 マスほどの小さいめいろ（壁の線を固定で描く）。左上のスタートに 🍎、右下のゴールにおみせ | `MazeShopIcon`（`viewBox` をマス単位にして SVG の中に置く） |
| じゃんけん | `janken/JankenPicture.vue` | グー・チョキ・パーを横に 3 つ並べる | `JankenHandIcon` × 3 |
| 数字タッチ | `number-touch/NumberTouchPicture.vue` | ばらばらの位置に、白地に枠の丸 3 つと数字 1・2・3 | なし |
| 計算のきごう | `calc-sign/CalcSignPicture.vue` | SVG の文字「3 □ 4 ＝ 7」（□ は線の四角） | なし |
| 時計読み | `clock-reading/ClockReadingPicture.vue` | 10 時 10 分の時計 | `ClockFace`（`time: { hour: 10, minute: 10 }`） |
| 順番おぼえ | `order-memory/OrderMemoryPicture.vue` | 3×3 のマス。真ん中の上のマスだけ光る（`--order-memory-lit-bg` で塗り、太い枠） | なし |
| 点図形のまね | `dot-copy/DotCopyPicture.vue` | 3×3 の点と、線でつないだ直角三角形（線はとなりの点どうししかつなげないため、長い辺は 2 本に分ける） | `DotGridFigure`（`size: 3`・`tone: 'model'`） |
| お買い物計算 | `money-calc/MoneyCalcPicture.vue` | 左に値札（「120円」）、右に 100 円玉 1 つと 10 円玉 2 つ | `MoneyPieceIcon` × 3 |
| まちがいさがし | `spot-the-difference/SpotTheDifferencePicture.vue` | やさしいの 1 番の A・B の絵を横に並べる（`<img>`。パスは `data.ts` の ID `easy-1` の `imageA`・`imageB` を `import.meta.env.BASE_URL` につなげる） | なし（`SpotPicture` はタップの処理を持つので使わない） |
| なかまはずれ | `odd-one-out/OddOneOutPicture.vue` | 角の丸い四角のカードを 2 × 2 に並べ、「もも」「みかん」「ふで」「ぶどう」を書く（正解の印は付けない） | なし |
| 三文字 しりとり | `shiritori/ShiritoriPicture.vue` | 上に「き □ ね」（□ は枠の付いた四角）、下に文字のカード「さ」「つ」「み」 | なし |
| てんびん | `balance-scale/BalanceScalePicture.vue` | 左の皿に 🐈、右の皿に 🐘 が丸の中に入ってのり、右へ傾いたてんびん | なし |
| はんたい ことば | `opposite-word/OppositeWordPicture.vue` | 角の丸い四角のカード 2 枚に「大」「小」を書き、間に左右の向きの矢印を描く | なし |
| しわけ | `item-sort/ItemSortPicture.vue` | 貼り紙の付いた箱 2 つ（りんごの絵・はぐるまの絵）と、その下にりんご 1 つ | `ItemIcon` × 3 |
| 絵あわせ | `picture-match/PictureMatchPicture.vue` | 横に並べたカード 4 まい。1・3 まい目は表（🍎）、2・4 まい目は裏（青地に白い線の四角） | なし |
| 図形パズル | `shape-puzzle/ShapePuzzlePicture.vue` | 四角 1 枚と三角 1 枚が入り、右下が空いた枠と、その右に空いた形と同じ三角 1 枚 | なし |
| おまかせ | `random-mix/RandomMixPicture.vue` | 少しずつ傾けて重ねたカード 3 枚に「＋」「？」「あ」を書く | なし |

- HTML で並べる絵（じゃんけん・お買い物計算・まちがいさがし）は、いちばん外側を `span`（`display: flex`・中央ぞろえ）にし、中の絵の大きさは枠の高さに対する割合（`cqh`）で決める（枠に `container-type: size` を付ける。6 章）
- 値札の文字（「120円」）も `cqh` で大きさを決める
- まちがいさがしの `<img>` は `alt=""`（枠ごと `aria-hidden` のため）、`width`・`height` を付けて読み込み前の大きさを確保し、`decoding="async"` にする

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `TopView` | なし | なし |
| 各 `<Name>Picture` | なし | なし |

## 3. 型定義

```ts
// src/types/game.ts
import type { AsyncComponentLoader, Component } from 'vue'

export interface GameDefinition {
  readonly id: string
  /** トップ画面などに表示する名前 */
  readonly title: string
  /** ゲームの説明（1 行程度）。画面には出さない（トップ画面は絵とタイトルで見分ける。2026-12-22 変更） */
  readonly description: string
  /**
   * トップ画面のボタンに出す絵（問題画面を簡単にした自作の絵）。props なし。
   * 枠いっぱいに描く。約束は docs/design/game-picture.md の 2.1
   */
  readonly picture: Component
  // levels・questionCounts・scoreLabel・component は変更なし
}
```

- `picture` は遅延読み込みにせず、そのまま読み込む（`Component`）。トップ画面を開いた瞬間に絵がそろい、あとから出てくるちらつきがないため。絵はどれも小さい（使い回す部品も小さい SVG）ので、最初に読み込む量はほとんど増えない
- 必須にする。新しいゲームを足すとき、絵を作り忘れると型チェックで気づける

```ts
// src/games/clock-reading/index.ts（例）
import type { GameDefinition } from '@/types/game'
import ClockReadingPicture from './ClockReadingPicture.vue'

export const clockReadingGame: GameDefinition = {
  id: 'clock-reading',
  title: '時計読み',
  description: 'とけいを見て 時こくを えらびます',
  picture: ClockReadingPicture,
  levels: [],
  component: () => import('./ClockReadingPlay.vue'),
}
```

## 4. ゲームロジック（純粋関数）の仕様

なし（表示だけの変更。新しい純粋関数は作らない）。

## 5. 状態管理（Pinia）との関わり

なし。

## 6. 画面レイアウト（上から下への配置）

```
┌──────────────────────────────────────────────┐
│ のうトレ                         [今日の成果] │  ← PageLayout（変更なし）
├──────────────────────────────────────────────┤
│ ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│ │┌────────┐│  │┌────────┐│  │┌────────┐│    │
│ ││ 3+4=？ ││  ││ り ご ん││  ││ 🍎…🏠  ││    │  ← 絵の枠（白地・16:9）
│ │└────────┘│  │└────────┘│  │└────────┘│    │
│ │    計算     │ │ことばにする│ │  めいろ  │    │  ← タイトル（見出しの大きさ）
│ └──────────┘  └──────────┘  └──────────┘    │
│ ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│      …（4 段。下は画面全体のスクロール）      │
└──────────────────────────────────────────────┘
```

### 6.1 TopView のスタイル

- `.game-list`：`grid-template-columns: repeat(3, minmax(0, 1fr))`。間隔は今と同じ `--space-button-gap`
- `.game-button`：今の `min-height`（ボタンの高さ × 1.6）をやめる（絵とタイトルで 80px を十分こえる）。`height: 100%` で同じ段のボタンの高さをそろえ、`justify-content: flex-start` でタイトルの行の数がちがっても絵の位置をそろえる。`min-width: auto`（`BigButton` の最小幅 200px のままだと、列の幅がせまい画面ではみ出すため）。左右の余白は `--game-picture-padding`
- `.game-picture`：`display: block; width: 100%; aspect-ratio: var(--game-picture-ratio); container-type: size;` 白地（`--color-surface`）、角の丸み `--game-picture-radius`、内側の余白 `--space-xs`。ボタンの青の上に白い絵札が乗る見た目にする（青地のままでは時計やお金の色が見えにくいため）
- `.game-title`：今と同じ `--font-size-heading`。`word-break: auto-phrase`（「おかいもの／けいさん」のように言葉の切れ目で折り返す）
- `.game-description` のスタイルは消す

### 6.2 足すトークン（`tokens.css`）

```css
/* ---- トップ画面のゲームの絵（docs/design/game-picture.md） ---- */
--game-picture-ratio: 16 / 9;
--game-picture-radius: 8px;
--game-picture-padding: var(--space-s); /* ゲームのボタンの左右の余白 */
--game-picture-width-row: 40%; /* せまい画面で、絵を左・タイトルを右に並べるときの絵の幅 */
```

### 6.3 大きさの見積もり（基準の端末 1024×768）

- 内容の幅：1024 − 余白 35.8 × 2 ≒ 952px。列の幅：(952 − 間隔 30.7 × 2) ÷ 3 ≒ 297px
- 絵の枠：297 − 余白 16 × 2 − 枠線 3 × 2 ≒ 259px × 146px（16:9）
- ボタンの高さ：枠線 6 ＋ 上下の余白 16 ＋ 絵 146 ＋ すき間 8 ＋ タイトル（36.9 × 1.3 ≒ 48）≒ 224px（80px 以上）
- 絵の中の文字：`viewBox` の幅 320 が 259px（約 0.8 倍）になるので、文字の大きさを 64 にすると約 52px。「3 ＋ 4 ＝ ？」（7 文字）は幅 320 に入る
- 11 ゲームで 4 段（約 990px）。見出しの下の約 640px には 2 段と 3 段目の上の部分が見え、残りは画面全体のスクロールで見る（一覧のため、基準の端末でもスクロールしてよい。`docs/requirements/responsive-layout.md` 5 章。今の 2 列 6 段でもスクロールしている）。下に続きがあることは、共通の `ScrollMoreHint`（`App.vue`）が示す
- 1280×800：列の幅 ≒ 380px、絵 ≒ 342 × 192px、ボタン ≒ 280px

### 6.4 ほかの画面の区分（`docs/design/responsive-layout.md` 6.1）

| 区分 | 列の数 | 理由 |
|---|---|---|
| 基準の端末 | 3 | |
| 縦向き（タブレット 800×1280 など） | 3 | 列の幅 ≒ 235px、絵 ≒ 197 × 111px。タイトルは 2 行に折り返すものがあるが収まる |
| 低い画面（スマートフォンの横向き 915×412 など） | 3 | 列の幅 ≒ 270px、ボタン ≒ 210px で 1 段が画面の高さに入る |
| せまい画面（スマートフォンの縦向き 360〜430px） | **1**（左に絵・右にタイトル） | 2 列ではボタンの幅が約 156px しかなく、「じゃんけん」などが 28px でも入らないため（2026-12-22 実装時に確認し、ユーザーの回答で変更。当初の設計は 2 列） |

- せまい画面では、ボタンの中を横並び（`flex-direction: row`）にし、絵の幅を `--game-picture-width-row`（40%）、タイトルを `--font-size-button`（30px 以上）・左ぞろえにする。幅 360px で絵 ≒ 119 × 67px、タイトルは 1 行 5 文字まで入る。1 段 ≒ 100px で 11 段 ≒ 1400px
- せまい画面では、絵の中の文字が約 20px と本文（28px）より小さくなる。絵は飾り（`aria-hidden`）で、ゲームの名前はタイトルの文字で伝えるため受け入れる
- 縦向きのタブレット（3 列）では、「まちがいさがし」（7 文字）が 2 行目に 1 文字だけ折り返す。読めるので受け入れる
- どの区分でも横にはみ出さない（`minmax(0, 1fr)` と `min-width: auto`）

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `TopView.test.ts`（新規） | `GAMES` のすべてのタイトルが出る。説明文（`description`）が出ない。各ボタンに絵の枠があり `aria-hidden="true"`。ボタンを押すとレベル選択へ進む（今の動きが変わらない） |
| 型チェック | すべてのゲームの定義に `picture` がある（必須のため `npm run type-check` で確かめられる） |
| 目で見る確認 | 1024×768・1280×800・縦向き 800×1280・スマホ 390×844・スマホ横 915×412 で、絵が枠に収まり、横にはみ出さず、タイトルが言葉の途中で切れない。`elderly-ui-check` のチェックリスト |

- 絵のコンポーネントは表示だけで判定がないため、個別のテストは書かない（`testing.md`：コンポーネントのテストは必須ではない）

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| まちがいさがしの絵（2 まいで約 115KB）でトップ画面の読み込みが重くなる | PWA で 2 回目からはキャッシュから出る。重いと感じたら、トップ用に小さく縮めた WebP を別に作る |
| 絵をそのまま読み込むので、ゲーム側の部品（`ClockFace` が読む時計の計算など）がトップ画面の読み込みに入る | どれも小さいので受け入れる。ビルド後の大きさが目立って増えたら `defineAsyncComponent` に変える（枠の大きさは決まっているので、遅れて出ても並びはずれない） |
| 使い回す部品（`ClockFace` など）をゲーム側で変えると、トップの絵も変わる | 同じ見た目のほうが「この前やったゲーム」とわかりやすいので、そのままにする。ゲームの見た目を変えたときはトップも目で確かめる |
| 絵が小さく、何の絵かわかりにくい | 大事な部分だけを描き、細かい物は入れない。実機で見てもらい、わかりにくい絵は描き直す |
| 青いボタンの中の白い絵札が、押せる別のボタンに見える | 絵札には影・太い枠を付けない（ボタンの影はボタン全体に付いている）。押すとボタン全体が沈む表示は今と同じ |
| ボタンが高くなり、基準の端末で最初に全部見えるゲームが今より少なくなる（今は 2 列 × 約 3.5 段で約 7 個 → 3 列 × 2 段で 6 個と、3 段目の絵の上の部分） | 絵で見分けやすくなる分を優先して受け入れる。探しにくいと感じたら、絵の縦横比を横長（2:1）にしてボタンを低くする（`--game-picture-ratio` を変えるだけ） |

## 変更（2026-12-22・ユーザーの指示）：AI で作成した絵の表示

トップ画面の一覧の下に「一部の絵は AI で作成しています」と出す（`TopView.vue` の `.ai-note`。28px・押せない文字）。対象は、じゃんけんの手（ChatGPT）と、まちがいさがしの絵（Gemini）。AI で作った絵を使わなくなったら消す。
