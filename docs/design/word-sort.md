# 設計書：ことばにする（文字並び替え）（`word-sort`）

- 作成日：2026-12-19
- 要件書：`docs/requirements/word-sort.md`（確定）
- 状態：確認中

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/word-sort/index.ts` | 新規 | ゲームの定義（`GameDefinition`） |
| `src/games/word-sort/types.ts` | 新規 | 単語・カード・問題・盤面・判定結果の型 |
| `src/games/word-sort/data.ts` | 新規 | 単語リスト 60 語（要件書 5.3） |
| `src/games/word-sort/data.test.ts` | 新規 | 単語リストの検証 |
| `src/games/word-sort/logic.ts` | 新規 | カード分割・問題生成・盤面操作・判定の純粋関数 |
| `src/games/word-sort/logic.test.ts` | 新規 | `logic.ts` のテスト |
| `src/games/word-sort/WordSortPlay.test.ts` | 新規 | 問題画面の進行と answer・finish の通知回数のテスト（レビュー後に追加。10 章） |
| `src/games/word-sort/WordSortPlay.vue` | 新規 | 問題画面（問題の進行・判定） |
| `src/games/word-sort/components/WordSortBoard.vue` | 新規 | マスとカードの盤面（タップ・ドラッグの操作） |
| `src/games/word-sort/components/LetterCard.vue` | 新規 | 文字カード 1 枚の見た目 |
| `src/composables/usePointerDrag.ts` | 新規（共通） | Pointer Events のドラッグとタップの判別 |
| `src/composables/usePointerDrag.test.ts` | 新規（共通） | `usePointerDrag` のテスト（実装中に追加。10 章） |
| `src/utils/pointer.ts` | 新規（共通） | 移動量の判定・最も近いドロップ先を探す純粋関数 |
| `src/utils/pointer.test.ts` | 新規（共通） | `pointer.ts` のテスト |
| `src/games/index.ts` | 変更 | `wordSortGame` を `GAMES` に登録 |
| `src/components/AnswerFeedback.vue` | 変更 | 不正解時の補足文を指定できる `detail` を追加 |
| `src/assets/styles/tokens.css` | 変更 | 文字カードのサイズ・文字サイズのトークンを追加 |
| `src/assets/styles/base.css` | 変更 | 引っぱって再読み込み（pull-to-refresh）を止める |
| `src/components/BigButton.vue` | 変更 | オレンジの `accent`、押せないときの灰色（実装中に追加。10 章） |
| `src/components/QuestionFrame.vue`・`PageLayout.vue` | 変更 | 案内表示の削除、ことばの途中で改行しない（`word-break: auto-phrase`）（10 章） |
| `src/views/GamePlayView.vue` | 変更 | 「結果を見る」の二度押しで二重に記録しない（10 章） |

### 新しい共通部品が必要な理由

- **`usePointerDrag`・`utils/pointer.ts`**：ドラッグ操作は今後追加するゲーム（並べる・運ぶ系）でも使う可能性が高い。ゲームの中に書くと再利用できないため共通にする。ゲーム固有の判断（どこに置けるか）は持たせず、「タップか、どこで離したか」だけを返す
- **`AnswerFeedback` の `detail`**：今は不正解時の補足が「正解は〜です」「もう一度見てみましょう」の 2 種類だけ。1 回目の不正解で「もう一度やってみましょう」を出すため、補足文を外から渡せるようにする（既存の使い方はそのまま動く）
- **トークン**：カードの大きさと文字サイズを CSS 変数にする（ルール：値を直接書かない）
- **pull-to-refresh の抑止**：Android の Chrome では、画面を下に引っぱると再読み込みされ、ゲームの途中経過が消える。ドラッグ操作の多いゲームで起きやすいため、全体で止める

## 2. コンポーネント構成

```
GamePlayView（共通・既存）
└── WordSortPlay.vue
    └── QuestionFrame（共通・既存）
        ├── [default スロット]
        │   ├── 種類のヒント（例：【 たべもの 】）
        │   └── WordSortBoard.vue
        │       ├── 答えのマス × カード枚数
        │       │   └── LetterCard.vue（マスに入ったカード）
        │       ├── カード置き場（バラバラのカード）
        │       │   └── LetterCard.vue × カード枚数（マスに入ったカードの場所は空き枠を表示）
        │       └── ドラッグ中のカード（LetterCard.vue、指に追従）
        └── [answer スロット]
            ├── AnswerFeedback（共通・既存）… 判定後
            └── BigButton（共通・既存）… 「こたえあわせ」「次へ」「結果を見る」
