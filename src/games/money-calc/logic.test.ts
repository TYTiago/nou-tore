import { describe, expect, it } from 'vitest'
import { createSeededRandom, type RandomFn } from '@/utils/random'
import { moneyCalcGame } from './index'
import { ITEM_NAMES } from './data'
import {
  decodePair,
  evaluateAttempt,
  formatFormula,
  formatYen,
  generateQuestions,
  hasLongRun,
  instructionOf,
  isCorrect,
  kindSequence,
  LEVEL_RULES,
  listChangePrices,
  listPrices,
  listTotalPairs,
  MAX_ANSWER_DIGITS,
  MAX_ATTEMPTS,
  MAX_SAME_KIND_RUN,
  pickItemNames,
  toMoneyCalcLevel,
} from './logic'
import type { MoneyCalcLevelId, MoneyCalcQuestion, MoneyQuestionKind, ShopItem } from './types'

const LEVELS: readonly MoneyCalcLevelId[] = ['easy', 'normal', 'hard']
const COUNTS = [0, 1, 5, 10, 15] as const
const EDGE_RANDOMS: readonly RandomFn[] = [() => 0, () => 0.9999999]

const totalQuestion = (a: number, b: number): MoneyCalcQuestion => ({
  kind: 'total',
  items: [
    { name: 'りんご', price: a },
    { name: 'たまご', price: b },
  ],
  answer: a + b,
})

const changeQuestion = (price: number, paid: number): MoneyCalcQuestion => ({
  kind: 'change',
  item: { name: 'とうふ', price },
  paid,
  answer: paid - price,
})

function itemsOf(question: MoneyCalcQuestion): readonly ShopItem[] {
  return question.kind === 'total' ? question.items : [question.item]
}

/** 値段がレベルの単位どおりか（むずかしいは 1円の位が 0 でない） */
function isPriceOfLevel(price: number, level: MoneyCalcLevelId): boolean {
  const rule = LEVEL_RULES[level]
  if (price % rule.unit !== 0) return false
  return !rule.nonRoundPrices || price % 10 !== 0
}

/** 問題の種類から計算した答え */
function expectedAnswer(question: MoneyCalcQuestion): number {
  if (question.kind === 'change') return question.paid - question.item.price
  const [a, b] = question.items
  return a.price + b.price
}

/** 出したお金（合計の問題は null） */
const paidOf = (question: MoneyCalcQuestion) => (question.kind === 'change' ? question.paid : null)

/** 問題がレベルの条件をすべて満たすか確かめる */
function expectValidQuestion(question: MoneyCalcQuestion, level: MoneyCalcLevelId): void {
  const rule = LEVEL_RULES[level]
  const isTotal = question.kind === 'total'
  const items = itemsOf(question)
  const [priceMin, priceMax] = isTotal
    ? [rule.totalItemMin, rule.totalItemMax]
    : [rule.changeItemMin, rule.changeItemMax]

  expect(items).toHaveLength(isTotal ? 2 : 1)
  for (const item of items) {
    expect(ITEM_NAMES).toContain(item.name)
    expect(isPriceOfLevel(item.price, level)).toBe(true)
    expect(item.price).toBeGreaterThanOrEqual(priceMin)
    expect(item.price).toBeLessThanOrEqual(priceMax)
  }
  expect(new Set(items.map((item) => item.name)).size).toBe(items.length)
  expect(paidOf(question)).toBe(isTotal ? null : rule.paid)
  expect(question.answer).toBe(expectedAnswer(question))
  // 合計は上限以下、おつりは 0円にならない
  expect(question.answer).toBeGreaterThanOrEqual(1)
  expect(question.answer).toBeLessThanOrEqual(isTotal ? rule.totalMax : rule.paid - 1)
  expect(String(question.answer).length).toBeLessThanOrEqual(MAX_ANSWER_DIGITS)
}

/** 同じ値段の組（合計）・同じ値段（おつり）を同じ文字にする */
function priceKey(question: MoneyCalcQuestion): string {
  if (question.kind === 'change') return `change:${question.item.price}`
  const prices = question.items.map((item) => item.price).sort((a, b) => a - b)
  return `total:${prices.join('+')}`
}

describe('toMoneyCalcLevel', () => {
  it('知っているレベルはそのまま、null・知らない ID はやさしいにする', () => {
    expect(toMoneyCalcLevel('easy')).toBe('easy')
    expect(toMoneyCalcLevel('normal')).toBe('normal')
    expect(toMoneyCalcLevel('hard')).toBe('hard')
    expect(toMoneyCalcLevel(null)).toBe('easy')
    expect(toMoneyCalcLevel('unknown')).toBe('easy')
  })
})

