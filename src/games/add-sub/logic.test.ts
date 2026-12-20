import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import { createSeededRandom, type RandomFn } from '@/utils/random'
import type { AddSubLevelId, AddSubQuestion, Equation, Operator } from './types'
import {
  CHOICE_COUNT,
  DISTRACTOR_OFFSETS,
  MAX_ATTEMPTS,
  MAX_CHOICE,
  MIN_CHOICE,
  OPERATOR_READINGS,
  OPERATOR_SYMBOLS,
  calculate,
  createChoices,
  equationKey,
  evaluateAttempt,
  generateQuestions,
  isCorrect,
  listEquations,
  operatorSequence,
  toAddSubLevel,
} from './logic'
import { addSubGame } from './index'

const LEVELS: readonly AddSubLevelId[] = ['easy', 'normal', 'hard']
const OPERATORS: readonly Operator[] = ['add', 'sub']
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)
/** 乱数の端の値（最小・最大）を返す関数 */
const EDGE_RANDOMS: readonly RandomFn[] = [() => 0, () => 0.9999999]

const add = (left: number, right: number): Equation => ({ left, operator: 'add', right })
const sub = (left: number, right: number): Equation => ({ left, operator: 'sub', right })

type Range = readonly [min: number, max: number]

/** 要件書 4.1 の数の範囲（LEVEL_RULES を使わずに、要件書から書き写したもの） */
const REQUIRED_RANGES: Readonly<
  Record<AddSubLevelId, Readonly<Record<Operator, { left: Range; right: Range; answer: Range }>>>
> = {
  easy: {
    add: { left: [1, 9], right: [1, 9], answer: [2, 10] },
    sub: { left: [2, 9], right: [1, 8], answer: [1, 99] },
  },
  normal: {
    add: { left: [2, 9], right: [2, 9], answer: [11, 18] },
    sub: { left: [11, 18], right: [2, 9], answer: [2, 9] },
  },
  hard: {
    add: { left: [10, 89], right: [10, 89], answer: [20, 99] },
    sub: { left: [11, 99], right: [10, 98], answer: [1, 99] },
  },
}

/** 式が要件書 4 章・4.1 の条件に合わない点を並べる（合っていれば空） */
function requirementViolations(level: AddSubLevelId, equation: Equation): string[] {
  const { left, operator, right } = equation
  const answer = operator === 'add' ? left + right : left - right
  const label = `${level}：${left} ${operator} ${right}`
  const ranges = REQUIRED_RANGES[level][operator]
  const violations: string[] = []
  const checkRange = (name: string, value: number, [min, max]: Range) => {
    if (value < min || value > max)
      violations.push(`${label}：${name} ${value} が ${min}〜${max} の外`)
  }
  // 範囲の最小はすべて 1 以上なので、0 を使う式・答えが 0 の式もここで見つかる
  checkRange('左の数', left, ranges.left)
  checkRange('右の数', right, ranges.right)
  checkRange('答え', answer, ranges.answer)
  // ふつうは必ず繰り上がり（一の位の和が 10 以上）・繰り下がり（一の位どうしでは引けない）
  const regrouped = operator === 'add' ? (left % 10) + (right % 10) >= 10 : left % 10 < right % 10
  if (level === 'normal' && !regrouped) violations.push(`${label}：繰り上がり・繰り下がりがない`)
  return violations
}

