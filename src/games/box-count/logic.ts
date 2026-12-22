import type { AttemptOutcome } from '@/types/game'
import { pickOne, randomInt, shuffle, type RandomFn } from '@/utils/random'
import { analyzeVisibility, areTopsFullyVisible, listBoxes } from './geometry'
import type { BoxCountLevelId, BoxCountLevelRule, BoxCountQuestion, StackHeights } from './types'

export { listBoxes }

/** 1 問あたりの回答の回数 */
const MAX_ATTEMPTS = 2
/** こたえ欄に入れられるけた数（答えの最大は 15） */
export const MAX_ANSWER_DIGITS = 2
/** こたえ欄の単位 */
export const ANSWER_UNIT = 'こ'
/** 1 問の積み方をランダムに作り直す回数の上限 */
const MAX_GENERATE_TRIES = 100

export const LEVEL_RULES: Readonly<Record<BoxCountLevelId, BoxCountLevelRule>> = {
  easy: {
    floorWidth: 3,
    floorDepth: 2,
    maxHeight: 2,
    minBoxes: 3,
    maxBoxes: 6,
    hidden: 'none',
    minTallest: 1,
  },
  normal: {
    floorWidth: 3,
    floorDepth: 3,
    maxHeight: 2,
    minBoxes: 5,
    maxBoxes: 10,
    hidden: 'required',
    minTallest: 2,
  },
  hard: {
    floorWidth: 4,
    floorDepth: 3,
    maxHeight: 3,
    minBoxes: 8,
    maxBoxes: 15,
    hidden: 'required',
    minTallest: 3,
  },
}

/** props の level をこのゲームのレベルにする（知らない ID・null は easy） */
export function toBoxCountLevel(level: string | null): BoxCountLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** 箱の数（かくれた箱を含む） */
export function countBoxes(heights: StackHeights): number {
  return heights.flat().reduce((sum, height) => sum + height, 0)
}

/** 段ごとの箱の数（[1だんめ, 2だんめ, …]。いちばん高い段まで） */
export function layerCounts(heights: StackHeights): number[] {
  const columns = heights.flat()
  return Array.from(
    { length: Math.max(0, ...columns) },
    (_, z) => columns.filter((height) => height > z).length,
  )
}

interface Cell {
  readonly x: number
  readonly y: number
}

