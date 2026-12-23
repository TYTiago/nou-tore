import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import { createSeededRandom, type RandomFn } from '@/utils/random'
import type { CalcSignLevelId, Equation, Operator } from './types'
import {
  LEVEL_OPERATORS,
  MAX_ATTEMPTS,
  MAX_SAME_IN_A_ROW,
  OPERATORS,
  OPERATOR_READINGS,
  OPERATOR_SYMBOLS,
  attemptLimit,
  calculate,
  equationKey,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  isCorrect,
  listEquations,
  matchingOperators,
  operatorSequence,
  toCalcSignLevel,
} from './logic'
import { calcSignGame } from './index'

const LEVELS: readonly CalcSignLevelId[] = ['easy', 'normal', 'hard']
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)
/** 乱数の端の値（最小・最大）を返す関数 */
const EDGE_RANDOMS: readonly RandomFn[] = [() => 0, () => 0.9999999]
const COUNTS = [0, 1, 2, 3, 5, 10, 15]
/** 4 つの記号（OPERATORS を使わずに書き写したもの） */
const ALL_OPERATORS: readonly Operator[] = ['add', 'sub', 'mul', 'div']

type Range = readonly [min: number, max: number]

/** 要件書 4.1 の数の範囲（OPERAND_RULES を使わずに、要件書から書き写したもの） */
const REQUIRED_RANGES: Readonly<Record<Operator, { left: Range; right: Range; result: Range }>> = {
  add: { left: [1, 9], right: [1, 9], result: [2, 18] },
  sub: { left: [2, 18], right: [1, 9], result: [1, 9] },
  mul: { left: [2, 9], right: [2, 9], result: [4, 81] },
  div: { left: [4, 81], right: [2, 9], result: [2, 9] },
}

/** 要件書 4 章の、レベルで使う記号（LEVEL_OPERATORS を使わずに書き写したもの） */
const REQUIRED_OPERATORS: Readonly<Record<CalcSignLevelId, readonly Operator[]>> = {
  easy: ['add', 'sub'],
  normal: ['add', 'sub', 'mul'],
  hard: ['add', 'sub', 'mul', 'div'],
}

/** テスト用の素朴な計算（calculate を使わずに確かめる） */
function naiveResults(left: number, right: number): Record<Operator, number | null> {
  return {
    add: left + right,
    sub: left - right,
    mul: left * right,
    div: right !== 0 && left % right === 0 ? left / right : null,
  }
}

/** 式が要件書 4.1・4.2 の条件に合わない点を並べる（合っていれば空） */
function requirementViolations(question: Equation & { result: number }): string[] {
  const { left, operator, right, result } = question
  const label = `${left} ${operator} ${right} = ${result}`
  const ranges = REQUIRED_RANGES[operator]
  const violations: string[] = []
  const checkRange = (name: string, value: number, [min, max]: Range) => {
    if (!Number.isInteger(value) || value < min || value > max)
      violations.push(`${label}：${name} ${value} が ${min}〜${max} の外`)
  }
  // 範囲の最小はすべて 1 以上なので、0 を使う式・答えが 0 以下の式もここで見つかる
  checkRange('左の数', left, ranges.left)
  checkRange('右の数', right, ranges.right)
  checkRange('答え', result, ranges.result)
  const results = naiveResults(left, right)
  if (results[operator] !== result) violations.push(`${label}：計算が合わない`)
  const matches = ALL_OPERATORS.filter((op) => results[op] === result)
  if (matches.length !== 1) violations.push(`${label}：当てはまる記号が ${matches.join('・')}`)
  return violations
}

/** 記号の並びが要件書 4 章の条件に合わない点を並べる（合っていれば空） */
function sequenceViolations(level: CalcSignLevelId, operators: readonly Operator[]): string[] {
  const allowed = REQUIRED_OPERATORS[level]
  const violations: string[] = []
  for (const op of operators) {
    if (!allowed.includes(op)) violations.push(`${level}：${op} はこのレベルで使わない`)
  }
  const counts = allowed.map((op) => operators.filter((o) => o === op).length)
  if (operators.length > 0 && Math.max(...counts) - Math.min(...counts) > 1) {
    violations.push(`${level}：記号の数の差が 1 をこえる（${counts.join('・')}）`)
  }
  for (let i = 2; i < operators.length; i++) {
    if (operators[i] === operators[i - 1] && operators[i] === operators[i - 2]) {
      violations.push(`${level}：${i - 1}〜${i + 1} 問目が同じ記号（${operators[i]}）`)
    }
  }
  return violations
}

