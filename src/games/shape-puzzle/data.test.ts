import { describe, expect, it } from 'vitest'
import { LEVEL_RULES } from './constants'
import { PUZZLES } from './data'
import { overlaps, toPieces } from './logic'
import type { GridPoint, Shape, ShapePuzzleLevelId } from './types'

const LEVELS: readonly ShapePuzzleLevelId[] = ['easy', 'normal', 'hard']
const PUZZLES_PER_LEVEL = 12

/** 各頂点から次の頂点への向き */
function edges(shape: Shape): GridPoint[] {
  return shape.map((point, i) => {
    const next = shape[(i + 1) % shape.length] ?? point
    return { x: next.x - point.x, y: next.y - point.y }
  })
}
const cross = (a: GridPoint, b: GridPoint) => a.x * b.y - a.y * b.x

/** 広さの 2 倍（整数のまま比べるため） */
function doubleArea(shape: Shape): number {
  return Math.abs(
    shape.reduce((sum, point, i) => sum + cross(point, shape[(i + 1) % shape.length] ?? point), 0),
  )
}

const keyOf = (shape: Shape) =>
  shape
    .map(({ x, y }) => `${x},${y}`)
    .sort()
    .join(' ')

/** 回しても裏返しても同じなら同じになるキー */
function congruenceKey(shape: Shape): string {
  const keys: string[] = []
  for (const flip of [1, -1]) {
    let turned = shape.map(({ x, y }) => ({ x: x * flip, y }))
    for (let i = 0; i < 4; i++) {
      turned = turned.map(({ x, y }) => ({ x: -y, y: x }))
      const minX = Math.min(...turned.map(({ x }) => x))
      const minY = Math.min(...turned.map(({ y }) => y))
      keys.push(keyOf(turned.map(({ x, y }) => ({ x: x - minX, y: y - minY }))))
    }
  }
  return keys.sort()[0] ?? ''
}

function parallelEdgePairs(shape: Shape): number {
  const list = edges(shape)
  return list.flatMap((a, i) => list.slice(i + 1).filter((b) => cross(a, b) === 0)).length
}
const isRectangle = (shape: Shape) =>
  shape.length === 4 && edges(shape).every(({ x, y }) => x === 0 || y === 0)

describe.each(LEVELS)('問題データ：%s', (level) => {
  const puzzles = PUZZLES[level]
  const rule = LEVEL_RULES[level]

  it('12 問あり、ID も分け方も重ならない', () => {
    expect(puzzles).toHaveLength(PUZZLES_PER_LEVEL)
    expect(new Set(puzzles.map(({ id }) => id)).size).toBe(PUZZLES_PER_LEVEL)
    const divisions = puzzles.map(({ pieces }) => pieces.map(keyOf).sort().join(' | '))
    expect(new Set(divisions).size).toBe(PUZZLES_PER_LEVEL)
  })

  it.each(puzzles.map((puzzle) => [puzzle.id, puzzle] as const))(
    '%s：すき間も重なりもなく枠がうまり、レベルの条件を満たす',
    (_id, { size, pieces }) => {
      expect(size).toBe(rule.size)
      expect(pieces.length).toBeGreaterThanOrEqual(rule.minPieces)
      expect(pieces.length).toBeLessThanOrEqual(rule.maxPieces)

      for (const { x, y } of pieces.flat()) {
        for (const value of [x, y]) {
          expect(Number.isInteger(value)).toBe(true)
          expect(value).toBeGreaterThanOrEqual(0)
          expect(value).toBeLessThanOrEqual(size)
        }
      }
      // へこみがない（どの角でも同じ向きに曲がる）
      for (const piece of pieces) {
        const list = edges(piece)
        const turns = list.map((edge, i) =>
          Math.sign(cross(edge, list[(i + 1) % list.length] ?? edge)),
        )
        expect(new Set(turns).size).toBe(1)
        expect(turns[0]).not.toBe(0)
      }

      pieces.forEach((a, i) => {
        for (const b of pieces.slice(i + 1)) expect(overlaps(a, b)).toBe(false)
      })
      expect(pieces.reduce((sum, piece) => sum + doubleArea(piece), 0)).toBe(size * size * 2)
    },
  )

  it('三角が入り、3 枚以上ならすべて同じ形ではなく、小さすぎるピースがない', () => {
    for (const { pieces } of puzzles) {
      expect(pieces.some((piece) => piece.length === 3)).toBe(true)
      // 2 枚の問題は、必ず同じ形の三角 2 枚になる
      const allSameShape = new Set(pieces.map(congruenceKey)).size === 1
      expect(pieces.length >= 3 && allSameShape).toBe(false)
      for (const { width, height } of toPieces(pieces)) {
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(rule.minPieceCells)
      }
    }
  })

  it('台形・平行四辺形は、むずかしいのすべての問題だけにある', () => {
    for (const { pieces } of puzzles) {
      const slanted = pieces.filter((piece) => piece.length === 4 && !isRectangle(piece))
      expect(slanted.length > 0).toBe(level === 'hard')
      for (const piece of slanted) expect(parallelEdgePairs(piece)).toBeGreaterThanOrEqual(1)
    }
  })
})
