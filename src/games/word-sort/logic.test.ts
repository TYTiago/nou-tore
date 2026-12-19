import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { WORDS } from './data'
import type { BoardState, WordEntry, WordSortQuestion } from './types'
import {
  CATEGORY_LABELS,
  LEVEL_CARD_COUNTS,
  MAX_ATTEMPTS,
  applyDrop,
  boardText,
  createEmptyBoard,
  createQuestion,
  createRevealedBoard,
  evaluateAttempt,
  generateQuestions,
  isBoardFull,
  isCorrect,
  isInPool,
  placeCard,
  resolveDropTarget,
  returnToPool,
  splitIntoCards,
  toWordSortLevel,
  toggleSelect,
  wordsForLevel,
} from './logic'

/** 正しい順のカード（ID は 0 から）と、指定したカード置き場の並びで問題を作る */
function questionOf(word: string, poolOrder: number[]): WordSortQuestion {
  const cards = splitIntoCards(word).map((text, id) => ({ id, text }))
  return { word, category: 'food', cards, poolOrder }
}

function poolText(question: WordSortQuestion): string {
  return question.poolOrder.map((id) => question.cards.find((c) => c.id === id)?.text).join('')
}

describe('定数', () => {
  it('レベルごとのカード枚数', () => {
    expect(LEVEL_CARD_COUNTS).toEqual({ three: 3, four: 4, five: 5 })
  })

  it('種類の表示名', () => {
    expect(CATEGORY_LABELS).toEqual({
      food: 'たべもの',
      season: 'きせつ・ぎょうじ',
      daily: 'せいかつ用品',
      nature: 'どうぶつ・しぜん',
    })
  })

  it('こたえあわせは 2 回まで', () => {
    expect(MAX_ATTEMPTS).toBe(2)
  })
})

describe('toWordSortLevel', () => {
  it('正しいレベルID はそのまま返す', () => {
    expect(toWordSortLevel('three')).toBe('three')
    expect(toWordSortLevel('four')).toBe('four')
    expect(toWordSortLevel('five')).toBe('five')
  })

  it('不正な値・null は three として扱う', () => {
    expect(toWordSortLevel('six')).toBe('three')
    expect(toWordSortLevel(null)).toBe('three')
  })
})

describe('splitIntoCards', () => {
  it('小さい字のない単語は 1 文字 1 枚', () => {
    expect(splitIntoCards('さくら')).toEqual(['さ', 'く', 'ら'])
  })

  it('小さい「ゃ・ゅ・ょ」は前の文字と一緒に 1 枚', () => {
    expect(splitIntoCards('ぎょうざ')).toEqual(['ぎょ', 'う', 'ざ'])
    expect(splitIntoCards('しょうがつ')).toEqual(['しょ', 'う', 'が', 'つ'])
    expect(splitIntoCards('ちゃわんむし')).toEqual(['ちゃ', 'わ', 'ん', 'む', 'し'])
  })

  it('小さい「っ」は 1 枚', () => {
    expect(splitIntoCards('なっとう')).toEqual(['な', 'っ', 'と', 'う'])
  })

  it('空文字は 0 枚', () => {
    expect(splitIntoCards('')).toEqual([])
  })

  it('先頭が小さい字のときは、その字だけで 1 枚', () => {
    expect(splitIntoCards('ゃあ')).toEqual(['ゃ', 'あ'])
  })
})

describe('wordsForLevel', () => {
  const words: WordEntry[] = [
    { word: 'さくら', category: 'season' },
    { word: 'ぎょうざ', category: 'food' },
    { word: 'なっとう', category: 'food' },
    { word: 'ちゃわんむし', category: 'food' },
  ]

  it('カードの枚数でレベルに振り分ける', () => {
    expect(wordsForLevel('three', words).map((w) => w.word)).toEqual(['さくら', 'ぎょうざ'])
    expect(wordsForLevel('four', words).map((w) => w.word)).toEqual(['なっとう'])
    expect(wordsForLevel('five', words).map((w) => w.word)).toEqual(['ちゃわんむし'])
  })
})