```

### props・emits

| コンポーネント | props | emits |
|---|---|---|
| `WordSortPlay` | `GamePlayProps`（`level: string \| null`, `questionCount: number`） | `GamePlayEmits`（`answer: [correct: boolean]`, `finish: []`） |
| `WordSortBoard` | `question: WordSortQuestion`, `board: BoardState`, `disabled: boolean` | `tapCard: [cardId: CardId]`, `tapSlot: [slotIndex: number]`, `dropCard: [cardId: CardId, target: DropTarget]` |
| `LetterCard` | `text: string`, `state: 'idle' \| 'selected' \| 'placed' \| 'dragging'` | なし（操作は `WordSortBoard` が受け持つ） |

- `WordSortBoard` は盤面を **表示して操作を伝えるだけ** で、盤面を書き換えない。書き換えは `WordSortPlay` が `logic.ts` の関数で行う
- `LetterCard` は見た目だけの部品

## 3. 型定義

```ts
// src/games/word-sort/types.ts
export type WordSortLevelId = 'three' | 'four' | 'five'
export type WordCategory = 'food' | 'season' | 'daily' | 'nature'

/** 単語リストの 1 件（data.ts） */
export interface WordEntry {
  readonly word: string // ひらがな
  readonly category: WordCategory
}

/** カードの ID（1 問の中で一意。同じ文字のカードも別の ID） */
export type CardId = number

export interface Card {
  readonly id: CardId
  readonly text: string // 例：'ぎょ'、'っ'、'さ'
}

/** 1 問分のデータ */
export interface WordSortQuestion {
  readonly word: string
  readonly category: WordCategory
  /** 正しい順のカード */
  readonly cards: readonly Card[]
  /** カード置き場での並び（最初にバラバラにした順。カードの「定位置」になる） */
  readonly poolOrder: readonly CardId[]
}

/** 盤面の状態 */
export interface BoardState {
  /** マスごとに入っているカード（空なら null）。長さ = カード枚数 */
  readonly slots: readonly (CardId | null)[]
  /** 選んだ状態のカード（カード置き場のカードのみ） */
  readonly selected: CardId | null
}

/** カードを離した場所 */
export type DropTarget = { readonly kind: 'slot'; readonly index: number } | { readonly kind: 'pool' }

/** こたえあわせの結果 */
export type AttemptOutcome =
  | { readonly kind: 'correct'; readonly firstTry: boolean } // 正解（1回目かどうか）
  | { readonly kind: 'retry' } // 1回目の不正解 → やり直し
  | { readonly kind: 'reveal' } // 2回目も不正解 → 正解を見せる
