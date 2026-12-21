import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { LEVEL_SETTINGS, QUESTION_COUNTS } from './constants'
import {
  evaluateTap,
  generateLayout,
  generateQuestions,
  isReadingOrder,
  isSameLayout,
  isTapped,
  toNumberTouchLevel,
} from './logic'
import type { NumberTouchLayout, NumberTouchLevelId, NumberTouchLevelSetting } from './types'

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)
const LEVELS: readonly NumberTouchLevelId[] = ['easy', 'normal', 'hard']

/** 数字の並び（value 順）とマスから配置を作る。ずれは 0 */
function layoutOf(
  cols: number,
  rows: number,
  cells: readonly [number, number][],
): NumberTouchLayout {
  return {
    grid: { cols, rows },
    items: cells.map(([col, row], i) => ({ value: i + 1, col, row, dx: 0, dy: 0 })),
  }
}

describe('toNumberTouchLevel', () => {
  it.each(LEVELS)('%s はそのまま返す', (level) => {
    expect(toNumberTouchLevel(level)).toBe(level)
  })

  it('null や不明な ID は easy にする', () => {
    expect(toNumberTouchLevel(null)).toBe('easy')
    expect(toNumberTouchLevel('unknown')).toBe('easy')
  })
})

describe('generateLayout', () => {
  describe.each(LEVELS)('レベル %s', (level) => {
    const setting = LEVEL_SETTINGS[level]

    it('数字が 1 から順に 1 つずつ並び、マスがマス目の中で重ならない', () => {
      for (const seed of SEEDS) {
        const layout = generateLayout(setting, createSeededRandom(seed))
        expect(layout.grid).toEqual(setting.grid)
        expect(layout.items.map((item) => item.value)).toEqual(
          Array.from({ length: setting.count }, (_, i) => i + 1),
        )
        const cells = new Set(layout.items.map((item) => `${item.col},${item.row}`))
        expect(cells.size).toBe(setting.count)
        for (const item of layout.items) {
          expect(item.col).toBeGreaterThanOrEqual(0)
          expect(item.col).toBeLessThan(setting.grid.cols)
          expect(item.row).toBeGreaterThanOrEqual(0)
          expect(item.row).toBeLessThan(setting.grid.rows)
          expect(Number.isInteger(item.col) && Number.isInteger(item.row)).toBe(true)
        }
      }
    })

    it('ずれは -1 以上 1 未満', () => {
      for (const seed of SEEDS) {
        for (const item of generateLayout(setting, createSeededRandom(seed)).items) {
          expect(item.dx).toBeGreaterThanOrEqual(-1)
          expect(item.dx).toBeLessThan(1)
          expect(item.dy).toBeGreaterThanOrEqual(-1)
          expect(item.dy).toBeLessThan(1)
        }
      }
    })

    it('左上から読む順に 1, 2, 3 … と並ぶ配置にならない', () => {
      for (const seed of SEEDS) {
        expect(isReadingOrder(generateLayout(setting, createSeededRandom(seed)))).toBe(false)
      }
    })
  })

  it('同じシードなら同じ配置になる', () => {
    const a = generateLayout(LEVEL_SETTINGS.normal, createSeededRandom(7))
    const b = generateLayout(LEVEL_SETTINGS.normal, createSeededRandom(7))
    expect(a).toEqual(b)
  })

  it('引数の設定を書き換えない', () => {
    const setting: NumberTouchLevelSetting = { count: 5, grid: { cols: 4, rows: 2 } }
    const copy = structuredClone(setting)
    generateLayout(setting, createSeededRandom(1))
    expect(setting).toEqual(copy)
  })

  it('乱数がいつも同じ値でも、読む順の配置にならない（1 と 2 を入れ替える）', () => {
    // シャッフルが何も入れ替えない乱数（いつも最後の要素を選ぶ）だと、マスも数字も読む順のままになる
    const noShuffle = () => 0.999999
    for (const level of LEVELS) {
      const { count } = LEVEL_SETTINGS[level]
      const layout = generateLayout(LEVEL_SETTINGS[level], noShuffle)
      expect(isReadingOrder(layout)).toBe(false)
      // 入れ替えたあとも、数字は 1〜count を小さい順に 1 つずつ含み、マスは重ならない
      expect(layout.items.map((item) => item.value)).toEqual(
        Array.from({ length: count }, (_, i) => i + 1),
      )
      expect(new Set(layout.items.map((item) => `${item.col},${item.row}`)).size).toBe(count)
    }
  })

  it('数字の数がマスの数と同じでも作れる', () => {
    const layout = generateLayout({ count: 4, grid: { cols: 2, rows: 2 } }, createSeededRandom(3))
    expect(layout.items).toHaveLength(4)
  })

  it('数字が 1 つだけでも作れる', () => {
    const layout = generateLayout({ count: 1, grid: { cols: 2, rows: 2 } }, createSeededRandom(3))
    expect(layout.items.map((item) => item.value)).toEqual([1])
  })

  it('数字の数が 1 未満、またはマスの数より多いときはエラーにする', () => {
    expect(() => generateLayout({ count: 0, grid: { cols: 2, rows: 2 } })).toThrow(RangeError)
    expect(() => generateLayout({ count: 5, grid: { cols: 2, rows: 2 } })).toThrow(RangeError)
    expect(() => generateLayout({ count: 2.5, grid: { cols: 2, rows: 2 } })).toThrow(RangeError)
  })

  it('マス目の列・段が 1 以上の整数でないときはエラーにする', () => {
    expect(() => generateLayout({ count: 1, grid: { cols: 0, rows: 2 } })).toThrow(RangeError)
    expect(() => generateLayout({ count: 1, grid: { cols: 2, rows: 1.5 } })).toThrow(RangeError)
    expect(() => generateLayout({ count: 1, grid: { cols: NaN, rows: 2 } })).toThrow(RangeError)
  })
})

