import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { LEVEL_SETTINGS, SWIPE_HIT_RADIUS } from './constants'
import {
  addSegments,
  dotAt,
  figureKey,
  generateFigure,
  generateQuestions,
  isAdjacent,
  isDiagonal,
  isSameFigure,
  normalizeSegment,
  removeLastSegment,
  segmentKey,
  segmentsBetween,
  tapDot,
  toDotCopyLevel,
  toGridPoint,
  traceSwipe,
} from './logic'
import type { Dot, DotCopyLevelId, Segment } from './types'

const dot = (col: number, row: number): Dot => ({ col, row })
const seg = (a: Dot, b: Dot): Segment => normalizeSegment(a, b)
const keys = (segments: readonly Segment[]) => segments.map(segmentKey)

const LEVELS: readonly DotCopyLevelId[] = ['easy', 'normal', 'hard']

/** 線がすべてつながっているか（端の点をたどって全部の線に行けるか） */
function isConnected(segments: readonly Segment[]): boolean {
  const first = segments[0]
  if (!first) return true
  const pointKey = (d: Dot) => `${d.col},${d.row}`
  const reached = new Set([pointKey(first.from), pointKey(first.to)])
  const remaining = segments.slice(1)
  let grew = true
  while (grew) {
    grew = false
    for (let i = remaining.length - 1; i >= 0; i--) {
      const s = remaining[i]
      if (s && (reached.has(pointKey(s.from)) || reached.has(pointKey(s.to)))) {
        reached.add(pointKey(s.from))
        reached.add(pointKey(s.to))
        remaining.splice(i, 1)
        grew = true
      }
    }
  }
  return remaining.length === 0
}

/** すべての線が 1 本のまっすぐな線の上に並んでいるか */
function isCollinear(segments: readonly Segment[]): boolean {
  const first = segments[0]
  if (!first) return true
  const dx = first.to.col - first.from.col
  const dy = first.to.row - first.from.row
  return segments.every((s) => {
    const sameDirection = s.to.col - s.from.col === dx && s.to.row - s.from.row === dy
    // first.from から見た位置が、同じ向きの線の上にある
    const cross = (s.from.col - first.from.col) * dy - (s.from.row - first.from.row) * dx
    return sameDirection && cross === 0
  })
}

describe('toDotCopyLevel', () => {
  it('3 つのレベルはそのまま、null や知らない文字は easy にする', () => {
    expect(toDotCopyLevel('easy')).toBe('easy')
    expect(toDotCopyLevel('normal')).toBe('normal')
    expect(toDotCopyLevel('hard')).toBe('hard')
    expect(toDotCopyLevel(null)).toBe('easy')
    expect(toDotCopyLevel('expert')).toBe('easy')
  })
})

describe('isAdjacent', () => {
  it('上下左右・ななめの 8 方向のとなりは true', () => {
    const center = dot(1, 1)
    for (const [dc, dr] of [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
    ] as const) {
      expect(isAdjacent(center, dot(1 + dc, 1 + dr))).toBe(true)
    }
  })

  it('同じ点・2 つ先・桂馬とびは false', () => {
    expect(isAdjacent(dot(1, 1), dot(1, 1))).toBe(false)
    expect(isAdjacent(dot(0, 0), dot(2, 0))).toBe(false)
    expect(isAdjacent(dot(0, 0), dot(1, 2))).toBe(false)
  })
})

