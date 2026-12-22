import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import type { Rect } from '@/utils/pointer'
import { DROP_MARGIN_PX, LEVEL_SETTINGS, QUESTION_COUNTS } from './constants'
import { ITEMS } from './data'
import {
  contentsOf,
  createInitialState,
  generateQuestions,
  listCountSplits,
  orderHardSets,
  putInBox,
  resolveDropBox,
  toItemSortLevel,
  toggleSelect,
} from './logic'
import type { ItemSortLevelId, ItemSortQuestion, SortBox, SortState } from './types'

const LEVELS: readonly ItemSortLevelId[] = ['easy', 'normal', 'hard']
const SEED_COUNT = 100

const targetId = (box: SortBox) =>
  box.target.kind === 'item' ? box.target.itemId : box.target.categoryId
const boxSetKey = (question: ItemSortQuestion) => question.boxes.map(targetId).sort().join('|')
const itemSetKey = (question: ItemSortQuestion) =>
  question.pieces
    .map((piece) => piece.itemId)
    .sort()
    .join('|')

function forEachGenerated(
  level: ItemSortLevelId,
  check: (questions: readonly ItemSortQuestion[], count: number) => void,
): void {
  for (const count of QUESTION_COUNTS) {
    for (let seed = 1; seed <= SEED_COUNT; seed++) {
      check(generateQuestions(level, count, createSeededRandom(seed)), count)
    }
  }
}

describe('toItemSortLevel', () => {
  it('正しいレベルはそのまま、不正な値・null は やさしい にする', () => {
    for (const level of LEVELS) expect(toItemSortLevel(level)).toBe(level)
    expect(toItemSortLevel('unknown')).toBe('easy')
    expect(toItemSortLevel(null)).toBe('easy')
  })
})

describe('listCountSplits', () => {
  it('各レベルの分け方の数が合っている', () => {
    expect(listCountSplits(4, 1, [3, 3])).toHaveLength(3)
    expect(listCountSplits(6, 1, [3, 3, 3])).toHaveLength(7)
    expect(listCountSplits(8, 2, [4, 4, 4])).toHaveLength(6)
    expect(listCountSplits(8, 2, [3, 4, 4])).toHaveLength(5)
  })

  it('合計・最小・箱ごとの最大を守る', () => {
    const maxes = [3, 4, 4]
    for (const split of listCountSplits(8, 2, maxes)) {
      expect(split.reduce((sum, value) => sum + value, 0)).toBe(8)
      split.forEach((value, i) => {
        expect(value).toBeGreaterThanOrEqual(2)
        expect(value).toBeLessThanOrEqual(maxes[i] ?? 0)
      })
    }
  })

  it('分けられないときは空', () => {
    expect(listCountSplits(10, 1, [3, 3])).toEqual([])
    expect(listCountSplits(1, 1, [3, 3])).toEqual([])
  })
})

