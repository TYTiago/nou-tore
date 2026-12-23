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
  distractorOffsets,
  equationKey,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  isCorrect,
  listEquations,
  operatorSequence,
  toAddSubLevel,
} from './logic'
import { addSubGame } from './index'

const LEVELS: readonly AddSubLevelId[] = ['easy', 'normal', 'hard']
/** 要件書 4 章：レベルごとに出す演算 */
const REQUIRED_OPERATORS: Readonly<Record<AddSubLevelId, readonly Operator[]>> = {
  easy: ['add', 'sub'],
  normal: ['add', 'sub', 'mul'],
  hard: ['add', 'sub', 'mul', 'div'],
}
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)
/** 乱数の端の値（最小・最大）を返す関数 */
const EDGE_RANDOMS: readonly RandomFn[] = [() => 0, () => 0.9999999]

const add = (left: number, right: number): Equation => ({ left, operator: 'add', right })
const sub = (left: number, right: number): Equation => ({ left, operator: 'sub', right })
const mul = (left: number, right: number): Equation => ({ left, operator: 'mul', right })
const div = (left: number, right: number): Equation => ({ left, operator: 'div', right })

type Range = readonly [min: number, max: number]

/** 要件書 4.1 の数の範囲（LEVEL_RULES を使わずに、要件書から書き写したもの） */
const REQUIRED_RANGES: Readonly<
  Record<
    AddSubLevelId,
    Readonly<Partial<Record<Operator, { left: Range; right: Range; answer: Range }>>>
  >
> = {
  easy: {
    add: { left: [1, 9], right: [1, 9], answer: [2, 10] },
    sub: { left: [2, 9], right: [1, 8], answer: [1, 99] },
  },
  normal: {
    add: { left: [2, 9], right: [2, 9], answer: [11, 18] },
    sub: { left: [11, 18], right: [2, 9], answer: [2, 9] },
    mul: { left: [2, 9], right: [2, 9], answer: [4, 81] },
  },
  hard: {
    add: { left: [10, 89], right: [10, 89], answer: [20, 99] },
    sub: { left: [11, 99], right: [10, 98], answer: [1, 99] },
    mul: { left: [2, 9], right: [2, 9], answer: [4, 81] },
    div: { left: [4, 81], right: [2, 9], answer: [2, 9] },
  },
}

/** 式が要件書 4 章・4.1 の条件に合わない点を並べる（合っていれば空） */
function requirementViolations(level: AddSubLevelId, equation: Equation): string[] {
  const { left, operator, right } = equation
  const answer = { add: left + right, sub: left - right, mul: left * right, div: left / right }[
    operator
  ]
  const label = `${level}：${left} ${operator} ${right}`
  const ranges = REQUIRED_RANGES[level][operator]
  if (!ranges) return [`${label}：このレベルでは出さない演算`]
  const violations: string[] = []
  if (!Number.isInteger(answer)) violations.push(`${label}：割り切れない`)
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
  const needsRegroup = level === 'normal' && (operator === 'add' || operator === 'sub')
  if (needsRegroup && !regrouped) violations.push(`${label}：繰り上がり・繰り下がりがない`)
  return violations
}

/** 選択肢が要件書 5 章の条件に合わない点を並べる（合っていれば空） */
function choiceViolations(
  answer: number,
  choices: readonly number[],
  offsets: readonly number[],
): string[] {
  const label = `答え ${answer}・選択肢 ${choices.join(',')}`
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
    expect(OPERATOR_SYMBOLS).toEqual({ add: '＋', sub: '−', mul: '×', div: '÷' })
    expect(OPERATOR_READINGS).toEqual({ add: 'たす', sub: 'ひく', mul: 'かける', div: 'わる' })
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
  it('足し算は和、引き算は差、掛け算は積、割り算は商', () => {
    expect(calculate(add(8, 7))).toBe(15)
    expect(calculate(add(36, 47))).toBe(83)
    expect(calculate(sub(15, 8))).toBe(7)
    expect(calculate(sub(52, 47))).toBe(5)
    expect(calculate(mul(7, 8))).toBe(56)
    expect(calculate(div(56, 8))).toBe(7)
  })
})

