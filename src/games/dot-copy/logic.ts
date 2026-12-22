import { pickOne, randomInt, type RandomFn } from '@/utils/random'
import type { Point, Rect } from '@/utils/pointer'
import {
  BOARD_MARGIN,
  LEVEL_SETTINGS,
  MAX_GENERATION_ATTEMPTS,
  SWIPE_HIT_RADIUS,
  SWIPE_SAMPLE_STEP,
} from './constants'
import type {
  Dot,
  DotCopyLevelId,
  DotCopyLevelSetting,
  DotCopyQuestion,
  Figure,
  GridPoint,
  Segment,
  TapResult,
  TraceResult,
} from './types'

const LEVEL_IDS: readonly DotCopyLevelId[] = ['easy', 'normal', 'hard']

/** props の level（文字列）をレベルの型に絞る。知らない値は easy */
export function toDotCopyLevel(level: string | null): DotCopyLevelId {
  return LEVEL_IDS.find((id) => id === level) ?? 'easy'
}

function sameDot(a: Dot, b: Dot): boolean {
  return a.col === b.col && a.row === b.row
}

/** 上下左右・ななめのとなりなら true（同じ点は false） */
export function isAdjacent(a: Dot, b: Dot): boolean {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row)) === 1
}

/** となりどうしの 2 点を結ぶ線を作る。from を row → col の順で小さいほうにする */
export function normalizeSegment(a: Dot, b: Dot): Segment {
  if (!isAdjacent(a, b)) {
    throw new RangeError(
      `normalizeSegment: となりの点ではありません（${a.col},${a.row} と ${b.col},${b.row}）`,
    )
  }
  const aFirst = a.row < b.row || (a.row === b.row && a.col < b.col)
  return aFirst ? { from: a, to: b } : { from: b, to: a }
}

/** 線を見分ける文字列（向きを問わず、同じ線なら同じ） */
export function segmentKey(segment: Segment): string {
  const { from, to } = normalizeSegment(segment.from, segment.to)
  return `${from.col},${from.row}-${to.col},${to.row}`
}

export function isDiagonal(segment: Segment): boolean {
  return segment.from.col !== segment.to.col && segment.from.row !== segment.to.row
}

/**
 * a から b がまっすぐ（横・縦・45° のななめ）なら、間の点を通るとなりどうしの線を a から順に返す。
 * 同じ点・まっすぐでない（桂馬とびなど）ときは空
 */
export function segmentsBetween(a: Dot, b: Dot): Segment[] {
  const dc = b.col - a.col
  const dr = b.row - a.row
  const steps = Math.max(Math.abs(dc), Math.abs(dr))
  const straight = dc === 0 || dr === 0 || Math.abs(dc) === Math.abs(dr)
  if (steps === 0 || !straight) return []
  const stepCol = Math.sign(dc)
  const stepRow = Math.sign(dr)
  const segments: Segment[] = []
  for (let i = 0; i < steps; i++) {
    const from = { col: a.col + stepCol * i, row: a.row + stepRow * i }
    const to = { col: from.col + stepCol, row: from.row + stepRow }
    segments.push(normalizeSegment(from, to))
  }
  return segments
}

/** まだない線だけを後ろに足した新しい配列（引数は変えない） */
export function addSegments(lines: Figure, segments: readonly Segment[]): Segment[] {
  const result = [...lines]
  const existing = new Set(lines.map(segmentKey))
  for (const segment of segments) {
    const key = segmentKey(segment)
    if (existing.has(key)) continue
    existing.add(key)
    result.push(normalizeSegment(segment.from, segment.to))
  }
  return result
}

/** 最後に引いた 1 本を除いた新しい配列 */
export function removeLastSegment(lines: Figure): Segment[] {
  return lines.slice(0, -1)
}

/** 線の集まりが同じなら true（順番・向きは問わない） */
export function isSameFigure(lines: Figure, model: Figure): boolean {
  const drawn = new Set(lines.map(segmentKey))
  const target = new Set(model.map(segmentKey))
  return drawn.size === target.size && [...target].every((key) => drawn.has(key))
}

/** 同じ形なら同じになる文字列（お手本の重なりを見分ける） */
export function figureKey(figure: Figure): string {
  return [...new Set(figure.map(segmentKey))].sort().join('|')
}

/**
 * 点をタップしたあとの状態（要件書 3.3）。
 * 選んでいない → 選ぶ／同じ点 → やめる／となり → 線を 1 本引いてタップした点を選ぶ／となりでない → 選び直す
 */
export function tapDot(selected: Dot | null, dot: Dot): TapResult {
  if (selected && sameDot(selected, dot)) return { selected: null, segments: [] }
  if (selected && isAdjacent(selected, dot)) {
    return { selected: dot, segments: [normalizeSegment(selected, dot)] }
  }
  return { selected: dot, segments: [] }
}

/** 盤の 1 辺の長さ（点の座標。点の間かく ＝ 1 と、まわりの余白） */
export function boardExtent(size: number): number {
  return size - 1 + BOARD_MARGIN * 2
}

/** 画面上の位置（px）→ 点の座標。rect は盤（SVG）の枠 */
export function toGridPoint(point: Point, rect: Rect, size: number): GridPoint {
  const extent = boardExtent(size)
  return {
    x: ((point.x - rect.left) / rect.width) * extent - BOARD_MARGIN,
    y: ((point.y - rect.top) / rect.height) * extent - BOARD_MARGIN,
  }
}