```

- カード置き場はマスに入っていないカードから導けるため、状態として持たない（`poolOrder` の順に、マスに入っていないものを表示する。入っているカードの場所は空き枠にして、ほかのカードの位置がずれないようにする）

## 4. ゲームロジック（純粋関数）の仕様

`src/games/word-sort/logic.ts`。Vue・DOM に依存しない。

### 4.1 定数

| 定数 | 値 | 意味 |
|---|---|---|
| `LEVEL_CARD_COUNTS` | `{ three: 3, four: 4, five: 5 }` | レベルごとのカード枚数 |
| `CATEGORY_LABELS` | `{ food: 'たべもの', season: 'きせつ・ぎょうじ', daily: 'せいかつ用品', nature: 'どうぶつ・しぜん' }` | 種類のヒントの表示名 |
| `MAX_ATTEMPTS` | `2` | 1 問あたりのこたえあわせの回数 |
| `SMALL_KANA` | `'ゃゅょぁぃぅぇぉゎ'` | 前の文字とくっつける小さい字（「っ」は含めない） |

### 4.2 関数

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toWordSortLevel` | `level: string \| null` | `WordSortLevelId` | 不正な値・null は `'three'` |
| `splitIntoCards` | `word: string` | `string[]` | 1 文字 1 枚。`SMALL_KANA` は前の文字にくっつける。例：`ぎょうざ`→`['ぎょ','う','ざ']`、`なっとう`→`['な','っ','と','う']` |
| `wordsForLevel` | `level, words = WORDS` | `WordEntry[]` | カード枚数がレベルと一致する単語（レベルはデータに持たせず、カード枚数から決める） |
| `createQuestion` | `entry: WordEntry, random` | `WordSortQuestion` | カードに 0 から順に ID を付ける。`poolOrder` はシャッフルし、**文字の並びが正しい順と同じになったらやり直す**（同じ文字のカードがあるため、ID ではなく文字列で比べる） |
| `generateQuestions` | `level, count, random = Math.random, words = WORDS` | `WordSortQuestion[]` | レベルの単語から **重複なし** で `count` 語を選ぶ。`count` が単語数を超える・負・小数なら `RangeError` |
| `createEmptyBoard` | `question` | `BoardState` | マスはすべて空、選択なし |
| `isInPool` | `board, cardId` | `boolean` | マスに入っていなければ true |
| `toggleSelect` | `board, cardId` | `BoardState` | カード置き場のカードを選ぶ／選び直す／選ぶのをやめる。マスに入ったカードは対象外（そのまま返す） |
| `placeCard` | `board, cardId, slotIndex` | `BoardState` | カードをマスに入れる。カードが別のマスにあればそこから外す。入れる先に別のカードがあれば、そのカードはカード置き場に戻る。選択は解除 |
| `returnToPool` | `board, cardId` | `BoardState` | マスからカードを外す（カード置き場の定位置に戻る）。選択は解除 |
| `applyDrop` | `board, cardId, target: DropTarget` | `BoardState` | `slot` なら `placeCard`、`pool` なら `returnToPool` |
| `isBoardFull` | `board` | `boolean` | マスがすべて埋まっていれば true |
| `boardText` | `question, board` | `string` | マスの文字をつなげた文字列（空のマスは含めない） |
| `isCorrect` | `question, board` | `boolean` | 埋まっていて、`boardText` が `word` と一致 |
| `evaluateAttempt` | `question, board, attempt: number` | `AttemptOutcome` | 正解 → `correct`（`firstTry = attempt === 1`）。不正解で `attempt < MAX_ATTEMPTS` → `retry`、それ以外 → `reveal` |
| `createRevealedBoard` | `question` | `BoardState` | 正しい順にカードが入った盤面（2 回目も不正解のときの表示用） |
| `resolveDropTarget` | `point, places: DropPlace[], maxDistance` | `DropTarget` | マスとカード置き場の枠のうち、離した位置が中にある枠、なければ中心が `maxDistance` 以内で最も近い枠。どこにも近くなければカード置き場（レビュー後に追加。10 章） |

### 4.3 共通の純粋関数（`src/utils/pointer.ts`）

| 関数 | 引数 | 戻り値 | 仕様 |
|---|---|---|---|
| `movedBeyond` | `start: Point, current: Point, threshold: number` | `boolean` | 移動量が `threshold` を超えたら true（それまではタップ扱い） |
| `findNearestTarget` | `point: Point, targets: readonly { key: T; rect: Rect }[], maxDistance: number` | `T \| null` | `point` が枠の中にある枠を優先。なければ、枠の中心が `maxDistance` 以内で最も近いもの。どれもなければ null |

## 5. 画面の進行と状態管理

### 5.1 `WordSortPlay` の状態

| 状態 | 内容 |
|---|---|
| `questions` | `generateQuestions(toWordSortLevel(level), questionCount)`（画面を開いたときに 1 回だけ作る） |
| `index` | 何問目か（0 から） |
| `board` | 盤面（`BoardState`） |
| `attempt` | こたえあわせの回数（1 または 2） |
| `phase` | `'placing'`（並べている）／`'retry'`（1 回目の不正解のあと並べ直している）／`'correct'`（正解）／`'revealed'`（正解を表示） |

### 5.2 状態の移り変わり

