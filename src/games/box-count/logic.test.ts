import { describe, expect, it } from 'vitest'
import { DEFAULT_QUESTION_COUNTS } from '@/games'
import { createSeededRandom } from '@/utils/random'
import { analyzeVisibility } from './geometry'
import { boxCountGame } from './index'
import {
  answerSequence,
  checkStack,
  countBoxes,
  evaluateAttempt,
  findStackByScan,
  formatCount,
  formatLayerLine,
  generateQuestions,
  growStack,
  isConnected,
  isCorrect,
  layerCounts,
  LEVEL_RULES,
  listBoxes,
  stackKey,
  toBoxCountLevel,
} from './logic'
import type { BoxCountLevelId, BoxCountQuestion, StackHeights } from './types'

const LEVELS: readonly BoxCountLevelId[] = ['easy', 'normal', 'hard']
const COUNTS = [0, 1, 5, 10, 15]
const SEEDS = 100
const MAX_GENERATE_MS = 1000

/** 奥の左が 2 段。下の 1 こがかくれる */
const STAIRS: StackHeights = [
  [1, 1, 0],
  [2, 1, 0],
  [0, 0, 0],
]

function expectValidQuestions(level: BoxCountLevelId, questions: readonly BoxCountQuestion[]) {
  const rule = LEVEL_RULES[level]
  for (const q of questions) {
    expect(checkStack(q.heights, rule)).toBe(true)
    expect(q.answer).toBe(countBoxes(q.heights))
    expect(q.hiddenBoxes).toEqual(analyzeVisibility(q.heights).hidden)
    expect(q.hiddenBoxes.length > 0).toBe(rule.hidden === 'required')
    expect(q.layerCounts.reduce((sum, n) => sum + n, 0)).toBe(q.answer)
    expect(q.layerCounts.length).toBeGreaterThanOrEqual(rule.minTallest)
  }
  expect(new Set(questions.map((q) => stackKey(q.heights))).size).toBe(questions.length)
}

describe('toBoxCountLevel', () => {
  it('知っている ID はそのまま、null・知らない ID は easy', () => {
    for (const level of LEVELS) expect(toBoxCountLevel(level)).toBe(level)
    expect(toBoxCountLevel(null)).toBe('easy')
    expect(toBoxCountLevel('expert')).toBe('easy')
  })

  it('ゲームの定義のレベル ID とそろっている', () => {
    expect(boxCountGame.levels.map((level) => level.id)).toEqual(LEVELS)
  })
})

describe('箱の数', () => {
  it('ぜんぶの数・段ごとの数・位置が合う', () => {
    expect(countBoxes(STAIRS)).toBe(5)
    expect(layerCounts(STAIRS)).toEqual([4, 1])
    expect(listBoxes(STAIRS)).toHaveLength(5)
    expect(listBoxes(STAIRS)).toContainEqual({ x: 0, y: 1, z: 1 })
  })

  it('箱がないときは 0', () => {
    expect(countBoxes([[0]])).toBe(0)
    expect(layerCounts([[0]])).toEqual([])
  })
})

describe('isConnected', () => {
  it.each<[string, StackHeights, boolean]>([
    ['つながっている', STAIRS, true],
    ['1 こ', [[0, 1]], true],
    [
      '斜めだけ',
      [
        [1, 0],
        [0, 1],
      ],
      false,
    ],
    ['離れている', [[1, 0, 1]], false],
    ['箱がない', [[0, 0]], false],
  ])('%s', (_name, heights, expected) => {
    expect(isConnected(heights)).toBe(expected)
  })
})

describe('stackKey', () => {
  it('床の上でずらしただけなら同じ、ちがう積み方ならちがう', () => {
    expect(
      stackKey([
        [2, 1, 0],
        [0, 0, 0],
      ]),
    ).toBe(
      stackKey([
        [0, 0, 0],
        [0, 2, 1],
      ]),
    )
    expect(stackKey([[2, 1]])).not.toBe(stackKey([[1, 2]]))
    expect(stackKey([[1, 1]])).not.toBe(stackKey([[1], [1]]))
  })
})

