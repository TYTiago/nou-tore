import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIFFERENCE_COUNT_RANGE } from './constants'
import { PUZZLES } from './data'
import { findDifferenceAt } from './logic'
import type { SpotLevelId } from './types'

/** 組ごとのちがいの数（docs/requirements/spot-the-difference.md の 10 章） */
const EXPECTED_COUNTS: Readonly<Record<string, number>> = {
  'easy-1': 3,
  'easy-2': 3,
  'easy-3': 3,
  'easy-4': 3,
  'easy-5': 5,
  'easy-6': 3,
  'easy-7': 4,
  'easy-8': 4,
  'easy-9': 3,
  'easy-10': 3,
  'easy-11': 4,
  'easy-12': 3,
  'easy-13': 5,
  'easy-14': 5,
  'easy-15': 3,
  'easy-16': 4,
  'easy-17': 3,
  'easy-18': 3,
  'easy-19': 3,
  'easy-20': 3,
  'easy-21': 3,
  'easy-22': 3,
  'easy-23': 5,
  'easy-24': 3,
  'normal-1': 5,
  'normal-2': 5,
  'normal-3': 5,
  'normal-4': 6,
  'normal-5': 6,
  'normal-6': 5,
  'normal-7': 6,
  'normal-8': 5,
  'normal-9': 5,
  'normal-10': 5,
  'normal-11': 5,
  'normal-12': 6,
  'normal-13': 5,
  'normal-14': 6,
  'normal-15': 5,
  'normal-16': 5,
  'normal-17': 5,
  'normal-18': 5,
  'normal-19': 6,
  'normal-20': 5,
  'normal-21': 5,
  'normal-22': 5,
  'normal-23': 5,
  'normal-24': 5,
  'hard-1': 7,
  'hard-2': 7,
  'hard-3': 9,
  'hard-4': 8,
  'hard-5': 8,
  'hard-6': 12,
  'hard-7': 11,
  'hard-8': 10,
  'hard-9': 8,
  'hard-10': 7,
  'hard-11': 7,
  'hard-12': 9,
  'hard-13': 11,
  'hard-14': 9,
  'hard-15': 11,
  'hard-16': 10,
  'hard-17': 10,
  'hard-18': 8,
  'hard-19': 8,
  'hard-20': 9,
  'hard-21': 10,
  'hard-22': 11,
  'hard-23': 9,
  'hard-24': 7,
}

/** 1 レベルの組の数 */
const PUZZLES_PER_LEVEL = 24

// テストはプロジェクトの直下で動く（jsdom の環境では import.meta.url がファイルの URL にならないため）
const PUBLIC_DIR = resolve(process.cwd(), 'public')

describe('PUZZLES（問題データ）', () => {
  it('各レベル 24 組ある', () => {
    for (const level of ['easy', 'normal', 'hard'] as const satisfies readonly SpotLevelId[]) {
      expect(PUZZLES.filter((p) => p.level === level)).toHaveLength(PUZZLES_PER_LEVEL)
    }
  })

  it('組の ID が重ならず、ID がレベルで始まる', () => {
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
    for (const p of PUZZLES) expect(p.id.startsWith(`${p.level}-`)).toBe(true)
  })

  // 条件に合わない組・ちがいを一覧にして比べる（失敗したときに、どれが合わないかがわかるように）

  it('ちがいの数が要件書の数と同じで、レベルの範囲に入る', () => {
    expect(PUZZLES.map((p) => p.id).sort()).toEqual(Object.keys(EXPECTED_COUNTS).sort())
    const wrong = PUZZLES.filter((p) => {
      const count = p.differences.length
      const { min, max } = DIFFERENCE_COUNT_RANGE[p.level]
      return count !== EXPECTED_COUNTS[p.id] || count < min || count > max
    }).map((p) => `${p.id}（${p.differences.length}）`)
    expect(wrong).toEqual([])
  })

  it('組の中でちがいの ID が重ならない', () => {
    const wrong = PUZZLES.filter(
      (p) => new Set(p.differences.map((d) => d.id)).size !== p.differences.length,
    ).map((p) => p.id)
    expect(wrong).toEqual([])
  })

  it('ちがいの範囲が絵の中（0〜1）にあり、幅・高さが 0 より大きい', () => {
    const wrong = PUZZLES.flatMap((p) =>
      p.differences
        .filter(
          ({ area }) =>
            area.width <= 0 ||
            area.height <= 0 ||
            area.x < 0 ||
            area.y < 0 ||
            area.x + area.width > 1 ||
            area.y + area.height > 1,
        )
        .map((d) => `${p.id} ${d.id}`),
    )
    expect(wrong).toEqual([])
  })

  it('どのちがいも、その物の真ん中をタップすると見つかる（重なっていても見つけられる）', () => {
    const wrong = PUZZLES.flatMap((p) =>
      p.differences
        .filter((d) => {
          const center = { x: d.area.x + d.area.width / 2, y: d.area.y + d.area.height / 2 }
          return findDifferenceAt(p.differences, center)?.id !== d.id
        })
        .map((d) => `${p.id} ${d.id}（${d.label}）`),
    )
    expect(wrong).toEqual([])
  })

  it('A・B の画像ファイルが public/ にあり、画像の大きさが正の整数', () => {
    const missing = PUZZLES.flatMap((p) => [p.imageA, p.imageB]).filter(
      (path) => !existsSync(resolve(PUBLIC_DIR, path)),
    )
    expect(missing).toEqual([])
    const wrongSize = PUZZLES.filter(
      (p) =>
        !Number.isInteger(p.width) || p.width <= 0 || !Number.isInteger(p.height) || p.height <= 0,
    ).map((p) => p.id)
    expect(wrongSize).toEqual([])
  })
})
