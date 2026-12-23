import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { WORD_GROUPS } from './data'
import {
  MAX_SAME_POSITION_IN_A_ROW,
  MEMBER_COUNT,
  evaluateAttempt,
  generateQuestions,
  generateRun,
  hasAnotherAnswer,
  isCorrect,
  listMemberSets,
  listPatterns,
  toOddOneOutLevel,
} from './logic'
import type { OddOneOutLevelId, OddOneOutQuestion, WordEntry, WordGroupId } from './types'

const LEVELS: readonly OddOneOutLevelId[] = ['easy', 'normal', 'hard']
const COUNTS = [5, 10, 15] as const
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1)

const textsOf = (id: WordGroupId) => WORD_GROUPS[id].words.map((word) => word.text)

function entryOf(id: WordGroupId, text: string): WordEntry {
  const entry = WORD_GROUPS[id].words.find((word) => word.text === text)
  if (!entry) throw new Error(`${text} が見つかりません`)
  return entry
}

/** 問題が満たしていない条件（すべて満たしていれば空） */
function violationsOf(questions: readonly OddOneOutQuestion[], count: number): string[] {
  const violations: string[] = []
  const check = (ok: boolean, message: string) => {
    if (!ok) violations.push(message)
  }

  check(questions.length === count, '問題の数')
  for (const { choices, answer, memberGroup, oddGroup } of questions) {
    const words = choices.join('・')
    const members = choices.filter((choice) => choice !== answer)
    check(new Set(choices).size === MEMBER_COUNT + 1, `ことばが 4 つ：${words}`)
    check(textsOf(oddGroup).includes(answer), `正解のグループ：${words}`)
    check(
      members.length === MEMBER_COUNT &&
        members.every((member) => textsOf(memberGroup).includes(member)),
      `仲間のグループ：${words}`,
    )
    check(
      !hasAnotherAnswer(
        members.map((member) => entryOf(memberGroup, member)),
        entryOf(oddGroup, answer),
      ),
      `別の見方の答えがない：${words}`,
    )
  }
  const patterns = questions.map((q) => `${q.memberGroup}:${q.oddGroup}`)
  check(new Set(patterns).size === count, '同じ型を出さない')
  check(new Set(questions.map((q) => q.answer)).size === count, '同じ正解を出さない')

  const positions = questions.map((q) => q.choices.indexOf(q.answer))
  for (let i = MAX_SAME_POSITION_IN_A_ROW; i < positions.length; i++) {
    const run = positions.slice(i - MAX_SAME_POSITION_IN_A_ROW, i + 1)
    check(new Set(run).size > 1, '同じ位置が続きすぎない')
  }
  return violations
}

describe('toOddOneOutLevel', () => {
  it('正しい値はそのまま、null・不正な値はやさしいにする', () => {
    expect(LEVELS.map(toOddOneOutLevel)).toEqual(LEVELS)
    expect(toOddOneOutLevel(null)).toBe('easy')
    expect(toOddOneOutLevel('expert')).toBe('easy')
  })
})

describe('listPatterns', () => {
  it('組み合わせを両方の向きで返す（28・18・18 通り）', () => {
    expect(LEVELS.map((level) => listPatterns(level).length)).toEqual([28, 18, 18])
    const patterns = listPatterns('normal')
    expect(patterns).toContainEqual({ memberGroup: 'fruit', oddGroup: 'vegetable' })
    expect(patterns).toContainEqual({ memberGroup: 'vegetable', oddGroup: 'fruit' })
  })
})

