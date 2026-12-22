import { describe, expect, it } from 'vitest'
import { getQuestionCounts } from '@/games/playSettings'
import { PLAIN_LETTERS, PUZZLES, VOICED_LETTERS } from './data'
import { shiritoriGame } from './index'
import { getAnswer } from './logic'

const ALL_LETTERS = [...PLAIN_LETTERS, ...VOICED_LETTERS]
const WORDS = PUZZLES.map(({ word }) => word)

describe('問題リスト（data.ts）', () => {
  it('30 問あり、まん中のことばが重ならない', () => {
    expect(PUZZLES).toHaveLength(30)
    expect(new Set(WORDS).size).toBe(PUZZLES.length)
  })

  it('選べる出題数の最大まで、同じ問題を出さずに作れる', () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(Math.max(...getQuestionCounts(shiritoriGame)))
  })

  it('すべてひらがなで、「ん」で終わらない', () => {
    for (const { previous, word, next } of PUZZLES) {
      for (const text of [previous, word, next]) {
        expect(text).toMatch(/^[ぁ-ゖ]+$/u)
        expect(text.endsWith('ん')).toBe(false)
      }
    }
  })

  it('まん中のことばはちょうど 3 文字で、小さい文字を含まない', () => {
    for (const word of WORDS) {
      expect([...word]).toHaveLength(3)
      expect(word).not.toMatch(/[ぁぃぅぇぉっゃゅょゎ]/u)
    }
  })

  it('前後のことばと、しりとりでつながっている', () => {
    for (const { previous, word, next } of PUZZLES) {
      expect(previous.at(-1)).toBe(word.at(0))
      expect(word.at(-1)).toBe(next.at(0))
    }
  })

  it('正解と出さない文字は、どちらも文字の一覧にあり、重ならない', () => {
    for (const puzzle of PUZZLES) {
      const answer = getAnswer(puzzle)
      expect(ALL_LETTERS).toContain(answer)
      expect(puzzle.excludedLetters).not.toContain(answer)
      for (const letter of puzzle.excludedLetters) expect(ALL_LETTERS).toContain(letter)
    }
  })

  it('別の正しいことばになる文字を、出さない文字に入れている', () => {
    const others = ['うなぎ', 'うでわ', 'もくじ', 'はなみ', 'きんこ', 'きばこ', 'われめ', 'おくち']
    for (const other of others) {
      const puzzle = PUZZLES.find(
        ({ word }) => word.at(0) === other.at(0) && word.at(-1) === other.at(-1),
      )
      expect(puzzle?.excludedLetters).toContain(other.at(1))
    }
  })

  it('□ に入れるとリストのほかのことばになる文字は、出さない文字に入っている', () => {
    for (const puzzle of PUZZLES) {
      const others = PUZZLES.filter(
        ({ word }) =>
          word !== puzzle.word &&
          word.at(0) === puzzle.word.at(0) &&
          word.at(-1) === puzzle.word.at(-1),
      )
      for (const other of others) expect(puzzle.excludedLetters).toContain(getAnswer(other))
    }
  })
})

describe('文字の一覧', () => {
  it('清音と「ん」45 文字・濁音 18 文字で、重複がない', () => {
    expect(PLAIN_LETTERS).toHaveLength(45)
    expect(VOICED_LETTERS).toHaveLength(18)
    expect(new Set(ALL_LETTERS).size).toBe(ALL_LETTERS.length)
  })

  it('「を」「ぢ」「づ」を含まない', () => {
    for (const letter of ['を', 'ぢ', 'づ']) expect(ALL_LETTERS).not.toContain(letter)
  })
})
