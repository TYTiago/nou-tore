/** レベル：カードの枚数（3・4・5 枚） */
export type WordSortLevelId = 'three' | 'four' | 'five'

/** 単語の種類（種類のヒントとして表示する） */
export type WordCategory = 'food' | 'season' | 'daily' | 'nature'

/** 単語リストの 1 件 */
export interface WordEntry {
  /** ひらがな */
  readonly word: string
  readonly category: WordCategory
}

/** カードの ID（1 問の中で一意。同じ文字のカードも別の ID） */
export type CardId = number

export interface Card {
  readonly id: CardId
  /** カードの文字（例：'ぎょ'、'っ'、'さ'） */
  readonly text: string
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
export type DropTarget =
  { readonly kind: 'slot'; readonly index: number } | { readonly kind: 'pool' }

/** こたえあわせの結果 */
export type AttemptOutcome =
  /** 正解（1 回目かどうか） */
  | { readonly kind: 'correct'; readonly firstTry: boolean }
  /** 1 回目の不正解 → やり直し */
  | { readonly kind: 'retry' }
  /** 最後のこたえあわせも不正解 → 正解を見せる */
  | { readonly kind: 'reveal' }
