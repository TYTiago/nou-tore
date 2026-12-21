export type OrderMemoryLevelId = 'easy' | 'normal' | 'hard'

/** レベルごとの設定 */
export interface OrderMemoryLevelSetting {
  /** 盤のマスの数の範囲 */
  readonly minCells: number
  readonly maxCells: number
  /** 光る回数 */
  readonly steps: number
}

/** 盤の形の元データ（data.ts）。'#' がマス、'.' が空き。1 行が盤の 1 段 */
export interface ShapePattern {
  /** テストやデバッグで見分けるための名前（画面には出さない） */
  readonly name: string
  readonly rows: readonly string[]
}

/** マス 1 つ */
export interface BoardCell {
  /** 盤の中の番号（0 から。上の段から、左から右の順） */
  readonly id: number
  /** 位置（左上が col 0・row 0） */
  readonly col: number
  readonly row: number
}

/** 盤の形 */
export interface BoardShape {
  readonly name: string
  /** 形を囲む四角の大きさ */
  readonly cols: number
  readonly rows: number
  /** id の順に並べる（cells[i].id === i） */
  readonly cells: readonly BoardCell[]
}

/** 1 問分 */
export interface OrderMemoryQuestion {
  readonly shape: BoardShape
  /** 光るマスの id を光る順に（同じ id は入らない） */
  readonly sequence: readonly number[]
}

/**
 * マスをタップした結果
 * - advanced：次に押すマスだった → 押した数が 1 つ増える
 * - completed：最後のマスまで正しく押した
 * - missed：ちがうマスを押した
 */
export type OrderMemoryTapResult =
  | { readonly kind: 'advanced'; readonly tappedCount: number }
  | { readonly kind: 'completed' }
  | { readonly kind: 'missed' }

/** マス 1 つの表示 */
export type CellView =
  /** 何もない（光っていない・まだ押していない） */
  | { readonly kind: 'idle' }
  /** 光っている */
  | { readonly kind: 'lit' }
  /** 押した（order：押した順番。1 から） */
  | { readonly kind: 'tapped'; readonly order: number }
  /** 正しい順番を見せている（order：光った順番。1 から） */
  | { readonly kind: 'revealed'; readonly order: number }

/** マスの表示を決めるための、画面の状態 */
export interface CellViewState {
  /** 光っているマス（光っていなければ null） */
  readonly litCellId: number | null
  /** 今の答えで正しく押した数 */
  readonly tappedCount: number
  /** 正しい順番を見せている */
  readonly revealed: boolean
}