```
placing ──こたえあわせ──▶ 正解 ─────────────▶ correct ──次へ──▶ 次の問題の placing
   │                      （answer(true) を通知）
   └──こたえあわせ──▶ 不正解 ─▶ retry
                      （answer(false) を通知）
retry ───こたえあわせ──▶ 正解 ─────────────▶ correct（通知しない）
   └──こたえあわせ──▶ 不正解 ─▶ revealed（board = createRevealedBoard）（通知しない）
correct / revealed ──「次へ」──▶ 次の問題（最後の問題は「結果を見る」→ finish を通知）
```

- `answer` は 1 問につき 1 回だけ（1 回目のこたえあわせのとき）
- 盤面の操作（タップ・ドラッグ）は `placing` と `retry` のときだけ受け付ける（`WordSortBoard` の `disabled`）
- 「こたえあわせ」は `isBoardFull(board)` のときだけ押せる（`BigButton` の `disabled`）

### 5.3 Pinia との関わり

- このゲームはストアを直接使わない
- 正答数の集計・今日の成果への記録・結果画面への移動・「やめる」の確認は、共通基盤（`GamePlayView`）が `answer` と `finish` を受けて行う

### 5.4 次の操作の伝え方

画面下の案内表示は使わない（2026-12-19 決定。10 章）。次の操作はボタンで伝える。

| 状態 | ボタン |
|---|---|
| placing / retry で、まだ埋まっていない | 「こたえあわせ」（オレンジ）を押せない状態（灰色） |
| すべて埋まった | 「こたえあわせ」がオレンジで押せる |
| retry に入った直後（まだ何も動かしていない） | 「こたえあわせ」は押せない状態（灰色）。マスのカードを動かすと押せる |
| correct / revealed | 「次へ」（最後は「結果を見る」）（青） |

## 6. 操作の仕組み（`usePointerDrag` と `WordSortBoard`）

### 6.1 `usePointerDrag`（共通 composable）

```ts
interface DragState<T> { item: T; point: Point }

function usePointerDrag<T>(options: {
  onTap: (item: T) => void
  onDrop: (item: T, point: Point) => void
  threshold?: number // 既定 DRAG_THRESHOLD_PX
  itemKey?: (item: T) => unknown // 同じ要素へのタップかを判定するキー（既定は item そのもの）
}): {
  dragging: Readonly<Ref<DragState<T> | null>>
  /** ドラッグできる要素に v-on で付ける */
  handlers: (item: T) => { onPointerdown: (e: PointerEvent) => void }
}
```

| 定数 | 値（案） | 意味 |
|---|---|---|
| `DRAG_THRESHOLD_PX` | 16 | これ以下の移動はタップとみなす（手の震え対策） |
| `TAP_DEBOUNCE_MS` | 300 | 続けてのタップを無視する時間。同じ要素に加え、同じ場所（`DRAG_THRESHOLD_PX` 以内）のタップも無視する（誤タップ対策） |
| `DRAG_LIFT_PX` | 48 | ドラッグ中のカードを指より上にずらす量（指で隠れないように） |

- `pointerdown` は各要素で受け、そのあとの `pointermove`・`pointerup`・`pointercancel` は `window` で受ける（ドラッグ中に元の要素から指が外れても追えるように）
- `handlers(item, { draggable })`：`draggable: false` の要素（マス）はタップだけを受け付ける。`itemKey` で同じ要素かを判定する
- 移動量が `DRAG_THRESHOLD_PX` を超えるまでは何もしない。超えたら `dragging` を設定し、カードを指に追従させる
- `pointerup`：ドラッグしていなければ `onTap`、していれば `onDrop`（離した位置はカードの中心＝指の位置から `DRAG_LIFT_PX` 上）
- `pointercancel`：ドラッグをやめ、カードは元の場所に戻る（何も通知しない）
- 操作中の別の指・主ボタン以外（マウスの右クリックなど）は無視する。`isPrimary` は見ない（手のひらや支える指が先に触れていても操作できるように）
- ボタンを押していない `pointermove`（離した合図を受け取れなかった）が来たら操作を終える
- `click` イベントは使わない（タップの二重処理を防ぐ）

### 6.2 `WordSortBoard` での使い方

