import { describe, expect, it } from 'vitest'
import { QUESTION_COUNTS } from './constants'
import {
  CATEGORY_LABELS,
  EASY_PAIRS,
  HARD_CATEGORY_SETS,
  ITEMS,
  NORMAL_CATEGORY_SETS,
} from './data'
import { ITEM_SHAPES } from './itemShapes'

const HIRAGANA_UP_TO_5 = /^[ぁ-んー]{1,5}$/
const names = Object.values(ITEMS).map((item) => item.name)
const maxQuestionCount = Math.max(...QUESTION_COUNTS)

/** 並び順のちがいを無視して比べるためのキー */
const keyOf = (ids: readonly string[]) => [...ids].sort().join('|')

describe('品物と種類', () => {
  it('品物の名前は、すべてひらがな 5 文字以内で重複がない', () => {
    for (const name of names) expect(name).toMatch(HIRAGANA_UP_TO_5)
    expect(new Set(names).size).toBe(names.length)
  })

  it('貼り紙の種類の名前は、すべてひらがな 5 文字以内で重複がない', () => {
    const labels = Object.values(CATEGORY_LABELS)
    for (const label of labels) expect(label).toMatch(HIRAGANA_UP_TO_5)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it('どの種類にも品物が 3 つ以上ある', () => {
    for (const category of Object.keys(CATEGORY_LABELS)) {
      const count = Object.values(ITEMS).filter((item) => item.category === category).length
      expect(count).toBeGreaterThanOrEqual(3)
    }
  })

  it('すべての品物に絵のデータがある', () => {
    for (const shapes of Object.values(ITEM_SHAPES)) expect(shapes.length).toBeGreaterThan(0)
    expect(Object.keys(ITEM_SHAPES).sort()).toEqual(Object.keys(ITEMS).sort())
  })
})

describe('箱の組み合わせ', () => {
  it('やさしいの組は最大の出題数以上あり、同じ組・同じ物どうしの組がない', () => {
    expect(EASY_PAIRS.length).toBeGreaterThanOrEqual(maxQuestionCount)
    expect(new Set(EASY_PAIRS.map(keyOf)).size).toBe(EASY_PAIRS.length)
    for (const [a, b] of EASY_PAIRS) expect(a).not.toBe(b)
  })

  it('ふつうは 10 通り、むずかしいは 4 通りで、同じ組がない', () => {
    expect(NORMAL_CATEGORY_SETS).toHaveLength(10)
    expect(HARD_CATEGORY_SETS).toHaveLength(4)
    for (const sets of [NORMAL_CATEGORY_SETS, HARD_CATEGORY_SETS]) {
      expect(new Set(sets.map(keyOf)).size).toBe(sets.length)
    }
  })

  it('1 つの組の中に同じ種類がなく、ぶんぼうぐ と だいく が一緒にならない', () => {
    for (const set of [...NORMAL_CATEGORY_SETS, ...HARD_CATEGORY_SETS]) {
      expect(new Set(set).size).toBe(set.length)
      expect(set.includes('stationery') && set.includes('carpentry')).toBe(false)
    }
  })
})