describe('hasAnotherAnswer', () => {
  const spring = (...texts: string[]) => texts.map((text) => entryOf('spring', text))

  it('分類で見ると別のことばが仲間はずれになるなら true', () => {
    const members = spring('さくら', 'たんぽぽ', 'ひなまつり')
    expect(hasAnotherAnswer(members, entryOf('summer', 'ひまわり'))).toBe(true)
  })

  it('仲間が 3 つとも同じ分類・正解だけ分類がちがう・2 つずつに分かれるなら false', () => {
    const plants = spring('さくら', 'たんぽぽ', 'つくし')
    expect(hasAnotherAnswer(plants, entryOf('autumn', 'もみじ'))).toBe(false)
    expect(hasAnotherAnswer(plants, entryOf('summer', 'せみ'))).toBe(false)
    const mixed = spring('さくら', 'ひなまつり', 'にゅうがくしき')
    expect(hasAnotherAnswer(mixed, entryOf('summer', 'ひまわり'))).toBe(false)
  })

  it('分類のないことばは false', () => {
    const members = ['りんご', 'みかん', 'もも'].map((text) => entryOf('fruit', text))
    expect(hasAnotherAnswer(members, entryOf('vegetable', 'なす'))).toBe(false)
  })
})

describe('listMemberSets', () => {
  it('分類のないグループでは 7 語から 3 つを選ぶ 35 組をすべて返す', () => {
    expect(listMemberSets(WORD_GROUPS.fruit, entryOf('vegetable', 'なす'))).toHaveLength(35)
  })

  it('どのレベル・型・正解のことばでも、仲間の組が 1 つ以上ある', () => {
    for (const level of LEVELS) {
      for (const { memberGroup, oddGroup } of listPatterns(level)) {
        for (const odd of WORD_GROUPS[oddGroup].words) {
          const sets = listMemberSets(WORD_GROUPS[memberGroup], odd)
          expect(sets.length).toBeGreaterThan(0)
        }
      }
    }
  })
})

describe('generateQuestions', () => {
  it('どのレベル・出題数でも、条件を満たす問題を作る', () => {
    for (const level of LEVELS) {
      for (const count of COUNTS) {
        for (const seed of SEEDS) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(violationsOf(questions, count)).toEqual([])
        }
      }
    }
  })

  it('乱数が固定値でも止まらず、条件を満たす', () => {
    for (const level of LEVELS) {
      for (const value of [0, 0.5, 0.999]) {
        const questions = generateQuestions(level, 15, () => value)
        expect(violationsOf(questions, 15)).toEqual([])
      }
    }
  })

  it('型の数ちょうどまで作れ、こえると RangeError', () => {
    for (const level of LEVELS) {
      const max = listPatterns(level).length
      const questions = generateQuestions(level, max, createSeededRandom(1))
      expect(violationsOf(questions, max)).toEqual([])
      expect(() => generateQuestions(level, max + 1)).toThrow(RangeError)
    }
  })

  it('同じシードなら同じ問題になる', () => {
    const generate = () => generateQuestions('hard', 10, createSeededRandom(7))
    expect(generate()).toEqual(generate())
  })

  it('正解の位置は 4 か所すべてに出る', () => {
    const positions = SEEDS.flatMap((seed) =>
      generateQuestions('easy', 5, createSeededRandom(seed)).map((q) =>
        q.choices.indexOf(q.answer),
      ),
    )
    expect(new Set(positions)).toEqual(new Set([0, 1, 2, 3]))
  })

  it('0 問なら空、負の数・小数は RangeError', () => {
    expect(generateQuestions('easy', 0)).toEqual([])
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('正誤判定', () => {
  const question: OddOneOutQuestion = {
    memberGroup: 'fruit',
    oddGroup: 'stationery',
    choices: ['りんご', 'みかん', 'えんぴつ', 'ぶどう'],
    answer: 'えんぴつ',
  }

  it('仲間ではないことばだけが正解', () => {
    expect(question.choices.filter((choice) => isCorrect(question, choice))).toEqual(['えんぴつ'])
  })

  it('1 回目・2 回目の結果', () => {
    expect(evaluateAttempt(question, 'えんぴつ', 1)).toEqual({ kind: 'correct', firstTry: true })
    expect(evaluateAttempt(question, 'りんご', 1)).toEqual({ kind: 'retry' })
    expect(evaluateAttempt(question, 'えんぴつ', 2)).toEqual({ kind: 'correct', firstTry: false })
    expect(evaluateAttempt(question, 'みかん', 2)).toEqual({ kind: 'reveal' })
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