| 操作 | `WordSortBoard` が出すイベント | `WordSortPlay` の処理 |
|---|---|---|
| カード置き場のカードをタップ | `tapCard(id)` | `toggleSelect` |
| マスに入ったカードをタップ | `tapCard(id)` | 選んでいなければ `returnToPool`、カードを選んでいれば `placeCard(selected, そのマス)`（入れ替え。前のカードは下に戻る） |
| 空いているマスをタップ | `tapSlot(i)` | 選んでいれば `placeCard(selected, i)`、選んでいなければ何もしない |
| カードを離した | `dropCard(id, target)` | `applyDrop`（下記で target を決める） |

- 離した場所の判定：マスとカード置き場の枠（`getBoundingClientRect`）を `resolveDropTarget` に渡す。`maxDistance` はカード 1 枚分の大きさ。カード置き場の枠も候補にするので、元の場所の近くで離せばカード置き場に戻る
- 盤面は問題ごとに作り直す（`:key`）。ボタンの押下表示中（`useTapGuard` のロック中）は盤面を操作できない
- 盤面全体に `touch-action: none`、カードに `user-select: none` と `-webkit-touch-callout: none`（長押しの文字選択・メニューを出さない）
- ドラッグ中、元の場所には空き枠を表示し、ドラッグ中のカードは `position: fixed` と `transform` で指に追従させる（`pointer-events: none`）

## 7. 画面レイアウト（上から下への配置）

```
┌─────────────────────────────────────────────────┐
│ [3問目／10問]  ばらばらの文字をならべて、          [やめる] │ ← QuestionFrame（既存）
│               ことばを作ってください                      │
├─────────────────────────────────────────────────┤
│                  【 たべもの 】                         │ ← 種類のヒント
│                                                 │
│        [  ] [  ] [  ] [  ] [  ]                   │ ← 答えのマス（点線の枠）
│                                                 │
│        [さ] [つ] [い] [ま] [も]                   │ ← カード置き場
├─────────────────────────────────────────────────┤
│              [ こたえあわせ ]                      │ ← answer スロット（オレンジ）
└─────────────────────────────────────────────────┘
```

### 7.1 追加するトークン（`tokens.css`）

| トークン | 値（案） | 理由 |
|---|---|---|
| `--card-size` | `clamp(88px, 18vh, 180px)` | 案内表示の削除で空いた高さを使い、できるだけ大きくする（ユーザーの指示。15vh → 14vh → 18vh） |
| `--font-size-card` | `clamp(48px, 8.5vh, 88px)` | 問題文と同じ 48px 以上。カードに合わせて大きくした（7vh → 8.5vh） |
| `--color-card-selected-bg` ほか | 既存の色から作る | 選んだ状態・空きマスの見た目。コントラストは AA を確認する |
| `--color-accent`・`--color-disabled-bg` ほか | オレンジ `#c2410c`・灰色 `#dcdad5` | 「こたえあわせ」の色と、押せないボタンの色（10 章） |

### 7.2 収まることの根拠

ヘッドレス Chrome で計測した値（案内表示の削除後・カード 18vh）。

| 部分 | 1024×768 | 1280×800 |
|---|---|---|
| 中央（問題）の高さ | 503px | 506px |
| 中央の内側（余白を除く） | 455px | 458px |
| 種類のヒント ＋ 間隔 ＋ 盤面（カード 2 列 ＋ 間隔 40px） | 385px | 404px |
| **余裕** | **70px** | **54px** |

- カード：1024×768 で 138px、1280×800 で 144px。カードの文字は 65.28px／68px
- 「おしい！」などの表示中は下の段が約 28px 高くなるが、余裕の中に収まる（やり直し中・正解表示中も、はみ出しなしを確認済み）
- 1280×800 では見出しの文字が大きくなり指示文が 2 行になるため、カードの列の間隔を 48px → 40px、種類のヒントの上下の余白を 8px → 4px に詰めている
- 横幅：5 枚 × 138px ＋ 間隔 4 × 約 31px ＝ 約 814px（1024×768 の中央の幅 946px に収まる）

### 7.3 見た目の区別（色だけに頼らない）

