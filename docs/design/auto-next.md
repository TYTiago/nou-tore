# 設計書：正解したら自動で次の問題へ（`auto-next`）

- 作成日：2026-12-22
- 要件書：`docs/requirements/auto-next.md`

## 1. 作成・変更するファイル

| ファイル | 新規／変更 | 内容 |
|---|---|---|
| `src/composables/useAutoNext.ts` | 新規 | 正解してから決まった時間で `next` を呼ぶ |
| `src/composables/useAutoNext.test.ts` | 新規 | 上のテスト |
| `src/composables/useTapGuard.ts` | 変更 | `lockFor(ms)`（ボタンを押していなくても、少しの間タップを受け付けない）を追加 |
| `src/composables/useGameSession.ts`・`src/views/GamePlayView.vue` | 変更 | `GameSession` に `paused`（「やめる」の確認を出している）を追加 |
| `src/games/*/*Play.vue`（11 ゲーム） | 変更 | `next` のあとで `useAutoNext` を呼ぶ |
| `vitest.setup.ts`・`vitest.config.ts` | 新規・変更 | テストごとに画面を片づける（残った画面のタイマーが、共有のタップのロックを動かすため） |

## 2. `useAutoNext(isCorrect, next)`

| 定数 | 値 | 意味 |
|---|---|---|
| `AUTO_NEXT_MS` | `2000` | ○ を見せてから進むまでの時間 |
| `AUTO_NEXT_LOCK_MS` | `600` | 進んだ直後に、タップを受け付けない時間 |

- `isCorrect()` が true で、タップのロック中でなく、`paused` でもない間だけ時間を数える。途中で条件が外れたら止め、戻ったら最初から数え直す
  - 回答ボタンの処理が終わる（ロックが外れる）のを待つので、実際は判定から約 2.3 秒で進む
  - 「次へ」を押した瞬間にロックがかかって止まるので、手で押したのと重なって 2 問進むことはない
- 1 問につき 1 回だけ進む（最後の問題は正解のまま残るため、くり返さないようにする）
- 画面を離れたらタイマーを消す

## 3. 各ゲームの条件

| ゲーム | `isCorrect` |
|---|---|
| 計算・計算のきごう・時計読み・じゃんけん・お買い物計算・ことばにする・順番おぼえ | `phase === 'correct'` |
| めいろ | `phase === 'reached'` |
| 点図形のまね | `phase === 'done'` |
| 数字タッチ・まちがいさがし | `phase === 'cleared'` |

- `phase` が `revealed`（正解を見せている）のときは進まない
- ことばにする・めいろ・点図形のまねの `next` にも、ほかのゲームと同じ二重実行の防止（`finished`）を入れた
