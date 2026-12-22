import { describe, expect, it } from 'vitest'
import { appendDigit, deleteLastDigit, KEYPAD_DIGIT_ROWS, parseDigits } from './numberInput'

describe('appendDigit', () => {
  it('数字を右に 1 けたずつ足す', () => {
    expect(appendDigit('', 2, 4)).toBe('2')
    expect(appendDigit('2', 7, 4)).toBe('27')
    expect(appendDigit('27', 0, 4)).toBe('270')
  })

  it('空のときに 0 を押しても入らない（先頭の 0 は入れない）', () => {
    expect(appendDigit('', 0, 4)).toBe('')
  })

  it('けた数の上限に達したら、それ以上は入らない', () => {
    expect(appendDigit('1000', 5, 4)).toBe('1000')
    expect(appendDigit('', 3, 1)).toBe('3')
    expect(appendDigit('3', 4, 1)).toBe('3')
  })

  it('0〜9 の整数でない数字は RangeError', () => {
    expect(() => appendDigit('', -1, 4)).toThrow(RangeError)
    expect(() => appendDigit('', 10, 4)).toThrow(RangeError)
    expect(() => appendDigit('', 1.5, 4)).toThrow(RangeError)
  })
})

describe('deleteLastDigit', () => {
  it('最後の 1 けたを消す', () => {
    expect(deleteLastDigit('270')).toBe('27')
    expect(deleteLastDigit('2')).toBe('')
  })

  it('空ならそのまま', () => {
    expect(deleteLastDigit('')).toBe('')
  })
})

describe('parseDigits', () => {
  it('空なら null、数字だけなら数にする', () => {
    expect(parseDigits('')).toBeNull()
    expect(parseDigits('270')).toBe(270)
    expect(parseDigits('1000')).toBe(1000)
  })

  it('数字以外を含むときは null', () => {
    expect(parseDigits('12a')).toBeNull()
    expect(parseDigits('-1')).toBeNull()
    expect(parseDigits('1.5')).toBeNull()
  })
})

describe('KEYPAD_DIGIT_ROWS', () => {
  it('電卓と同じ並び（上から 7 8 9／4 5 6／1 2 3）', () => {
    expect(KEYPAD_DIGIT_ROWS).toEqual([
      [7, 8, 9],
      [4, 5, 6],
      [1, 2, 3],
    ])
  })
})
