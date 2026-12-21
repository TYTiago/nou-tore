import { describe, expect, it } from 'vitest'
import { FRUITS } from './data'

const FRUIT_COUNT = 10

describe('くだものの一覧（data.ts）', () => {
  it(`${FRUIT_COUNT} 種類ある`, () => {
    expect(FRUITS).toHaveLength(FRUIT_COUNT)
  })

  it('ID・名前・絵文字が空でない', () => {
    for (const fruit of FRUITS) {
      expect(fruit.id).toMatch(/^[a-z-]+$/)
      expect(fruit.name.length).toBeGreaterThan(0)
      expect(fruit.emoji.length).toBeGreaterThan(0)
    }
  })

  it('ID・名前・絵文字が重複しない', () => {
    expect(new Set(FRUITS.map((f) => f.id)).size).toBe(FRUITS.length)
    expect(new Set(FRUITS.map((f) => f.name)).size).toBe(FRUITS.length)
    expect(new Set(FRUITS.map((f) => f.emoji)).size).toBe(FRUITS.length)
  })
})
