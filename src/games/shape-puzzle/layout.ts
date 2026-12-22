import type { Point, Rect } from '@/utils/pointer'
import {
  BOARD_GAP,
  FRAME_LINE,
  LABEL_SIZE,
  MAX_CELL,
  MIN_PIECE_PX,
  TRAY_GAP,
  TRAY_GAP_MIN,
} from './constants'
import type {
  BoardArea,
  BoardArrangement,
  BoardLayout,
  PieceId,
  ShapePuzzleQuestion,
} from './types'

/** 置き場に並べた結果（置き場の左上が 0,0。homes は PieceId の順） */
interface Packing {
  readonly homes: readonly Point[]
  readonly width: number
  readonly height: number
}

function isTooClose(a: Rect, b: Rect, gap: number): boolean {
  return (
    a.left < b.left + b.width + gap &&
    b.left < a.left + a.width + gap &&
    a.top < b.top + b.height + gap &&
    b.top < a.top + a.height + gap
  )
}

/** 大きさ width × height のものが入る所のうち、いちばん上（同じならいちばん左）。入らなければ null */
function findSpot(
  placed: readonly Rect[],
  { width, height }: BoardArea,
  area: BoardArea,
  gap: number,
): Rect | null {
  const ascending = (a: number, b: number) => a - b
  const lefts = [0, ...placed.map((rect) => rect.left + rect.width + gap)]
    .filter((left) => left + width <= area.width)
    .sort(ascending)
  const tops = [0, ...placed.map((rect) => rect.top + rect.height + gap)]
    .filter((top) => top + height <= area.height)
    .sort(ascending)
  for (const top of tops) {
    for (const left of lefts) {
      const spot = { left, top, width, height }
      if (!placed.some((rect) => isTooClose(spot, rect, gap))) return spot
    }
  }
  return null
}

/**
 * 全部のピースが入る並べ方を探す。1 枚ずつ findSpot の所に置き、入らなくなったら 1 つ前に戻って
 * 別のピースを先に置く（置く順番は trayOrder から始める）
 */
function packPieces(
  question: ShapePuzzleQuestion,
  area: BoardArea,
  cell: number,
  gap: number,
): Packing | null {
  const total = question.pieces.reduce((sum, { width, height }) => sum + width * height, 0)
  if (total * cell * cell > area.width * area.height) return null

  function search(
    placed: readonly { readonly id: PieceId; readonly rect: Rect }[],
    rest: readonly PieceId[],
  ): typeof placed | null {
    if (rest.length === 0) return placed
    const tried = new Set<string>()
    const rects = placed.map(({ rect }) => rect)
    for (const id of rest) {
      const piece = question.pieces[id]
      if (!piece) return null
      // 同じ大きさのピースは、どちらを先に置いても同じ
      const key = `${piece.width}x${piece.height}`
      if (tried.has(key)) continue
      tried.add(key)
      const rect = findSpot(
        rects,
        { width: piece.width * cell, height: piece.height * cell },
        area,
        gap,
      )
      if (!rect) continue
      const found = search(
        [...placed, { id, rect }],
        rest.filter((other) => other !== id),
      )
      if (found) return found
    }
    return null
  }

  const result = search([], question.trayOrder)
  if (!result) return null
  const rects = result.map(({ rect }) => rect)
  return {
    homes: question.pieces.map(({ id }) => {
      const rect = result.find((entry) => entry.id === id)?.rect
      return { x: rect?.left ?? 0, y: rect?.top ?? 0 }
    }),
    width: Math.max(...rects.map((rect) => rect.left + rect.width)),
    height: Math.max(...rects.map((rect) => rect.top + rect.height)),
  }
}

/** 枠（線を含む 1 辺が side）を置いた残りの、ピースを並べられる広さ */
function trayArea(area: BoardArea, side: number, arrangement: BoardArrangement): BoardArea {
  const { width, height } = area
  const gap = BOARD_GAP[arrangement]
  switch (arrangement) {
    case 'side':
      return { width: width - side - gap, height: height - LABEL_SIZE }
    case 'stacked':
      return { width, height: height - side - gap - LABEL_SIZE * 2 }
    case 'low':
      return { width: width - side - gap - LABEL_SIZE * 2, height }
  }
}