describe('LEVEL_RULES', () => {
  it('おつりの値段は出すお金より安く、合計の品物 2 個は上限に入る', () => {
    for (const level of LEVELS) {
      const rule = LEVEL_RULES[level]
      expect(rule.changeItemMax).toBeLessThan(rule.paid)
      expect(rule.totalItemMin * 2).toBeLessThanOrEqual(rule.totalMax)
    }
  })
})

describe('listPrices', () => {
  it('やさしいの合計の値段は 10〜90 の 10円単位で 9 個', () => {
    const rule = LEVEL_RULES.easy
    expect(listPrices(rule.totalItemMin, rule.totalItemMax, rule)).toEqual([
      10, 20, 30, 40, 50, 60, 70, 80, 90,
    ])
  })

  it('むずかしいの値段は 1円の位が 0 のものを含まない', () => {
    const rule = LEVEL_RULES.hard
    const prices = listPrices(rule.totalItemMin, rule.totalItemMax, rule)
    expect(prices.length).toBeGreaterThan(0)
    for (const price of prices) {
      expect(price % 10).not.toBe(0)
      expect(price).toBeGreaterThanOrEqual(100)
      expect(price).toBeLessThanOrEqual(899)
    }
  })
})

describe('listTotalPairs・decodePair', () => {
  it('組の数：やさしい 25 通り・ふつう 1,681 通り', () => {
    expect(listTotalPairs('easy')).toHaveLength(25)
    expect(listTotalPairs('normal')).toHaveLength(1681)
  })

  it('どの組も小さい順・合計が上限以下・値段がレベルの範囲と単位どおりで、重複しない', () => {
    for (const level of LEVELS) {
      const rule = LEVEL_RULES[level]
      const keys = listTotalPairs(level)
      expect(new Set(keys).size).toBe(keys.length)
      // 約 13 万組あるので、条件に合わない組を集めてまとめて確かめる
      const invalid = keys.filter((key) => {
        const [low, high] = decodePair(key)
        const inRange = (price: number) =>
          price >= rule.totalItemMin && price <= rule.totalItemMax && isPriceOfLevel(price, level)
        return low > high || low + high > rule.totalMax || !inRange(low) || !inRange(high)
      })
      expect(invalid).toEqual([])
    }
  })

  it('同じレベルで 2 回呼んでも同じ結果', () => {
    expect(listTotalPairs('normal')).toEqual(listTotalPairs('normal'))
  })
})

describe('listChangePrices', () => {
  it('値段の数：やさしい 9・ふつう 90・むずかしい 810 個。どれも出すお金より安い', () => {
    expect(listChangePrices('easy')).toHaveLength(9)
    expect(listChangePrices('normal')).toHaveLength(90)
    expect(listChangePrices('hard')).toHaveLength(810)
    for (const level of LEVELS) {
      for (const price of listChangePrices(level)) {
        expect(price).toBeLessThan(LEVEL_RULES[level].paid)
      }
    }
  })
})

describe('hasLongRun', () => {
  it(`同じ種類が ${MAX_SAME_KIND_RUN + 1} 問以上続く所があれば true`, () => {
    expect(hasLongRun(['total', 'total', 'change', 'change'])).toBe(false)
    expect(hasLongRun(['total', 'change', 'change', 'change'])).toBe(true)
    expect(hasLongRun([])).toBe(false)
  })
})

describe('kindSequence', () => {
  /** 数が指定どおり・合計とおつりの数の差が 1 以下・3 問以上続かない */
  function isBalanced(kinds: readonly MoneyQuestionKind[], count: number): boolean {
    const totals = kinds.filter((kind) => kind === 'total').length
    return kinds.length === count && Math.abs(totals - (count - totals)) <= 1 && !hasLongRun(kinds)
  }

  it('合計とおつりを半分ずつ並べ、同じ種類が 3 問以上続かない', () => {
    for (const count of [0, 1, 2, 5, 10, 15]) {
      for (let seed = 1; seed <= 100; seed++) {
        expect(isBalanced(kindSequence(count, createSeededRandom(seed)), count)).toBe(true)
      }
    }
  })

  it('乱数がいつも同じ値でも条件を満たす', () => {
    for (const random of EDGE_RANDOMS) {
      for (const count of [5, 10, 15]) {
        expect(isBalanced(kindSequence(count, random), count)).toBe(true)
      }
    }
  })
})

describe('pickItemNames', () => {
  it('品物の名前を重ならないように選ぶ', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const names = pickItemNames(2, createSeededRandom(seed))
      expect(names).toHaveLength(2)
      expect(new Set(names).size).toBe(2)
      for (const name of names) expect(ITEM_NAMES).toContain(name)
    }
  })
})