describe('定数', () => {
  it('記号の並びは ＋・−・×・÷ の順', () => {
    expect(OPERATORS).toEqual(['add', 'sub', 'mul', 'div'])
    expect(OPERATORS.map((op) => OPERATOR_SYMBOLS[op])).toEqual(['＋', '−', '×', '÷'])
  })

  it('記号は絵文字ではなく文字（全角の＋、マイナス記号 U+2212、×、÷）', () => {
    expect(OPERATOR_SYMBOLS.add).toBe('＋')
    expect(OPERATOR_SYMBOLS.sub).toBe('−')
    expect(OPERATOR_SYMBOLS.mul).toBe('×')
    expect(OPERATOR_SYMBOLS.div).toBe('÷')
  })

  it('読み上げ用の言葉', () => {
    expect(OPERATOR_READINGS).toEqual({ add: 'たす', sub: 'ひく', mul: 'かける', div: 'わる' })
  })

  it('レベルで使う記号は要件書のとおりで、ボタンの並び順（OPERATORS の順）になっている', () => {
    expect(LEVEL_OPERATORS).toEqual(REQUIRED_OPERATORS)
    for (const level of LEVELS) {
      const ops = LEVEL_OPERATORS[level]
      expect(ops).toEqual(OPERATORS.filter((op) => ops.includes(op)))
    }
  })

  it('回答は 2 回まで・同じ記号は 2 問まで続けてよい', () => {
    expect(MAX_ATTEMPTS).toBe(2)
    expect(MAX_SAME_IN_A_ROW).toBe(2)
  })
})

describe('toCalcSignLevel', () => {
  it('3 つのレベル ID はそのまま返す', () => {
    for (const level of LEVELS) expect(toCalcSignLevel(level)).toBe(level)
  })

  it('不正な値・null はやさしいにする', () => {
    expect(toCalcSignLevel(null)).toBe('easy')
    expect(toCalcSignLevel('')).toBe('easy')
    expect(toCalcSignLevel('expert')).toBe('easy')
  })
})

describe('calculate', () => {
  it('4 つの記号で計算する', () => {
    expect(calculate(8, 'add', 7)).toBe(15)
    expect(calculate(15, 'sub', 8)).toBe(7)
    expect(calculate(6, 'mul', 7)).toBe(42)
    expect(calculate(42, 'div', 7)).toBe(6)
  })

  it('わり算は割り切れないとき・0 で割るとき null', () => {
    expect(calculate(7, 'div', 2)).toBeNull()
    expect(calculate(7, 'div', 0)).toBeNull()
  })
})

describe('matchingOperators', () => {
  it('当てはまる記号を ＋・−・×・÷ の順で返す', () => {
    expect(matchingOperators(2, 2, 4)).toEqual(['add', 'mul'])
    expect(matchingOperators(4, 2, 2)).toEqual(['sub', 'div'])
    expect(matchingOperators(8, 7, 15)).toEqual(['add'])
    expect(matchingOperators(72, 8, 9)).toEqual(['div'])
  })

  it('どれにも当たらないときは空', () => {
    expect(matchingOperators(8, 7, 100)).toEqual([])
  })
})