describe('isReadingOrder', () => {
  it('上の段から左から右へ読むと小さい順なら true', () => {
    expect(
      isReadingOrder(
        layoutOf(3, 2, [
          [0, 0],
          [2, 0],
          [1, 1],
        ]),
      ),
    ).toBe(true)
  })

  it('読む順で小さい順になっていなければ false', () => {
    expect(
      isReadingOrder(
        layoutOf(3, 2, [
          [2, 0],
          [0, 0],
          [1, 1],
        ]),
      ),
    ).toBe(false)
    // 左から右の順だが、段がちがう（2 が上の段にない）
    expect(
      isReadingOrder(
        layoutOf(3, 2, [
          [0, 1],
          [1, 0],
        ]),
      ),
    ).toBe(false)
  })

  it('数字が 1 つだけなら true（generateLayout は入れ替えをしない）', () => {
    expect(isReadingOrder(layoutOf(2, 2, [[1, 1]]))).toBe(true)
  })
})

describe('isSameLayout', () => {
  const base = layoutOf(3, 2, [
    [0, 0],
    [1, 1],
  ])

  it('すべての数字が同じマスにあれば、ずれがちがっても同じとみなす', () => {
    const shifted: NumberTouchLayout = {
      ...base,
      items: base.items.map((item) => ({ ...item, dx: 0.5, dy: -0.5 })),
    }
    expect(isSameLayout(base, shifted)).toBe(true)
  })

  it('1 つでもマスがちがえば false', () => {
    const other = layoutOf(3, 2, [
      [0, 0],
      [2, 1],
    ])
    expect(isSameLayout(base, other)).toBe(false)
  })

  it('数字の数がちがえば false', () => {
    expect(isSameLayout(base, layoutOf(3, 2, [[0, 0]]))).toBe(false)
  })
})

describe('generateQuestions', () => {
  it.each(QUESTION_COUNTS)('%i 問作る', (count) => {
    expect(generateQuestions('normal', count, createSeededRandom(1))).toHaveLength(count)
  })

  it('レベルの数字の数どおりの配置になる', () => {
    for (const level of LEVELS) {
      for (const question of generateQuestions(level, 3, createSeededRandom(1))) {
        expect(question.layout.items).toHaveLength(LEVEL_SETTINGS[level].count)
      }
    }
  })

  it('直前の問題と同じ配置が続かない', () => {
    for (const seed of SEEDS) {
      for (const level of LEVELS) {
        const questions = generateQuestions(level, 10, createSeededRandom(seed))
        for (let i = 1; i < questions.length; i++) {
          const prev = questions[i - 1]
          const current = questions[i]
          if (!prev || !current) throw new Error('問題がありません')
          expect(isSameLayout(prev.layout, current.layout)).toBe(false)
        }
      }
    }
  })

  it('乱数がいつも同じ値で同じ配置しか作れなくても、作り直しは上限で止まり、出題数どおり返す', () => {
    const questions = generateQuestions('easy', 3, () => 0.5)
    expect(questions).toHaveLength(3)
  })

  it('同じシードなら同じ問題になる', () => {
    expect(generateQuestions('hard', 5, createSeededRandom(9))).toEqual(
      generateQuestions('hard', 5, createSeededRandom(9)),
    )
  })
})

describe('evaluateTap', () => {
  it('次に押す数字なら次の数字へ進む', () => {
    expect(evaluateTap(1, 5, 1)).toEqual({ kind: 'advanced', nextNumber: 2 })
    expect(evaluateTap(4, 5, 4)).toEqual({ kind: 'advanced', nextNumber: 5 })
  })

  it('最後の数字ならクリア', () => {
    expect(evaluateTap(5, 5, 5)).toEqual({ kind: 'cleared' })
  })

  it('数字が 1 つだけなら、1 を押すとクリア', () => {
    expect(evaluateTap(1, 1, 1)).toEqual({ kind: 'cleared' })
  })

  it('ちがう数字・押した数字は何も変えない', () => {
    expect(evaluateTap(3, 5, 4)).toEqual({ kind: 'ignored' })
    expect(evaluateTap(3, 5, 2)).toEqual({ kind: 'ignored' })
    expect(evaluateTap(3, 5, 5)).toEqual({ kind: 'ignored' })
  })

  it('クリアしたあと（次の数字が最後をこえている）は何も変えない', () => {
    expect(evaluateTap(6, 5, 5)).toEqual({ kind: 'ignored' })
  })
})

describe('isTapped', () => {
  it('次に押す数字より小さい数字は押した数字', () => {
    expect(isTapped(1, 3)).toBe(true)
    expect(isTapped(2, 3)).toBe(true)
    expect(isTapped(3, 3)).toBe(false)
    expect(isTapped(4, 3)).toBe(false)
  })
})
