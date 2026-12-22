import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { HIT_PADDING, MIN_HIT_HEIGHT, MIN_HIT_WIDTH } from './constants'
import {
  evaluateTap,
  findDifferenceAt,
  formatDifferenceCount,
  generateQuestions,
  hitRect,
  remainingDifferences,
  toRelativePoint,
  toSpotLevel,
} from './logic'
import type { RelativeRect, SpotDifference, SpotLevelId, SpotPuzzle } from './types'

function difference(id: string, area: RelativeRect): SpotDifference {
  return { id, label: id, area }
}

function puzzle(
  id: string,
  level: SpotLevelId,
  differences: readonly SpotDifference[] = [],
): SpotPuzzle {
  return {
    id,
    level,
    scene: id,
    imageA: `${id}-a.webp`,
    imageB: `${id}-b.webp`,
    width: 600,
    height: 500,
    differences,
  }
}

/** テスト用の組（各レベル 3 組） */
const PUZZLES: readonly SpotPuzzle[] = (['easy', 'normal', 'hard'] as const).flatMap((level) =>
  [1, 2, 3].map((n) => puzzle(`${level}-${n}`, level)),
)

/** 小さい物（猫）・大きい物（敷物）・その上の小さい物（バンダナ）の 3 つのちがい */
const CAT = difference('cat', { x: 0.1, y: 0.1, width: 0.1, height: 0.1 })
const SHEET = difference('sheet', { x: 0.4, y: 0.6, width: 0.5, height: 0.3 })
const BANDANA = difference('bandana', { x: 0.7, y: 0.65, width: 0.1, height: 0.1 })
const SCENE = puzzle('scene', 'easy', [CAT, SHEET, BANDANA])

function center(rect: RelativeRect) {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

describe('toSpotLevel', () => {
  it('normal・hard はそのまま、easy・null・知らない値は easy になる', () => {
    expect(toSpotLevel('normal')).toBe('normal')
    expect(toSpotLevel('hard')).toBe('hard')
    expect(toSpotLevel('easy')).toBe('easy')
    expect(toSpotLevel(null)).toBe('easy')
    expect(toSpotLevel('extreme')).toBe('easy')
  })
})

describe('generateQuestions', () => {
  it('出した組はすべて指定したレベルで、1 回の中で同じ組がない', () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const level of ['easy', 'normal', 'hard'] as const) {
        const questions = generateQuestions(level, 3, createSeededRandom(seed), PUZZLES)
        expect(questions).toHaveLength(3)
        expect(questions.every((q) => q.level === level)).toBe(true)
        expect(new Set(questions.map((q) => q.id)).size).toBe(3)
      }
    }
  })

  it('出題数が 1 のときは 1 組', () => {
    expect(generateQuestions('easy', 1, createSeededRandom(1), PUZZLES)).toHaveLength(1)
  })

  it('出題数がレベルの組の数より多いときは、組の数だけ（各組 1 回まで）', () => {
    const questions = generateQuestions('normal', 5, createSeededRandom(7), PUZZLES)
    expect(questions).toHaveLength(3)
    expect(new Set(questions.map((q) => q.id)).size).toBe(3)
  })

  it('同じシードなら同じ組を同じ順に出す', () => {
    const ids = (seed: number) =>
      generateQuestions('hard', 3, createSeededRandom(seed), PUZZLES).map((q) => q.id)
    expect(ids(42)).toEqual(ids(42))
  })

  it('いろいろなシードで、組の並びが 1 とおりに決まらない', () => {
    const orders = new Set<string>()
    for (let seed = 1; seed <= 30; seed++) {
      orders.add(
        generateQuestions('easy', 3, createSeededRandom(seed), PUZZLES)
          .map((q) => q.id)
          .join(','),
      )
    }
    expect(orders.size).toBeGreaterThan(1)
  })

  it('そのレベルの組が 1 つもないときは RangeError（何も出ない画面にしない）', () => {
    const easyOnly = PUZZLES.filter((p) => p.level === 'easy')
    expect(() => generateQuestions('hard', 1, Math.random, easyOnly)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1, Math.random, [])).toThrow(RangeError)
  })

  it('出題数が 0 以下・整数でないときは RangeError', () => {
    expect(() => generateQuestions('easy', 0, Math.random, PUZZLES)).toThrow(RangeError)
    expect(() => generateQuestions('easy', -1, Math.random, PUZZLES)).toThrow(RangeError)
    expect(() => generateQuestions('easy', 1.5, Math.random, PUZZLES)).toThrow(RangeError)
  })
})

