/** テンキーの数字の並び（電卓と同じ。上から 7 8 9／4 5 6／1 2 3。0 は 4 段目） */
export const KEYPAD_DIGIT_ROWS = [
  [7, 8, 9],
  [4, 5, 6],
  [1, 2, 3],
] as const

const MAX_DIGIT = 9
const DIGITS_PATTERN = /^\d+$/

/**
 * 入れた数字（文字列）の右に 1 けた足す。
 * 空のときの 0 は入れない（先頭の 0 なし）。けた数が maxDigits に達していたらそのまま返す。
 */
export function appendDigit(value: string, digit: number, maxDigits: number): string {
  if (!Number.isInteger(digit) || digit < 0 || digit > MAX_DIGIT) {
    throw new RangeError(`appendDigit: 数字が正しくありません（digit=${digit}）`)
  }
  if (value === '' && digit === 0) return value
  if (value.length >= maxDigits) return value
  return `${value}${digit}`
}

/** 最後の 1 けたを消す（空ならそのまま） */
export function deleteLastDigit(value: string): string {
  return value.slice(0, -1)
}

/** 入れた数字を数にする。空・数字以外を含むときは null */
export function parseDigits(value: string): number | null {
  return DIGITS_PATTERN.test(value) ? Number(value) : null
}
