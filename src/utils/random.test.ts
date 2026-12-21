import { describe, expect, it } from 'vitest'
import { createSeededRandom, pickOne, randomInt, sample, shuffle } from './random'

describe('createSeededRandom', () => {
  it('同じシードなら同じ数列を返す', () => {
    const a = createSeededRandom(42)
    const b = createSeededRandom(42)
    for (let i = 0; i < 10; i++) expect(a()).toBe(b())
  })

  it('0 以上 1 未満の数を返す', () => {
    const random = createSeededRandom(1)
    for (let i = 0; i < 1000; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('randomInt', () => {
  it('min 以上 max 以下の整数を返し、両端も出る', () => {
    const random = createSeededRandom(7)
    const seen = new Set<number>()
    for (let i = 0; i < 1000; i++) {
      const value = randomInt(1, 3, random)
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(1)
      expect(value).toBeLessThanOrEqual(3)
      seen.add(value)
    }
    expect([...seen].sort()).toEqual([1, 2, 3])
  })

  it('乱数が 1 に限りなく近くても max を超えない', () => {
    expect(randomInt(0, 9, () => 0.9999999)).toBe(9)
  })

  it('min > max のときはエラー', () => {
    expect(() => randomInt(5, 1)).toThrow(RangeError)
  })
})

describe('shuffle', () => {
  it('要素の数と中身が変わらず、元の配列を変更しない', () => {
    const original = [1, 2, 3, 4, 5] as const
    for (let seed = 1; seed <= 20; seed++) {
      const result = shuffle(original, createSeededRandom(seed))
      expect([...result].sort()).toEqual([1, 2, 3, 4, 5])
    }
    expect(original).toEqual([1, 2, 3, 4, 5])
  })

  it('空の配列・1 件の配列も扱える', () => {
    expect(shuffle([])).toEqual([])
    expect(shuffle(['あ'])).toEqual(['あ'])
  })
})

describe('pickOne', () => {
  it('配列の中から選ぶ', () => {
    const items = ['あ', 'い', 'う']
    for (let seed = 1; seed <= 20; seed++) {
      expect(items).toContain(pickOne(items, createSeededRandom(seed)))
    }
  })

  it('空の配列のときはエラー', () => {
    expect(() => pickOne([])).toThrow(RangeError)
  })
})

describe('sample', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

  it('指定した数を、重ならないように元の配列から選ぶ', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const picked = sample(items, 4, createSeededRandom(seed))
      expect(picked).toHaveLength(4)
      expect(new Set(picked).size).toBe(4)
      for (const value of picked) expect(items).toContain(value)
    }
  })

  it('0 個と全部を選べる', () => {
    expect(sample(items, 0, createSeededRandom(1))).toEqual([])
    const all = sample(items, items.length, createSeededRandom(1))
    expect([...all].sort((a, b) => a - b)).toEqual([...items])
  })

  it('元の配列を書き換えない', () => {
    const source = [1, 2, 3, 4]
    sample(source, 2, createSeededRandom(3))
    expect(source).toEqual([1, 2, 3, 4])
  })

  it('乱数がいつも同じ値でも重ならない', () => {
    for (const random of [() => 0, () => 0.9999999]) {
      const picked = sample(items, 5, random)
      expect(new Set(picked).size).toBe(5)
    }
  })

  it('同じシードなら同じ結果、シードが変われば結果も変わる', () => {
    expect(sample(items, 5, createSeededRandom(9))).toEqual(sample(items, 5, createSeededRandom(9)))
    const results = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      results.add(sample(items, 5, createSeededRandom(seed)).join(','))
    }
    expect(results.size).toBeGreaterThan(1)
  })

  it('個数が負・小数・配列より多いときは RangeError', () => {
    expect(() => sample(items, -1)).toThrow(RangeError)
    expect(() => sample(items, 1.5)).toThrow(RangeError)
    expect(() => sample(items, items.length + 1)).toThrow(RangeError)
  })
})