describe('listEquations', () => {
  it('どの記号の式も要件書 4.1・4.2 の条件を満たす', () => {
    for (const op of OPERATORS) {
      const equations = listEquations(op)
      expect(equations.flatMap(requirementViolations)).toEqual([])
      expect(equations.every((e) => e.operator === op)).toBe(true)
    }
  })

  it('答えが 1 つに決まる式だけで、どれも matchingOperators がその記号だけ', () => {
    for (const op of OPERATORS) {
      for (const e of listEquations(op)) {
        expect(matchingOperators(e.left, e.right, e.result)).toEqual([op])
      }
    }
  })

  it('件数：＋ 80・− 80・× 63・÷ 63', () => {
    expect(listEquations('add')).toHaveLength(80)
    expect(listEquations('sub')).toHaveLength(80)
    expect(listEquations('mul')).toHaveLength(63)
    expect(listEquations('div')).toHaveLength(63)
  })

  it('答えが 2 つ考えられる式（2＋2・2×2・4−2・4÷2）は入らない', () => {
    const has = (op: Operator, left: number, right: number) =>
      listEquations(op).some((e) => e.left === left && e.right === right)
    expect(has('add', 2, 2)).toBe(false)
    expect(has('mul', 2, 2)).toBe(false)
    expect(has('sub', 4, 2)).toBe(false)
    expect(has('div', 4, 2)).toBe(false)
  })

  it('×1・÷1 は出さない', () => {
    expect(listEquations('mul').some((e) => e.left === 1 || e.right === 1)).toBe(false)
    expect(listEquations('div').some((e) => e.right === 1 || e.result === 1)).toBe(false)
  })

  it('境界の式を含む', () => {
    const has = (op: Operator, left: number, right: number, result: number) =>
      listEquations(op).some((e) => e.left === left && e.right === right && e.result === result)
    expect(has('add', 1, 1, 2)).toBe(true)
    expect(has('add', 9, 9, 18)).toBe(true)
    expect(has('sub', 2, 1, 1)).toBe(true)
    expect(has('sub', 18, 9, 9)).toBe(true)
    expect(has('sub', 10, 1, 9)).toBe(true)
    expect(has('mul', 2, 3, 6)).toBe(true)
    expect(has('mul', 9, 9, 81)).toBe(true)
    expect(has('div', 6, 3, 2)).toBe(true)
    expect(has('div', 81, 9, 9)).toBe(true)
  })

  it('左の数の小さい順 → 右の数の小さい順に並ぶ', () => {
    for (const op of OPERATORS) {
      const equations = listEquations(op)
      const sorted = [...equations].sort((a, b) => a.left - b.left || a.right - b.right)
      expect(equations).toEqual(sorted)
    }
  })
})

describe('equationKey', () => {
  it('足し算・かけ算は左右を入れかえても同じキー', () => {
    expect(equationKey({ left: 3, operator: 'add', right: 4 })).toBe(
      equationKey({ left: 4, operator: 'add', right: 3 }),
    )
    expect(equationKey({ left: 3, operator: 'mul', right: 4 })).toBe(
      equationKey({ left: 4, operator: 'mul', right: 3 }),
    )
  })

  it('引き算・わり算は入れかえると別のキー', () => {
    expect(equationKey({ left: 9, operator: 'sub', right: 3 })).not.toBe(
      equationKey({ left: 3, operator: 'sub', right: 9 }),
    )
    expect(equationKey({ left: 12, operator: 'div', right: 3 })).not.toBe(
      equationKey({ left: 3, operator: 'div', right: 12 }),
    )
  })

  it('数が同じでも記号がちがえば別のキー', () => {
    expect(equationKey({ left: 3, operator: 'add', right: 4 })).not.toBe(
      equationKey({ left: 3, operator: 'mul', right: 4 }),
    )
  })
})

describe('operatorSequence', () => {
  it('指定した数・レベルの記号だけで、数の差が 1 以内・同じ記号が 3 つ続かない', () => {
    for (const level of LEVELS) {
      for (const count of COUNTS) {
        for (const seed of SEEDS) {
          const ops = operatorSequence(level, count, createSeededRandom(seed))
          expect(ops).toHaveLength(count)
          expect(sequenceViolations(level, ops)).toEqual([])
        }
      }
    }
  })

  it('乱数が端の値でも止まらず、条件を満たす', () => {
    for (const random of EDGE_RANDOMS) {
      for (const level of LEVELS) {
        for (const count of COUNTS) {
          const ops = operatorSequence(level, count, random)
          expect(ops).toHaveLength(count)
          expect(sequenceViolations(level, ops)).toEqual([])
        }
      }
    }
  })

  it('シードによって並びが変わる', () => {
    const patterns = new Set(
      SEEDS.map((seed) => operatorSequence('hard', 10, createSeededRandom(seed)).join(',')),
    )
    expect(patterns.size).toBeGreaterThan(10)
  })

  it('余りの 1 問がどの記号に足されるかは、シードによって変わる', () => {
    const plusHeavy = new Set(
      SEEDS.map((seed) => {
        const ops = operatorSequence('easy', 5, createSeededRandom(seed))
        return ops.filter((op) => op === 'add').length
      }),
    )
    // ＋ が 3 問のときと、− が 3 問（＋ が 2 問）のときの両方がある
    expect([...plusHeavy].sort()).toEqual([2, 3])
  })

  it('出題数が負・小数なら RangeError', () => {
    expect(() => operatorSequence('easy', -1)).toThrow(RangeError)
    expect(() => operatorSequence('easy', 1.5)).toThrow(RangeError)
  })
})