describe('normalizeSegment・segmentKey', () => {
  it('向きを逆にしても同じ線・同じキーになる', () => {
    const a = normalizeSegment(dot(1, 1), dot(0, 2))
    const b = normalizeSegment(dot(0, 2), dot(1, 1))
    expect(a).toEqual(b)
    expect(a.from).toEqual(dot(1, 1))
    expect(segmentKey(a)).toBe(segmentKey(b))
  })

  it('同じ行なら左の点が from になる', () => {
    expect(normalizeSegment(dot(2, 0), dot(1, 0)).from).toEqual(dot(1, 0))
  })

  it('となりでない点は RangeError', () => {
    expect(() => normalizeSegment(dot(0, 0), dot(2, 0))).toThrow(RangeError)
    expect(() => normalizeSegment(dot(0, 0), dot(0, 0))).toThrow(RangeError)
  })

  it('ちがう線はちがうキーになる', () => {
    expect(segmentKey(seg(dot(0, 0), dot(1, 0)))).not.toBe(segmentKey(seg(dot(0, 0), dot(0, 1))))
  })
})

describe('isDiagonal', () => {
  it('ななめの線だけ true', () => {
    expect(isDiagonal(seg(dot(0, 0), dot(1, 1)))).toBe(true)
    expect(isDiagonal(seg(dot(1, 0), dot(0, 1)))).toBe(true)
    expect(isDiagonal(seg(dot(0, 0), dot(1, 0)))).toBe(false)
    expect(isDiagonal(seg(dot(0, 0), dot(0, 1)))).toBe(false)
  })
})

describe('segmentsBetween', () => {
  it('となりの点なら 1 本', () => {
    expect(keys(segmentsBetween(dot(0, 0), dot(1, 0)))).toEqual(keys([seg(dot(0, 0), dot(1, 0))]))
  })

  it('横・縦・ななめ 2 方向の長い線は、となりどうしの線に分けて a から順に返す', () => {
    expect(keys(segmentsBetween(dot(3, 1), dot(0, 1)))).toEqual(
      keys([seg(dot(3, 1), dot(2, 1)), seg(dot(2, 1), dot(1, 1)), seg(dot(1, 1), dot(0, 1))]),
    )
    expect(keys(segmentsBetween(dot(2, 0), dot(2, 2)))).toEqual(
      keys([seg(dot(2, 0), dot(2, 1)), seg(dot(2, 1), dot(2, 2))]),
    )
    expect(keys(segmentsBetween(dot(0, 0), dot(2, 2)))).toEqual(
      keys([seg(dot(0, 0), dot(1, 1)), seg(dot(1, 1), dot(2, 2))]),
    )
    expect(keys(segmentsBetween(dot(0, 2), dot(2, 0)))).toEqual(
      keys([seg(dot(0, 2), dot(1, 1)), seg(dot(1, 1), dot(2, 0))]),
    )
  })

  it('同じ点・まっすぐでない点（桂馬とびなど）は空', () => {
    expect(segmentsBetween(dot(1, 1), dot(1, 1))).toEqual([])
    expect(segmentsBetween(dot(0, 0), dot(1, 2))).toEqual([])
    expect(segmentsBetween(dot(0, 0), dot(3, 1))).toEqual([])
  })
})

describe('addSegments・removeLastSegment', () => {
  const a = seg(dot(0, 0), dot(1, 0))
  const b = seg(dot(1, 0), dot(1, 1))
  const c = seg(dot(1, 1), dot(2, 2))

  it('まだない線だけを後ろに足し、順番を保つ', () => {
    expect(addSegments([a], [b, a, c, b])).toEqual([a, b, c])
  })

  it('向きを逆にした同じ線も足さない', () => {
    expect(addSegments([a], [{ from: a.to, to: a.from }])).toEqual([a])
  })

  it('引数の配列を変えない', () => {
    const lines = [a]
    const added = [b]
    addSegments(lines, added)
    expect(lines).toEqual([a])
    expect(added).toEqual([b])
  })

  it('最後の 1 本だけを除き、空ならそのまま空', () => {
    const lines = [a, b, c]
    expect(removeLastSegment(lines)).toEqual([a, b])
    expect(lines).toEqual([a, b, c])
    expect(removeLastSegment([])).toEqual([])
  })
})