/** 枠（線を含む）が入るか */
function frameFits(area: BoardArea, side: number, arrangement: BoardArrangement): boolean {
  const labelHeight = arrangement === 'low' ? 0 : LABEL_SIZE
  return side <= area.width && side + labelHeight <= area.height
}

/** 1 マスの大きさと、そのときのピースの並べ方 */
interface FoundCell {
  readonly cell: number
  readonly gap: number
  readonly packing: Packing
}

/** 枠とピースがどちらも入る、いちばん大きい 1 マスを探す（二分探索） */
function findLargestCell(
  question: ShapePuzzleQuestion,
  area: BoardArea,
  arrangement: BoardArrangement,
  gap: number,
): FoundCell | null {
  let best: FoundCell | null = null
  let low = 1
  let high = MAX_CELL
  while (low <= high) {
    const cell = Math.floor((low + high) / 2)
    const side = question.size * cell + FRAME_LINE * 2
    const packing = frameFits(area, side, arrangement)
      ? packPieces(question, trayArea(area, side, arrangement), cell, gap)
      : null
    if (packing) {
      best = { cell, gap, packing }
      low = cell + 1
    } else {
      high = cell - 1
    }
  }
  return best
}

/** 枠とピース全体を、まとめて盤の真ん中に置く */
function place(
  question: ShapePuzzleQuestion,
  area: BoardArea,
  arrangement: BoardArrangement,
  { cell, gap, packing }: FoundCell,
): BoardLayout {
  const inner = question.size * cell
  const side = inner + FRAME_LINE * 2
  const boardGap = BOARD_GAP[arrangement]
  let outer: Point
  let group: Point
  let tray: Rect
  if (arrangement === 'stacked') {
    const total = LABEL_SIZE * 2 + side + boardGap + packing.height
    outer = {
      x: Math.floor((area.width - side) / 2),
      y: Math.floor((area.height - total) / 2) + LABEL_SIZE,
    }
    const bottom = outer.y + side
    group = {
      x: Math.floor((area.width - packing.width) / 2),
      y: bottom + boardGap + LABEL_SIZE,
    }
    const top = bottom + boardGap / 2
    tray = { left: 0, top, width: area.width, height: area.height - top }
  } else {
    // 名前は、左右に並べるときは上、低い画面では左
    const labelWidth = arrangement === 'low' ? LABEL_SIZE : 0
    const labelHeight = arrangement === 'low' ? 0 : LABEL_SIZE
    const total = labelWidth * 2 + side + boardGap + packing.width
    const rowHeight = Math.max(side, packing.height)
    const top = Math.floor((area.height - labelHeight - rowHeight) / 2) + labelHeight
    outer = {
      x: Math.floor((area.width - total) / 2) + labelWidth,
      y: top + Math.floor((rowHeight - side) / 2),
    }
    const right = outer.x + side
    group = {
      x: right + boardGap + labelWidth,
      y: top + Math.floor((rowHeight - packing.height) / 2),
    }
    const left = right + boardGap / 2
    tray = { left, top: 0, width: area.width - left, height: area.height }
  }
  return {
    cell,
    gap,
    frame: { left: outer.x + FRAME_LINE, top: outer.y + FRAME_LINE, width: inner, height: inner },
    tray,
    group: { left: group.x, top: group.y, width: packing.width, height: packing.height },
    homes: packing.homes.map(({ x, y }) => ({ x: x + group.x, y: y + group.y })),
  }
}

/**
 * 盤の広さに合わせて、枠とピースの大きさと位置を決める。枠とピースはいつも同じ縮尺にする。
 * ピースの間はまず TRAY_GAP。いちばん小さいピースが MIN_PIECE_PX を下回るときだけ TRAY_GAP_MIN に詰める。
 * 広さがまだない（表示前）・狭すぎて並べられないときは null
 */
export function layoutBoard(
  question: ShapePuzzleQuestion,
  area: BoardArea,
  arrangement: BoardArrangement,
): BoardLayout | null {
  if (area.width <= 0 || area.height <= 0) return null
  const smallest = Math.min(...question.pieces.flatMap(({ width, height }) => [width, height]))
  const wide = findLargestCell(question, area, arrangement, TRAY_GAP)
  const found =
    wide && wide.cell * smallest >= MIN_PIECE_PX
      ? wide
      : findLargestCell(question, area, arrangement, TRAY_GAP_MIN)
  return found && place(question, area, arrangement, found)
}
