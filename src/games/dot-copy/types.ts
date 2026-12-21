export type DotCopyLevelId = 'easy' | 'normal' | 'hard'

/** 点（左上が col 0・row 0） */
export interface Dot {
  readonly col: number
  readonly row: number
}

/**
 * となりどうし（上下左右・ななめ）の 2 つの点を結ぶ線 1 本。
 * 向きを問わないため、必ず from が先（row → col の順で小さいほう）になるように作る（normalizeSegment）
 */
export interface Segment {
  readonly from: Dot
  readonly to: Dot
}

/** 線の集まり（お手本・描いた線）。描いた線は引いた順に並べる（「1つ もどす」のため） */
export type Figure = readonly Segment[]

/** 盤の上の位置（点の座標。点 (col, row) が (col, row)。スワイプの指の位置に使う） */
export interface GridPoint {
  readonly x: number
  readonly y: number
}

export interface DotCopyLevelSetting {
  /** 1 辺の点の数（3 → 3×3） */
  readonly size: number
  /** お手本の線の本数の範囲 */
  readonly minLines: number
  readonly maxLines: number
  /** ななめの線を使うか */
  readonly diagonal: boolean
}

export interface DotCopyQuestion {
  readonly size: number
  readonly model: Figure
}

/** タップしたあとの状態 */
export interface TapResult {
  /** 選んでいる点（なければ null） */
  readonly selected: Dot | null
  /** 新しく引く線（0 本か 1 本） */
  readonly segments: readonly Segment[]
}

/** スワイプで指が動いたあとの状態 */
export interface TraceResult {
  /** 最後にふれた点（次の線はここから引く） */
  readonly current: Dot
  /** この動きで新しく引く線（たどった順） */
  readonly segments: readonly Segment[]
}
