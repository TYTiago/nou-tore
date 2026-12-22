import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import { LEVEL_PAIRS, WORD_GROUPS } from './data'
import { oddOneOutGame } from './index'
import { MAX_WORD_LENGTH, MEMBER_COUNT, listPatterns } from './logic'
import type { OddOneOutLevelId, WordGroupId } from './types'

const LEVELS: readonly OddOneOutLevelId[] = ['easy', 'normal', 'hard']
const SEASONS: readonly WordGroupId[] = ['spring', 'summer', 'autumn', 'winter']
const GROUPS = Object.values(WORD_GROUPS)

describe('ことばのグループ（data.ts）', () => {
  it('すべてひらがなだけで書かれている', () => {
    for (const { words } of GROUPS) {
      for (const { text } of words) expect(text).toMatch(/^[ぁ-ゖ]+$/u)
    }
  })

  it('いちばん長いことばが、文字の大きさの計算に使う文字数と同じ', () => {
    const lengths = GROUPS.flatMap(({ words }) => words.map(({ text }) => text.length))
    expect(Math.max(...lengths)).toBe(MAX_WORD_LENGTH)
  })

  it('どのグループも仲間の数より多くのことばがあり、重複がない', () => {
    for (const { words } of GROUPS) {
      expect(words.length).toBeGreaterThan(MEMBER_COUNT)
      expect(new Set(words.map(({ text }) => text)).size).toBe(words.length)
    }
  })

  it('同じレベルで使うグループどうしで、ことばが重ならない', () => {
    for (const level of LEVELS) {
      const ids = [...new Set(LEVEL_PAIRS[level].flat())]
      const texts = ids.flatMap((id) => WORD_GROUPS[id].words.map(({ text }) => text))
      expect(new Set(texts).size).toBe(texts.length)
    }
  })

  it('季節のことばすべてに分類がある', () => {
    for (const id of SEASONS) {
      expect(WORD_GROUPS[id].words.every(({ kind }) => kind !== undefined)).toBe(true)
    }
  })
})

describe('レベルごとの組み合わせ', () => {
  it('同じ組（向きちがいも含む）が 2 回ない', () => {
    for (const level of LEVELS) {
      const keys = LEVEL_PAIRS[level].map((pair) => [...pair].sort().join(':'))
      expect(new Set(keys).size).toBe(keys.length)
    }
  })

  it('くだもの・やさい と だいどころの どうぐ は、「料理」でつながって見えるため組み合わせない', () => {
    const foods: readonly WordGroupId[] = ['fruit', 'vegetable']
    const pairs = LEVELS.flatMap((level) => LEVEL_PAIRS[level])
    expect(
      pairs.filter((pair) => pair.includes('kitchen') && foods.some((food) => pair.includes(food))),
    ).toEqual([])
  })

  it('選べる出題数の最大まで、同じ型を出さずに作れる', () => {
    const maxCount = Math.max(...getQuestionCounts(oddOneOutGame))
    for (const level of LEVELS) expect(listPatterns(level).length).toBeGreaterThanOrEqual(maxCount)
  })
})

describe('ゲームの定義（index.ts）', () => {
  it('レベルは やさしい・ふつう・むずかしい の順', () => {
    expect(oddOneOutGame.levels.map(({ id }) => id)).toEqual(LEVELS)
  })
})