describe('hitRect', () => {
  it('大きい物は上下左右に HIT_PADDING ずつ広がる', () => {
    const rect = hitRect(SHEET.area)
    expect(rect.x).toBeCloseTo(SHEET.area.x - HIT_PADDING.x)
    expect(rect.y).toBeCloseTo(SHEET.area.y - HIT_PADDING.y)
    expect(rect.width).toBeCloseTo(SHEET.area.width + 2 * HIT_PADDING.x)
    expect(rect.height).toBeCloseTo(SHEET.area.height + 2 * HIT_PADDING.y)
  })

  it('小さい物は最小の大きさまで広がり、中心は変わらない', () => {
    const area = { x: 0.5, y: 0.5, width: 0.02, height: 0.02 }
    const rect = hitRect(area)
    expect(rect.width).toBeCloseTo(MIN_HIT_WIDTH)
    expect(rect.height).toBeCloseTo(MIN_HIT_HEIGHT)
    expect(center(rect).x).toBeCloseTo(center(area).x)
    expect(center(rect).y).toBeCloseTo(center(area).y)
  })

  it('絵のはしの物は、はみ出す分が 0〜1 に切られる', () => {
    const rect = hitRect({ x: 0, y: 0.95, width: 0.05, height: 0.05 })
    expect(rect.x).toBe(0)
    expect(rect.y + rect.height).toBeCloseTo(1)
    expect(rect.x + rect.width).toBeLessThanOrEqual(1)
    expect(rect.y).toBeGreaterThanOrEqual(0)
  })

  it('絵の右はし・上はしの物も、はみ出す分が切られる', () => {
    const rect = hitRect({ x: 0.97, y: 0, width: 0.03, height: 0.03 })
    expect(rect.x + rect.width).toBeCloseTo(1)
    expect(rect.y).toBe(0)
  })

  it('絵全体に近い大きさの物は、絵全体（0〜1）になる', () => {
    expect(hitRect({ x: 0.01, y: 0.01, width: 0.98, height: 0.98 })).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    })
  })

  it('引数を書き換えない', () => {
    const area = { x: 0.5, y: 0.5, width: 0.02, height: 0.02 }
    hitRect(area)
    expect(area).toEqual({ x: 0.5, y: 0.5, width: 0.02, height: 0.02 })
  })
})

describe('findDifferenceAt', () => {
  it('物の中・物の外でも当たりの範囲の中なら当たる', () => {
    expect(findDifferenceAt(SCENE.differences, center(CAT.area))?.id).toBe('cat')
    // 物の右はしより少し外（広げた範囲の中）
    const outside = { x: CAT.area.x + CAT.area.width + HIT_PADDING.x / 2, y: center(CAT.area).y }
    expect(findDifferenceAt(SCENE.differences, outside)?.id).toBe('cat')
  })

  it('どの当たりの範囲にも入らなければ null', () => {
    expect(findDifferenceAt(SCENE.differences, { x: 0.5, y: 0.2 })).toBeNull()
    expect(findDifferenceAt([], { x: 0.5, y: 0.5 })).toBeNull()
  })

  it('範囲が重なる所では、範囲の小さいほう（広い物の上の小さい物）に当たる', () => {
    expect(findDifferenceAt(SCENE.differences, center(BANDANA.area))?.id).toBe('bandana')
    expect(findDifferenceAt(SCENE.differences, { x: 0.45, y: 0.8 })?.id).toBe('sheet')
  })

  it('物そのものを押したら、すぐそばの小さい物の広げた範囲よりも、押した物を優先する', () => {
    // 横長の船のすぐ下に小さいカモメ。カモメの当たりの範囲（最小の大きさ）は船にかかる
    const boat = difference('boat', { x: 0.4, y: 0.4, width: 0.2, height: 0.05 })
    const gull = difference('gull', { x: 0.48, y: 0.46, width: 0.04, height: 0.04 })
    expect(findDifferenceAt([boat, gull], { x: 0.5, y: 0.43 })?.id).toBe('boat')
    expect(findDifferenceAt([boat, gull], { x: 0.5, y: 0.48 })?.id).toBe('gull')
    // どちらの物の外でもないときは、範囲の小さいほう
    expect(findDifferenceAt([boat, gull], { x: 0.5, y: 0.455 })?.id).toBe('gull')
  })

  it('範囲の大きさが同じなら、中心に近いほうに当たる', () => {
    const left = difference('left', { x: 0.4, y: 0.4, width: 0.1, height: 0.1 })
    const right = difference('right', { x: 0.45, y: 0.4, width: 0.1, height: 0.1 })
    expect(findDifferenceAt([left, right], { x: 0.46, y: 0.45 })?.id).toBe('left')
    expect(findDifferenceAt([left, right], { x: 0.49, y: 0.45 })?.id).toBe('right')
  })

  it('絵のはし（0・1）でも当たる', () => {
    const corner = difference('corner', { x: 0.95, y: 0.95, width: 0.05, height: 0.05 })
    expect(findDifferenceAt([corner], { x: 1, y: 1 })?.id).toBe('corner')
    const origin = difference('origin', { x: 0, y: 0, width: 0.05, height: 0.05 })
    expect(findDifferenceAt([origin], { x: 0, y: 0 })?.id).toBe('origin')
  })
})

