/** 下の端まであと何 px なら「下に続きはない」とみなすか（小数のずれで印が出たままにならないように） */
export const SCROLL_END_THRESHOLD_PX = 8
/** 要素を画面に入れるとき、画面の上下の端からあける量 */
export const REVEAL_MARGIN_PX = 16

/** スクロールの状態（px） */
export interface ScrollMetrics {
  readonly scrollTop: number
  readonly viewportHeight: number
  readonly scrollHeight: number
}

/** 画面に対する縦の範囲（px。getBoundingClientRect の top・bottom） */
export interface VerticalRange {
  readonly top: number
  readonly bottom: number
}

/** 下にまだ続き（スクロールして見る内容）があるか */
export function hasMoreBelow(
  metrics: ScrollMetrics,
  threshold: number = SCROLL_END_THRESHOLD_PX,
): boolean {
  return metrics.scrollHeight - (metrics.scrollTop + metrics.viewportHeight) > threshold
}

/** いちばん上の top から、いちばん下の bottom までの範囲。空なら null */
export function unionRange(ranges: readonly VerticalRange[]): VerticalRange | null {
  if (ranges.length === 0) return null
  return {
    top: Math.min(...ranges.map((range) => range.top)),
    bottom: Math.max(...ranges.map((range) => range.bottom)),
  }
}

/**
 * target を画面に入れるために縦にスクロールする量（正：下へ、負：上へ、0：そのまま）。
 * 画面より高いときは、prefer が top なら上の端（上にある正誤の表示など）、
 * bottom なら下の端（下にある「次へ」など）をそろえる
 */
export function revealScrollDelta(
  target: VerticalRange,
  viewportHeight: number,
  margin: number = REVEAL_MARGIN_PX,
  prefer: 'top' | 'bottom' = 'top',
): number {
  if (target.bottom - target.top + margin * 2 > viewportHeight) {
    return prefer === 'top' ? target.top - margin : target.bottom - (viewportHeight - margin)
  }
  if (target.top < margin) return target.top - margin
  if (target.bottom > viewportHeight - margin) return target.bottom - (viewportHeight - margin)
  return 0
}
