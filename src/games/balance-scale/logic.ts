import { createQuestionRun } from '@/utils/questionRun'
import { pickOne, shuffle, type RandomFn } from '@/utils/random'
import type { Point, Rect } from '@/utils/pointer'
import { BALANCE_ITEMS } from './data'
import type {
  BalanceItem,
  BalanceLevelId,
  BalancePair,
  BalanceQuestion,
  BalanceSide,
  BalanceState,
  PanPlace,
} from './types'

/** レベルごとの、重いほうが軽いほうの何倍か（min 以上・max 未満） */
export const LEVEL_RATIOS: Readonly<
  Record<BalanceLevelId, { readonly min: number; readonly max: number }>
> = {
  easy: { min: 100, max: Infinity },
  normal: { min: 10, max: 100 },
  hard: { min: 3, max: 10 },
}

/** 重い物を置く皿 */
export const HEAVY_SIDE: BalanceSide = 'right'

/** 出題数の上限。これより多いと、条件を守る並びを探しきれないことがある */
export const MAX_QUESTION_COUNT = 15

/** 1 回のプレイで同じ物を出してよい回数 */
export const MAX_ITEM_USES = 3

/** 置き場で、重い物が同じ側に続いてよい数（3 問続けない） */
export const MAX_SAME_SIDE_IN_A_ROW = 2

/** 1 つだけのっているときの傾き（2 つのっているときを 1 とする） */
export const FIRST_TILT = 0.5

/** 皿の当たり判定を、置く場所の外へ広げる量（px） */
export const DROP_MARGIN_PX = 24

export function toBalanceLevel(level: string | null): BalanceLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** レベルで出せる組をすべて挙げる */
export function listPairs(level: BalanceLevelId): BalancePair[] {
  const { min, max } = LEVEL_RATIOS[level]
  // 重さが近い組では、種類によって重さが逆になりうる物を使わない
  const items = BALANCE_ITEMS.filter((item) => level !== 'hard' || !item.variable)
  return items.flatMap((heavier) =>
    items
      .filter((lighter) => {
        const ratio = heavier.weight / lighter.weight
        return ratio >= min && ratio < max
      })
      .map((lighter) => ({ heavier, lighter })),
  )
}

function itemsOf(pair: BalancePair): readonly BalanceItem[] {
  return [pair.heavier, pair.lighter]
}

/**
 * 候補を前から順に試し、chosen のあとに続けて count 組になるまで選ぶ。行きづまったら 1 つ前に戻る。
 * 同じ組は 1 回、同じ物は MAX_ITEM_USES 回まで。直前の組と同じ物は続けて出さない。
 */
function choosePairs(
  candidates: readonly BalancePair[],
  count: number,
  chosen: readonly BalancePair[] = [],
): readonly BalancePair[] | null {
  if (chosen.length === count) return chosen
  const used = chosen.flatMap(itemsOf)
  const previous = chosen.slice(-1).flatMap(itemsOf)
  for (const pair of candidates) {
    const allowed =
      !chosen.includes(pair) &&
      itemsOf(pair).every(
        (item) =>
          !previous.includes(item) && used.filter((other) => other === item).length < MAX_ITEM_USES,
      )
    if (!allowed) continue
    const result = choosePairs(candidates, count, [...chosen, pair])
    if (result) return result
  }
  return null
}

/** 置き場で重い物を出す側。同じ側が MAX_SAME_SIDE_IN_A_ROW をこえて続かないようにする */
function pickTraySide(previous: readonly BalanceSide[], random: RandomFn): BalanceSide {
  const recent = previous.slice(-MAX_SAME_SIDE_IN_A_ROW)
  const sides: readonly BalanceSide[] = ['left', 'right']
  return pickOne(
    sides.filter(
      (side) => recent.length < MAX_SAME_SIDE_IN_A_ROW || recent.some((other) => other !== side),
    ),
    random,
  )
}

