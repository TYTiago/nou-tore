import { describe, expect, it } from 'vitest'
import { BOARD_MAX_COLS, BOARD_MAX_ROWS, LEVEL_SETTINGS } from './constants'
import { SHAPE_PATTERNS } from './data'
import { isConnected, parseShape, shapesForLevel } from './logic'
import type { OrderMemoryLevelId } from './types'

const LEVELS: readonly OrderMemoryLevelId[] = ['easy', 'normal', 'hard']

describe('SHAPE_PATTERNS', () => {
  const shapes = SHAPE_PATTERNS.map(parseShape)

  it('すべて読み込めて、上下左右でつながっている', () => {
    const disconnected = shapes.filter((shape) => !isConnected(shape)).map((s) => s.name)
    expect(disconnected).toEqual([])
  })

  it('すべて 4 列 × 3 段以内', () => {
    const tooLarge = shapes
      .filter((shape) => shape.cols > BOARD_MAX_COLS || shape.rows > BOARD_MAX_ROWS)
      .map((shape) => shape.name)
    expect(tooLarge).toEqual([])
  })

  it('名前も形も重ならない', () => {
    expect(new Set(SHAPE_PATTERNS.map((p) => p.name)).size).toBe(SHAPE_PATTERNS.length)
    expect(new Set(SHAPE_PATTERNS.map((p) => p.rows.join('/'))).size).toBe(SHAPE_PATTERNS.length)
  })

  it('どの形もいずれかのレベルで使われる', () => {
    const used = new Set(LEVELS.flatMap((level) => shapesForLevel(level).map((s) => s.name)))
    const unused = shapes.filter((shape) => !used.has(shape.name)).map((shape) => shape.name)
    expect(unused).toEqual([])
  })

  it.each(LEVELS)(
    '%s：同じ形を続けないよう 2 種類以上あり、どれも光る回数以上のマスがある',
    (level) => {
      const levelShapes = shapesForLevel(level)
      expect(levelShapes.length).toBeGreaterThanOrEqual(2)
      for (const shape of levelShapes) {
        expect(shape.cells.length).toBeGreaterThanOrEqual(LEVEL_SETTINGS[level].steps)
      }
    },
  )
})