describe('isSameFigure', () => {
  const a = seg(dot(0, 0), dot(1, 0))
  const b = seg(dot(1, 0), dot(1, 1))
  const c = seg(dot(1, 1), dot(2, 2))

  it('順番・向きがちがっても同じ線の集まりなら true', () => {
    expect(isSameFigure([b, { from: a.to, to: a.from }], [a, b])).toBe(true)
  })

  it('1 本多い・1 本足りない・1 本ちがうは false', () => {
    expect(isSameFigure([a, b, c], [a, b])).toBe(false)
    expect(isSameFigure([a], [a, b])).toBe(false)
    expect(isSameFigure([a, c], [a, b])).toBe(false)
  })

  it('同じ線を重ねて持っていても、集まりとして同じなら true', () => {
    expect(isSameFigure([a, b, a], [a, b])).toBe(true)
  })

  it('空どうしは true', () => {
    expect(isSameFigure([], [])).toBe(true)
  })
})

describe('tapDot', () => {
  it('選んでいないときは、タップした点を選ぶ', () => {
    expect(tapDot(null, dot(1, 1))).toEqual({ selected: dot(1, 1), segments: [] })
  })

  it('選んでいる点をもう一度タップすると、選ぶのをやめる', () => {
    expect(tapDot(dot(1, 1), dot(1, 1))).toEqual({ selected: null, segments: [] })
  })

  it('となりの点をタップすると線を 1 本引き、タップした点を選ぶ', () => {
    expect(tapDot(dot(1, 1), dot(2, 2))).toEqual({
      selected: dot(2, 2),
      segments: [seg(dot(1, 1), dot(2, 2))],
    })
  })

  it('となりでない点をタップすると、線を引かずに選ぶ点を変える', () => {
    expect(tapDot(dot(0, 0), dot(2, 0))).toEqual({ selected: dot(2, 0), segments: [] })
  })
})

describe('toGridPoint', () => {
  // 3×3 の盤（E ＝ 2.8）を 280px で描いた場合、1 点の間かく ＝ 100px、余白 ＝ 40px
  const rect = { left: 10, top: 20, width: 280, height: 280 }

  it('盤の左上の角は (-0.4, -0.4)、右下の角は (2.4, 2.4)', () => {
    const topLeft = toGridPoint({ x: 10, y: 20 }, rect, 3)
    expect(topLeft.x).toBeCloseTo(-0.4)
    expect(topLeft.y).toBeCloseTo(-0.4)
    const bottomRight = toGridPoint({ x: 290, y: 300 }, rect, 3)
    expect(bottomRight.x).toBeCloseTo(2.4)
    expect(bottomRight.y).toBeCloseTo(2.4)
  })

  it('点の中心の位置は、その点の座標になる', () => {
    const point = toGridPoint({ x: 10 + 40 + 100, y: 20 + 40 + 200 }, rect, 3)
    expect(point.x).toBeCloseTo(1)
    expect(point.y).toBeCloseTo(2)
  })
})

describe('dotAt', () => {
  it('点からの距離が半径以内ならその点', () => {
    expect(dotAt({ x: 1.2, y: 0.9 }, 3, 0.35)).toEqual(dot(1, 1))
    expect(dotAt({ x: 2, y: 2 }, 3, 0.35)).toEqual(dot(2, 2))
  })

  it('半径の外・点と点の間は null', () => {
    expect(dotAt({ x: 0.5, y: 0 }, 3, 0.35)).toBeNull()
    expect(dotAt({ x: 1.3, y: 1.3 }, 3, 0.35)).toBeNull()
  })

  it('盤の外の点（存在しない点）は null', () => {
    expect(dotAt({ x: 3, y: 0 }, 3, 0.35)).toBeNull()
    expect(dotAt({ x: -1, y: 1 }, 3, 0.35)).toBeNull()
  })
})

