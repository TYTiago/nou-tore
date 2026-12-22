import type { Point, Rect } from '@/utils/pointer'

export type ShapePuzzleLevelId = 'easy' | 'normal' | 'hard'

/** マス目の座標（1 マス = 1。左上が 0,0。右と下に増える） */
export interface GridPoint {
  readonly x: number
  readonly y: number
}

/** 図形。頂点を順に並べた、へこみのない多角形。頂点は整数 */
export type Shape = readonly GridPoint[]

/** 問題 1 つ。pieces は完成したときの位置で書く */
export interface Puzzle {
  readonly id: string
  /** 枠の 1 辺のマスの数 */
  readonly size: number
  readonly pieces: readonly Shape[]
}

/** ピースの番号（Puzzle.pieces の添字） */
export type PieceId = number

export interface PuzzlePieceData {
  readonly id: PieceId
  /** 左上を 0,0 にそろえた形 */
  readonly shape: Shape
  readonly width: number
  readonly height: number
  /** 用意した答えの位置（左上） */
  readonly answer: GridPoint
}

export interface ShapePuzzleQuestion {
  readonly puzzleId: string
  readonly size: number
  readonly pieces: readonly PuzzlePieceData[]
  /** 置き場の並べ方を探し始める順番（ばらばら） */
  readonly trayOrder: readonly PieceId[]
}

/** 盤の状態。placements は PieceId の順で、null は置き場にある */
export interface BoardState {
  readonly placements: readonly (GridPoint | null)[]
  readonly selected: PieceId | null
}

/** ドラッグしたピースを離した所。topLeft はピースの左上で、マス目にそろえる前の値（小数） */
export type DropTarget =
  { readonly kind: 'frame'; readonly topLeft: GridPoint } | { readonly kind: 'outside' }

/**
 * 枠と置き場の並べ方
 * - side：左右に並べ、名前を上に置く／stacked：上下に並べる／low：左右に並べ、名前を左に縦書きで置く
 */
export type BoardArrangement = 'side' | 'stacked' | 'low'

export interface BoardArea {
  readonly width: number
  readonly height: number
}

/** 盤の中の配置（px。盤の左上が 0,0） */
export interface BoardLayout {
  /** 1 マスの大きさ */
  readonly cell: number
  /** 置き場のピースどうしの間 */
  readonly gap: number
  /** 枠の内側（線は外側に描く） */
  readonly frame: Rect
  /** ピース置き場（タップを受ける範囲） */
  readonly tray: Rect
  /** 置き場に並んだピース全体の範囲 */
  readonly group: Rect
  /** 置き場での各ピースの左上（PieceId の順） */
  readonly homes: readonly Point[]
}
