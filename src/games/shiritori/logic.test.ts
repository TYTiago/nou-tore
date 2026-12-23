import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { PLAIN_LETTERS, PUZZLES, VOICED_LETTERS } from './data'
import {
  PLAIN_LETTER_COUNT,
  VOICED_LETTER_COUNT,
  createLetters,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  getAnswer,
  isCorrect,
} from './logic'
import type { ShiritoriQuestion } from './types'

const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1)
const ALL_LETTERS = [...PLAIN_LETTERS, ...VOICED_LETTERS]

/** 全部の問題 × 複数のシードで確かめる */
function forEachLetters(check: (letters: string[], puzzle: (typeof PUZZLES)[number]) => void) {
  for (const seed of SEEDS) {
    const random = createSeededRandom(seed)
    for (const puzzle of PUZZLES) check(createLetters(puzzle, random), puzzle)
  }
}

describe('getAnswer', () => {
  it('まん中のことばの 2 文字目を返す', () => {
    expect(
      getAnswer({ previous: 'たぬき', word: 'きつね', next: 'ねこ', excludedLetters: [] }),
    ).toBe('つ')
  })
})

describe('createLetters', () => {
  it('18 個で重複がなく、正解をちょうど 1 つ含む', () => {
    forEachLetters((letters, puzzle) => {
      expect(letters).toHaveLength(18)
      expect(new Set(letters).size).toBe(18)
      expect(letters.filter((letter) => letter === getAnswer(puzzle))).toHaveLength(1)
    })
  })

  it('別のことばができる文字を含まない', () => {
    forEachLetters((letters, { excludedLetters }) => {
      expect(letters.filter((letter) => excludedLetters.includes(letter))).toEqual([])
    })
  })

  it('正解がどちらでも、清音と「ん」が 12 個・濁音が 6 個', () => {
    forEachLetters((letters) => {
      expect(letters.filter((letter) => PLAIN_LETTERS.includes(letter))).toHaveLength(
        PLAIN_LETTER_COUNT,
      )
      expect(letters.filter((letter) => VOICED_LETTERS.includes(letter))).toHaveLength(
        VOICED_LETTER_COUNT,
      )
    })
  })

  it('五十音順（清音 → ん → 濁音）に並ぶ', () => {
    forEachLetters((letters) => {
      expect(letters).toEqual(ALL_LETTERS.filter((letter) => letters.includes(letter)))
    })
  })
})

describe('generateQuestions', () => {
  it('出題数どおりに作り、同じ問題を出さない', () => {
    for (const count of [1, 5, 10, 15, PUZZLES.length]) {
      for (const seed of SEEDS) {
        const questions = generateQuestions(count, createSeededRandom(seed))
        expect(questions).toHaveLength(count)
        expect(new Set(questions.map(({ word }) => word)).size).toBe(count)
        for (const question of questions) expect(question.answer).toBe(getAnswer(question))
      }
    }
  })

  it('同じシードなら同じ問題、ちがうシードなら出方が変わる', () => {
    const generate = (seed: number) => generateQuestions(10, createSeededRandom(seed))
    expect(generate(1)).toEqual(generate(1))
    expect(generate(1)).not.toEqual(generate(2))
  })

  it('問題の数より多い・0 未満の出題数は RangeError', () => {
    expect(() => generateQuestions(PUZZLES.length + 1)).toThrow(RangeError)
    expect(() => generateQuestions(-1)).toThrow(RangeError)
  })

  it('問題リストを書き換えない', () => {
    const before = structuredClone(PUZZLES)
    generateQuestions(PUZZLES.length, createSeededRandom(1))
    expect(PUZZLES).toEqual(before)
  })
})

describe('正誤判定', () => {
  const question: ShiritoriQuestion = {
    previous: 'たぬき',
    word: 'きつね',
    next: 'ねこ',
    excludedLetters: [],
    answer: 'つ',
    letters: ['つ', 'さ'],
  }

  it('正解の文字だけが正解', () => {
    expect(isCorrect(question, 'つ')).toBe(true)
    expect(isCorrect(question, 'さ')).toBe(false)
  })

  it('1 回目・2 回目の正解を区別する', () => {
    expect(evaluateAttempt(question, 'つ', 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 'つ', 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it('1 回目の不正解は選び直し、2 回目の不正解は正解を見せる', () => {
    expect(evaluateAttempt(question, 'さ', 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, 'さ', 2)).toEqual({ kind: 'reveal' })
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