describe('createQuestion', () => {
  const entry: WordEntry = { word: 'ちゃわんむし', category: 'food' }

  it('カードを正しい順につなげると単語になり、ID は 0 からの連番', () => {
    const q = createQuestion(entry, createSeededRandom(1))
    expect(q.word).toBe('ちゃわんむし')
    expect(q.category).toBe('food')
    expect(q.cards.map((c) => c.text).join('')).toBe('ちゃわんむし')
    expect(q.cards.map((c) => c.id)).toEqual([0, 1, 2, 3, 4])
  })

  it('カード置き場の並びは、すべてのカードを 1 回ずつ含む', () => {
    const q = createQuestion(entry, createSeededRandom(2))
    expect([...q.poolOrder].sort()).toEqual([0, 1, 2, 3, 4])
  })

  it('カード置き場の並びが、正しい順にならない（同じ文字を含む単語も）', () => {
    for (const word of ['いちご', 'たなばた', 'ちらしずし', 'ほととぎす']) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = createQuestion({ word, category: 'food' }, createSeededRandom(seed))
        expect(poolText(q)).not.toBe(word)
      }
    }
  })

  it('すべての単語・複数のシードで、カードは単語どおり・ID は連番・並びは全カードの並べ替えで正しい順ではない', () => {
    for (const entry of WORDS) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = createQuestion(entry, createSeededRandom(seed))
        const ids = q.cards.map((c) => c.id)
        expect(q.cards.map((c) => c.text).join('')).toBe(entry.word)
        expect(ids).toEqual(q.cards.map((_, i) => i))
        expect([...q.poolOrder].sort((a, b) => a - b)).toEqual(ids)
        expect(poolText(q)).not.toBe(entry.word)
      }
    }
  })

  it('シャッフルが何度も正しい順になる乱数でも、正しい順にならない', () => {
    // 0.999… を返す乱数ではシャッフルで並びが変わらない
    const q = createQuestion({ word: 'さくら', category: 'season' }, () => 0.9999999)
    expect(poolText(q)).not.toBe('さくら')
    expect([...q.poolOrder].sort()).toEqual([0, 1, 2])
  })

  it('バラバラにできない単語（カードが 1 種類だけ）はエラー', () => {
    expect(() => createQuestion({ word: 'ああ', category: 'food' })).toThrow(RangeError)
    expect(() => createQuestion({ word: 'あ', category: 'food' })).toThrow(RangeError)
  })
})

describe('generateQuestions', () => {
  it('指定した数の問題を、レベルのカード枚数どおりに作る', () => {
    for (const level of ['three', 'four', 'five'] as const) {
      const questions = generateQuestions(level, 15, createSeededRandom(3))
      expect(questions).toHaveLength(15)
      for (const q of questions) expect(q.cards).toHaveLength(LEVEL_CARD_COUNTS[level])
    }
  })

  it('同じ単語が重複しない', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const words = generateQuestions('four', 15, createSeededRandom(seed)).map((q) => q.word)
      expect(new Set(words).size).toBe(15)
    }
  })

  it('単語の数ちょうどまで作れる', () => {
    const words: WordEntry[] = [
      { word: 'さくら', category: 'season' },
      { word: 'めがね', category: 'daily' },
    ]
    const questions = generateQuestions('three', 2, createSeededRandom(1), words)
    expect(questions.map((q) => q.word).sort()).toEqual(['さくら', 'めがね'])
  })

  it('0 問なら空', () => {
    expect(generateQuestions('three', 0)).toEqual([])
  })

  it('単語の数を超える・負・小数の出題数はエラー', () => {
    const words: WordEntry[] = [{ word: 'さくら', category: 'season' }]
    expect(() => generateQuestions('three', 2, Math.random, words)).toThrow(RangeError)
    expect(() => generateQuestions('three', -1)).toThrow(RangeError)
    expect(() => generateQuestions('three', 1.5)).toThrow(RangeError)
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('five', 10, createSeededRandom(9))).toEqual(
      generateQuestions('five', 10, createSeededRandom(9)),
    )
  })
})