/** point から radius 以内にある点。なければ null（radius は 0.5 未満の前提で、いちばん近い点だけを見る） */
export function dotAt(point: GridPoint, size: number, radius: number): Dot | null {
  const col = Math.round(point.x)
  const row = Math.round(point.y)
  if (col < 0 || col >= size || row < 0 || row >= size) return null
  return Math.hypot(point.x - col, point.y - row) <= radius ? { col, row } : null
}

/**
 * スワイプで指が from から to へ動いた間にふれた点を順に調べ、新しく引く線を返す。
 * まっすぐでない点（桂馬とびなど）にふれたときは、線を引かずに current だけ変える
 */
export function traceSwipe(
  current: Dot,
  from: GridPoint,
  to: GridPoint,
  size: number,
): TraceResult {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / SWIPE_SAMPLE_STEP))
  let last = current
  const segments: Segment[] = []
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const touched = dotAt(
      { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
      size,
      SWIPE_HIT_RADIUS,
    )
    if (!touched || sameDot(touched, last)) continue
    segments.push(...segmentsBetween(last, touched))
    last = touched
  }
  return { current: last, segments }
}

/** 盤の中の、使える向きの線をすべて返す */
function allSegments(size: number, diagonal: boolean): Segment[] {
  const directions = diagonal
    ? [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]
    : [
        [1, 0],
        [0, 1],
      ]
  const segments: Segment[] = []
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      for (const [dc = 0, dr = 0] of directions) {
        const to = { col: col + dc, row: row + dr }
        if (to.col < 0 || to.col >= size || to.row >= size) continue
        segments.push(normalizeSegment({ col, row }, to))
      }
    }
  }
  return segments
}

function sharesEndpoint(a: Segment, b: Segment): boolean {
  return [a.from, a.to].some((p) => sameDot(p, b.from) || sameDot(p, b.to))
}

/** ななめの線が入っている四角（左上の点）を見分ける文字列 */
function diagonalCellKey(segment: Segment): string {
  return `${Math.min(segment.from.col, segment.to.col)},${Math.min(segment.from.row, segment.to.row)}`
}

/** すべての線が 1 本のまっすぐな線の上に並んでいるか */
function isStraightLine(figure: Figure): boolean {
  const first = figure[0]
  if (!first) return true
  const dc = first.to.col - first.from.col
  const dr = first.to.row - first.from.row
  return figure.every(
    (s) =>
      s.to.col - s.from.col === dc &&
      s.to.row - s.from.row === dr &&
      (s.from.col - first.from.col) * dr === (s.from.row - first.from.row) * dc,
  )
}

/** つながった形を 1 つ作ってみる。途中で足せる線がなくなったら null */
function tryGenerateFigure(setting: DotCopyLevelSetting, random: RandomFn): Segment[] | null {
  const candidates = allSegments(setting.size, setting.diagonal)
  const count = randomInt(setting.minLines, setting.maxLines, random)
  const figure: Segment[] = [pickOne(candidates, random)]
  while (figure.length < count) {
    const used = new Set(figure.map(segmentKey))
    const diagonalCells = new Set(figure.filter(isDiagonal).map(diagonalCellKey))
    const next = candidates.filter(
      (c) =>
        !used.has(segmentKey(c)) &&
        figure.some((s) => sharesEndpoint(s, c)) &&
        !(isDiagonal(c) && diagonalCells.has(diagonalCellKey(c))),
    )
    if (next.length === 0) return null
    figure.push(pickOne(next, random))
  }
  return figure
}

/**
 * お手本を 1 つ作る（設計書 4.3）。
 * つながった 1 つの形・同じ四角でななめを交差させない・ななめを使うレベルはななめを 1 本以上・一直線だけにしない
 */
export function generateFigure(
  setting: DotCopyLevelSetting,
  random: RandomFn = Math.random,
): Segment[] {
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const figure = tryGenerateFigure(setting, random)
    if (!figure) continue
    if (setting.diagonal && !figure.some(isDiagonal)) continue
    if (isStraightLine(figure)) continue
    return figure
  }
  throw new Error('generateFigure: 条件を満たすお手本を作れませんでした')
}

/**
 * count 問作る。同じ回の中で同じお手本を出さない。
 * 作り直しが上限をこえたときは、1 つ前と同じでなければよいとする（要件は「続けて出さない」）
 */
export function generateQuestions(
  level: DotCopyLevelId,
  count: number,
  random: RandomFn = Math.random,
): DotCopyQuestion[] {
  const setting = LEVEL_SETTINGS[level]
  const questions: DotCopyQuestion[] = []
  const used = new Set<string>()
  let previousKey: string | null = null
  for (let i = 0; i < count; i++) {
    let model = generateFigure(setting, random)
    /** 上限をこえたときに使う、1 つ前と同じでないお手本 */
    let fallback = figureKey(model) === previousKey ? null : model
    for (
      let attempt = 1;
      attempt < MAX_GENERATION_ATTEMPTS && used.has(figureKey(model));
      attempt++
    ) {
      model = generateFigure(setting, random)
      if (!fallback && figureKey(model) !== previousKey) fallback = model
    }
    if (used.has(figureKey(model)) && fallback) model = fallback
    previousKey = figureKey(model)
    used.add(previousKey)
    questions.push({ size: setting.size, model })
  }
  return questions
}