describe('checkStack', () => {
  const rule = LEVEL_RULES.normal

  it('条件を満たす積み方は true', () => {
    expect(checkStack(STAIRS, rule)).toBe(true)
  })

  it.each<[string, StackHeights]>([
    [
      '床の広さがちがう',
      [
        [1, 1],
        [2, 1],
      ],
    ],
    [
      '高すぎる',
      [
        [1, 1, 0],
        [3, 1, 0],
        [0, 0, 0],
      ],
    ],
    [
      '箱が少なすぎる',
      [
        [1, 0, 0],
        [2, 1, 0],
        [0, 0, 0],
      ],
    ],
    [
      '離れた箱がある',
      [
        [1, 1, 0],
        [2, 1, 0],
        [0, 0, 1],
      ],
    ],
    [
      '上の面が見えない列がある',
      [
        [2, 1, 0],
        [1, 1, 0],
        [0, 0, 0],
      ],
    ],
    [
      'かくれる箱がない',
      [
        [1, 1, 0],
        [1, 1, 0],
        [1, 0, 0],
      ],
    ],
  ])('%s → false', (_name, heights) => {
    expect(checkStack(heights, rule)).toBe(false)
  })

  it('やさしいは、かくれる箱があると false', () => {
    expect(
      checkStack(
        [
          [1, 1, 0],
          [2, 1, 0],
        ],
        LEVEL_RULES.easy,
      ),
    ).toBe(false)
    expect(
      checkStack(
        [
          [1, 1, 0],
          [1, 1, 0],
        ],
        LEVEL_RULES.easy,
      ),
    ).toBe(true)
  })

  it('むずかしいは、3 段の列がないと false', () => {
    const heights = [
      [1, 1, 1, 0],
      [2, 2, 1, 0],
      [0, 0, 0, 0],
    ]
    expect(checkStack(heights, LEVEL_RULES.hard)).toBe(false)
    expect(checkStack(heights, { ...LEVEL_RULES.hard, minTallest: 2 })).toBe(true)
  })

  it('少しだけ見える箱があると false（見る人によって数が変わるため）', () => {
    let checked = 0
    for (let n = 0; n < 3 ** 6; n++) {
      const cell = (i: number) => Math.floor(n / 3 ** i) % 3
      const heights = [
        [cell(0), cell(1), cell(2)],
        [cell(3), cell(4), cell(5)],
      ]
      if (analyzeVisibility(heights).ambiguous.length === 0) continue
      checked++
      expect(checkStack(heights, LEVEL_RULES.easy)).toBe(false)
    }
    expect(checked).toBeGreaterThan(0)
  })
})

describe('checkStack の見え方の条件', () => {
  it('すべての積み方で、くわしく調べた見え方と結果が合う（先に軽く見分ける所が厳しすぎない）', () => {
    const rule = { ...LEVEL_RULES.easy, minBoxes: 1, maxBoxes: 12 }
    let accepted = 0
    for (let n = 0; n < 3 ** 6; n++) {
      const cell = (i: number) => Math.floor(n / 3 ** i) % 3
      const heights = [
        [cell(0), cell(1), cell(2)],
        [cell(3), cell(4), cell(5)],
      ]
      const { hidden, ambiguous, topsFullyVisible } = analyzeVisibility(heights)
      const expected =
        isConnected(heights) && topsFullyVisible && ambiguous.length === 0 && hidden.length === 0
      expect(checkStack(heights, rule)).toBe(expected)
      if (expected) accepted++
    }
    expect(accepted).toBeGreaterThan(0)
  })
})

describe('answerSequence', () => {
  it('範囲の数がすべて出るまで、同じ数をくり返さない', () => {
    for (const level of LEVELS) {
      const { minBoxes, maxBoxes } = LEVEL_RULES[level]
      const size = maxBoxes - minBoxes + 1
      for (const count of COUNTS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const answers = answerSequence(level, count, createSeededRandom(seed))
          expect(answers).toHaveLength(count)
          for (let i = 0; i < count; i += size) {
            const part = answers.slice(i, i + size)
            expect(new Set(part).size).toBe(part.length)
            expect(Math.min(...part)).toBeGreaterThanOrEqual(minBoxes)
            expect(Math.max(...part)).toBeLessThanOrEqual(maxBoxes)
          }
        }
      }
    }
  })
})

