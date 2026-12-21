import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { LEVEL_SETTINGS } from './constants'
import {
  cellViews,
  evaluateTap,
  generateQuestions,
  isConnected,
  outcomeOf,
  parseShape,
  shapesForLevel,
  toOrderMemoryLevel,
} from './logic'
import type { OrderMemoryLevelId, OrderMemoryQuestion } from './types'

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const LEVELS: readonly OrderMemoryLevelId[] = ['easy', 'normal', 'hard']
const MAX_COUNT = 15

/** 手で作った問題（2×3 の盤で、マス 4 → 0 → 2 の順に光る） */
const QUESTION: OrderMemoryQuestion = {
  shape: parseShape({ name: '2×3', rows: ['###', '###'] }),
  sequence: [4, 0, 2],
}

describe('toOrderMemoryLevel', () => {
  it.each(LEVELS)('%s はそのまま返す', (level) => {
    expect(toOrderMemoryLevel(level)).toBe(level)
  })

  it('null や不明な ID は easy にする', () => {
    expect(toOrderMemoryLevel(null)).toBe('easy')
    expect(toOrderMemoryLevel('unknown')).toBe('easy')
  })
})

describe('parseShape', () => {
  it('マスの id を上の段から左から右の順に付ける', () => {
    const shape = parseShape({ name: 'T字', rows: ['###', '.#.'] })
    expect(shape.name).toBe('T字')
    expect(shape.cols).toBe(3)
    expect(shape.rows).toBe(2)
    expect(shape.cells).toEqual([
      { id: 0, col: 0, row: 0 },
      { id: 1, col: 1, row: 0 },
      { id: 2, col: 2, row: 0 },
      { id: 3, col: 1, row: 1 },
    ])
  })

  it('行の長さがそろっていないときはエラーにする', () => {
    expect(() => parseShape({ name: 'x', rows: ['###', '##'] })).toThrow(RangeError)
  })

  it('# と . 以外の文字があるときはエラーにする', () => {
    expect(() => parseShape({ name: 'x', rows: ['#o#'] })).toThrow(RangeError)
  })

  it('1 マスだけの形は 1 列 × 1 段', () => {
    const shape = parseShape({ name: 'x', rows: ['#'] })
    expect(shape.cols).toBe(1)
    expect(shape.rows).toBe(1)
    expect(shape.cells).toEqual([{ id: 0, col: 0, row: 0 }])
  })

  it('マスが 0 個・行が 0 個のときはエラーにする', () => {
    expect(() => parseShape({ name: 'x', rows: ['...'] })).toThrow(RangeError)
    expect(() => parseShape({ name: 'x', rows: [] })).toThrow(RangeError)
  })
})

describe('isConnected', () => {
  it('上下左右でつながった形は true', () => {
    expect(isConnected(parseShape({ name: 'x', rows: ['##.', '.##'] }))).toBe(true)
    expect(isConnected(parseShape({ name: 'x', rows: ['#.#', '###'] }))).toBe(true)
  })

  it('離れたマスがある形は false（ななめだけのつながりも離れているとみなす）', () => {
    expect(isConnected(parseShape({ name: 'x', rows: ['#.#'] }))).toBe(false)
    expect(isConnected(parseShape({ name: 'x', rows: ['#.', '.#'] }))).toBe(false)
  })

  it('1 マスだけの形は true', () => {
    expect(isConnected(parseShape({ name: 'x', rows: ['#'] }))).toBe(true)
  })
})

