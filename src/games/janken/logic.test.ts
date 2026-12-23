import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { GOALS, HANDS, MAX_ATTEMPTS } from './constants'
import {
  answerFor,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  instructionText,
  isCorrect,
  judge,
} from './logic'
import type { Hand, JankenGoal, JankenQuestion, JankenResult } from './types'

const SEEDS = Array.from({ length: 500 }, (_, i) => i + 1)
const COUNTS = Array.from({ length: 15 }, (_, i) => i + 1)

describe('judge', () => {
  // [自分, 相手, 結果]
  const TABLE: readonly [Hand, Hand, JankenResult][] = [
    ['rock', 'rock', 'draw'],
    ['rock', 'scissors', 'win'],
    ['rock', 'paper', 'lose'],
    ['scissors', 'rock', 'lose'],
    ['scissors', 'scissors', 'draw'],
    ['scissors', 'paper', 'win'],
    ['paper', 'rock', 'win'],
    ['paper', 'scissors', 'lose'],
    ['paper', 'paper', 'draw'],
  ]

  it.each(TABLE)('自分が %s・相手が %s なら %s', (mine, opponent, result) => {
    expect(judge(mine, opponent)).toBe(result)
  })
})

describe('answerFor', () => {
  it('9 通りすべてで、指示どおりの結果になる手を返す', () => {
    for (const opponent of HANDS) {
      for (const goal of GOALS) expect(judge(answerFor(opponent, goal), opponent)).toBe(goal)
    }
  })

  it('要件書の表どおり', () => {
    expect(answerFor('rock', 'win')).toBe('paper')
    expect(answerFor('scissors', 'win')).toBe('rock')
    expect(answerFor('paper', 'win')).toBe('scissors')
    expect(answerFor('rock', 'lose')).toBe('scissors')
    expect(answerFor('scissors', 'lose')).toBe('paper')
    expect(answerFor('paper', 'lose')).toBe('rock')
    expect(answerFor('paper', 'draw')).toBe('paper')
  })
})

describe('instructionText', () => {
  it('3 つの指示の文言', () => {
    expect(instructionText('win')).toBe('あいてに かって ください')
    expect(instructionText('lose')).toBe('あいてに まけて ください')
    expect(instructionText('draw')).toBe('あいこに してください')
  })
})

describe('generateQuestions', () => {
  function problemsOf(questions: readonly JankenQuestion[], count: number): string[] {
    const problems: string[] = []
    const limit = Math.ceil(count / 3)
    const minimum = Math.floor(count / 3)
    if (questions.length !== count) problems.push(`数が ${questions.length}`)
    const opponentCounts = new Map<Hand, number>()
    const goalCounts = new Map<JankenGoal, number>()
    for (const [i, q] of questions.entries()) {
      if (q.answer !== answerFor(q.opponent, q.goal)) problems.push(`${i}: 正解が違う`)
      opponentCounts.set(q.opponent, (opponentCounts.get(q.opponent) ?? 0) + 1)
      goalCounts.set(q.goal, (goalCounts.get(q.goal) ?? 0) + 1)
      const previous = questions[i - 1]
      if (previous && previous.opponent === q.opponent && previous.goal === q.goal) {
        problems.push(`${i}: 同じ問題が続く`)
      }
      if (previous && previous.answer === q.answer) problems.push(`${i}: 正解の手が続く`)
    }
    // 出る回数の差はどの種類どうしでも 1 以内（10 問なら 4・3・3。4・4・2 にはならない）
    for (const hand of HANDS) {
      const n = opponentCounts.get(hand) ?? 0
      if (n > limit || n < minimum) problems.push(`相手の手 ${hand} が ${n} 回`)
    }
    for (const goal of GOALS) {
      const n = goalCounts.get(goal) ?? 0
      if (n > limit || n < minimum) problems.push(`指示 ${goal} が ${n} 回`)
    }
    return problems
  }

  it('乱数が固定値でも、出題数 1〜15 のすべてで条件を満たす問題を作れる', () => {
    const problems: string[] = []
    for (const value of [0, 0.5, 0.999999]) {
      for (const count of COUNTS) {
        const questions = generateQuestions(count, () => value)
        for (const p of problemsOf(questions, count))
          problems.push(`random=${value} count=${count} ${p}`)
      }
    }
    expect(problems).toEqual([])
  })

  it('500 個のシード × 出題数 1〜15 で、かたよりがなく、同じ問題・同じ正解が続かない', () => {
    const problems: string[] = []
    for (const seed of SEEDS) {
      for (const count of COUNTS) {
        const questions = generateQuestions(count, createSeededRandom(seed))
        for (const p of problemsOf(questions, count))
          problems.push(`seed=${seed} count=${count} ${p}`)
      }
    }
    expect(problems).toEqual([])
  })

  it('いろいろな相手の手・指示が出る', () => {
    const questions = SEEDS.slice(0, 20).flatMap((seed) =>
      generateQuestions(15, createSeededRandom(seed)),
    )
    expect(new Set(questions.map((q) => `${q.opponent}-${q.goal}`)).size).toBe(9)
  })

  it('同じシードなら同じ問題', () => {
    expect(generateQuestions(10, createSeededRandom(3))).toEqual(
      generateQuestions(10, createSeededRandom(3)),
    )
  })

  it('0 なら空', () => {
    expect(generateQuestions(0)).toEqual([])
  })

  it('負・小数は RangeError', () => {
    expect(() => generateQuestions(-1)).toThrow(RangeError)
    expect(() => generateQuestions(2.5)).toThrow(RangeError)
  })
})

describe('isCorrect・evaluateAttempt', () => {
  const question: JankenQuestion = { opponent: 'rock', goal: 'win', answer: 'paper' }

  it('正解の手だけ正解', () => {
    expect(isCorrect(question, 'paper')).toBe(true)
    expect(isCorrect(question, 'rock')).toBe(false)
    expect(isCorrect(question, 'scissors')).toBe(false)
  })

  it('1 回目で正解', () => {
    expect(evaluateAttempt(question, 'paper', 1)).toEqual({ kind: 'correct', firstTry: true })
  })

  it('1 回目で不正解ならやり直し', () => {
    expect(evaluateAttempt(question, 'rock', 1)).toEqual({ kind: 'retry' })
  })

  it('2 回目で正解', () => {
    expect(evaluateAttempt(question, 'paper', 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it(`${MAX_ATTEMPTS} 回目も不正解なら正解を見せる`, () => {
    expect(evaluateAttempt(question, 'scissors', MAX_ATTEMPTS)).toEqual({ kind: 'reveal' })
  })
})

describe('generateRun', () => {
  it('どのレベルでも「何問とけるか」の 120 問を作れ、同じ問題が続かない', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const questions = generateRun(120, createSeededRandom(seed))
      expect(questions).toHaveLength(120)
      questions.forEach((question, i) => expect(question).not.toEqual(questions[i - 1]))
    }
  })
})
