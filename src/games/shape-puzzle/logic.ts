import { sample, shuffle, type RandomFn } from '@/utils/random'
import { SNAP_DISTANCE } from './constants'
import { PUZZLES } from './data'
import type {
  BoardState,
  DropTarget,
  GridPoint,
  PieceId,
  Puzzle,
  PuzzlePieceData,
  Shape,
  ShapePuzzleLevelId,
  ShapePuzzleQuestion,
} from './types'

const LEVEL_IDS: readonly ShapePuzzleLevelId[] = ['easy', 'normal', 'hard']

// ---- 出題 ----

/** 正しくないレベルは「やさしい」にする */
export function toShapePuzzleLevel(level: string | null): ShapePuzzleLevelId {
  return LEVEL_IDS.find((id) => id === level) ?? 'easy'
}

/** 完成したときの位置で書いた図形を、左上を 0,0 にそろえたピースにする */
export function toPieces(shapes: readonly Shape[]): PuzzlePieceData[] {
  return shapes.map((shape, id) => {
    const xs = shape.map(({ x }) => x)
    const ys = shape.map(({ y }) => y)
    const answer = { x: Math.min(...xs), y: Math.min(...ys) }
    return {
      id,
      shape: moveShape(shape, { x: -answer.x, y: -answer.y }),
      width: Math.max(...xs) - answer.x,
      height: Math.max(...ys) - answer.y,
      answer,
    }
  })
}

export function toQuestion(puzzle: Puzzle, random: RandomFn = Math.random): ShapePuzzleQuestion {
  const pieces = toPieces(puzzle.pieces)
  return {
    puzzleId: puzzle.id,
    size: puzzle.size,
    pieces,
    trayOrder: shuffle(
      pieces.map(({ id }) => id),
      random,
    ),
  }
}

export function generateQuestions(
  level: ShapePuzzleLevelId,
  count: number,
  random: RandomFn = Math.random,
): ShapePuzzleQuestion[] {
  return sample(PUZZLES[level], count, random).map((puzzle) => toQuestion(puzzle, random))
}

// ---- 図形 ----

export function moveShape(shape: Shape, offset: GridPoint): Shape {
  return shape.map(({ x, y }) => ({ x: x + offset.x, y: y + offset.y }))
}

/** 図形の辺（頂点と、次の頂点への向き） */
function edgesOf(shape: Shape): { readonly from: GridPoint; readonly to: GridPoint }[] {
  return shape.flatMap((from, i) => {
    const to = shape[(i + 1) % shape.length]
    return to ? [{ from, to }] : []
  })
}

/** 点が辺のどちら側にあるか（正・負が左右、0 は辺をのばした線の上） */
function sideOf({ from, to }: { from: GridPoint; to: GridPoint }, point: GridPoint): number {
  return (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x)
}

/**
 * 2 つの図形の中身が重なるか。辺や角で接するだけなら false。
 * へこみのない図形どうしなので、どちらかの辺をのばした線で 2 つを分けられれば重ならない。
 * 頂点が整数なので誤差は出ない。
 */
export function overlaps(a: Shape, b: Shape): boolean {
  const separates = (shape: Shape, other: Shape) =>
    edgesOf(shape).some((edge) => {
      // 自分は線の片側だけにある。相手がすべて反対側（線の上を含む）なら分かれている
      const own = Math.sign(shape.map((p) => sideOf(edge, p)).find((side) => side !== 0) ?? 0)
      return own !== 0 && other.every((p) => sideOf(edge, p) * own <= 0)
    })
  return !separates(a, b) && !separates(b, a)
}

/** 点が図形の中（辺の上を含む）にあるか */
export function containsPoint(shape: Shape, point: GridPoint): boolean {
  const sides = edgesOf(shape).map((edge) => sideOf(edge, point))
  return sides.every((side) => side >= 0) || sides.every((side) => side <= 0)
}

// ---- 置けるかの判定 ----

/** ピースを topLeft（整数）に置けるか。自分自身の今の位置は無視する */
export function canPlace(
  question: ShapePuzzleQuestion,
  board: BoardState,
  id: PieceId,
  topLeft: GridPoint,
): boolean {
  const piece = question.pieces[id]
  if (!piece || !Number.isInteger(topLeft.x) || !Number.isInteger(topLeft.y)) return false
  if (
    topLeft.x < 0 ||
    topLeft.y < 0 ||
    topLeft.x + piece.width > question.size ||
    topLeft.y + piece.height > question.size
  ) {
    return false
  }
  const moved = moveShape(piece.shape, topLeft)
  return question.pieces.every((other) => {
    const placement = board.placements[other.id]
    return other.id === id || !placement || !overlaps(moved, moveShape(other.shape, placement))
  })
}