describe('shapesForLevel', () => {
  it.each(LEVELS)('%s の形はマスの数がレベルの範囲内', (level) => {
    const { minCells, maxCells } = LEVEL_SETTINGS[level]
    const shapes = shapesForLevel(level)
    expect(shapes.length).toBeGreaterThan(0)
    for (const shape of shapes) {
      expect(shape.cells.length).toBeGreaterThanOrEqual(minCells)
      expect(shape.cells.length).toBeLessThanOrEqual(maxCells)
    }
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)('%s：出題数どおりで、光る順番が条件を満たす（複数のシード）', (level) => {
    const { minCells, maxCells, steps } = LEVEL_SETTINGS[level]
    for (const seed of SEEDS) {
      const questions = generateQuestions(level, MAX_COUNT, createSeededRandom(seed))
      expect(questions).toHaveLength(MAX_COUNT)
      for (const q of questions) {
        expect(q.shape.cells.length).toBeGreaterThanOrEqual(minCells)
        expect(q.shape.cells.length).toBeLessThanOrEqual(maxCells)
        expect(q.sequence).toHaveLength(steps)
        // 同じマスは 2 回光らない
        expect(new Set(q.sequence).size).toBe(steps)
        for (const id of q.sequence) {
          expect(q.shape.cells.some((cell) => cell.id === id)).toBe(true)
        }
      }
    }
  })

  it.each(LEVELS)('%s：直前の問題と同じ形が続かない（複数のシード）', (level) => {
    for (const seed of SEEDS) {
      const questions = generateQuestions(level, MAX_COUNT, createSeededRandom(seed))
      for (let i = 1; i < questions.length; i++) {
        expect(questions[i]?.shape.name).not.toBe(questions[i - 1]?.shape.name)
      }
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('normal', 10, createSeededRandom(7))).toEqual(
      generateQuestions('normal', 10, createSeededRandom(7)),
    )
  })

  it('乱数が固定値でも止まらずに作れる', () => {
    expect(generateQuestions('hard', MAX_COUNT, () => 0)).toHaveLength(MAX_COUNT)
    expect(generateQuestions('easy', MAX_COUNT, () => 0.999999)).toHaveLength(MAX_COUNT)
  })

  it('出題数が 0 なら空、負や小数ならエラーにする', () => {
    expect(generateQuestions('easy', 0)).toEqual([])
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('evaluateTap', () => {
  it('光った順に押すと advanced が続き、最後で completed になる', () => {
    expect(evaluateTap(QUESTION, 0, 4)).toEqual({ kind: 'advanced', tappedCount: 1 })
    expect(evaluateTap(QUESTION, 1, 0)).toEqual({ kind: 'advanced', tappedCount: 2 })
    expect(evaluateTap(QUESTION, 2, 2)).toEqual({ kind: 'completed' })
  })

  it('ちがうマスを押すと missed', () => {
    expect(evaluateTap(QUESTION, 0, 0)).toEqual({ kind: 'missed' })
    expect(evaluateTap(QUESTION, 1, 5)).toEqual({ kind: 'missed' })
  })

  it('押したマスをもう一度押すと missed', () => {
    expect(evaluateTap(QUESTION, 1, 4)).toEqual({ kind: 'missed' })
  })

  it('押し終わったあと（押した数が光る回数以上）は missed', () => {
    expect(evaluateTap(QUESTION, 3, 2)).toEqual({ kind: 'missed' })
  })
})

describe('outcomeOf', () => {
  it('1 回目の正解は firstTry: true、2 回目の正解は false', () => {
    expect(outcomeOf('completed', 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(outcomeOf('completed', 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it('1 回目のまちがいは retry、2 回目は reveal', () => {
    expect(outcomeOf('missed', 1)).toEqual({ kind: 'retry' })
    expect(outcomeOf('missed', 2)).toEqual({ kind: 'reveal' })
  })
})

describe('cellViews', () => {
  it('光っているマスだけ lit になる', () => {
    const views = cellViews(QUESTION, { litCellId: 4, tappedCount: 0, revealed: false })
    expect(views).toHaveLength(QUESTION.shape.cells.length)
    expect(views[4]).toEqual({ kind: 'lit' })
    expect(views.filter((v) => v.kind === 'idle')).toHaveLength(5)
  })

  it('押した数だけ、押した順番の番号で tapped になる', () => {
    const views = cellViews(QUESTION, { litCellId: null, tappedCount: 2, revealed: false })
    expect(views[4]).toEqual({ kind: 'tapped', order: 1 })
    expect(views[0]).toEqual({ kind: 'tapped', order: 2 })
    expect(views[2]).toEqual({ kind: 'idle' })
  })

  it('すべて押したら、光ったマスがすべて押した順番の番号で tapped になる', () => {
    const views = cellViews(QUESTION, { litCellId: null, tappedCount: 3, revealed: false })
    expect(views[4]).toEqual({ kind: 'tapped', order: 1 })
    expect(views[0]).toEqual({ kind: 'tapped', order: 2 })
    expect(views[2]).toEqual({ kind: 'tapped', order: 3 })
    expect(views.filter((v) => v.kind === 'idle')).toHaveLength(3)
  })

  it('revealed なら光ったマスに光った順番の番号を出し、ほかは idle', () => {
    const views = cellViews(QUESTION, { litCellId: null, tappedCount: 1, revealed: true })
    expect(views).toEqual([
      { kind: 'revealed', order: 2 },
      { kind: 'idle' },
      { kind: 'revealed', order: 3 },
      { kind: 'idle' },
      { kind: 'revealed', order: 1 },
      { kind: 'idle' },
    ])
  })
})
