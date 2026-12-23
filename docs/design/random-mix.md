# 設計書：おまかせ（`random-mix`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/random-mix.md`
- 状態：確定

## 1. 作成・変更するファイル一覧

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/games/random-mix/types.ts`・`constants.ts` | 新規 | 型・ゲームID |
| `src/games/random-mix/logic.ts`・`logic.test.ts` | 新規 | 出すゲームの順番とレベルを決める |
| `src/games/random-mix/RandomMixPlay.vue`・`RandomMixPlay.test.ts` | 新規 | 各ゲームの問題画面を 1 問ずつ順に出す |
| `src/games/random-mix/MixLoadError.vue`・`MixLoadError.test.ts` | 新規 | 問題画面を読み込めなかったときの画面 |
| `src/games/random-mix/RandomMixPicture.vue` | 新規 | トップ画面の絵 |
| `src/games/random-mix/index.ts` | 新規 | ゲームの定義 |
| `src/games/index.ts` | 変更 | 一覧の先頭に登録する |
| `src/composables/useQuestionProgress.ts`・`useQuestionProgress.test.ts` | 新規 | 全体の問題番号の受け渡しと、「次へ」の文言 |
| `src/components/QuestionFrame.vue` | 変更 | 全体の問題番号があれば、それを出す |
| `src/views/GamePlayView.vue` | 変更 | 1 問も答えずに終わったら、記録せずトップへ戻る |
| `src/games/*/*Play.vue`（16 個） | 変更 | 「次へ」の文言を `useNextLabel` で決める（1 行の置きかえ） |
| `docs/requirements/00-overview.md`・`docs/design/game-picture.md`・`.claude/skills/add-game/SKILL.md` | 変更 | おまかせの追加と、ゲーム側の約束を書く |

## 2. コンポーネント構成

おまかせも、ほかと同じ「ゲーム」として登録する。レベル選択・出題数選択・やめる・記録・結果は、共通画面をそのまま使う。

```
GamePlayView（共通）
└── RandomMixPlay
    └── 各ゲームの問題画面（level と question-count="1" を渡す。1 問ごとに作り直す）
        └── QuestionFrame（全体の問題番号を出す）
```

- 各ゲームは「1 問だけのゲーム」として動く。`answer` はそのまま上へ伝え、`finish` を受けたら次の問題へ進む。最後の問題の `finish` だけを上へ伝える
- 次の問題のゲームは先に読み込んでおき、切りかわるときに画面が空にならないようにする
- 読み込みに失敗したら 2 回までやり直し、それでもだめなら `MixLoadError`（「この 問題は いま 出せません」と「次へ」「やめる」）を出す。その問題は答えた数に入れない
- `RandomMixPlay` は `GAMES` を読み、`GAMES` は `RandomMixPlay` を遅延読み込みで参照するので、読み込みの順番の問題は起きない

### props・emits

`RandomMixPlay` は `GamePlayProps`・`GamePlayEmits` のとおり。

## 3. 型定義

```ts
export type RandomMixLevelId = 'easy' | 'normal' | 'hard'
/** おまかせの 1 問（どのゲームを、どのレベルで出すか） */
export interface MixEntry {
  readonly game: GameDefinition
  readonly levelId: string | null
}
```

```ts
// useQuestionProgress.ts
export interface QuestionProgress {
  readonly current: number // 1 から
  readonly total: number
  readonly skip?: () => void // あるときだけ QuestionFrame に「とばす」を出す
}
```

## 4. ゲームロジック（純粋関数）の仕様

| 関数 | 引数 | 戻り値 | 仕様・条件 |
|---|---|---|---|
| `toRandomMixLevel` | `level: string \| null` | `RandomMixLevelId` | 不正な値は `easy` |
| `levelIdFor` | `game, level` | `string \| null` | レベルの並び順で対応させる。レベルが足りなければ最後のレベル、レベルのないゲームは `null` |
| `createMix` | `games, level, count, random` | `MixEntry[]` | 全ゲームを 1 回ずつシャッフルして並べ、足りなければ次の周を足す。周の境目で同じゲームが続かない。ゲームがない・出題数が正しくないときは `RangeError` |

## 5. 状態管理（Pinia）との関わり

`GamePlayView` が今までどおり 1 件として記録する。`scoreLabel` は「できた」。ストアは変更しない。

## 6. 画面レイアウト（上から下への配置）

各ゲームの画面のまま。問題番号の文字の長さも今と同じ範囲（最大「15問目 ／ 15問」）なので、収まり方は変わらない。

## 7. テスト方針

| 対象 | 確かめること |
|---|---|
| `logic.ts` | 出題数・重複なし・周の境目・レベルの対応・境界値。登録済みの全ゲームにレベルが 3 つある（またはない）こと |
| `useQuestionProgress` | 全体の番号があるとき・ないときの「次へ」の文言 |
| `RandomMixPlay` | 番号が進む・`answer` と `finish` の伝え方・ゲームに渡す props。登録済みの全ゲームが 1 問で表示でき、全体の番号が出ること |

## 8. リスクと代替案

| リスク | 対策・代替案 |
|---|---|
| 新しいゲームが「次へ」の文言を自分で決めると、途中で「結果を見る」と出る | `useNextLabel` を使うことを `add-game` スキルに書く |
| まちがいさがしなど、1 問が長いゲームが混ざる | 試用で長すぎるようなら、対象から外す設定を検討する |
