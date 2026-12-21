import { shuffle, type RandomFn } from '@/utils/random'
import { FIRST_NUMBER, LEVEL_SETTINGS, MAX_GENERATION_ATTEMPTS } from './constants'
import type {
  NumberTouchItem,
  NumberTouchLayout,
  NumberTouchLevelId,
  NumberTouchLevelSetting,
  NumberTouchQuestion,
  NumberTouchTapResult,
} from './types'

/** props の level（string | null）をレベルの型に絞る。不明なものは easy */
export function toNumberTouchLevel(level: string | null): NumberTouchLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** -1 以上 1 未満のずれ */
function randomOffset(random: RandomFn): number {
  return random() * 2 - 1
}

/** 上の段から、左から右へ読む順に比べる */
function compareReadingOrder(a: NumberTouchItem, b: NumberTouchItem): number {
  return a.row - b.row || a.col - b.col
}

/** 数字を「上の段から、左から右へ」の順に読むと 1, 2, 3 … と小さい順に並んでいれば true */
export function isReadingOrder(layout: NumberTouchLayout): boolean {
  const values = [...layout.items].sort(compareReadingOrder).map((item) => item.value)
  return values.every((value, i) => i === 0 || (values[i - 1] ?? value) < value)
}

/** すべての数字が同じマスにあれば true（ずれは比べない） */
export function isSameLayout(a: NumberTouchLayout, b: NumberTouchLayout): boolean {
  if (a.items.length !== b.items.length) return false
  return a.items.every((item, i) => {
    const other = b.items[i]
    return other !== undefined && item.col === other.col && item.row === other.row
  })
}

/**
 * 数字の配置を作る。マス目のマスをシャッフルして数字を 1 つずつ置き、マスの中のずれを決める。
 * 左上から読む順に並んだときは、数字 1 と 2 の置き場所を入れ替える
 */
export function generateLayout(
  setting: NumberTouchLevelSetting,
  random: RandomFn = Math.random,
): NumberTouchLayout {
  const { count, grid } = setting
  const isPositiveInteger = (n: number) => Number.isInteger(n) && n >= 1
  if (!isPositiveInteger(grid.cols) || !isPositiveInteger(grid.rows)) {
    throw new RangeError(
      `generateLayout: マス目が正しくありません（cols=${grid.cols}, rows=${grid.rows}）`,
    )
  }
  const cellCount = grid.cols * grid.rows
  if (!isPositiveInteger(count) || count > cellCount) {
    throw new RangeError(
      `generateLayout: 数字の数が正しくありません（count=${count}, マスの数=${cellCount}）`,
    )
  }

  const cells = shuffle(
    Array.from({ length: cellCount }, (_, i) => ({
      col: i % grid.cols,
      row: Math.floor(i / grid.cols),
    })),
    random,
  ).slice(0, count)
  const values = shuffle(
    Array.from({ length: count }, (_, i) => FIRST_NUMBER + i),
    random,
  )

  let items: NumberTouchItem[] = cells.map((cell, i) => ({
    value: values[i] ?? FIRST_NUMBER + i,
    col: cell.col,
    row: cell.row,
    dx: 0,
    dy: 0,
  }))
  if (count >= 2 && isReadingOrder({ grid, items })) {
    items = items.map((item) => {
      if (item.value === FIRST_NUMBER) return { ...item, value: FIRST_NUMBER + 1 }
      if (item.value === FIRST_NUMBER + 1) return { ...item, value: FIRST_NUMBER }
      return item
    })
  }

  return {
    grid: { ...grid },
    items: items
      .map((item) => ({ ...item, dx: randomOffset(random), dy: randomOffset(random) }))
      .sort((a, b) => a.value - b.value),
  }
}

/** count 問作る。直前の問題と同じ配置が続かないようにする */
export function generateQuestions(
  level: NumberTouchLevelId,
  count: number,
  random: RandomFn = Math.random,
): NumberTouchQuestion[] {
  const setting = LEVEL_SETTINGS[level]
  const questions: NumberTouchQuestion[] = []
  for (let i = 0; i < count; i++) {
    const prev = questions[i - 1]
    let layout = generateLayout(setting, random)
    for (let attempt = 1; prev && attempt <= MAX_GENERATION_ATTEMPTS; attempt++) {
      if (!isSameLayout(prev.layout, layout)) break
      layout = generateLayout(setting, random)
    }
    questions.push({ layout })
  }
  return questions
}

/** 数字をタップした結果。次に押す数字なら進み、最後の数字ならクリア。それ以外は何も変えない */
export function evaluateTap(
  nextNumber: number,
  total: number,
  value: number,
): NumberTouchTapResult {
  if (value !== nextNumber || value > total) return { kind: 'ignored' }
  if (value === total) return { kind: 'cleared' }
  return { kind: 'advanced', nextNumber: nextNumber + 1 }
}

/** 押した数字かどうか */
export function isTapped(value: number, nextNumber: number): boolean {
  return value < nextNumber
}
