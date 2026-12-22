import type { Point, Rect } from '@/utils/pointer'
import { pickOne, sample, shuffle, type RandomFn } from '@/utils/random'
import { LEVEL_SETTINGS, QUESTION_COUNTS } from './constants'
import {
  CATEGORY_LABELS,
  EASY_PAIRS,
  HARD_CATEGORY_SETS,
  ITEMS,
  NORMAL_CATEGORY_SETS,
} from './data'
import type {
  BoxTarget,
  CategoryId,
  CategorySet,
  ItemId,
  ItemSortLevelId,
  ItemSortQuestion,
  PutResult,
  SortState,
} from './types'

const MAX_QUESTION_COUNT = Math.max(...QUESTION_COUNTS)

/** レベル選択から渡された文字列を検証する。不正な値は やさしい にする */
export function toItemSortLevel(level: string | null): ItemSortLevelId {
  return level === 'normal' || level === 'hard' ? level : 'easy'
}

/** total 個を箱に分ける分け方（箱ごとの個数）をすべて挙げる。どの箱も min 以上・その箱の maxes 以下 */
export function listCountSplits(total: number, min: number, maxes: readonly number[]): number[][] {
  const [max, ...rest] = maxes
  if (max === undefined) return total === 0 ? [[]] : []
  const splits: number[][] = []
  for (let count = min; count <= Math.min(max, total); count++) {
    for (const others of listCountSplits(total - count, min, rest)) splits.push([count, ...others])
  }
  return splits
}

/** むずかしいの種類の組を並べる。4 通りを混ぜたものを 1 巡とし、同じ組が続かないようにくり返す */
export function orderHardSets(count: number, random: RandomFn = Math.random): CategorySet[] {
  const ordered: CategorySet[] = []
  while (ordered.length < count) {
    const round = shuffle(HARD_CATEGORY_SETS, random)
    const [first, ...others] = round
    // 巡のつなぎ目で同じ組が続くときは、先頭を最後に回す
    const repeats = first !== undefined && first === ordered.at(-1)
    ordered.push(...(repeats ? [...others, first] : round))
  }
  return ordered.slice(0, count)
}

function itemsIn(categoryId: CategoryId): ItemId[] {
  // ITEMS のキーは ItemId だけ（Object.keys の型が string[] になるため）
  return (Object.keys(ITEMS) as ItemId[]).filter((id) => ITEMS[id].category === categoryId)
}

function labelOf(target: BoxTarget): string {
  return target.kind === 'item' ? ITEMS[target.itemId].name : CATEGORY_LABELS[target.categoryId]
}

function pickItems(target: BoxTarget, count: number, random: RandomFn): ItemId[] {
  return target.kind === 'item'
    ? Array.from({ length: count }, () => target.itemId)
    : sample(itemsIn(target.categoryId), count, random)
}

/** 出題する箱の組み合わせを、問題の数だけ選ぶ */
function pickTargetSets(level: ItemSortLevelId, count: number, random: RandomFn): BoxTarget[][] {
  if (level === 'easy') {
    return sample(EASY_PAIRS, count, random).map((pair) =>
      pair.map((itemId) => ({ kind: 'item', itemId })),
    )
  }
  const sets =
    level === 'normal' ? sample(NORMAL_CATEGORY_SETS, count, random) : orderHardSets(count, random)
  return sets.map((set) => set.map((categoryId) => ({ kind: 'category', categoryId })))
}

/**
 * 問題を作る。
 * 同じ箱の組み合わせがもう一度出るとき（むずかしいだけ）は、前とちがう個数の分け方にする。
 * 個数がちがえば品物の選び方も必ず変わるので、同じ問題にならない
 */