describe('evaluateTap', () => {
  it('ちがいではない所は miss', () => {
    expect(evaluateTap(SCENE, [], { x: 0.5, y: 0.2 })).toEqual({ kind: 'miss' })
  })

  it('まだ見つけていないちがいは found。見つけた ID を足した新しい配列を返す', () => {
    const found: readonly string[] = ['cat']
    const result = evaluateTap(SCENE, found, center(SHEET.area))
    expect(result).toEqual({
      kind: 'found',
      id: 'sheet',
      foundIds: ['cat', 'sheet'],
      cleared: false,
    })
    expect(found).toEqual(['cat'])
  })

  it('もう見つけたちがいは already', () => {
    expect(evaluateTap(SCENE, ['cat'], center(CAT.area))).toEqual({ kind: 'already', id: 'cat' })
  })

  it('ほかの組の ID が混ざっていても、この組のちがいがそろうまで cleared にならない', () => {
    const result = evaluateTap(SCENE, ['other-1', 'other-2'], center(CAT.area))
    expect(result).toMatchObject({ kind: 'found', id: 'cat', cleared: false })
  })

  it('最後の 1 つを見つけたら cleared が true', () => {
    const result = evaluateTap(SCENE, ['cat', 'sheet'], center(BANDANA.area))
    expect(result).toEqual({
      kind: 'found',
      id: 'bandana',
      foundIds: ['cat', 'sheet', 'bandana'],
      cleared: true,
    })
  })
})

describe('remainingDifferences', () => {
  it('まだ見つけていないちがいだけを、データの順で返す', () => {
    expect(remainingDifferences(SCENE, ['sheet']).map((d) => d.id)).toEqual(['cat', 'bandana'])
    expect(remainingDifferences(SCENE, []).map((d) => d.id)).toEqual(['cat', 'sheet', 'bandana'])
  })

  it('ぜんぶ見つけたら空', () => {
    expect(remainingDifferences(SCENE, ['cat', 'sheet', 'bandana'])).toEqual([])
  })
})

describe('formatDifferenceCount', () => {
  it('9 までは「○つ」、10 からは「○こ」', () => {
    expect(formatDifferenceCount(1)).toBe('1つ')
    expect(formatDifferenceCount(3)).toBe('3つ')
    expect(formatDifferenceCount(9)).toBe('9つ')
    expect(formatDifferenceCount(10)).toBe('10こ')
    expect(formatDifferenceCount(12)).toBe('12こ')
  })
})

describe('toRelativePoint', () => {
  const rect = { left: 100, top: 50, width: 400, height: 200 }

  it('枠の左上は (0,0)、右下は (1,1)、中は割合', () => {
    expect(toRelativePoint({ x: 100, y: 50 }, rect)).toEqual({ x: 0, y: 0 })
    expect(toRelativePoint({ x: 500, y: 250 }, rect)).toEqual({ x: 1, y: 1 })
    expect(toRelativePoint({ x: 200, y: 100 }, rect)).toEqual({ x: 0.25, y: 0.25 })
  })

  it('枠の外は null', () => {
    expect(toRelativePoint({ x: 99, y: 100 }, rect)).toBeNull()
    expect(toRelativePoint({ x: 200, y: 251 }, rect)).toBeNull()
  })

  it('枠の幅・高さが 0 なら null', () => {
    expect(
      toRelativePoint({ x: 100, y: 50 }, { left: 100, top: 50, width: 0, height: 0 }),
    ).toBeNull()
  })
})
