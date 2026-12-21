import { pickOne, shuffle, type RandomFn } from '@/utils/random'
import type { AttemptOutcome } from '@/types/game'
import { LEVEL_SETTINGS, MAX_ATTEMPTS } from './constants'
import { SHAPE_PATTERNS } from './data'
import type {
  BoardCell,
  BoardShape,
  CellView,
  CellViewState,
  OrderMemoryLevelId,
  OrderMemoryQuestion,
  OrderMemoryTapResult,
  ShapePattern,
} from './types'

const CELL_MARK = '#'
const EMPTY_MARK = '.'

export function toOrderMemoryLevel(level: string | null): OrderMemoryLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** 形の元データ（'#' と '.' の行）を盤の形にする。id は上の段から、左から右の順 */
export function parseShape(pattern: ShapePattern): BoardShape {
  const cols = pattern.rows[0]?.length ?? 0
  if (cols === 0) throw new RangeError(`parseShape: 形が空です（${pattern.name}）`)
  const cells: BoardCell[] = []
  pattern.rows.forEach((line, row) => {
    if (line.length !== cols) {
      throw new RangeError(`parseShape: 行の長さがそろっていません（${pattern.name}）`)
    }
    for (let col = 0; col < cols; col++) {
      const mark = line[col]
      if (mark === CELL_MARK) cells.push({ id: cells.length, col, row })
      else if (mark !== EMPTY_MARK) {
        throw new RangeError(`parseShape: 使えない文字があります（${pattern.name}：${mark}）`)
      }
    }
  })
  if (cells.length === 0) throw new RangeError(`parseShape: マスがありません（${pattern.name}）`)
  return { name: pattern.name, cols, rows: pattern.rows.length, cells }
}

/** すべてのマスが上下左右のとなりでつながっているか（1 マスから幅優先でたどる） */
export function isConnected(shape: BoardShape): boolean {
  const key = (col: number, row: number) => `${col},${row}`
  const remaining = new Set(shape.cells.map((cell) => key(cell.col, cell.row)))
  const first = shape.cells[0]
  if (!first) return true
  const queue: [number, number][] = [[first.col, first.row]]
  remaining.delete(key(first.col, first.row))
  for (let i = 0; i < queue.length; i++) {
    const position = queue[i]
    if (!position) break
    const [col, row] = position
    const neighbors: [number, number][] = [
      [col + 1, row],
      [col - 1, row],
      [col, row + 1],
      [col, row - 1],
    ]
    for (const [c, r] of neighbors) {
      if (remaining.delete(key(c, r))) queue.push([c, r])
    }
  }
  return remaining.size === 0
}

/** レベルのマスの数の範囲に合う形 */
export function shapesForLevel(level: OrderMemoryLevelId): BoardShape[] {
  const { minCells, maxCells } = LEVEL_SETTINGS[level]
  return SHAPE_PATTERNS.map(parseShape).filter(
    (shape) => shape.cells.length >= minCells && shape.cells.length <= maxCells,
  )
}

/**
 * count 問の問題を作る。形は直前の問題と同じものを避けて選び、
 * 光る順番は形のマスをシャッフルして先頭から光る回数分を使う（同じマスは 2 回光らない）
 */
export function generateQuestions(
  level: OrderMemoryLevelId,
  count: number,
  random: RandomFn = Math.random,
): OrderMemoryQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（${count}）`)
  }
  const { steps } = LEVEL_SETTINGS[level]
  const shapes = shapesForLevel(level)
  const questions: OrderMemoryQuestion[] = []
  let previousName: string | null = null
  for (let i = 0; i < count; i++) {
    const others = shapes.filter((shape) => shape.name !== previousName)
    const shape = pickOne(others.length > 0 ? others : shapes, random)
    if (shape.cells.length < steps) {
      throw new RangeError(`generateQuestions: マスが光る回数より少ない形です（${shape.name}）`)
    }
    const ids = shape.cells.map((cell) => cell.id)
    questions.push({ shape, sequence: shuffle(ids, random).slice(0, steps) })
    previousName = shape.name
  }
  return questions
}

/** マスを押したときの判定（tappedCount は今の答えで正しく押した数） */
export function evaluateTap(
  question: OrderMemoryQuestion,
  tappedCount: number,
  cellId: number,
): OrderMemoryTapResult {
  if (question.sequence[tappedCount] !== cellId) return { kind: 'missed' }
  const next = tappedCount + 1
  return next === question.sequence.length
    ? { kind: 'completed' }
    : { kind: 'advanced', tappedCount: next }
}

/** 1 回の答えの結果（attempt は 1 から数えた回数） */
export function outcomeOf(result: 'completed' | 'missed', attempt: number): AttemptOutcome {
  if (result === 'completed') return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}

/** マスごとの表示（shape.cells の順） */
export function cellViews(question: OrderMemoryQuestion, state: CellViewState): CellView[] {
  return question.shape.cells.map((cell): CellView => {
    const order = question.sequence.indexOf(cell.id) + 1
    if (state.revealed) return order > 0 ? { kind: 'revealed', order } : { kind: 'idle' }
    if (cell.id === state.litCellId) return { kind: 'lit' }
    if (order > 0 && order <= state.tappedCount) return { kind: 'tapped', order }
    return { kind: 'idle' }
  })
}
