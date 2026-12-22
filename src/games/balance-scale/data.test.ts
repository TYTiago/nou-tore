import { describe, expect, it } from 'vitest'
import { BALANCE_ITEMS } from './data'

/** 幅 360px の画面で、丸い絵の下に名前が 1 行で入る文字数 */
const MAX_NAME_LENGTH = 5

describe('BALANCE_ITEMS', () => {
  it('名前はひらがなだけで、5 文字以内', () => {
    for (const { name } of BALANCE_ITEMS) {
      expect(name).toMatch(/^[ぁ-んー]+$/)
      expect(name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH)
    }
  })

  it('ID・名前・絵文字が重ならない', () => {
    for (const key of ['id', 'name', 'emoji'] as const) {
      expect(new Set(BALANCE_ITEMS.map((item) => item[key])).size).toBe(BALANCE_ITEMS.length)
    }
  })

  it('重い順に並んでいる', () => {
    const weights = BALANCE_ITEMS.map((item) => item.weight)
    expect(weights).toEqual([...weights].sort((a, b) => b - a))
  })

  it('重さは 0 より大きく、同じ重さの物がない', () => {
    for (const { weight } of BALANCE_ITEMS) expect(weight).toBeGreaterThan(0)
    expect(new Set(BALANCE_ITEMS.map((item) => item.weight)).size).toBe(BALANCE_ITEMS.length)
  })
})