describe('盤面の操作', () => {
  // たなばた：カード 0=た 1=な 2=ば 3=た
  const q = questionOf('たなばた', [2, 0, 3, 1])
  const empty = createEmptyBoard(q)

  it('最初はマスがすべて空で、何も選んでいない', () => {
    expect(empty).toEqual({ slots: [null, null, null, null], selected: null })
    expect(isBoardFull(empty)).toBe(false)
  })

  describe('toggleSelect', () => {
    it('選ぶ・選び直す・もう一度押すと選ぶのをやめる', () => {
      const a = toggleSelect(empty, 2)
      expect(a.selected).toBe(2)
      const b = toggleSelect(a, 1)
      expect(b.selected).toBe(1)
      expect(toggleSelect(b, 1).selected).toBeNull()
    })

    it('マスに入ったカードは選べない', () => {
      const placed = placeCard(empty, 2, 0)
      expect(toggleSelect(placed, 2)).toEqual(placed)
    })

    it('存在しないカードは選べない', () => {
      expect(toggleSelect(empty, 99)).toEqual(empty)
    })
  })

  describe('placeCard', () => {
    it('カードをマスに入れると、選択が解除され、カード置き場からなくなる', () => {
      const board = placeCard(toggleSelect(empty, 2), 2, 0)
      expect(board).toEqual({ slots: [2, null, null, null], selected: null })
      expect(isInPool(board, 2)).toBe(false)
      expect(isInPool(board, 0)).toBe(true)
    })

    it('カードの入っているマスに入れると、前のカードはカード置き場に戻る', () => {
      const board = placeCard(placeCard(empty, 2, 0), 1, 0)
      expect(board.slots).toEqual([1, null, null, null])
      expect(isInPool(board, 2)).toBe(true)
    })

    it('マスからマスへ動かせる', () => {
      const board = placeCard(placeCard(empty, 2, 0), 2, 3)
      expect(board.slots).toEqual([null, null, null, 2])
    })

    it('マスから、カードの入っている別のマスへ動かすと、前のカードはカード置き場に戻る', () => {
      const board = placeCard(placeCard(placeCard(empty, 2, 0), 1, 1), 2, 1)
      expect(board.slots).toEqual([null, 2, null, null])
      expect(isInPool(board, 1)).toBe(true)
    })

    it('同じマスに入れ直しても変わらない', () => {
      const board = placeCard(empty, 2, 0)
      expect(placeCard(board, 2, 0)).toEqual(board)
    })

    it('範囲外のマス・存在しないカードは何もしない', () => {
      expect(placeCard(empty, 2, 4)).toEqual(empty)
      expect(placeCard(empty, 2, -1)).toEqual(empty)
      expect(placeCard(empty, 99, 0)).toEqual(empty)
    })

    it('元の盤面を書き換えない', () => {
      const before: BoardState = { slots: [null, null, null, null], selected: 2 }
      const snapshot = structuredClone(before)
      placeCard(before, 2, 0)
      expect(before).toEqual(snapshot)
    })
  })

  describe('returnToPool', () => {
    it('マスのカードをカード置き場に戻し、選択を解除する', () => {
      const board = returnToPool({ slots: [2, 1, null, null], selected: 0 }, 2)
      expect(board).toEqual({ slots: [null, 1, null, null], selected: null })
    })

    it('カード置き場のカードなら、選択の解除だけ', () => {
      const board = returnToPool({ slots: [2, null, null, null], selected: 0 }, 0)
      expect(board).toEqual({ slots: [2, null, null, null], selected: null })
    })
  })

  describe('applyDrop', () => {
    it('マスに離すと入り、カード置き場に離すと戻る', () => {
      const placed = applyDrop(empty, 3, { kind: 'slot', index: 2 })
      expect(placed.slots).toEqual([null, null, 3, null])
      const returned = applyDrop(placed, 3, { kind: 'pool' })
      expect(returned.slots).toEqual([null, null, null, null])
    })
  })

  describe('元の盤面を書き換えない（凍結した盤面でもエラーにならない）', () => {
    const frozen = (board: BoardState): BoardState =>
      Object.freeze({ ...board, slots: Object.freeze([...board.slots]) })

    it('toggleSelect・placeCard・returnToPool・applyDrop', () => {
      const board = frozen({ slots: [2, null, 1, null], selected: 0 })
      expect(() => {
        toggleSelect(board, 3)
        placeCard(board, 0, 1)
        placeCard(board, 0, 2)
        placeCard(board, 2, 3)
        returnToPool(board, 2)
        applyDrop(board, 3, { kind: 'slot', index: 0 })
        applyDrop(board, 1, { kind: 'pool' })
      }).not.toThrow()
      expect(board).toEqual({ slots: [2, null, 1, null], selected: 0 })
    })
  })

  describe('createRevealedBoard', () => {
    it('正しい順にカードが入った盤面を作る', () => {
      const board = createRevealedBoard(q)
      expect(board).toEqual({ slots: [0, 1, 2, 3], selected: null })
      expect(isCorrect(q, board)).toBe(true)
    })
  })
})