/** 置ける位置の一覧（上から下、左から右の順） */
export function legalPositions(
  question: ShapePuzzleQuestion,
  board: BoardState,
  id: PieceId,
): GridPoint[] {
  const positions: GridPoint[] = []
  for (let y = 0; y < question.size; y++) {
    for (let x = 0; x < question.size; x++) {
      if (canPlace(question, board, id, { x, y })) positions.push({ x, y })
    }
  }
  return positions
}

/** target にいちばん近い位置。同じ近さなら先にあるもの（上、次に左） */
function nearest(positions: readonly GridPoint[], target: GridPoint): GridPoint | null {
  let best: GridPoint | null = null
  let bestDistance = Infinity
  for (const position of positions) {
    const distance = Math.hypot(position.x - target.x, position.y - target.y)
    if (distance < bestDistance) {
      best = position
      bestDistance = distance
    }
  }
  return best
}

/** ピースを topLeft で離したときに置かれる位置。近くに入る所がなければ null */
export function findDropPosition(
  question: ShapePuzzleQuestion,
  board: BoardState,
  id: PieceId,
  topLeft: GridPoint,
): GridPoint | null {
  const position = nearest(legalPositions(question, board, id), topLeft)
  if (!position) return null
  const distance = Math.hypot(position.x - topLeft.x, position.y - topLeft.y)
  return distance <= SNAP_DISTANCE ? position : null
}

// ---- 操作（何も起きないときは同じ board を返す） ----

export function createEmptyBoard(question: ShapePuzzleQuestion): BoardState {
  return { placements: question.pieces.map(() => null), selected: null }
}

/** 用意した答えのとおりに置いた盤 */
export function createRevealedBoard(question: ShapePuzzleQuestion): BoardState {
  return { placements: question.pieces.map(({ answer }) => answer), selected: null }
}

/** ピースの位置を変え、選ぶのをやめる */
function movePiece(board: BoardState, id: PieceId, position: GridPoint | null): BoardState {
  return {
    placements: board.placements.map((placement, i) => (i === id ? position : placement)),
    selected: null,
  }
}

/** ピースを選ぶ。選んでいるピースなら、選ぶのをやめる */
export function selectPiece(board: BoardState, id: PieceId): BoardState {
  return { ...board, selected: board.selected === id ? null : id }
}

/** 枠の中の point をタップした：選んだピースを、その点を覆ういちばん近い位置に置く */
export function tapFrame(
  question: ShapePuzzleQuestion,
  board: BoardState,
  point: GridPoint,
): BoardState {
  const id = board.selected
  const piece = id === null ? undefined : question.pieces[id]
  if (!piece) return board
  const covering = legalPositions(question, board, piece.id).filter((position) =>
    containsPoint(moveShape(piece.shape, position), point),
  )
  // ピースの中心がタップした点に近いほど、左上の位置もこの点に近い
  const target = { x: point.x - piece.width / 2, y: point.y - piece.height / 2 }
  const position = nearest(covering, target)
  return position ? movePiece(board, piece.id, position) : board
}

export function dropPiece(
  question: ShapePuzzleQuestion,
  board: BoardState,
  id: PieceId,
  target: DropTarget,
): BoardState {
  if (target.kind === 'outside') return movePiece(board, id, null)
  const position = findDropPosition(question, board, id, target.topLeft)
  return position ? movePiece(board, id, position) : { ...board, selected: null }
}

/** 選んだピースが枠の中にあれば、置き場に戻す */
export function returnSelected(board: BoardState): BoardState {
  const { selected, placements } = board
  return selected !== null && placements[selected] ? movePiece(board, selected, null) : board
}

export function returnAll(board: BoardState): BoardState {
  return { placements: board.placements.map(() => null), selected: null }
}

export function hasPlaced(board: BoardState): boolean {
  return board.placements.some((placement) => placement !== null)
}

/**
 * 枠がうまったか。重なり・はみ出しは置くときに防いでいて、ピースの広さの合計は枠と同じ
 * （data.test.ts で確かめている）なので、全部置けていればすき間もない
 */
export function isComplete(board: BoardState): boolean {
  return board.placements.every((placement) => placement !== null)
}