describe('traceSwipe', () => {
  it('となりの点まで動かすと 1 本引き、その点が current になる', () => {
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 1, y: 0 }, 3)
    expect(keys(result.segments)).toEqual(keys([seg(dot(0, 0), dot(1, 0))]))
    expect(result.current).toEqual(dot(1, 0))
  })

  it('点の間で止まっているあいだは何も引かない', () => {
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 0.5, y: 0 }, 3)
    expect(result.segments).toEqual([])
    expect(result.current).toEqual(dot(0, 0))
  })

  it('始めた点の中だけの動きは 0 本', () => {
    const result = traceSwipe(dot(1, 1), { x: 1, y: 1 }, { x: 1.2, y: 0.9 }, 3)
    expect(result.segments).toEqual([])
    expect(result.current).toEqual(dot(1, 1))
  })

  it('続けて点をたどると、たどった順に線を引く', () => {
    const first = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 1, y: 0 }, 3)
    const second = traceSwipe(first.current, { x: 1, y: 0 }, { x: 1, y: 1 }, 3)
    const third = traceSwipe(second.current, { x: 1, y: 1 }, { x: 2, y: 2 }, 3)
    expect(keys([...first.segments, ...second.segments, ...third.segments])).toEqual(
      keys([seg(dot(0, 0), dot(1, 0)), seg(dot(1, 0), dot(1, 1)), seg(dot(1, 1), dot(2, 2))]),
    )
    expect(third.current).toEqual(dot(2, 2))
  })

  it('1 回の動きで 2 つ先の点まで速く動いても、間の点を飛ばさない', () => {
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 2, y: 0 }, 3)
    expect(keys(result.segments)).toEqual(
      keys([seg(dot(0, 0), dot(1, 0)), seg(dot(1, 0), dot(2, 0))]),
    )
    expect(result.current).toEqual(dot(2, 0))
  })

  it('1 回の動きで角を曲がっても、通った点の順に線を引く', () => {
    // (0,0) → (1,0) を通らず (1,1) の近くへ。途中の (0.5, 0.5) は点ではない → ななめ 1 本
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 1, y: 1 }, 3)
    expect(keys(result.segments)).toEqual(keys([seg(dot(0, 0), dot(1, 1))]))
  })

  it('ななめに動かしても、となりの横・縦の点にはふれない', () => {
    // (0,0) → (1,1) のななめの道のりと (1,0) の距離は約 0.71
    expect(Math.SQRT1_2).toBeGreaterThan(SWIPE_HIT_RADIUS * 2)
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 2, y: 2 }, 3)
    expect(keys(result.segments)).toEqual(
      keys([seg(dot(0, 0), dot(1, 1)), seg(dot(1, 1), dot(2, 2))]),
    )
  })

  it('点の間を通って桂馬とびの点にふれたときは、線を引かずに current だけ変える', () => {
    // (0,0) から (1,2) へ。途中の (0.5, 1) は (0,1)・(1,1) から 0.5 離れていてふれない
    const result = traceSwipe(dot(0, 0), { x: 0, y: 0 }, { x: 1, y: 2 }, 3)
    expect(result.segments).toEqual([])
    expect(result.current).toEqual(dot(1, 2))
  })

  it('盤の外へ動かしても何も引かない', () => {
    const result = traceSwipe(dot(2, 0), { x: 2, y: 0 }, { x: 3.5, y: 0 }, 3)
    expect(result.segments).toEqual([])
    expect(result.current).toEqual(dot(2, 0))
  })
})

