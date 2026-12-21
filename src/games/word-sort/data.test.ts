import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import type { WordCategory, WordSortLevelId } from './types'
import { WORDS } from './data'
import { wordSortGame } from './index'
import { LEVEL_CARD_COUNTS, splitIntoCards, wordsForLevel } from './logic'

const LEVELS: readonly WordSortLevelId[] = ['three', 'four', 'five']
const CATEGORIES: readonly WordCategory[] = ['food', 'season', 'daily', 'nature']
const WORDS_PER_LEVEL = 20
const WORDS_PER_LEVEL_AND_CATEGORY = 5

describe('単語リスト（data.ts）', () => {
  it('すべてひらがなだけで書かれている（長音「ー」・漢字・カタカナなし）', () => {
    for (const { word } of WORDS) expect(word).toMatch(/^[ぁ-ゖ]+$/u)
  })

  it('カードの枚数が 3〜5 枚', () => {
    const invalid = WORDS.map((w) => w.word).filter((word) => {
      const count = splitIntoCards(word).length
      return count < 3 || count > 5
    })
    expect(invalid).toEqual([])
  })

  it('各レベルに 20 語ずつある', () => {
    for (const level of LEVELS) expect(wordsForLevel(level)).toHaveLength(WORDS_PER_LEVEL)
  })

  it('各レベル・各種類に 5 語ずつある', () => {
    const counts = LEVELS.flatMap((level) =>
      CATEGORIES.map((category) => ({
        level,
        category,
        count: wordsForLevel(level).filter((w) => w.category === category).length,
      })),
    )
    expect(counts.filter((c) => c.count !== WORDS_PER_LEVEL_AND_CATEGORY)).toEqual([])
  })

  it('同じ単語が重複していない', () => {
    const words = WORDS.map((w) => w.word)
    expect(new Set(words).size).toBe(words.length)
  })

  it('どの単語もカードに 2 種類以上の文字があり、バラバラにできる', () => {
    const invalid = WORDS.map((w) => w.word).filter(
      (word) => new Set(splitIntoCards(word)).size < 2,
    )
    expect(invalid).toEqual([])
  })

  it('各レベルの単語数が、選べる出題数の最大以上ある（同じ単語が出ない）', () => {
    const maxCount = Math.max(...getQuestionCounts(wordSortGame))
    for (const level of LEVELS) expect(wordsForLevel(level).length).toBeGreaterThanOrEqual(maxCount)
  })
})

describe('ゲームの定義（index.ts）', () => {
  it('レベルは 3文字・4文字・5文字 の順で、カード枚数の定義とそろっている', () => {
    expect(wordSortGame.levels.map((l) => l.id)).toEqual(LEVELS)
    expect(wordSortGame.levels.map((l) => l.label)).toEqual(
      LEVELS.map((level) => `${LEVEL_CARD_COUNTS[level]}文字`),
    )
  })
})