describe('判定', () => {
  const q = questionOf('たなばた', [2, 0, 3, 1])

  it('boardText は空のマスをとばしてつなげる', () => {
    expect(boardText(q, { slots: [1, null, 2, null], selected: null })).toBe('なば')
    expect(boardText(q, { slots: [0, 1, 2, 3], selected: null })).toBe('たなばた')
  })

  it('正しい順なら正解。同じ文字のカードはどちらを置いても正解', () => {
    expect(isCorrect(q, { slots: [0, 1, 2, 3], selected: null })).toBe(true)
    expect(isCorrect(q, { slots: [3, 1, 2, 0], selected: null })).toBe(true)
  })

  it('並びが違う・埋まっていないと不正解', () => {
    expect(isCorrect(q, { slots: [1, 0, 2, 3], selected: null })).toBe(false)
    expect(isCorrect(q, { slots: [0, 1, 2, null], selected: null })).toBe(false)
  })

  describe('evaluateAttempt', () => {
    const correct: BoardState = { slots: [0, 1, 2, 3], selected: null }
    const wrong: BoardState = { slots: [1, 0, 2, 3], selected: null }

    it('1 回目で正解', () => {
      expect(evaluateAttempt(q, correct, 1)).toEqual({ kind: 'correct', firstTry: true })
    })

    it('1 回目で不正解ならやり直し', () => {
      expect(evaluateAttempt(q, wrong, 1)).toEqual({ kind: 'retry' })
    })

    it('2 回目で正解（1 回目ではない）', () => {
      expect(evaluateAttempt(q, correct, 2)).toEqual({ kind: 'correct', firstTry: false })
    })

    it('2 回目も不正解なら正解を見せる', () => {
      expect(evaluateAttempt(q, wrong, 2)).toEqual({ kind: 'reveal' })
    })
  })
})

describe('resolveDropTarget', () => {
  // 1024×768 の実寸：カード 107.5px、横の間隔 24px、マスの列とカード置き場の間隔 40px
  const SIZE = 107.5
  const GAP_X = 24
  const ROW_GAP = 40
  const rect = (column: number, row: number) => ({
    left: column * (SIZE + GAP_X),
    top: row * (SIZE + ROW_GAP),
    width: SIZE,
    height: SIZE,
  })
  const places = [
    ...[0, 1, 2].map((i) => ({ target: { kind: 'slot', index: i } as const, rect: rect(i, 0) })),
    ...[0, 1, 2].map((i) => ({ target: { kind: 'pool' } as const, rect: rect(i, 1) })),
  ]
  const centerOf = (r: ReturnType<typeof rect>) => ({
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
  })
  const LIFT = 48

  it('カード置き場のカードを、その場で離すと（指から 48px 上で判定）カード置き場のまま', () => {
    const finger = centerOf(rect(1, 1))
    expect(resolveDropTarget({ x: finger.x, y: finger.y - LIFT }, places, SIZE)).toEqual({
      kind: 'pool',
    })
  })

  it('マスの枠の中で離すと、そのマス', () => {
    expect(resolveDropTarget(centerOf(rect(2, 0)), places, SIZE)).toEqual({
      kind: 'slot',
      index: 2,
    })
  })

  it('マスの列とカード置き場の間では、近いほう', () => {
    const x = centerOf(rect(1, 0)).x
    expect(resolveDropTarget({ x, y: SIZE + 10 }, places, SIZE)).toEqual({ kind: 'slot', index: 1 })
    expect(resolveDropTarget({ x, y: SIZE + ROW_GAP - 10 }, places, SIZE)).toEqual({ kind: 'pool' })
  })

  it('どこからも遠ければカード置き場（元の場所に戻る）', () => {
    expect(resolveDropTarget({ x: 2000, y: 2000 }, places, SIZE)).toEqual({ kind: 'pool' })
  })

  it('置き場所が 0 件でもカード置き場', () => {
    expect(resolveDropTarget({ x: 0, y: 0 }, [], SIZE)).toEqual({ kind: 'pool' })
  })
})
