/** レベル（やさしい／ふつう／むずかしい） */
export type BoxCountLevelId = 'easy' | 'normal' | 'hard'

/** レベルごとの積み方の決まり（要件 4 章） */
export interface BoxCountLevelRule {
  /** 床のます目の数（よこ・おく） */
  readonly floorWidth: number
  readonly floorDepth: number
  /** 積める高さ（段の数）の上限 */
  readonly maxHeight: number
  /** 箱の数の範囲 */
  readonly minBoxes: number
  readonly maxBoxes: number
  /** かくれる箱：'none' は 1 こも出さない、'required' は 1 こ以上出す */
  readonly hidden: 'none' | 'required'
  /** いちばん高い列の高さがこれ以上（レベルの差をはっきりさせるため） */
  readonly minTallest: number
}

/**
 * 積み方。床のます目ごとの箱の高さ（0 は箱なし）。
 * heights[y][x]：y は手前から奥へ 0, 1, …、x は左から右へ 0, 1, …
 * 箱は床から隙間なく積む（宙に浮いた箱は表せない）
 */
export type StackHeights = readonly (readonly number[])[]

/** 1 つの箱の位置（ます目の x・y と、下から何段目か z。z は 0 から） */
export interface BoxPosition {
  readonly x: number
  readonly y: number
  readonly z: number
}

/** 1 問分のデータ */
export interface BoxCountQuestion {
  readonly heights: StackHeights
  /** 箱の数（かくれた箱を含む） */
  readonly answer: number
  /** かくれて見えない箱（2 回目も不正解のとき点線で見せる） */
  readonly hiddenBoxes: readonly BoxPosition[]
  /** 段ごとの箱の数（[1だんめ, 2だんめ, …]） */
  readonly layerCounts: readonly number[]
}