describe('generateFigure', () => {
  it.each(LEVELS)('%s：本数・盤の中・となりどうし・重なりなし・つながっている', (level) => {
    const setting = LEVEL_SETTINGS[level]
    for (let seed = 1; seed <= 200; seed++) {
      const figure = generateFigure(setting, createSeededRandom(seed))
      expect(figure.length).toBeGreaterThanOrEqual(setting.minLines)
      expect(figure.length).toBeLessThanOrEqual(setting.maxLines)
      for (const s of figure) {
        for (const d of [s.from, s.to]) {
          expect(d.col).toBeGreaterThanOrEqual(0)
          expect(d.col).toBeLessThan(setting.size)
          expect(d.row).toBeGreaterThanOrEqual(0)
          expect(d.row).toBeLessThan(setting.size)
        }
        expect(isAdjacent(s.from, s.to)).toBe(true)
        expect(normalizeSegment(s.from, s.to)).toEqual(s)
      }
      expect(new Set(keys(figure)).size).toBe(figure.length)
      expect(isConnected(figure)).toBe(true)
    }
  })

  it('やさしいはななめの線を使わず、ふつう・むずかしいはななめの線を 1 本以上使う', () => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(generateFigure(LEVEL_SETTINGS.easy, createSeededRandom(seed)).some(isDiagonal)).toBe(
        false,
      )
      expect(generateFigure(LEVEL_SETTINGS.normal, createSeededRandom(seed)).some(isDiagonal)).toBe(
        true,
      )
      expect(generateFigure(LEVEL_SETTINGS.hard, createSeededRandom(seed)).some(isDiagonal)).toBe(
        true,
      )
    }
  })

  it.each(LEVELS)('%s：同じ四角の中でななめの線どうしが交差しない', (level) => {
    for (let seed = 1; seed <= 200; seed++) {
      const diagonals = generateFigure(LEVEL_SETTINGS[level], createSeededRandom(seed)).filter(
        isDiagonal,
      )
      const cells = diagonals.map(
        (s) => `${Math.min(s.from.col, s.to.col)},${Math.min(s.from.row, s.to.row)}`,
      )
      expect(new Set(cells).size).toBe(cells.length)
    }
  })

  it.each(LEVELS)('%s：一直線だけの形にしない', (level) => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(isCollinear(generateFigure(LEVEL_SETTINGS[level], createSeededRandom(seed)))).toBe(
        false,
      )
    }
  })

  it('同じシードなら同じお手本になる', () => {
    expect(generateFigure(LEVEL_SETTINGS.hard, createSeededRandom(7))).toEqual(
      generateFigure(LEVEL_SETTINGS.hard, createSeededRandom(7)),
    )
  })
})

describe('figureKey', () => {
  it('線の順番・向きがちがっても同じ形なら同じキー', () => {
    const a = seg(dot(0, 0), dot(1, 0))
    const b = seg(dot(1, 0), dot(1, 1))
    expect(figureKey([a, b])).toBe(figureKey([b, { from: a.to, to: a.from }]))
    expect(figureKey([a])).not.toBe(figureKey([a, b]))
  })
})

describe('generateQuestions', () => {
  it.each(LEVELS)('%s：出題数どおり作り、盤の大きさがレベルどおり', (level) => {
    for (const count of [1, 3, 10]) {
      const questions = generateQuestions(level, count, createSeededRandom(count))
      expect(questions).toHaveLength(count)
      for (const q of questions) expect(q.size).toBe(LEVEL_SETTINGS[level].size)
    }
  })

  it.each(LEVELS)('%s：同じ回の中で同じお手本を出さない', (level) => {
    for (let seed = 1; seed <= 100; seed++) {
      const questions = generateQuestions(level, 10, createSeededRandom(seed))
      const figureKeys = questions.map((q) => figureKey(q.model))
      expect(new Set(figureKeys).size).toBe(figureKeys.length)
    }
  })

  it('乱数がいつも同じでお手本が 1 通りしか作れなくても、止まらずに出題数どおり返す', () => {
    const questions = generateQuestions('easy', 3, () => 0)
    expect(questions).toHaveLength(3)
  })

  it('やさしい 10 問を多くのシードで作っても、同じ回の中に同じお手本がない', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const figureKeys = generateQuestions('easy', 10, createSeededRandom(seed)).map((q) =>
        figureKey(q.model),
      )
      expect(new Set(figureKeys).size).toBe(figureKeys.length)
    }
  })

  it('出題数が 0 なら空', () => {
    expect(generateQuestions('easy', 0, createSeededRandom(1))).toEqual([])
  })
})