describe('listEquations', () => {
  it('どのレベル・演算のすべての式が、要件の数の範囲と条件を満たす', () => {
    for (const level of LEVELS) {
      for (const operator of REQUIRED_OPERATORS[level]) {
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
    expect(listEquations('normal', 'mul')).toHaveLength(64)
    expect(listEquations('hard', 'mul')).toHaveLength(64)
    expect(listEquations('hard', 'div')).toHaveLength(64)
  })

  it('そのレベルで出さない演算は空', () => {
    expect(listEquations('easy', 'mul')).toEqual([])
    expect(listEquations('easy', 'div')).toEqual([])
    expect(listEquations('normal', 'div')).toEqual([])
  })

  it('掛け算は九九（1 の段なし）、割り算はその逆で割り切れるものだけ', () => {
    const muls = listEquations('hard', 'mul')
    expect(muls).toEqual(expect.arrayContaining([mul(2, 2), mul(9, 9)]))
    expect(muls).not.toContainEqual(mul(1, 5))
    const divs = listEquations('hard', 'div')
    expect(divs).toEqual(expect.arrayContaining([div(4, 2), div(81, 9), div(18, 9)]))
    expect(divs).not.toContainEqual(div(7, 2))
    expect(divs).not.toContainEqual(div(20, 2))
    expect(divs).not.toContainEqual(div(5, 5))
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
      for (const operator of REQUIRED_OPERATORS[level]) {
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
  it('足し算・掛け算は左右を入れかえても同じキー', () => {
    expect(equationKey(mul(7, 8))).toBe(equationKey(mul(8, 7)))
    expect(equationKey(mul(3, 4))).not.toBe(equationKey(add(3, 4)))
    expect(equationKey(div(8, 2))).not.toBe(equationKey(div(8, 4)))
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

  it('指定した数だけ作り、どの演算も数の差が 1 以内', () => {
    for (const level of LEVELS) {
      const operators = REQUIRED_OPERATORS[level]
      for (const count of [0, 1, 5, 10, 15]) {
        for (const seed of SEEDS) {
          const ops = operatorSequence(operators, count, createSeededRandom(seed))
          expect(ops).toHaveLength(count)
          const counts = operators.map((op) => countOf(ops, op))
          expect(counts.reduce((a, b) => a + b, 0)).toBe(count)
          expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('余りの 1 問は、どの演算にもなりうる', () => {
    const operators = REQUIRED_OPERATORS.hard
    const extras = new Set(
      SEEDS.flatMap((seed) => operatorSequence(operators, 1, createSeededRandom(seed))),
    )
    expect(extras).toEqual(new Set(operators))
  })

  it('シードによって順番が変わる', () => {
    const orders = new Set(
      SEEDS.map((seed) =>
        operatorSequence(REQUIRED_OPERATORS.hard, 10, createSeededRandom(seed)).join(),
      ),
    )
    expect(orders.size).toBeGreaterThan(1)
  })
})

describe('distractorOffsets', () => {
  it('掛け算は、九九のとなりの答えになる差', () => {
    expect([...distractorOffsets(mul(7, 8), 'hard')].sort((a, b) => a - b)).toEqual([-8, -7, 7, 8])
    expect([...distractorOffsets(mul(3, 3), 'normal')].sort((a, b) => a - b)).toEqual([-3, 3])
  })

  it('割り算は ±1〜±2、足し算・引き算はレベルごとの差', () => {
    expect(distractorOffsets(div(56, 8), 'hard')).toEqual(DISTRACTOR_OFFSETS.easy)
    expect(distractorOffsets(add(36, 47), 'hard')).toEqual(DISTRACTOR_OFFSETS.hard)
    expect(distractorOffsets(sub(15, 8), 'normal')).toEqual(DISTRACTOR_OFFSETS.normal)
  })

  it('どの掛け算・割り算の式でも、条件どおりの選択肢を作れる', () => {
    for (const equation of [...listEquations('hard', 'mul'), ...listEquations('hard', 'div')]) {
      const answer = calculate(equation)
      const offsets = distractorOffsets(equation, 'hard')
      for (const seed of SEEDS.slice(0, 20)) {
        const choices = createChoices(answer, offsets, createSeededRandom(seed))
        expect(choiceViolations(answer, choices, offsets)).toEqual([])
      }
    }
  })
})

describe('createChoices', () => {
  const ANSWERS = [1, 2, 10, 11, 18, 20, 89, 90, 98, 99]

  it('3 つ・重複なし・正解を含む・小さい順・1〜99・正解との差が決まった値', () => {
    for (const level of LEVELS) {
      for (const answer of ANSWERS) {
        for (const seed of SEEDS) {
          const choices = createChoices(answer, DISTRACTOR_OFFSETS[level], createSeededRandom(seed))
          expect(choiceViolations(answer, choices, DISTRACTOR_OFFSETS[level])).toEqual([])
        }
      }
    }
  })

  it('答えが 1 なら 1・2・3、99 なら 97・98・99（やさしい・ふつう）', () => {
    for (const seed of SEEDS) {
      expect(createChoices(1, DISTRACTOR_OFFSETS.easy, createSeededRandom(seed))).toEqual([1, 2, 3])
      expect(createChoices(99, DISTRACTOR_OFFSETS.normal, createSeededRandom(seed))).toEqual([
        97, 98, 99,
      ])
    }
  })

  it('シードによって選択肢が変わる（正解の位置が問題ごとに変わる）', () => {
    const variants = new Set(
      SEEDS.map((seed) =>
        createChoices(15, DISTRACTOR_OFFSETS.easy, createSeededRandom(seed)).join(),
      ),
    )
    expect(variants.size).toBeGreaterThan(1)
    const positions = new Set(
      SEEDS.map((seed) =>
        createChoices(15, DISTRACTOR_OFFSETS.easy, createSeededRandom(seed)).indexOf(15),
      ),
    )
    expect(positions).toEqual(new Set([0, 1, 2]))
  })

  it('むずかしいでは ±10 の選択肢も出る', () => {
    const offsets = new Set<number>()
    for (const seed of SEEDS) {
      for (const choice of createChoices(50, DISTRACTOR_OFFSETS.hard, createSeededRandom(seed))) {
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
          expect(
            choiceViolations(
              answer,
              createChoices(answer, DISTRACTOR_OFFSETS[level], random),
              DISTRACTOR_OFFSETS[level],
            ),
          ).toEqual([])
        }
      }
    }
  })

  it('答えが 1〜99 の整数でなければエラー', () => {
    expect(() => createChoices(0, DISTRACTOR_OFFSETS.easy)).toThrow(RangeError)
    expect(() => createChoices(100, DISTRACTOR_OFFSETS.hard)).toThrow(RangeError)
    expect(() => createChoices(1.5, DISTRACTOR_OFFSETS.easy)).toThrow(RangeError)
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
          expect(
            questions.flatMap((q) =>
              choiceViolations(q.answer, q.choices, distractorOffsets(q, level)),
            ),
          ).toEqual([])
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

  it('そのレベルの演算がすべて出て、数の差は 1 以内', () => {
    for (const level of LEVELS) {
      for (const count of [5, 10, 15]) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          const counts = REQUIRED_OPERATORS[level].map(
            (op) => questions.filter((q) => q.operator === op).length,
          )
          expect(Math.min(...counts)).toBeGreaterThan(0)
          expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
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
        expect(
          questions.flatMap((q) =>
            choiceViolations(q.answer, q.choices, distractorOffsets(q, level)),
          ),
        ).toEqual([])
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