| 状態 | 見た目 |
|---|---|
| 空いているマス | 点線の枠・薄い背景 |
| カード置き場の空き枠（カードが戻る場所） | 細い点線・背景なし（マスと区別する） |
| カード置き場のカード | 実線の枠・白い背景・下に影 |
| 選んだカード | 太い枠（強調色）・少し持ち上がる（上に移動・影が大きい）・上に「▼」の印 |
| マスに入ったカード | 実線の枠・マスにぴったり |
| ドラッグ中 | 少し大きく・影が大きい。元の場所は空き枠 |
| 正解を表示した盤面 | マスのカードを正解の並びで表示（色・記号は AnswerFeedback に任せる） |

## 8. テスト方針

| 対象 | 確かめること |
|---|---|
| `data.ts` | ひらがなだけ（「ー」なし）／カード枚数が 3〜5／各レベル 20 語／各レベル・各種類 5 語ずつ／重複なし／どの単語もカードに 2 種類以上の文字がある（バラバラにできる） |
| `splitIntoCards` | `ぎょうざ`・`ちゃわんむし`・`しょうがつ`・`なっとう`・小さい字なし・空文字 |
| `toWordSortLevel` | 正しい ID・不正な値・null |
| `wordsForLevel` | カード枚数で振り分けられる |
| `createQuestion` | カードの文字をつなげると単語になる／ID が一意／`poolOrder` が全カードを 1 回ずつ含む／**100 個のシードで、並びが正しい順にならない**（同じ文字を含む `たなばた`・`ちらしずし` も） |
| `generateQuestions` | 指定数／重複なし／レベルのカード枚数どおり／単語数を超える・負・小数で `RangeError`／同じシードで同じ結果 |
| 盤面操作 | 選ぶ・選び直す・選ぶのをやめる／入れる／入っているマスに入れると前のカードが戻る／マスからマスへ動かす／戻す／マスのカードは選べない／元の盤面を書き換えない |
| 判定 | 埋まっていないと不正解／同じ文字のカードはどちらを置いても正解／`evaluateAttempt` の 3 つの結果（1 回目正解・1 回目不正解・2 回目正解・2 回目不正解） |
| `utils/pointer.ts` | しきい値ちょうど・超えた／枠の中を優先／最も近いもの／遠すぎると null／ちょうど `maxDistance`／枠の線上／枠が 0 件 |
| `resolveDropTarget` | 元の場所で離すとカード置き場／マスの中ならそのマス／列の間では近いほう／遠ければカード置き場 |
| `usePointerDrag` | タップとドラッグの判別・しきい値・続けてのタップ（同じ要素・同じ場所）・別の指・右クリック・cancel・離した合図の取りこぼし・後始末 |
| `WordSortPlay` | answer が 1 問につき 1 回（1 回目正解／1 回目不正解 → 2 回目正解／2 回とも不正解）・finish が 1 回・次の問題でリセット・入れ替え・判定後は操作不可 |
| 画面 | ドラッグとタップの通し確認は、ヘッドレス Chrome のタッチ操作と実機（Android の Chrome）で行う |

## 9. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| Android の Chrome で、ドラッグ中に画面がスクロール・拡大・再読み込みされる | 盤面に `touch-action: none`、全体に `overscroll-behavior: none`。実機で確認する |
| 長押しで文字選択やメニューが出る | `user-select: none`・`-webkit-touch-callout: none`、`contextmenu` を止める |
| 手の震えでタップがドラッグと判定される | 16px までの移動はタップ扱い。実機で試して `DRAG_THRESHOLD_PX` を調整する |
| ドラッグで狙ったマスに入らない | 枠の外でも、カード 1 枚分の距離までは最も近いマスに入れる（`findNearestTarget`） |
| 古い端末で、ドラッグ中の追従がもたつく | 位置の更新は `transform` のみ。影などの重い効果はドラッグ中に変えない |
| jsdom では Pointer Events を十分に試せない | 判定は純粋関数に分けて単体テストする。通しの操作はヘッドレス Chrome と実機で確認する |
| 並べ替えると別のことばになる単語が残っている | 単語リストは要件書で確認済み。判定は単語との完全一致のみ。気になる単語が見つかれば `data.ts` を差し替える |
| 5 文字レベルが難しすぎる | 試用の結果を見てヒントの追加を検討する（今回は対象外） |

