import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { LEVEL_SETTINGS } from './constants'
import { CONFLICTING_PAIRS, PICTURE_ITEMS } from './data'
import {
  cardViews,
  closeOpenCards,
  flipCard,
  generateQuestions,
  initialState,
  isConflicting,
  pickItems,
  toPictureMatchLevel,
} from './logic'
import type { MatchQuestion, MatchState, PictureItem } from './types'

const LEVELS = ['easy', 'normal', 'hard'] as const
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)

const A: PictureItem = { id: 'a', name: 'あ', emoji: 'A' }
const B: PictureItem = { id: 'b', name: 'い', emoji: 'B' }
/** 並び：A B A B */
const QUESTION: MatchQuestion = { cards: [A, B, A, B].map((item, id) => ({ id, item })) }

const itemIds = (question: MatchQuestion) => new Set(question.cards.map((card) => card.item.id))

function expectNoConflict(ids: ReadonlySet<string>) {
  for (const [a, b] of CONFLICTING_PAIRS) expect(ids.has(a) && ids.has(b)).toBe(false)
}

describe('LEVEL_SETTINGS', () => {
  it('並びのマスの数が、カードの枚数と同じ', () => {
    for (const { pairs, cols, rows } of Object.values(LEVEL_SETTINGS)) {
      expect(cols * rows).toBe(pairs * 2)
    }
  })
})

describe('toPictureMatchLevel', () => {
  it('正しいレベルはそのまま、不正な値は easy にする', () => {
    for (const level of LEVELS) expect(toPictureMatchLevel(level)).toBe(level)
    expect(toPictureMatchLevel('unknown')).toBe('easy')
    expect(toPictureMatchLevel(null)).toBe('easy')
  })
})

describe('isConflicting', () => {
  it('一緒に出さない組なら、順番によらず true', () => {
    expect(isConflicting('apple', 'mandarin')).toBe(true)
    expect(isConflicting('mandarin', 'apple')).toBe(true)
    expect(isConflicting('apple', 'umbrella')).toBe(false)
  })
})

describe('pickItems', () => {
  it('重ならずに選び、除いた絵と、一緒に出さない組を入れない', () => {
    const excluded = ['umbrella', 'glasses', 'clock', 'hat', 'shoes', 'key']
    for (const seed of SEEDS) {
      const ids = new Set(pickItems(6, excluded, createSeededRandom(seed)).map((item) => item.id))
      expect(ids.size).toBe(6)
      for (const id of excluded) expect(ids.has(id)).toBe(false)
      expectNoConflict(ids)
    }
  })

  it('0 個なら空', () => {
    expect(pickItems(0, [], createSeededRandom(1))).toEqual([])
  })

  it('絵が足りないときはエラー', () => {
    expect(() => pickItems(PICTURE_ITEMS.length + 1, [], createSeededRandom(1))).toThrow(RangeError)
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)('%s：同じ絵が 2 まいずつで、続く 2 問では同じ絵を使わない', (level) => {
    const { pairs } = LEVEL_SETTINGS[level]
    for (const seed of SEEDS) {
      const questions = generateQuestions(level, 5, createSeededRandom(seed))
      expect(questions).toHaveLength(5)
      questions.forEach((question, index) => {
        expect(question.cards.map((card) => card.id)).toEqual(
          Array.from({ length: pairs * 2 }, (_, i) => i),
        )
        const ids = itemIds(question)
        expect(ids.size).toBe(pairs)
        for (const id of ids) {
          expect(question.cards.filter((card) => card.item.id === id)).toHaveLength(2)
        }
        expectNoConflict(ids)
        const previous = questions[index - 1]
        const repeated = previous ? [...itemIds(previous)].filter((id) => ids.has(id)) : []
        expect(repeated).toEqual([])
      })
    }
  })

  it('同じシードなら同じ結果になる', () => {
    expect(generateQuestions('hard', 5, createSeededRandom(7))).toEqual(
      generateQuestions('hard', 5, createSeededRandom(7)),
    )
  })

  it('0 問なら空、負の数・小数はエラー', () => {
    expect(generateQuestions('easy', 0)).toEqual([])
    expect(() => generateQuestions('easy', -1)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5)).toThrow(RangeError)
  })
})

describe('flipCard', () => {
  it('1 まい目は opened、同じ絵なら matched、最後の組なら cleared', () => {
    const first = flipCard(QUESTION, initialState(), 0)
    expect(first).toEqual({ kind: 'opened', state: { open: [0], matched: [] } })
    expect(flipCard(QUESTION, { open: [0], matched: [] }, 2)).toEqual({
      kind: 'matched',
      state: { open: [], matched: ['a'] },
    })
    expect(flipCard(QUESTION, { open: [1], matched: ['a'] }, 3)).toEqual({
      kind: 'cleared',
      state: { open: [], matched: ['a', 'b'] },
    })
  })

  it('3 組のときは、最後の組がそろうまで cleared にしない', () => {
    const C: PictureItem = { id: 'c', name: 'う', emoji: 'C' }
    const question: MatchQuestion = {
      cards: [A, A, B, B, C, C].map((item, id) => ({ id, item })),
    }
    let state = initialState()
    const kinds = question.cards.map(({ id }) => {
      const result = flipCard(question, state, id)
      if (result.kind !== 'ignored') state = result.state
      return result.kind
    })
    expect(kinds).toEqual(['opened', 'matched', 'opened', 'matched', 'opened', 'cleared'])
  })

  it('ちがう絵なら mismatched で、2 まいとも表のまま', () => {
    expect(flipCard(QUESTION, { open: [0], matched: [] }, 1)).toEqual({
      kind: 'mismatched',
      state: { open: [0, 1], matched: [] },
    })
  })

  it.each<[string, MatchState, number]>([
    ['同じカードをもう一度', { open: [0], matched: [] }, 0],
    ['2 まい見せている間', { open: [0, 1], matched: [] }, 2],
    ['そろったカード', { open: [], matched: ['a'] }, 0],
    ['存在しないカード', { open: [], matched: [] }, 99],
  ])('%s は ignored', (_name, state, cardId) => {
    expect(flipCard(QUESTION, state, cardId)).toEqual({ kind: 'ignored' })
  })

  it('引数の状態を書き換えない', () => {
    const state: MatchState = { open: [0], matched: [] }
    flipCard(QUESTION, state, 2)
    expect(state).toEqual({ open: [0], matched: [] })
  })
})

describe('closeOpenCards・cardViews', () => {
  it('そろったカードは残し、めくったカードだけ裏に戻す', () => {
    const state: MatchState = { open: [1], matched: ['a'] }
    expect(cardViews(QUESTION, state)).toEqual(['matched', 'open', 'matched', 'back'])
    expect(cardViews(QUESTION, closeOpenCards(state))).toEqual([
      'matched',
      'back',
      'matched',
      'back',
    ])
  })
})
