import { describe, expect, it } from 'vitest'
import { findNearestTarget, movedBeyond } from './pointer'

describe('movedBeyond', () => {
  const start = { x: 100, y: 100 }

  it('しきい値ちょうどまではタップ扱い（false）', () => {
    expect(movedBeyond(start, { x: 100, y: 100 }, 16)).toBe(false)
    expect(movedBeyond(start, { x: 116, y: 100 }, 16)).toBe(false)
    expect(movedBeyond(start, { x: 100, y: 84 }, 16)).toBe(false)
  })

  it('しきい値を超えたら true（斜めの移動は距離で判定）', () => {
    expect(movedBeyond(start, { x: 117, y: 100 }, 16)).toBe(true)
    expect(movedBeyond(start, { x: 112, y: 112 }, 16)).toBe(true)
    expect(movedBeyond(start, { x: 110, y: 110 }, 16)).toBe(false)
  })
})

describe('findNearestTarget', () => {
  const rect = (left: number, top: number, width: number, height: number) => ({
    left,
    top,
    width,
    height,
  })

  const targets = [
    { key: 'a', rect: rect(0, 0, 100, 100) },
    { key: 'b', rect: rect(200, 0, 100, 100) },
  ]

  it('枠の中にある枠を返す', () => {
    expect(findNearestTarget({ x: 50, y: 50 }, targets, 80)).toBe('a')
    expect(findNearestTarget({ x: 299, y: 99 }, targets, 80)).toBe('b')
  })

  it('枠の外なら、中心が maxDistance 以内で最も近い枠を返す', () => {
    expect(findNearestTarget({ x: 170, y: 50 }, targets, 80)).toBe('b')
    expect(findNearestTarget({ x: 120, y: 50 }, targets, 80)).toBe('a')
  })

  it('どの枠の中心からも maxDistance より遠ければ null', () => {
    expect(findNearestTarget({ x: 150, y: 300 }, targets, 80)).toBeNull()
  })

  it('枠の中にあれば、ほかの枠の中心のほうが近くても、中にある枠を優先する', () => {
    const big = { key: 'big', rect: rect(0, 0, 200, 200) }
    const small = { key: 'small', rect: rect(205, 0, 20, 20) }
    expect(findNearestTarget({ x: 195, y: 15 }, [big, small], 80)).toBe('big')
  })

  it('中心からちょうど maxDistance なら含める', () => {
    const onlyA = [{ key: 'a', rect: rect(0, 0, 100, 100) }]
    expect(findNearestTarget({ x: 150, y: 50 }, onlyA, 100)).toBe('a')
    expect(findNearestTarget({ x: 150, y: 50 }, onlyA, 99.9)).toBeNull()
  })

  it('枠の線の上は枠の中とみなす', () => {
    expect(findNearestTarget({ x: 100, y: 100 }, targets, 0)).toBe('a')
  })

  it('枠が 0 件なら null', () => {
    expect(findNearestTarget({ x: 0, y: 0 }, [], 80)).toBeNull()
  })
})