/** count 問の問題を作る */
export function generateQuestions(
  level: BalanceLevelId,
  count: number,
  random: RandomFn = Math.random,
): BalanceQuestion[] {
  const pairs =
    Number.isInteger(count) && count >= 0 && count <= MAX_QUESTION_COUNT
      ? choosePairs(shuffle(listPairs(level), random), count)
      : null
  if (!pairs) throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)

  const heavySides: BalanceSide[] = []
  return pairs.map(({ heavier, lighter }) => {
    const side = pickTraySide(heavySides, random)
    heavySides.push(side)
    return { heavier, lighter, tray: side === 'left' ? [heavier, lighter] : [lighter, heavier] }
  })
}

/** 「何問とけるか」のように 15 問より多くても作れるようにしたもの。同じ問題は続けて出さない */
export function generateRun(
  level: BalanceLevelId,
  count: number,
  random: RandomFn = Math.random,
): BalanceQuestion[] {
  return createQuestionRun({
    count,
    createBatch: (size) => generateQuestions(level, size, random),
    keyOf: ({ heavier, lighter }) => `${heavier.id}:${lighter.id}`,
    unique: true,
  })
}

export function createEmptyState(): BalanceState {
  return { pans: { left: null, right: null }, selected: null }
}

/** 物を選ぶ。選んでいる物なら、選ぶのをやめる */
export function toggleSelect(state: BalanceState, itemId: string): BalanceState {
  return { ...state, selected: state.selected === itemId ? null : itemId }
}

/** 物を皿から外して置き場に戻し、選んだ状態も解除する */
export function returnToTray(state: BalanceState, itemId: string): BalanceState {
  const { left, right } = state.pans
  return {
    pans: { left: left === itemId ? null : left, right: right === itemId ? null : right },
    selected: null,
  }
}

/** 物を皿に置く。ほかの物がのっている皿には置けず、置き場に戻る */
export function placeItem(state: BalanceState, itemId: string, side: BalanceSide): BalanceState {
  const returned = returnToTray(state, itemId)
  if (returned.pans[side] !== null) return returned
  return { ...returned, pans: { ...returned.pans, [side]: itemId } }
}

export function isComplete({ pans }: BalanceState): boolean {
  return pans.left !== null && pans.right !== null
}

/** 重いほうが右、軽いほうが左の皿にあるか */
export function isCorrect(question: BalanceQuestion, state: BalanceState): boolean {
  return isComplete(state) && state.pans[HEAVY_SIDE] === question.heavier.id
}

/**
 * てんびんの傾き（-1〜1。正の値は右が下がる）。
 * 1 つだけのときは、どちらの物でも同じ量にする（重さの手がかりにしない）
 */
export function tiltOf(question: BalanceQuestion, state: BalanceState): number {
  const { left, right } = state.pans
  if (left === null && right === null) return 0
  if (isComplete(state)) return right === question.heavier.id ? 1 : -1
  return right === null ? -FIRST_TILT : FIRST_TILT
}

function isInside(rect: Rect, point: Point, margin: number): boolean {
  return (
    point.x >= rect.left - margin &&
    point.x <= rect.left + rect.width + margin &&
    point.y >= rect.top - margin &&
    point.y <= rect.top + rect.height + margin
  )
}

function distanceToCenter(rect: Rect, point: Point): number {
  return Math.hypot(point.x - (rect.left + rect.width / 2), point.y - (rect.top + rect.height / 2))
}

/**
 * 離した位置から、置く皿を決める。どちらの皿でもなければ null。
 * 動かしている物は指より上に出るので、物の中心と指の位置のどちらかが皿に入っていればよい。
 * origin は置き場での元の場所（皿から動かしたときは null）。指がまだその上なら、手の震えとみなして置かない。
 */
export function resolvePan(
  center: Point,
  finger: Point,
  origin: Rect | null,
  pans: readonly PanPlace[],
  margin: number,
): BalanceSide | null {
  if (origin && isInside(origin, finger, 0)) return null
  const [nearest] = pans
    .filter(({ rect }) => isInside(rect, center, margin) || isInside(rect, finger, margin))
    .sort((a, b) => distanceToCenter(a.rect, center) - distanceToCenter(b.rect, center))
  return nearest?.side ?? null
}
