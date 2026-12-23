import { describe, expect, it } from 'vitest'
import {
  formatSeconds,
  formatTiming,
  remainingRatio,
  steppedRatio,
  toWholeSeconds,
} from './playTime'

describe('formatSeconds', () => {
  it('秒・分・分と秒を、読みやすい文字にする', () => {
    const cases: [number, string][] = [
      [0, '0秒'],
      [30, '30秒'],
      [59, '59秒'],
      [60, '1分'],
      [85, '1分25秒'],
      [300, '5分'],
    ]
    for (const [seconds, text] of cases) expect(formatSeconds(seconds)).toBe(text)
  })
})

describe('toWholeSeconds', () => {
  it('1 秒より細かい数を切り捨てる', () => {
    expect(toWholeSeconds(999)).toBe(0)
    expect(toWholeSeconds(1000)).toBe(1)
    expect(toWholeSeconds(85_999)).toBe(85)
  })
})

describe('remainingRatio', () => {
  it('残りの割合を 0〜1 で返す', () => {
    expect(remainingRatio(0, 30_000)).toBe(1)
    expect(remainingRatio(15_000, 30_000)).toBe(0.5)
    expect(remainingRatio(30_000, 30_000)).toBe(0)
    expect(remainingRatio(40_000, 30_000)).toBe(0)
  })
})

describe('steppedRatio', () => {
  it('10% きざみに切り上げる', () => {
    expect(steppedRatio(1)).toBe(1)
    expect(steppedRatio(0.91)).toBe(1)
    expect(steppedRatio(0.9)).toBe(0.9)
    expect(steppedRatio(0.01)).toBe(0.1)
    expect(steppedRatio(0)).toBe(0)
  })
})

describe('formatTiming', () => {
  it('モードごとの時間を文字にする。出すものがなければ空にする', () => {
    expect(formatTiming({ id: 'normal' })).toBe('')
    expect(formatTiming({ id: 'sprint', limitSeconds: 30 })).toBe('30秒')
    expect(formatTiming({ id: 'limit', limitSeconds: 180 })).toBe('時間内にとく 3分')
    expect(formatTiming({ id: 'measure', elapsedSeconds: 85 })).toBe('1分25秒')
    expect(formatTiming({ id: 'measure', elapsedSeconds: null })).toBe('')
  })
})
