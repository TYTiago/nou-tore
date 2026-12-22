import { describe, expect, it } from 'vitest'
import { DEFAULT_QUESTION_COUNTS } from '@/games'
import { OPPOSITE_WORD_LEVELS } from './data'
import { splitFurigana } from './logic'
import type { OppositePair, OppositeWordLevelId } from './types'

const LEVELS: readonly OppositeWordLevelId[] = ['easy', 'normal', 'hard']
const allWords = ({ words, distractors }: OppositePair) => [...words, ...distractors]
const ALL_WORDS = LEVELS.flatMap((level) => OPPOSITE_WORD_LEVELS[level].pairs.flatMap(allWords))

/** リストの組ではないが、反対とも取れる 2 語。一方が問題のとき、もう一方をまちがいの選択肢にしない */
const AMBIGUOUS_OPPOSITES: readonly (readonly [string, string])[] = [
  ['寒い', '暖かい'],
  ['暑い', '涼しい'],
  ['高い', '安い'],
  ['借りる', '返す'],
  ['行く', '帰る'],
  ['来る', '帰る'],
  ['笑う', '怒る'],
  ['進む', '止まる'],
  ['終わる', '続く'],
  ['甘い', '苦い'],
]

describe('反対ことばのリスト（data.ts）', () => {
  it('組の数は 20・24・24 で、どのレベルも出題数の最大より多い', () => {
    const counts = LEVELS.map((level) => OPPOSITE_WORD_LEVELS[level].pairs.length)
    expect(counts).toEqual([20, 24, 24])
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(Math.max(...DEFAULT_QUESTION_COUNTS))
  })

  it('むずかしいだけ、一方の向きで出す', () => {
    expect(LEVELS.map((level) => OPPOSITE_WORD_LEVELS[level].reversible)).toEqual([
      true,
      true,
      false,
    ])
  })

  it('読みはひらがなだけ、書き方は「漢字 ＋ 送りがな」の形で、送りがなが読みの終わりと同じ', () => {
    for (const word of ALL_WORDS) {
      expect(word.reading).toMatch(/^[ぁ-ゖ]+$/u)
      expect(word.text).toMatch(/^\p{Script=Han}*[ぁ-ゖ]*$/u)
      const { base, ruby, okurigana } = splitFurigana(word)
      expect(ruby + okurigana).toBe(word.reading)
      // 漢字があるときだけ、ふりがながある
      expect(ruby !== '').toBe(base !== '')
    }
  })

  it('1 組の 4 語は、書き方も読みも重ならない', () => {
    for (const level of LEVELS) {
      for (const pair of OPPOSITE_WORD_LEVELS[level].pairs) {
        expect(new Set(allWords(pair).map(({ text }) => text)).size).toBe(4)
        expect(new Set(allWords(pair).map(({ reading }) => reading)).size).toBe(4)
      }
    }
  })

  it('同じレベルに、同じ組（向きちがいも含む）がない', () => {
    for (const level of LEVELS) {
      const { pairs } = OPPOSITE_WORD_LEVELS[level]
      const keys = pairs.map(({ words }) =>
        words
          .map(({ text }) => text)
          .sort()
          .join(':'),
      )
      expect(new Set(keys).size).toBe(keys.length)
    }
  })

  it('まちがいの選択肢が、同じレベルの別の組で、その語の反対になっていない', () => {
    for (const level of LEVELS) {
      const { pairs } = OPPOSITE_WORD_LEVELS[level]
      const opposites = new Set(
        pairs.flatMap(({ words: [a, b] }) => [`${a.text}:${b.text}`, `${b.text}:${a.text}`]),
      )
      for (const { words, distractors } of pairs) {
        for (const word of words) {
          for (const distractor of distractors) {
            expect(opposites).not.toContain(`${word.text}:${distractor.text}`)
          }
        }
      }
    }
  })

  it('組になっていなくても、反対とも取れることばを、まちがいの選択肢に入れない', () => {
    for (const level of LEVELS) {
      const { pairs, reversible } = OPPOSITE_WORD_LEVELS[level]
      for (const { words, distractors } of pairs) {
        // 一方の向きだけで出すレベルでは、問題になるのは words の 1 つ目だけ
        const prompts = (reversible ? words : words.slice(0, 1)).map(({ text }) => text)
        const wrongs = distractors.map(({ text }) => text)
        for (const [a, b] of AMBIGUOUS_OPPOSITES) {
          expect(prompts.includes(a) && wrongs.includes(b)).toBe(false)
          expect(prompts.includes(b) && wrongs.includes(a)).toBe(false)
        }
      }
    }
  })

  it('同じ書き方のことばには、いつも同じ読みが付いている', () => {
    const readings = new Map<string, string>()
    for (const { text, reading } of ALL_WORDS) {
      expect(readings.get(text) ?? reading).toBe(reading)
      readings.set(text, reading)
    }
  })
})