/** 上下左右のとなりのます目（床の外も含む） */
function neighborsOf({ x, y }: Cell): readonly Cell[] {
  return [
    { x: x - 1, y },
    { x: x + 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
  ]
}

/** 箱のあるます目 */
function occupiedCells(heights: StackHeights): Cell[] {
  return heights.flatMap((row, y) => row.flatMap((height, x) => (height > 0 ? [{ x, y }] : [])))
}

/** 箱のあるます目が、上下左右でつながって 1 つのかたまりか */
export function isConnected(heights: StackHeights): boolean {
  const cells = occupiedCells(heights)
  const [first] = cells
  if (!first) return false
  const keyOf = ({ x, y }: Cell) => `${x},${y}`
  const rest = new Set(cells.map(keyOf))
  rest.delete(keyOf(first))
  const queue = [first]
  for (let cell = queue.pop(); cell; cell = queue.pop()) {
    for (const next of neighborsOf(cell)) {
      if (rest.delete(keyOf(next))) queue.push(next)
    }
  }
  return rest.size === 0
}

/** 同じ積み方を見分ける文字列。箱のある範囲だけを切り出すので、床の上でずらしただけなら同じになる */
export function stackKey(heights: StackHeights): string {
  const cells = occupiedCells(heights)
  const xs = cells.map((cell) => cell.x)
  const ys = cells.map((cell) => cell.y)
  return heights
    .slice(Math.min(...ys), Math.max(...ys) + 1)
    .map((row) => row.slice(Math.min(...xs), Math.max(...xs) + 1).join(','))
    .join('/')
}

/**
 * 手前・右・右手前の列が高いと、上の面が隠れる。その列があるか
 * （見え方をくわしく計算する前に、だめな積み方を軽く見分ける）
 */
function hidesTopBehind(heights: StackHeights, { x, y }: Cell, height: number): boolean {
  const behind = [heights[y]?.[x - 1], heights[y + 1]?.[x], heights[y + 1]?.[x - 1]]
  return behind.some((other) => other !== undefined && other > 0 && other < height)
}

/** 積み方がレベルの条件をすべて満たすか（重い見え方の計算は最後にする） */
export function checkStack(heights: StackHeights, rule: BoxCountLevelRule): boolean {
  if (heights.length !== rule.floorDepth) return false
  if (heights.some((row) => row.length !== rule.floorWidth)) return false
  const columns = heights.flat()
  if (columns.some((height) => height < 0 || height > rule.maxHeight)) return false
  const count = countBoxes(heights)
  if (count < rule.minBoxes || count > rule.maxBoxes) return false
  if (Math.max(...columns) < rule.minTallest) return false
  if (!isConnected(heights)) return false
  if (
    heights.some((row, y) => row.some((height, x) => hidesTopBehind(heights, { x, y }, height)))
  ) {
    return false
  }
  if (!areTopsFullyVisible(heights)) return false
  const { hidden, ambiguous } = analyzeVisibility(heights)
  if (ambiguous.length > 0) return false
  return rule.hidden === 'required' ? hidden.length > 0 : hidden.length === 0
}

/** 各問題の箱の数。範囲の数がすべて出るまで、同じ数をくり返さない */
export function answerSequence(level: BoxCountLevelId, count: number, random: RandomFn): number[] {
  const { minBoxes, maxBoxes } = LEVEL_RULES[level]
  const range = Array.from({ length: maxBoxes - minBoxes + 1 }, (_, i) => minBoxes + i)
  const result: number[] = []
  while (result.length < count) result.push(...shuffle(range, random))
  return result.slice(0, count)
}

/**
 * 箱を 1 つずつ足して、target 個の積み方を作る。奥の列の上の面を隠す所には積まない
 * （条件に合う積み方ができやすいように。すべての条件は checkStack で調べる）
 */
export function growStack(rule: BoxCountLevelRule, target: number, random: RandomFn): StackHeights {
  const heights = Array.from({ length: rule.floorDepth }, () =>
    Array.from({ length: rule.floorWidth }, () => 0),
  )
  const cells = heights.flatMap((row, y) => row.map((_, x): Cell => ({ x, y })))
  const heightAt = ({ x, y }: Cell) => heights[y]?.[x] ?? 0
  const addBox = (cell: Cell) => {
    const row = heights[cell.y]
    if (row) row[cell.x] = heightAt(cell) + 1
  }
  addBox(pickOne(cells, random))

  for (let placed = 1; placed < target; placed++) {
    // 箱のあるます目の上（高さの上限まで）か、そのとなりの空いたます目に足す
    const candidates = cells.filter((cell) => {
      const height = heightAt(cell)
      if (height === 0) return neighborsOf(cell).some((neighbor) => heightAt(neighbor) > 0)
      return height < rule.maxHeight && !hidesTopBehind(heights, cell, height + 1)
    })
    if (candidates.length === 0) break
    addBox(pickOne(candidates, random))
  }
  return heights
}

/** ます目の高さを 1 列に並べたものを、手前から奥への行に分ける */
function toRows(cells: readonly number[], { floorWidth, floorDepth }: BoxCountLevelRule) {
  return Array.from({ length: floorDepth }, (_, y) =>
    cells.slice(y * floorWidth, (y + 1) * floorWidth),
  )
}

/** すべての積み方の数（ます目ごとの高さの組み合わせ） */
function stackTotal({ floorWidth, floorDepth, maxHeight }: BoxCountLevelRule): number {
  return (maxHeight + 1) ** (floorWidth * floorDepth)
}

/**
 * 積み方を start 番目から順にすべて調べ、条件を満たし、まだ使っていない最初のものを返す。
 * ランダムに作って見つからないときのためのもの（ふつうの乱数ではほとんど使わない）
 */
export function findStackByScan(
  rule: BoxCountLevelRule,
  target: number,
  usedKeys: ReadonlySet<string>,
  start: number,
): StackHeights | null {
  const total = stackTotal(rule)
  const base = rule.maxHeight + 1
  const cells = Array.from(
    { length: rule.floorWidth * rule.floorDepth },
    (_, i) => Math.floor(start / base ** i) % base,
  )
  let sum = cells.reduce((acc, height) => acc + height, 0)
  for (let i = 0; i < total; i++) {
    // 箱の数が合わないものは、すぐ飛ばす
    if (sum === target) {
      // 奥の行の高さから先に変わる順にする（奥が高い積み方が条件に合いやすく、早く見つかる）
      const heights = toRows(cells, rule).reverse()
      if (!usedKeys.has(stackKey(heights)) && checkStack(heights, rule)) return heights
    }
    // 次の積み方へ（1 を足して繰り上げる。最後まで行ったら最初に戻る）
    for (let c = 0; c < cells.length; c++) {
      const height = cells[c] ?? 0
      if (height < rule.maxHeight) {
        cells[c] = height + 1
        sum++
        break
      }
      cells[c] = 0
      sum -= height
    }
  }
  return null
}

function createStack(
  rule: BoxCountLevelRule,
  target: number,
  usedKeys: ReadonlySet<string>,
  random: RandomFn,
): StackHeights {
  // 使った積み方と、条件に合わなかった積み方は、もう調べない
  const skipKeys = new Set(usedKeys)
  for (let i = 0; i < MAX_GENERATE_TRIES; i++) {
    const heights = growStack(rule, target, random)
    const key = stackKey(heights)
    if (skipKeys.has(key)) continue
    if (checkStack(heights, rule)) return heights
    skipKeys.add(key)
  }
  const found = findStackByScan(rule, target, usedKeys, randomInt(0, stackTotal(rule) - 1, random))
  if (!found) throw new RangeError(`createStack: 積み方が見つかりません（target=${target}）`)
  return found
}

/** 問題を作る。1 回のプレイの中で、同じ積み方は出さない */
export function generateQuestions(
  level: BoxCountLevelId,
  count: number,
  random: RandomFn = Math.random,
): BoxCountQuestion[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)
  }
  const rule = LEVEL_RULES[level]
  const usedKeys = new Set<string>()
  return answerSequence(level, count, random).map((answer) => {
    const heights = createStack(rule, answer, usedKeys, random)
    usedKeys.add(stackKey(heights))
    return {
      heights,
      answer,
      hiddenBoxes: analyzeVisibility(heights).hidden,
      layerCounts: layerCounts(heights),
    }
  })
}

export function isCorrect(question: BoxCountQuestion, input: number): boolean {
  return input === question.answer
}

/** 1 回分の回答を判定する（MAX_ATTEMPTS 回まで答えられる） */
export function evaluateAttempt(
  question: BoxCountQuestion,
  input: number,
  attempt: number,
): AttemptOutcome {
  if (isCorrect(question, input)) return { kind: 'correct', firstTry: attempt === 1 }
  return attempt < MAX_ATTEMPTS ? { kind: 'retry' } : { kind: 'reveal' }
}

/** 「7こ」 */
export function formatCount(count: number): string {
  return `${count}${ANSWER_UNIT}`
}

/** 「1だんめ 5こ」（layer は 1 から） */
export function formatLayerLine(layer: number, count: number): string {
  return `${layer}だんめ ${formatCount(count)}`
}
