import { describe, expect, it } from 'vitest'
import { LEVEL_SETTINGS } from './constants'
import { CONFLICTING_PAIRS, PICTURE_ITEMS } from './data'

describe('PICTURE_ITEMS', () => {
  it('ID・名前・絵文字が重ならない', () => {
    for (const key of ['id', 'name', 'emoji'] as const) {
      expect(new Set(PICTURE_ITEMS.map((item) => item[key])).size).toBe(PICTURE_ITEMS.length)
    }
  })

  it('名前はひらがなだけで、3 文字以内', () => {
    for (const { name } of PICTURE_ITEMS) expect(name).toMatch(/^[ぁ-んー]{1,3}$/)
  })
})

describe('CONFLICTING_PAIRS', () => {
  const ids = PICTURE_ITEMS.map((item) => item.id)

  it('どの ID も絵の一覧にあり、同じ絵どうしの組がない', () => {
    for (const [a, b] of CONFLICTING_PAIRS) {
      expect(ids).toContain(a)
      expect(ids).toContain(b)
      expect(a).not.toBe(b)
    }
  })

  it('どの組にも入らない絵が、前の問題の絵を除いても足りるだけある', () => {
    const conflicting = new Set(CONFLICTING_PAIRS.flat())
    const free = ids.filter((id) => !conflicting.has(id))
    expect(free.length).toBeGreaterThanOrEqual(LEVEL_SETTINGS.hard.pairs * 2)
  })
})
