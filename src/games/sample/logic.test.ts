import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { CHOICE_COUNT, LEVEL_RANGES, generateQuestions, isCorrect, toSampleLevel } from './logic'

describe('toSampleLevel', () => {
  it('正しいレベルID はそのまま返す', () => {
    expect(toSampleLevel('small')).toBe('small')
    expect(toSampleLevel('large')).toBe('large')
  })

  it('不正な値・null は small として扱う', () => {
    expect(toSampleLevel('unknown')).toBe('small')
    expect(toSampleLevel(null)).toBe('small')
  })
})

describe('generateQuestions', () => {
  it('指定した数の問題を作る', () => {
    expect(generateQuestions('small', 5, createSeededRandom(1))).toHaveLength(5)
    expect(generateQuestions('large', 15, createSeededRandom(1))).toHaveLength(15)
    expect(generateQuestions('small', 0)).toHaveLength(0)
  })

  it('選択肢は重複のない 3 つで、正解を含み、レベルの範囲内', () => {
    for (const level of ['small', 'large'] as const) {
      const { min, max } = LEVEL_RANGES[level]
      for (let seed = 1; seed <= 100; seed++) {
        for (const q of generateQuestions(level, 15, createSeededRandom(seed))) {
          expect(q.choices).toHaveLength(CHOICE_COUNT)
          expect(new Set(q.choices).size).toBe(CHOICE_COUNT)
          expect(q.choices).toContain(q.target)
          for (const n of q.choices) {
            expect(n).toBeGreaterThanOrEqual(min)
            expect(n).toBeLessThanOrEqual(max)
          }
        }
      }
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('small', 5, createSeededRandom(9))).toEqual(
      generateQuestions('small', 5, createSeededRandom(9)),
    )
  })

  it('出題数が負や小数のときはエラー', () => {
    expect(() => generateQuestions('small', -1)).toThrow(RangeError)
    expect(() => generateQuestions('small', 1.5)).toThrow(RangeError)
  })
})

describe('isCorrect', () => {
  const question = { target: 4, choices: [2, 4, 7] }

  it('同じ数字なら正解、違えば不正解', () => {
    expect(isCorrect(question, 4)).toBe(true)
    expect(isCorrect(question, 2)).toBe(false)
  })
})