/** 選択肢が要件書 5 章の条件に合わない点を並べる（合っていれば空） */
function choiceViolations(
  answer: number,
  choices: readonly number[],
  level: AddSubLevelId,
): string[] {
  const label = `${level}：答え ${answer}・選択肢 ${choices.join(',')}`
  const violations: string[] = []
  if (choices.length !== CHOICE_COUNT) violations.push(`${label}：数が ${CHOICE_COUNT} でない`)
  if (new Set(choices).size !== choices.length) violations.push(`${label}：重複がある`)
  if (!choices.includes(answer)) violations.push(`${label}：正解を含まない`)
  if ([...choices].sort((a, b) => a - b).join() !== choices.join()) {
    violations.push(`${label}：小さい順でない`)
  }
  if (choices.some((c) => c < MIN_CHOICE || c > MAX_CHOICE)) {
    violations.push(`${label}：${MIN_CHOICE}〜${MAX_CHOICE} の外の数がある`)
  }
  const offsets = DISTRACTOR_OFFSETS[level]
  if (choices.some((c) => c !== answer && !offsets.includes(c - answer))) {
    violations.push(`${label}：正解との差が決まった値でない`)
  }
  return violations
}

describe('定数', () => {
  it('選択肢は 3 つ、回答は 2 回まで', () => {
    expect(CHOICE_COUNT).toBe(3)
    expect(MAX_ATTEMPTS).toBe(2)
  })

  it('選択肢の数は 1〜99', () => {
    expect(MIN_CHOICE).toBe(1)
    expect(MAX_CHOICE).toBe(99)
  })

  it('まちがいの選択肢は、やさしい・ふつうは ±1〜±2、むずかしいは ±10 も', () => {
    expect([...DISTRACTOR_OFFSETS.easy].sort((a, b) => a - b)).toEqual([-2, -1, 1, 2])
    expect([...DISTRACTOR_OFFSETS.normal].sort((a, b) => a - b)).toEqual([-2, -1, 1, 2])
    expect([...DISTRACTOR_OFFSETS.hard].sort((a, b) => a - b)).toEqual([-10, -2, -1, 1, 2, 10])
  })

  it('記号は全角の「＋」とマイナス記号（U+2212）', () => {
    expect(OPERATOR_SYMBOLS).toEqual({ add: '＋', sub: '−' })
    expect(OPERATOR_READINGS).toEqual({ add: 'たす', sub: 'ひく' })
  })
})

describe('toAddSubLevel', () => {
  it('正しいレベルID はそのまま返す', () => {
    expect(toAddSubLevel('easy')).toBe('easy')
    expect(toAddSubLevel('normal')).toBe('normal')
    expect(toAddSubLevel('hard')).toBe('hard')
  })

  it('不正な値・null は easy として扱う', () => {
    expect(toAddSubLevel('veryhard')).toBe('easy')
    expect(toAddSubLevel('')).toBe('easy')
    expect(toAddSubLevel(null)).toBe('easy')
  })
})

describe('calculate', () => {
  it('足し算は和、引き算は差', () => {
    expect(calculate(add(8, 7))).toBe(15)
    expect(calculate(add(36, 47))).toBe(83)
    expect(calculate(sub(15, 8))).toBe(7)
    expect(calculate(sub(52, 47))).toBe(5)
  })
})