## 10. 実装中の変更（2026-12-19）

| 変更 | 理由 |
|---|---|
| **画面下の案内表示をすべての画面から削除**（`GuideMessage.vue` を削除し、`QuestionFrame`・`PageLayout`・`ConfirmDialog` と各画面から案内を外した） | ユーザーの指示。全体要件書（4 章）・`.claude/rules/elderly-ui.md`・チェックリストも更新した |
| **「こたえあわせ」をオレンジに**（`BigButton` に `variant="accent"` を追加）。押せないボタンはすべて灰色に | ユーザーの指示。青い「次へ」やカードと区別する。コントラストは AA（5.18:1・灰色 6.34:1） |
| `usePointerDrag` に `itemKey` を追加し、時刻を `Date.now()` で取るように変更 | 盤面が描画のたびに item を作り直すため、続けてのタップを無視する処理が効いていなかった（ブラウザでの確認で発見） |
| `usePointerDrag.test.ts` を追加 | 上の不具合を単体テストで防ぐため。疑似的なポインタイベントで 12 件を確認 |
| マスに入ったカードを、マスの当たり判定より手前に表示（`z-index`） | マスの当たり判定を広げる透明な領域がカードの上に重なり、カードのタップがマスに取られていた |
| `--card-size` を `15vh` → `14vh`、カードの列の間隔を 48px → 40px、種類のヒントの余白を 8px → 4px | 1280×800 で問題部分が 5px はみ出したため（7.2） |
| **カードを大きく**（`--card-size` 14vh → 18vh、`--font-size-card` 7vh → 8.5vh） | ユーザーの指示。案内表示の削除で空いた高さを使った（7.2） |
| カードを離した場所の候補に、カード置き場の枠を追加（`resolveDropTarget`） | レビューで発見：少し動かして元の場所で離すと、真上のマスに入ってしまっていた |
| 続けてのタップを、同じ要素に加えて同じ場所でも無視する | レビューで発見：空いたマスの二度押しで、入れたカードがすぐ下に戻っていた |
| カードを選んだまま、カードの入っているマスを押すと入れ替える | レビューで発見：選んだカードが入らず、選択が消えていた（要件 3.2 に合わせた） |
| `isPrimary` を見ない。ボタンを押していない move で操作を終える | レビューで発見：手のひらなどが先に触れていると反応しない／マウスで操作が残ることがある |
| ボタンの押下表示中は盤面を操作できない。盤面を問題ごとに作り直す（`:key`） | レビューで発見：「こたえあわせ」の待ち時間にカードを外すと何も起きないことがある／前の問題の操作が残るおそれ |
| 共通：「結果を見る」の二度押しで二重に記録しない（`GamePlayView`） | レビューで発見（サンプルゲームにも効く） |
| 種類のヒントを枠線なし・控えめな背景に。カード置き場の空き枠を細い点線に。ドラッグ中のカードを少し大きく | レビューで発見：ヒントがボタンに見える／戻る場所が見えない／設計 7.3 の未実装 |
| 指示文・見出しを、ことばの途中で改行しない（`word-break: auto-phrase`） | 「こ／とば」のように改行されていた |
| テストを追加（全単語 × 複数シード、凍結した盤面、`resolveDropTarget`、`usePointerDrag`、`WordSortPlay`） | レビューでテスト不足の指摘 |

## 変更（2026-12-22・ユーザーの指示）：正誤の表示と「次へ」

答えたら、問題の真ん中に大きな ○（正解）・△（不正解）を重ねて出すだけにし、「正解です！」「おしい！」などの文言は画面に出さない（読み上げだけ）。`AnswerFeedback` は `QuestionFrame` の `feedback` スロットに入れる（props は `correct`・`answer`・`auto-hide`。旧 `correctAnswer`・`detail`・`title` は廃止）。全体のルールは `docs/requirements/00-overview.md` の 4 章「正誤の表示」。

- 1 回目の不正解：△ を少しだけ出して消す。2 回とも不正解：△ だけ（マスに正解のことばが並ぶ）