describe('growStack', () => {
  it('指定した数の箱を、床の広さ・高さの上限の中で、つながるように積む', () => {
    const rule = LEVEL_RULES.hard
    for (let seed = 1; seed <= SEEDS; seed++) {
      const heights = growStack(rule, 12, createSeededRandom(seed))
      expect(countBoxes(heights)).toBe(12)
      expect(isConnected(heights)).toBe(true)
      expect(Math.max(...heights.flat())).toBeLessThanOrEqual(rule.maxHeight)
    }
  })

  it('床も高さもいっぱいなら、そこで終わる', () => {
    expect(countBoxes(growStack(LEVEL_RULES.easy, 99, createSeededRandom(1)))).toBe(12)
  })
})

describe('findStackByScan', () => {
  it('どのレベルの、どの箱の数でも見つかり、使った積み方は返さない', () => {
    for (const level of LEVELS) {
      const rule = LEVEL_RULES[level]
      for (let target = rule.minBoxes; target <= rule.maxBoxes; target++) {
        const first = findStackByScan(rule, target, new Set(), 0)
        if (!first) throw new Error(`見つかりません（${level}, ${target}）`)
        expect(checkStack(first, rule)).toBe(true)
        expect(countBoxes(first)).toBe(target)
        const second = findStackByScan(rule, target, new Set([stackKey(first)]), 0)
        if (!second) throw new Error(`2 つ目が見つかりません（${level}, ${target}）`)
        expect(stackKey(second)).not.toBe(stackKey(first))
      }
    }
  })

  it('最後まで調べたら最初に戻り、なければ null', () => {
    const rule = LEVEL_RULES.easy
    const last = (rule.maxHeight + 1) ** (rule.floorWidth * rule.floorDepth) - 1
    expect(findStackByScan(rule, 3, new Set(), last)).not.toBeNull()
    expect(findStackByScan(rule, 99, new Set(), 0)).toBeNull()
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)(
    '%s：どの問題も積み方の条件を満たし、同じ積み方が出ない',
    (level) => {
      for (const count of COUNTS) {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          expectValidQuestions(level, questions)
        }
      }
    },
    60_000,
  )

  it.each(LEVELS)('%s：乱数が端の値でも条件を満たし、時間がかからない', (level) => {
    const count = Math.max(...DEFAULT_QUESTION_COUNTS)
    for (const random of [() => 0, () => 0.9999999]) {
      const start = performance.now()
      const questions = generateQuestions(level, count, random)
      expect(performance.now() - start).toBeLessThan(MAX_GENERATE_MS)
      expect(questions).toHaveLength(count)
      expectValidQuestions(level, questions)
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('hard', 5, createSeededRandom(7))).toEqual(
      generateQuestions('hard', 5, createSeededRandom(7)),
    )
  })

  it('出題数が負・小数なら RangeError', () => {
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('判定', () => {
  const question: BoxCountQuestion = {
    heights: STAIRS,
    answer: 5,
    hiddenBoxes: [{ x: 0, y: 1, z: 0 }],
    layerCounts: [4, 1],
  }

  it('箱の数と同じなら正解', () => {
    expect(isCorrect(question, 5)).toBe(true)
    expect(isCorrect(question, 4)).toBe(false)
  })

  it('2 回まで答えられる', () => {
    expect(evaluateAttempt(question, 5, 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 4, 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, 5, 2)).toEqual({ kind: 'correct', firstTry: false })
    expect(evaluateAttempt(question, 4, 2)).toEqual({ kind: 'reveal' })
  })
})

describe('表示の文字', () => {
  it('数と段ごとの数', () => {
    expect(formatCount(7)).toBe('7こ')
    expect(formatLayerLine(1, 5)).toBe('1だんめ 5こ')
  })
})