describe('listEquations', () => {
  it('3 レベル × 2 演算のすべての式が、要件の数の範囲と条件を満たす', () => {
    for (const level of LEVELS) {
      for (const operator of OPERATORS) {
        const equations = listEquations(level, operator)
        expect(equations.length).toBeGreaterThan(0)
        expect(equations.every((e) => e.operator === operator)).toBe(true)
        expect(equations.flatMap((e) => requirementViolations(level, e))).toEqual([])
      }
    }
  })

  it('条件を満たす式の件数（すべて列挙している）', () => {
    expect(listEquations('easy', 'add')).toHaveLength(45)
    expect(listEquations('easy', 'sub')).toHaveLength(36)
    expect(listEquations('normal', 'add')).toHaveLength(36)
    expect(listEquations('normal', 'sub')).toHaveLength(36)
    expect(listEquations('hard', 'add')).toHaveLength(3240)
    expect(listEquations('hard', 'sub')).toHaveLength(4005)
  })

  it('境界の式を含む', () => {
    expect(listEquations('easy', 'add')).toEqual(
      expect.arrayContaining([add(1, 1), add(5, 5), add(1, 9), add(9, 1)]),
    )
    expect(listEquations('easy', 'sub')).toEqual(
      expect.arrayContaining([sub(2, 1), sub(9, 8), sub(9, 1)]),
    )
    expect(listEquations('normal', 'add')).toEqual(
      expect.arrayContaining([add(9, 2), add(2, 9), add(9, 9)]),
    )
    expect(listEquations('normal', 'sub')).toEqual(
      expect.arrayContaining([sub(11, 2), sub(11, 9), sub(18, 9)]),
    )
    expect(listEquations('hard', 'add')).toEqual(
      expect.arrayContaining([add(10, 10), add(10, 89), add(89, 10)]),
    )
    expect(listEquations('hard', 'sub')).toEqual(
      expect.arrayContaining([sub(11, 10), sub(99, 98), sub(99, 10)]),
    )
  })

  it('条件の外の式は含まない', () => {
    // 答えが 10 をこえる・答えが 0
    expect(listEquations('easy', 'add')).not.toContainEqual(add(5, 6))
    expect(listEquations('easy', 'sub')).not.toContainEqual(sub(5, 5))
    // 答えが 10（ふつうは 11 から）・繰り下がりなし
    expect(listEquations('normal', 'add')).not.toContainEqual(add(5, 5))
    expect(listEquations('normal', 'sub')).not.toContainEqual(sub(18, 8))
    // 答えが 99 をこえる・答えが 0
    expect(listEquations('hard', 'add')).not.toContainEqual(add(50, 50))
    expect(listEquations('hard', 'sub')).not.toContainEqual(sub(45, 45))
  })

  it('むずかしいは、繰り上がり・繰り下がりのある式とない式の両方を含む', () => {
    const adds = listEquations('hard', 'add')
    expect(adds).toContainEqual(add(36, 47))
    expect(adds).toContainEqual(add(25, 32))
    const subs = listEquations('hard', 'sub')
    expect(subs).toContainEqual(sub(52, 27))
    expect(subs).toContainEqual(sub(68, 24))
    // 答えが 1 けたになる式もある
    expect(subs).toContainEqual(sub(52, 47))
  })

  it('左の数の小さい順 → 右の数の小さい順に並び、重複がない', () => {
    for (const level of LEVELS) {
      for (const operator of OPERATORS) {
        const equations = listEquations(level, operator)
        const sorted = [...equations].sort((a, b) => a.left - b.left || a.right - b.right)
        expect(equations).toEqual(sorted)
        const keys = equations.map((e) => `${e.left},${e.right}`)
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
  })
})

describe('equationKey', () => {
  it('足し算は左右を入れかえても同じキー', () => {
    expect(equationKey(add(3, 4))).toBe(equationKey(add(4, 3)))
    expect(equationKey(add(36, 47))).toBe(equationKey(add(47, 36)))
  })

  it('引き算は入れかえると別のキー。演算が違えば別のキー', () => {
    expect(equationKey(sub(9, 3))).not.toBe(equationKey(sub(3, 9)))
    expect(equationKey(add(9, 3))).not.toBe(equationKey(sub(9, 3)))
    expect(equationKey(add(3, 4))).not.toBe(equationKey(add(3, 5)))
  })
})

describe('operatorSequence', () => {
  const countOf = (ops: readonly Operator[], op: Operator) => ops.filter((o) => o === op).length

  it('偶数なら足し算と引き算が半分ずつ', () => {
    for (const seed of SEEDS) {
      for (const count of [2, 10]) {
        const ops = operatorSequence(count, createSeededRandom(seed))
        expect(ops).toHaveLength(count)
        expect(countOf(ops, 'add')).toBe(count / 2)
        expect(countOf(ops, 'sub')).toBe(count / 2)
      }
    }
  })

  it('奇数なら差が 1 で、どちらが多くなることもある', () => {
    const moreAdd = new Set<boolean>()
    for (const seed of SEEDS) {
      for (const count of [1, 5, 15]) {
        const ops = operatorSequence(count, createSeededRandom(seed))
        expect(ops).toHaveLength(count)
        const diff = countOf(ops, 'add') - countOf(ops, 'sub')
        expect(Math.abs(diff)).toBe(1)
        moreAdd.add(diff > 0)
      }
    }
    expect(moreAdd).toEqual(new Set([true, false]))
  })

  it('0 問なら空', () => {
    expect(operatorSequence(0, createSeededRandom(1))).toEqual([])
  })

  it('シードによって順番が変わる', () => {
    const orders = new Set(
      SEEDS.map((seed) => operatorSequence(10, createSeededRandom(seed)).join()),
    )
    expect(orders.size).toBeGreaterThan(1)
  })
})

describe('createChoices', () => {
  const ANSWERS = [1, 2, 10, 11, 18, 20, 89, 90, 98, 99]

  it('3 つ・重複なし・正解を含む・小さい順・1〜99・正解との差が決まった値', () => {
    for (const level of LEVELS) {
      for (const answer of ANSWERS) {
        for (const seed of SEEDS) {
          const choices = createChoices(answer, level, createSeededRandom(seed))
          expect(choiceViolations(answer, choices, level)).toEqual([])
        }
      }
    }
  })

  it('答えが 1 なら 1・2・3、99 なら 97・98・99（やさしい・ふつう）', () => {
    for (const seed of SEEDS) {
      expect(createChoices(1, 'easy', createSeededRandom(seed))).toEqual([1, 2, 3])
      expect(createChoices(99, 'normal', createSeededRandom(seed))).toEqual([97, 98, 99])
    }
  })

  it('シードによって選択肢が変わる（正解の位置が問題ごとに変わる）', () => {
    const variants = new Set(
      SEEDS.map((seed) => createChoices(15, 'easy', createSeededRandom(seed)).join()),
    )
    expect(variants.size).toBeGreaterThan(1)
    const positions = new Set(
      SEEDS.map((seed) => createChoices(15, 'easy', createSeededRandom(seed)).indexOf(15)),
    )
    expect(positions).toEqual(new Set([0, 1, 2]))
  })

  it('むずかしいでは ±10 の選択肢も出る', () => {
    const offsets = new Set<number>()
    for (const seed of SEEDS) {
      for (const choice of createChoices(50, 'hard', createSeededRandom(seed))) {
        offsets.add(choice - 50)
      }
    }
    expect(offsets).toContain(10)
    expect(offsets).toContain(-10)
  })

  it('乱数が端の値（0・1 に近い値）でも条件を満たす', () => {
    for (const level of LEVELS) {
      for (const answer of ANSWERS) {
        for (const random of EDGE_RANDOMS) {
          expect(choiceViolations(answer, createChoices(answer, level, random), level)).toEqual([])
        }
      }
    }
  })

  it('答えが 1〜99 の整数でなければエラー', () => {
    expect(() => createChoices(0, 'easy')).toThrow(RangeError)
    expect(() => createChoices(100, 'hard')).toThrow(RangeError)
    expect(() => createChoices(1.5, 'easy')).toThrow(RangeError)
  })
})

describe('generateQuestions', () => {
  const COUNTS = [0, 1, 5, 10, 15]

  it('指定した数の問題を作り、式・答え・選択肢が条件を満たす', () => {
    for (const level of LEVELS) {
      for (const count of COUNTS) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          expect(questions.every((q) => q.answer === calculate(q))).toBe(true)
          expect(questions.flatMap((q) => requirementViolations(level, q))).toEqual([])
          expect(questions.flatMap((q) => choiceViolations(q.answer, q.choices, level))).toEqual([])
        }
      }
    }
  })

  it('同じ式を 2 回出さない（足し算の左右の入れかえも同じ式とみなす）', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const questions = generateQuestions(level, 15, createSeededRandom(seed))
        const keys = questions.map(equationKey)
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
  })

  it('足し算と引き算の数の差は 1 以下で、両方とも出る', () => {
    for (const level of LEVELS) {
      for (const count of [5, 10, 15]) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          const adds = questions.filter((q) => q.operator === 'add').length
          expect(Math.abs(adds - (count - adds))).toBeLessThanOrEqual(1)
          expect(adds).toBeGreaterThan(0)
          expect(adds).toBeLessThan(count)
        }
      }
    }
  })

  it('乱数が端の値（0・1 に近い値）でも、条件を満たし同じ式を出さない', () => {
    for (const level of LEVELS) {
      for (const random of EDGE_RANDOMS) {
        const questions = generateQuestions(level, 15, random)
        expect(questions).toHaveLength(15)
        expect(questions.flatMap((q) => requirementViolations(level, q))).toEqual([])
        expect(questions.flatMap((q) => choiceViolations(q.answer, q.choices, level))).toEqual([])
        expect(new Set(questions.map(equationKey)).size).toBe(15)
      }
    }
  })

  it('候補を使い切るまでは作れて、足りなくなったらエラー（やさしいの足し算は入れかえをまとめて 25 通り）', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      // 50 問：足し算 25 問・引き算 25 問
      const questions = generateQuestions('easy', 50, createSeededRandom(seed))
      const adds = questions.filter((q) => q.operator === 'add')
      expect(adds).toHaveLength(25)
      expect(new Set(adds.map(equationKey)).size).toBe(25)
      // 52 問：足し算が 26 問になり、足りない
      expect(() => generateQuestions('easy', 52, createSeededRandom(seed))).toThrow(RangeError)
    }
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('hard', 10, createSeededRandom(9))).toEqual(
      generateQuestions('hard', 10, createSeededRandom(9)),
    )
  })

  it('出題数が負や小数のときはエラー', () => {
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('isCorrect', () => {
  const question: AddSubQuestion = { ...add(8, 7), answer: 15, choices: [14, 15, 16] }

  it('答えと同じ数なら正解、違えば不正解', () => {
    expect(isCorrect(question, 15)).toBe(true)
    expect(isCorrect(question, 14)).toBe(false)
    expect(isCorrect(question, 16)).toBe(false)
  })
})

describe('evaluateAttempt', () => {
  const question: AddSubQuestion = { ...sub(15, 8), answer: 7, choices: [6, 7, 8] }

  it('1 回目で正解', () => {
    expect(evaluateAttempt(question, 7, 1)).toEqual({ kind: 'correct', firstTry: true })
  })

  it('1 回目で不正解 → もう一度', () => {
    expect(evaluateAttempt(question, 6, 1)).toEqual({ kind: 'retry' })
  })

  it('2 回目で正解', () => {
    expect(evaluateAttempt(question, 7, 2)).toEqual({ kind: 'correct', firstTry: false })
  })

  it('2 回目も不正解 → 正解を見せる', () => {
    expect(evaluateAttempt(question, 8, 2)).toEqual({ kind: 'reveal' })
  })
})

describe('ゲームの定義（index.ts）', () => {
  it('レベルは やさしい・ふつう・むずかしい の順で、ID が logic のレベルとそろっている', () => {
    expect(addSubGame.levels.map((l) => l.id)).toEqual(LEVELS)
    expect(addSubGame.levels.map((l) => l.label)).toEqual(['やさしい', 'ふつう', 'むずかしい'])
    expect(addSubGame.levels.map((l) => toAddSubLevel(l.id))).toEqual(LEVELS)
  })

  it('選べる出題数の最大でも、どのレベルでも同じ式を出さずに作れる', () => {
    const maxCount = Math.max(...getQuestionCounts(addSubGame))
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const questions = generateQuestions(level, maxCount, createSeededRandom(seed))
        expect(new Set(questions.map(equationKey)).size).toBe(maxCount)
      }
    }
  })
})
