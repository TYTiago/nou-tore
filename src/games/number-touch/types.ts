export type NumberTouchLevelId = 'easy' | 'normal' | 'hard'

/** 数字を置くマス目の大きさ */
export interface NumberTouchGrid {
  readonly cols: number
  readonly rows: number
}

/** レベルごとの設定 */
export interface NumberTouchLevelSetting {
  /** 押す数字の数（1〜count） */
  readonly count: number
  readonly grid: NumberTouchGrid
}

/** 数字 1 つの置き場所 */
export interface NumberTouchItem {
  /** 数字（1 から） */
  readonly value: number
  /** マス（左上が col 0・row 0） */
  readonly col: number
  readonly row: number
  /** マスの中心からのずれ（-1〜1）。実際にずらす量は画面の大きさから CSS で決める */
  readonly dx: number
  readonly dy: number
}

export interface NumberTouchLayout {
  readonly grid: NumberTouchGrid
  /** 数字の小さい順に並べる（items[i].value === i + 1） */
  readonly items: readonly NumberTouchItem[]
}

/** 1 問分 */
export interface NumberTouchQuestion {
  readonly layout: NumberTouchLayout
}

/**
 * 数字をタップした結果
 * - advanced：次に押す数字だった → 次の数字へ
 * - cleared：最後の数字だった → クリア
 * - ignored：ちがう数字・押した数字 → 何も変えない
 */
export type NumberTouchTapResult =
  | { readonly kind: 'advanced'; readonly nextNumber: number }
  | { readonly kind: 'cleared' }
  | { readonly kind: 'ignored' }