describe('attemptLimit', () => {
  it('やさしい（ボタン 2 つ）は 1 回、ふつう・むずかしいは 2 回', () => {
    expect(attemptLimit('easy')).toBe(1)
    expect(attemptLimit('normal')).toBe(2)
    expect(attemptLimit('hard')).toBe(2)
  })
})

describe('generateQuestions', () => {
  it('指定した数の問題を作り、どの式も要件書の条件・記号の並びの条件を満たす', () => {
    for (const level of LEVELS) {
      for (const count of [0, 1, 5, 10, 15]) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          expect(questions.flatMap(requirementViolations)).toEqual([])
          expect(
            sequenceViolations(
              level,
              questions.map((q) => q.operator),
            ),
          ).toEqual([])
        }
      }
    }
  })

  it('1 回のプレイの中で同じ式を 2 回出さない（足し算・かけ算の入れかえも同じ式とみなす）', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const questions = generateQuestions(level, 15, createSeededRandom(seed))
        const keys = questions.map((q) => {
          const [a, b] =
            q.operator === 'add' || q.operator === 'mul'
              ? [Math.min(q.left, q.right), Math.max(q.left, q.right)]
              : [q.left, q.right]
          return `${q.operator}:${a}:${b}`
        })
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
  })

  it('乱数が端の値でも条件を満たす', () => {
    for (const random of EDGE_RANDOMS) {
      for (const level of LEVELS) {
        for (const count of [0, 1, 5, 10, 15]) {
          const questions = generateQuestions(level, count, random)
          expect(questions).toHaveLength(count)
          expect(questions.flatMap(requirementViolations)).toEqual([])
          expect(new Set(questions.map(equationKey)).size).toBe(count)
        }
      }
    }
  })

  it('シードによって問題が変わる', () => {
    for (const level of LEVELS) {
      const patterns = new Set(
        SEEDS.map((seed) => JSON.stringify(generateQuestions(level, 5, createSeededRandom(seed)))),
      )
      expect(patterns.size).toBeGreaterThan(10)
    }
  })

  it('問題を作っても listEquations の結果（候補の並び）は変わらない', () => {
    const before = OPERATORS.map((op) => listEquations(op))
    for (const level of LEVELS) generateQuestions(level, 15, createSeededRandom(3))
    expect(OPERATORS.map((op) => listEquations(op))).toEqual(before)
  })

  it('同じシードなら同じ問題になる', () => {
    for (const level of LEVELS) {
      expect(generateQuestions(level, 10, createSeededRandom(7))).toEqual(
        generateQuestions(level, 10, createSeededRandom(7)),
      )
    }
  })

  it('出題数が負・小数なら RangeError', () => {
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('isCorrect', () => {
  const question = { left: 8, operator: 'add', right: 7, result: 15 } as const

  it('正解の記号なら true、ほかは false', () => {
    expect(isCorrect(question, 'add')).toBe(true)
    expect(isCorrect(question, 'sub')).toBe(false)
    expect(isCorrect(question, 'mul')).toBe(false)
    expect(isCorrect(question, 'div')).toBe(false)
  })
})

describe('evaluateAttempt', () => {
  const question = { left: 6, operator: 'mul', right: 7, result: 42 } as const

  it('2 回まで（ふつう・むずかしい）：1 回目正解・1 回目不正解・2 回目正解・2 回目不正解', () => {
    expect(evaluateAttempt(question, 'mul', 1, 2)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 'add', 1, 2)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, 'mul', 2, 2)).toEqual({ kind: 'correct', firstTry: false })
    expect(evaluateAttempt(question, 'add', 2, 2)).toEqual({ kind: 'reveal' })
  })

  it('1 回まで（やさしい）：1 回目の不正解ですぐ正解を見せる', () => {
    expect(evaluateAttempt(question, 'mul', 1, 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 'add', 1, 1)).toEqual({ kind: 'reveal' })
  })
})

describe('ゲームの定義', () => {
  it('レベル ID が toCalcSignLevel・LEVEL_OPERATORS のレベルとそろっている', () => {
    const ids = calcSignGame.levels.map((level) => level.id)
    expect(ids).toEqual(LEVELS)
    expect(Object.keys(LEVEL_OPERATORS).sort()).toEqual([...LEVELS].sort())
    for (const id of ids) expect(toCalcSignLevel(id)).toBe(id)
  })

  it('選べる出題数の最大で、全レベル・複数のシードで問題を作れる', () => {
    const max = Math.max(...getQuestionCounts(calcSignGame))
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        expect(generateQuestions(level, max, createSeededRandom(seed))).toHaveLength(max)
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
