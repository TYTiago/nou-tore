import { sample, type RandomFn } from '@/utils/random'
import type { Point, Rect } from '@/utils/pointer'
import { HIT_PADDING, MAX_TSU_COUNT, MIN_HIT_HEIGHT, MIN_HIT_WIDTH } from './constants'
import { PUZZLES } from './data'
import type {
  RelativePoint,
  RelativeRect,
  SpotDifference,
  SpotLevelId,
  SpotPuzzle,
  SpotTapResult,
} from './types'

/** props の level（URL から来る文字列）をこのゲームのレベルに絞る。知らない値はやさしい */
export function toSpotLevel(level: string | null): SpotLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/**
 * そのレベルの組から count 組を重ならないように選ぶ。
 * count がそのレベルの組の数より多いときは、組の数だけ返す（各組 1 回まで）
 */
export function generateQuestions(
  level: SpotLevelId,
  count: number,
  random: RandomFn = Math.random,
  puzzles: readonly SpotPuzzle[] = PUZZLES,
): SpotPuzzle[] {
  if (!Number.isInteger(count) || count <= 0) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)
  }
  const candidates = puzzles.filter((puzzle) => puzzle.level === level)
  // 組が 1 つもないと何も出ない画面になり、先へ進めなくなるため
  if (candidates.length === 0) {
    throw new RangeError(`generateQuestions: レベル ${level} の組がありません`)
  }
  return sample(candidates, Math.min(count, candidates.length), random)
}

/** 中心を変えずに、長さを min まで広げる（[start, length] を返す） */
function widen(start: number, length: number, min: number): [number, number] {
  return length >= min ? [start, length] : [start - (min - length) / 2, min]
}

/** 絵の外（0 未満・1 より大）にはみ出す分を切る */
function clampToPicture(start: number, length: number): [number, number] {
  const from = Math.max(0, start)
  const to = Math.min(1, start + length)
  return [from, to - from]
}

/** 当たりの範囲。ちがう物を少し広げ、小さい物は最小の大きさまで広げる */
export function hitRect(area: RelativeRect): RelativeRect {
  const [x, width] = clampToPicture(
    ...widen(area.x - HIT_PADDING.x, area.width + 2 * HIT_PADDING.x, MIN_HIT_WIDTH),
  )
  const [y, height] = clampToPicture(
    ...widen(area.y - HIT_PADDING.y, area.height + 2 * HIT_PADDING.y, MIN_HIT_HEIGHT),
  )
  return { x, y, width, height }
}

/** 当たりの範囲の面積を比べるときに同じとみなす差（小数の計算の誤差） */
const SIZE_EPSILON = 1e-9

function contains(rect: RelativeRect, point: RelativePoint): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  )
}

function distanceToCenter(rect: RelativeRect, point: RelativePoint): number {
  return Math.hypot(point.x - (rect.x + rect.width / 2), point.y - (rect.y + rect.height / 2))
}

/** rect に point が入るもののうち、rect がいちばん小さいもの。大きさが同じなら中心に近いほう */
function smallestContaining(
  differences: readonly SpotDifference[],
  point: RelativePoint,
  toRect: (difference: SpotDifference) => RelativeRect,
): SpotDifference | null {
  let best: { difference: SpotDifference; size: number; distance: number } | null = null
  for (const difference of differences) {
    const rect = toRect(difference)
    if (!contains(rect, point)) continue
    const size = rect.width * rect.height
    const distance = distanceToCenter(rect, point)
    const sameSize = best !== null && Math.abs(size - best.size) <= SIZE_EPSILON
    if (!best || (!sameSize && size < best.size) || (sameSize && distance < best.distance)) {
      best = { difference, size, distance }
    }
  }
  return best?.difference ?? null
}

/**
 * point に当たるちがい。
 * 1. ちがう物そのもの（area）の中を押したら、その物（いくつもあれば小さいほう。敷物の上のバンダナなど）
 * 2. 物の外でも当たりの範囲（hitRect）の中なら、範囲の小さいほう
 *    （物そのものを優先するのは、すぐそばの小さい物の広げた範囲に、となりの物を取られないようにするため）
 */
export function findDifferenceAt(
  differences: readonly SpotDifference[],
  point: RelativePoint,
): SpotDifference | null {
  return (
    smallestContaining(differences, point, (difference) => difference.area) ??
    smallestContaining(differences, point, (difference) => hitRect(difference.area))
  )
}

/** 絵をタップした結果（引数は書き換えない） */
export function evaluateTap(
  puzzle: SpotPuzzle,
  foundIds: readonly string[],
  point: RelativePoint,
): SpotTapResult {
  const hit = findDifferenceAt(puzzle.differences, point)
  if (!hit) return { kind: 'miss' }
  if (foundIds.includes(hit.id)) return { kind: 'already', id: hit.id }
  const next = [...foundIds, hit.id]
  return {
    kind: 'found',
    id: hit.id,
    foundIds: next,
    // この組のちがいがすべて next に入っているか（関係のない ID が混ざっていても早まらない）
    cleared: puzzle.differences.every((difference) => next.includes(difference.id)),
  }
}

/** まだ見つけていないちがい（データの順）。「こたえを 見る」で印を出すのに使う */
export function remainingDifferences(
  puzzle: SpotPuzzle,
  foundIds: readonly string[],
): SpotDifference[] {
  return puzzle.differences.filter((difference) => !foundIds.includes(difference.id))
}

/** ちがいの数の書き方（「5つ」。10 からは「10こ」） */
export function formatDifferenceCount(count: number): string {
  return count <= MAX_TSU_COUNT ? `${count}つ` : `${count}こ`
}

/** 画面上の位置（px）を、絵の表示の枠に対する割合にする。枠の外・大きさ 0 の枠は null */
export function toRelativePoint(point: Point, rect: Rect): RelativePoint | null {
  if (rect.width <= 0 || rect.height <= 0) return null
  const x = (point.x - rect.left) / rect.width
  const y = (point.y - rect.top) / rect.height
  if (x < 0 || x > 1 || y < 0 || y > 1) return null
  return { x, y }
}