describe('orderHardSets', () => {
  it('同じ組が続かず、10 問で 1 つの組は 3 回まで（乱数がいつも同じ値のときも）', () => {
    const seeded = Array.from({ length: SEED_COUNT }, (_, i) => createSeededRandom(i + 1))
    for (const random of [...seeded, () => 0, () => 0.999]) {
      const keys = orderHardSets(10, random).map((set) => set.join('|'))
      expect(keys).toHaveLength(10)
      keys.forEach((key, i) => expect(key).not.toBe(keys[i - 1]))
      for (const key of keys) {
        expect(keys.filter((other) => other === key).length).toBeLessThanOrEqual(3)
      }
    }
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)('%s：問題・箱・品物の数がレベルの設定どおり', (level) => {
    forEachGenerated(level, (questions, count) => {
      expect(questions).toHaveLength(count)
      for (const question of questions) {
        expect(question.boxes).toHaveLength(level === 'easy' ? 2 : 3)
        expect(question.pieces).toHaveLength(LEVEL_SETTINGS[level].pieceCount)
        expect(question.boxes.map((box) => box.id)).toEqual(question.boxes.map((_, i) => i))
        expect(question.pieces.map((piece) => piece.id)).toEqual(question.pieces.map((_, i) => i))
      }
    })
  })

  it.each(LEVELS)('%s：どの箱にも品物があり、1 箱の数が範囲に入る', (level) => {
    const { minPerBox, maxPerBox } = LEVEL_SETTINGS[level]
    forEachGenerated(level, (questions) => {
      for (const { boxes, pieces } of questions) {
        for (const box of boxes) {
          const count = pieces.filter((piece) => piece.boxId === box.id).length
          expect(count).toBeGreaterThanOrEqual(minPerBox)
          expect(count).toBeLessThanOrEqual(maxPerBox)
        }
      }
    })
  })

  it.each(LEVELS)('%s：どの品物も、合う箱がちょうど 1 つある', (level) => {
    forEachGenerated(level, (questions) => {
      for (const { boxes, pieces } of questions) {
        for (const piece of pieces) {
          const matching = boxes.filter(({ target }) =>
            target.kind === 'item'
              ? target.itemId === piece.itemId
              : target.categoryId === ITEMS[piece.itemId].category,
          )
          expect(matching.map((box) => box.id)).toEqual([piece.boxId])
        }
      }
    })
  })

  it.each(['easy', 'normal'] as const)('%s：1 回の中で同じ箱の組み合わせが出ない', (level) => {
    forEachGenerated(level, (questions) => {
      expect(new Set(questions.map(boxSetKey)).size).toBe(questions.length)
    })
  })

  it.each(['normal', 'hard'] as const)('%s：1 問の中に同じ品物がない', (level) => {
    forEachGenerated(level, (questions) => {
      for (const { pieces } of questions) {
        expect(new Set(pieces.map((piece) => piece.itemId)).size).toBe(pieces.length)
      }
    })
  })

  it('hard：同じ箱の組み合わせがもう一度出るときは、品物がちがう', () => {
    forEachGenerated('hard', (questions) => {
      const keys = questions.map((question) => `${boxSetKey(question)}/${itemSetKey(question)}`)
      expect(new Set(keys).size).toBe(questions.length)
    })
  })

  it('同じシードなら同じ問題になる', () => {
    for (const level of LEVELS) {
      expect(generateQuestions(level, 5, createSeededRandom(7))).toEqual(
        generateQuestions(level, 5, createSeededRandom(7)),
      )
    }
  })

  it('乱数がいつも同じ値でも作れる', () => {
    for (const level of LEVELS) {
      expect(generateQuestions(level, 10, () => 0)).toHaveLength(10)
      expect(generateQuestions(level, 10, () => 0.999)).toHaveLength(10)
    }
  })

  it('0 問は空、負・小数・最大より多い数は RangeError', () => {
    for (const level of LEVELS) {
      expect(generateQuestions(level, 0)).toEqual([])
      for (const count of [-1, 1.5, 11]) {
        expect(() => generateQuestions(level, count)).toThrow(RangeError)
      }
    }
  })
})

const QUESTION: ItemSortQuestion = {
  boxes: [
    { id: 0, target: { kind: 'item', itemId: 'screw' }, label: 'ねじ' },
    { id: 1, target: { kind: 'item', itemId: 'gear' }, label: 'はぐるま' },
  ],
  pieces: [
    { id: 0, itemId: 'gear', boxId: 1 },
    { id: 1, itemId: 'screw', boxId: 0 },
    { id: 2, itemId: 'gear', boxId: 1 },
  ],
}

describe('toggleSelect', () => {
  it('選ぶ・選び直す・やめる', () => {
    const first = toggleSelect(createInitialState(), 0)
    expect(first.selected).toBe(0)
    const second = toggleSelect(first, 1)
    expect(second.selected).toBe(1)
    expect(toggleSelect(second, 1).selected).toBeNull()
  })

  it('箱に入った品物は選べない', () => {
    const state: SortState = { placed: [0], selected: 1 }
    expect(toggleSelect(state, 0)).toEqual(state)
  })
})

describe('putInBox', () => {
  it('合う箱なら入り、選んだ状態を解除する。元の状態は書き換えない', () => {
    const state: SortState = { placed: [], selected: 0 }
    expect(putInBox(QUESTION, state, 0, 1)).toEqual({
      kind: 'placed',
      state: { placed: [0], selected: null },
    })
    expect(state).toEqual({ placed: [], selected: 0 })
  })

  it('ちがう箱なら入らず、選んだ状態だけを解除する', () => {
    expect(putInBox(QUESTION, { placed: [1], selected: 0 }, 0, 0)).toEqual({
      kind: 'wrong',
      state: { placed: [1], selected: null },
    })
  })

  it('最後の 1 個が合う箱に入ったら cleared', () => {
    expect(putInBox(QUESTION, { placed: [2, 1], selected: null }, 0, 1)).toEqual({
      kind: 'cleared',
      state: { placed: [2, 1, 0], selected: null },
    })
  })

  it('もう入った品物・存在しない品物や箱は何もしない', () => {
    const state: SortState = { placed: [0], selected: null }
    expect(putInBox(QUESTION, state, 0, 1)).toEqual({ kind: 'ignored' })
    expect(putInBox(QUESTION, state, 9, 1)).toEqual({ kind: 'ignored' })
    expect(putInBox(QUESTION, state, 1, 9)).toEqual({ kind: 'ignored' })
  })
})

describe('contentsOf', () => {
  it('その箱に入った品物を、入れた順に返す', () => {
    const state: SortState = { placed: [2, 1, 0], selected: null }
    expect(contentsOf(QUESTION, state, 1)).toEqual(['gear', 'gear'])
    expect(contentsOf(QUESTION, state, 0)).toEqual(['screw'])
    expect(contentsOf(QUESTION, createInitialState(), 0)).toEqual([])
  })
})

describe('resolveDropBox', () => {
  const rect = (left: number, top: number, width: number, height: number): Rect => ({
    left,
    top,
    width,
    height,
  })
  const boxes = [
    { key: 0, rect: rect(0, 0, 200, 100) },
    { key: 1, rect: rect(230, 0, 200, 100) },
  ]
  const origin = rect(0, 124, 100, 100)
  /** 品物の中心は、指の 48px 上 */
  const resolve = (x: number, fingerY: number) =>
    resolveDropBox({ x, y: fingerY - 48 }, { x, y: fingerY }, origin, boxes, DROP_MARGIN_PX)

  it('品物の中心が箱の中なら、その箱', () => {
    expect(resolve(300, 110)).toBe(1)
  })

  it('品物の中心が箱より上でも、指が箱の中なら、その箱', () => {
    expect(resolve(50, 10)).toBe(0)
  })

  it('箱の枠から余裕の分までは、その箱。それより外は null', () => {
    expect(resolve(300, 100 + DROP_MARGIN_PX + 48)).toBe(1)
    expect(resolve(300, 100 + DROP_MARGIN_PX + 49)).toBeNull()
  })

  it('2 つの箱の間は、中心の近いほうの箱', () => {
    expect(resolve(212, 98)).toBe(0)
    expect(resolve(218, 98)).toBe(1)
  })

  it('指が元の場所の上なら、箱が近くても null', () => {
    expect(resolve(50, 130)).toBeNull()
    expect(resolve(130, 130)).toBe(0)
  })
})
