import { describe, expect, it, vi } from 'vitest'
import { createSeededRandom, sample, type RandomFn } from './random'
import { RUN_BATCH_SIZE, createQuestionRun } from './questionRun'

const POOL = Array.from({ length: 21 }, (_, i) => `q${i}`)
const LONG_COUNT = 120
const keyOf = (question: string) => question

function run(count: number, random: RandomFn) {
  return createQuestionRun({
    count,
    createBatch: (size) => sample(POOL, size, random),
    keyOf,
    unique: true,
  })
}

describe('createQuestionRun', () => {
  it('15 問以下は、1 回で作った問題をそのまま返す', () => {
    const batch = ['a', 'a', 'b']
    const createBatch = vi.fn<(size: number) => string[]>(() => batch)
    expect(createQuestionRun({ count: 3, createBatch, keyOf, unique: true })).toBe(batch)
    expect(createBatch).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('15 問より多くても、頼んだ数を作り、同じ問題を続けない', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const questions = run(LONG_COUNT, createSeededRandom(seed))
      expect(questions).toHaveLength(LONG_COUNT)
      questions.forEach((question, i) => expect(question).not.toBe(questions[i - 1]))
    }
  })

  it('1 回に作る数をこえても、新しい問題があるうちはくり返さない', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const count = RUN_BATCH_SIZE + 1
      expect(new Set(run(count, createSeededRandom(seed))).size).toBe(count)
    }
  })

  it('乱数が固定値でも止まらない', () => {
    for (const value of [0, 0.5, 0.999]) {
      expect(run(LONG_COUNT, () => value)).toHaveLength(LONG_COUNT)
    }
  })

  it('unique でなければくり返してよいが、つなぎ目で同じ問題を続けない', () => {
    const batch = Array.from({ length: RUN_BATCH_SIZE }, (_, i) => (i % 2 === 0 ? 'a' : 'b'))
    const questions = createQuestionRun({
      count: 40,
      createBatch: () => batch,
      keyOf,
      unique: false,
    })
    expect(questions).toHaveLength(40)
    questions.forEach((question, i) => expect(question).not.toBe(questions[i - 1]))
  })

  it('同じ問題しか作れないとき・出題数が正しくないときは、止まらずにエラーにする', () => {
    const createBatch = () => ['a']
    for (const count of [16, 1.5 + 15, Infinity]) {
      expect(() => createQuestionRun({ count, createBatch, keyOf, unique: true })).toThrow(
        RangeError,
      )
    }
  })
})