describe('generateQuestions', () => {
  it('どのレベル・出題数でも、問題がレベルの条件を満たす', () => {
    for (const level of LEVELS) {
      for (const count of COUNTS) {
        // 1 問ごとに多くの条件を確かめるので、シードは 30 個にする（重複の確認は下のテストで 100 個）
        for (let seed = 1; seed <= 30; seed++) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          for (const question of questions) expectValidQuestion(question, level)
        }
      }
    }
  })

  it('同じ値段の組・同じ値段のおつりを 2 回出さず、種類が 3 問以上続かない', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 100; seed++) {
        const questions = generateQuestions(level, 15, createSeededRandom(seed))
        const keys = questions.map(priceKey)
        expect(new Set(keys).size).toBe(keys.length)
        expect(hasLongRun(questions.map((question) => question.kind))).toBe(false)
      }
    }
  })

  it('合計の値札は、安いほうがいつも左にはならない', () => {
    let leftIsHigher = false
    for (let seed = 1; seed <= 50 && !leftIsHigher; seed++) {
      for (const question of generateQuestions('normal', 15, createSeededRandom(seed))) {
        if (question.kind === 'total' && question.items[0].price > question.items[1].price) {
          leftIsHigher = true
        }
      }
    }
    expect(leftIsHigher).toBe(true)
  })

  it('同じシードなら同じ結果、シードが変われば結果も変わる', () => {
    expect(generateQuestions('hard', 10, createSeededRandom(5))).toEqual(
      generateQuestions('hard', 10, createSeededRandom(5)),
    )
    const results = new Set<string>()
    for (let seed = 1; seed <= 10; seed++) {
      results.add(JSON.stringify(generateQuestions('normal', 5, createSeededRandom(seed))))
    }
    expect(results.size).toBeGreaterThan(1)
  })

  it('乱数がいつも同じ値でも、15 問が条件を満たす', () => {
    for (const level of LEVELS) {
      for (const random of EDGE_RANDOMS) {
        const questions = generateQuestions(level, 15, random)
        expect(questions).toHaveLength(15)
        for (const question of questions) expectValidQuestion(question, level)
        expect(new Set(questions.map(priceKey)).size).toBe(15)
      }
    }
  })

  it('出題数が負・小数のときは RangeError', () => {
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('formatYen・formatFormula', () => {
  it('金額はカンマを付けずに「円」を付ける', () => {
    expect(formatYen(270)).toBe('270円')
    expect(formatYen(1000)).toBe('1000円')
  })

  it('合計とおつりの式', () => {
    expect(formatFormula(totalQuestion(120, 150))).toBe('120円 ＋ 150円 ＝ 270円')
    expect(formatFormula(changeQuestion(230, 1000))).toBe('1000円 − 230円 ＝ 770円')
  })
})

describe('instructionOf', () => {
  it('問題の種類で指示文を変える', () => {
    expect(instructionOf(totalQuestion(10, 20))).toBe('あわせて いくら ですか？')
    expect(instructionOf(changeQuestion(30, 100))).toBe('おつりは いくら ですか？')
  })
})

describe('isCorrect・evaluateAttempt', () => {
  const question = totalQuestion(120, 150)

  it('入れた金額が答えと同じなら正解', () => {
    expect(isCorrect(question, 270)).toBe(true)
    expect(isCorrect(question, 260)).toBe(false)
  })

  it(`${MAX_ATTEMPTS} 回まで答えられる`, () => {
    expect(evaluateAttempt(question, 270, 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 260, 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, 270, 2)).toEqual({ kind: 'correct', firstTry: false })
    expect(evaluateAttempt(question, 260, 2)).toEqual({ kind: 'reveal' })
  })
})

describe('ITEM_NAMES', () => {
  it('すべてひらがなで 6 文字以下、重複がない', () => {
    expect(ITEM_NAMES.length).toBeGreaterThanOrEqual(2)
    expect(new Set(ITEM_NAMES).size).toBe(ITEM_NAMES.length)
    for (const name of ITEM_NAMES) {
      expect(name).toMatch(/^[ぁ-ゖー]+$/)
      expect([...name].length).toBeLessThanOrEqual(6)
    }
  })
})

describe('ゲームの定義', () => {
  it('レベル ID がそのまま通り、選べる出題数の最大で問題が作れる', () => {
    const counts = moneyCalcGame.questionCounts ?? [5, 10, 15]
    const max = Math.max(...counts)
    for (const { id } of moneyCalcGame.levels) {
      const level = toMoneyCalcLevel(id)
      expect(level).toBe(id)
      expect(generateQuestions(level, max)).toHaveLength(max)
    }
  })
})
