import { describe, expect, it } from 'vitest'
import { DEFAULT_QUESTION_COUNTS } from '@/games'
import { createSeededRandom } from '@/utils/random'
import { OPPOSITE_WORD_LEVELS } from './data'
import {
  CHOICE_COUNT,
  MAX_SAME_POSITION_IN_A_ROW,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  isCorrect,
  splitFurigana,
  toOppositeWordLevel,
} from './logic'
import type { OppositeWordLevelId, OppositeWordQuestion, WordEntry } from './types'

const LEVELS: readonly OppositeWordLevelId[] = ['easy', 'normal', 'hard']
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)

const w = (text: string, reading: string): WordEntry => ({ text, reading })

const findPair = (level: OppositeWordLevelId, { prompt, answer }: OppositeWordQuestion) =>
  OPPOSITE_WORD_LEVELS[level].pairs.find(
    ({ words }) => words.includes(prompt) && words.includes(answer),
  )

describe('toOppositeWordLevel', () => {
  it('レベルの ID をそのまま返し、null・知らない値は やさしい にする', () => {
    expect(LEVELS.map(toOppositeWordLevel)).toEqual(LEVELS)
    expect(toOppositeWordLevel(null)).toBe('easy')
    expect(toOppositeWordLevel('unknown')).toBe('easy')
  })
})

describe('splitFurigana', () => {
  it.each([
    [w('寒い', 'さむい'), { base: '寒', ruby: 'さむ', okurigana: 'い' }],
    [w('増加', 'ぞうか'), { base: '増加', ruby: 'ぞうか', okurigana: '' }],
    [w('柔らかい', 'やわらかい'), { base: '柔', ruby: 'やわ', okurigana: 'らかい' }],
    [w('ほどく', 'ほどく'), { base: '', ruby: '', okurigana: 'ほどく' }],
  ])('%o を漢字・ふりがな・送りがなに分ける', (word, parts) => {
    expect(splitFurigana(word)).toEqual(parts)
  })
})

describe('generateQuestions', () => {
  it('選んだ数の問題を作り、同じ組を 2 回出さない', () => {
    for (const level of LEVELS) {
      for (const count of DEFAULT_QUESTION_COUNTS) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          const pairs = questions.map((question) => findPair(level, question))
          expect(pairs).not.toContain(undefined)
          expect(new Set(pairs).size).toBe(count)
        }
      }
    }
  })

  it('選択肢は、正解とその組のまちがいの 2 つ', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const question of generateQuestions(level, 15, createSeededRandom(seed))) {
          expect(question.choices).toHaveLength(CHOICE_COUNT)
          expect(new Set(question.choices)).toEqual(
            new Set([question.answer, ...(findPair(level, question)?.distractors ?? [])]),
          )
          expect(question.choices).not.toContain(question.prompt)
        }
      }
    }
  })

  it('正解の位置は 3 か所とも使い、3 問続けて同じにしない', () => {
    const used = new Set<number>()
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const positions = generateQuestions(level, 15, createSeededRandom(seed)).map((q) =>
          q.choices.indexOf(q.answer),
        )
        positions.forEach((position, i) => {
          used.add(position)
          if (i < MAX_SAME_POSITION_IN_A_ROW) return
          const run = positions.slice(i - MAX_SAME_POSITION_IN_A_ROW, i + 1)
          expect(new Set(run).size).toBeGreaterThan(1)
        })
      }
    }
    expect(used.size).toBe(CHOICE_COUNT)
  })

  it('やさしい・ふつうは両方の向きで、むずかしいは表の向きだけで出す', () => {
    const directions = (level: OppositeWordLevelId) =>
      new Set(
        SEEDS.flatMap((seed) =>
          generateQuestions(level, 15, createSeededRandom(seed)).map(
            (question) => findPair(level, question)?.words[0] === question.prompt,
          ),
        ),
      )
    expect(directions('easy')).toEqual(new Set([true, false]))
    expect(directions('normal')).toEqual(new Set([true, false]))
    expect(directions('hard')).toEqual(new Set([true]))
  })

  it('組の数と同じ出題数まで作れ、こえると RangeError', () => {
    for (const level of LEVELS) {
      const max = OPPOSITE_WORD_LEVELS[level].pairs.length
      expect(generateQuestions(level, max, createSeededRandom(1))).toHaveLength(max)
      expect(() => generateQuestions(level, max + 1, createSeededRandom(1))).toThrow(RangeError)
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('normal', 10, createSeededRandom(7))).toEqual(
      generateQuestions('normal', 10, createSeededRandom(7)),
    )
  })
})

describe('isCorrect・evaluateAttempt', () => {
  const answer = w('暑い', 'あつい')
  const wrong = w('冷たい', 'つめたい')
  const question: OppositeWordQuestion = {
    prompt: w('寒い', 'さむい'),
    answer,
    choices: [w('涼しい', 'すずしい'), answer, wrong],
  }

  it('読みが同じでも、書き方がちがえば正解にしない', () => {
    expect(isCorrect(question, answer)).toBe(true)
    expect(isCorrect(question, wrong)).toBe(false)
    expect(isCorrect(question, w('厚い', 'あつい'))).toBe(false)
  })

  it('正解は、1 回目かどうかを返す', () => {
    expect(evaluateAttempt(question, answer, 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, answer, 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it('不正解は、1 回目なら選び直し、2 回目なら正解を見せる', () => {
    expect(evaluateAttempt(question, wrong, 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, wrong, 2)).toEqual({ kind: 'reveal' })
  })
})

describe('generateRun', () => {
  it('どのレベルでも「何問とけるか」の 120 問を作れ、同じ問題が続かない', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      for (let seed = 1; seed <= 20; seed++) {
        const questions = generateRun(level, 120, createSeededRandom(seed))
        expect(questions).toHaveLength(120)
        questions.forEach((question, i) => expect(question).not.toEqual(questions[i - 1]))
      }
    }
  })
})
