import type { AsyncComponentLoader, Component } from 'vue'

/** ゲームのレベル（例：やさしい／ふつう／むずかしい） */
export interface GameLevel {
  /** URL に使う ID（英小文字・数字・ハイフン） */
  readonly id: string
  /** ボタンに表示する名前 */
  readonly label: string
  /** ボタンの下に表示する補足（例：「答えが 10 までの計算」）。改行（\n）で行を分けられる */
  readonly description?: string
}

/**
 * ゲームの定義。src/games/index.ts の GAMES に追加すると、
 * トップ画面・レベル選択・出題数選択に自動で表示される。
 */
export interface GameDefinition {
  /** URL とフォルダ名に使う ID（kebab-case。例：add-sub） */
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
  /** レベルの一覧。空配列ならレベル選択画面をとばす */
  readonly levels: readonly GameLevel[]
  /** 出題数の選択肢。省略時は DEFAULT_QUESTION_COUNTS */
  readonly questionCounts?: readonly number[]
  /** 結果画面・今日の成果で「〇問中 〇問 正解」の「正解」の代わりに使う言葉。省略時は DEFAULT_SCORE_LABEL */
  readonly scoreLabel?: string
  /**
   * 1 回選べば答えられる、1 問が短いゲーム。true のときだけ「何問とけるか」「時間内にとく」でも遊べる
   * （問題画面は SPRINT_QUESTION_COUNT 問まで作れること）
   */
  readonly shortQuestions?: boolean
  /** 問題画面のコンポーネント（遅延読み込み）。props と emits は GamePlayProps / GamePlayEmits に従う */
  readonly component: AsyncComponentLoader
}

/** 問題画面コンポーネントが受け取る props */
export interface GamePlayProps {
  /** 選ばれたレベルの ID。レベルのないゲームは null */
  level: string | null
  /** 出題数 */
  questionCount: number
}

/**
 * 問題画面コンポーネントが出すイベント
 * - answer：1 問ごとに 1 回だけ、正解かどうかを知らせる（正答数の数え方はゲームの要件書で決める）
 * - finish：全問終わり「結果を見る」が押されたとき、または最後の問題に正解して自動で進むとき
 */
export interface GamePlayEmits {
  answer: [correct: boolean]
  finish: []
}

/** 1 問の中での回答の結果（何回まで答えられるかは各ゲームで決める） */
export type AttemptOutcome =
  /** 正解（1 回目かどうか） */
  | { readonly kind: 'correct'; readonly firstTry: boolean }
  /** 不正解 → もう一度答えられる */
  | { readonly kind: 'retry' }
  /** 最後の回答も不正解 → 正解を見せる */
  | { readonly kind: 'reveal' }