export function generateQuestions(
  level: ItemSortLevelId,
  count: number,
  random: RandomFn = Math.random,
): ItemSortQuestion[] {
  if (!Number.isInteger(count) || count < 0 || count > MAX_QUESTION_COUNT) {
    throw new RangeError(`generateQuestions: 出題数が正しくありません（count=${count}）`)
  }
  const { pieceCount, minPerBox, maxPerBox } = LEVEL_SETTINGS[level]
  const usedSplits = new Set<string>()

  return pickTargetSets(level, count, random).map((targets) => {
    const maxes = targets.map((target) =>
      target.kind === 'item' ? maxPerBox : Math.min(maxPerBox, itemsIn(target.categoryId).length),
    )
    // 箱を並べかえる前の順（組み合わせごとに決まった順）で比べる
    const keyOf = (split: readonly number[]) =>
      `${targets.map(labelOf).join('|')}:${split.join('|')}`
    const split = pickOne(
      listCountSplits(pieceCount, minPerBox, maxes).filter((s) => !usedSplits.has(keyOf(s))),
      random,
    )
    usedSplits.add(keyOf(split))

    const boxes = shuffle(
      targets.map((target, i) => ({ target, itemIds: pickItems(target, split[i] ?? 0, random) })),
      random,
    )
    const pieces = boxes.flatMap(({ itemIds }, boxId) =>
      itemIds.map((itemId) => ({ itemId, boxId })),
    )
    return {
      boxes: boxes.map(({ target }, id) => ({ id, target, label: labelOf(target) })),
      pieces: shuffle(pieces, random).map((piece, id) => ({ id, ...piece })),
    }
  })
}

export function createInitialState(): SortState {
  return { placed: [], selected: null }
}

/** 品物を選ぶ。選んでいる品物なら、選ぶのをやめる */
export function toggleSelect(state: SortState, pieceId: number): SortState {
  if (state.placed.includes(pieceId)) return state
  return { ...state, selected: state.selected === pieceId ? null : pieceId }
}

/** 品物を箱に入れて判定する。ちがう箱なら入らない */
export function putInBox(
  question: ItemSortQuestion,
  state: SortState,
  pieceId: number,
  boxId: number,
): PutResult {
  const piece = question.pieces.find(({ id }) => id === pieceId)
  const box = question.boxes.find(({ id }) => id === boxId)
  if (!piece || !box || state.placed.includes(pieceId)) return { kind: 'ignored' }
  if (piece.boxId !== box.id) return { kind: 'wrong', state: { ...state, selected: null } }
  const placed = [...state.placed, pieceId]
  return {
    kind: placed.length === question.pieces.length ? 'cleared' : 'placed',
    state: { placed, selected: null },
  }
}

/** その箱に入った品物（入れた順） */
export function contentsOf(question: ItemSortQuestion, state: SortState, boxId: number): ItemId[] {
  return state.placed.flatMap((pieceId) => {
    const piece = question.pieces.find(({ id }) => id === pieceId)
    return piece?.boxId === boxId ? [piece.itemId] : []
  })
}

/** 枠の中（まわりの margin を含む）にあるか */
function isInside(point: Point, rect: Rect, margin = 0): boolean {
  return (
    point.x >= rect.left - margin &&
    point.x <= rect.left + rect.width + margin &&
    point.y >= rect.top - margin &&
    point.y <= rect.top + rect.height + margin
  )
}

function distanceToCenter(point: Point, rect: Rect): number {
  return Math.hypot(point.x - (rect.left + rect.width / 2), point.y - (rect.top + rect.height / 2))
}

/**
 * 離した位置の箱の key を返す。どの箱でもなければ null（元の場所に戻す）。
 * 品物は指より上にずれて見えるので、品物の中心（center）と指の位置（finger）のどちらかが箱の上ならよい。
 * 指がまだ元の場所（origin）の上なら、箱が近くても入れない（手の震えで少し動いただけで入らないように）
 */
export function resolveDropBox(
  center: Point,
  finger: Point,
  origin: Rect,
  boxes: readonly { readonly key: number; readonly rect: Rect }[],
  margin: number,
): number | null {
  if (isInside(finger, origin)) return null
  const [nearest] = boxes
    .filter(({ rect }) => isInside(center, rect, margin) || isInside(finger, rect, margin))
    .sort((a, b) => distanceToCenter(center, a.rect) - distanceToCenter(center, b.rect))
  return nearest?.key ?? null
}
