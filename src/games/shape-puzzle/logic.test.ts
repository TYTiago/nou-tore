import { describe, expect, it } from 'vitest'
import { createSeededRandom } from '@/utils/random'
import { SNAP_DISTANCE } from './constants'
import { PUZZLES } from './data'
import {
  canPlace,
  containsPoint,
  createEmptyBoard,
  createRevealedBoard,
  dropPiece,
  generateQuestions,
  hasPlaced,
  isComplete,
  legalPositions,
  overlaps,
  returnAll,
  returnSelected,
  selectPiece,
  tapFrame,
  toQuestion,
  toShapePuzzleLevel,
} from './logic'
import type { BoardState, GridPoint, Puzzle, Shape } from './types'

const shape = (...points: readonly (readonly [number, number])[]): Shape =>
  points.map(([x, y]) => ({ x, y }))
const rect = (x: number, y: number, w: number, h: number) =>
  shape([x, y], [x + w, y], [x + w, y + h], [x, y + h])

/** 4×4：上に 4×2 の長方形、左下と右下に 2×2 の正方形 */
const PUZZLE: Puzzle = {
  id: 'test',
  size: 4,
  pieces: [rect(0, 0, 4, 2), rect(0, 2, 2, 2), rect(2, 2, 2, 2)],
}
const QUESTION = toQuestion(PUZZLE, createSeededRandom(1))
const board = (
  placements: readonly (GridPoint | null)[],
  selected: number | null = null,
): BoardState => ({ placements, selected })

/** 直角が左上と右下の三角 2 枚 */
const UPPER_LEFT = shape([0, 0], [2, 0], [0, 2])
const LOWER_RIGHT = shape([2, 0], [2, 2], [0, 2])

describe('toShapePuzzleLevel', () => {
  it('正しいレベルはそのまま、null・知らない値は easy にする', () => {
    expect(toShapePuzzleLevel('easy')).toBe('easy')
    expect(toShapePuzzleLevel('normal')).toBe('normal')
    expect(toShapePuzzleLevel('hard')).toBe('hard')
    expect(toShapePuzzleLevel(null)).toBe('easy')
    expect(toShapePuzzleLevel('unknown')).toBe('easy')
  })
})

describe('generateQuestions', () => {
  it('出題数のとおりに、同じ問題を出さずに作る', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const ids = PUZZLES[level].map(({ id }) => id)
      for (let seed = 1; seed <= 100; seed++) {
        for (const count of [1, 3, 10]) {
          const questions = generateQuestions(level, count, createSeededRandom(seed))
          expect(questions).toHaveLength(count)
          expect(new Set(questions.map(({ puzzleId }) => puzzleId)).size).toBe(count)
          for (const { puzzleId, pieces, trayOrder } of questions) {
            expect(ids).toContain(puzzleId)
            expect([...trayOrder].sort()).toEqual(pieces.map(({ id }) => id))
          }
        }
      }
    }
  })
})

describe('toQuestion', () => {
  it('ピースの左上を 0,0 にそろえ、答えの位置と大きさを持つ', () => {
    expect(QUESTION.pieces[2]).toEqual({
      id: 2,
      shape: rect(0, 0, 2, 2),
      width: 2,
      height: 2,
      answer: { x: 2, y: 2 },
    })
  })
})

describe('overlaps', () => {
  it('中身が重なれば true', () => {
    expect(overlaps(rect(0, 0, 2, 2), rect(1, 1, 2, 2))).toBe(true)
    expect(overlaps(rect(0, 0, 4, 4), rect(1, 1, 1, 1))).toBe(true)
    expect(overlaps(UPPER_LEFT, rect(0, 0, 1, 1))).toBe(true)
  })

  it('辺・角で接するだけ、離れているときは false', () => {
    expect(overlaps(rect(0, 0, 2, 2), rect(2, 0, 2, 2))).toBe(false)
    expect(overlaps(rect(0, 0, 2, 2), rect(2, 2, 2, 2))).toBe(false)
    expect(overlaps(rect(0, 0, 1, 1), rect(3, 3, 1, 1))).toBe(false)
  })

  it('斜めの辺が少しだけ食い込むときは true', () => {
    expect(overlaps(UPPER_LEFT, shape([1, 0], [2, 2], [0, 2]))).toBe(true)
  })

  it('斜めの辺どうしがぴったり合う三角 2 枚は false', () => {
    expect(overlaps(UPPER_LEFT, LOWER_RIGHT)).toBe(false)
  })
})

describe('containsPoint', () => {
  it('中と辺の上は true、三角の欠けた側は false', () => {
    expect(containsPoint(UPPER_LEFT, { x: 0.5, y: 0.5 })).toBe(true)
    expect(containsPoint(UPPER_LEFT, { x: 1, y: 1 })).toBe(true)
    expect(containsPoint(UPPER_LEFT, { x: 1.5, y: 1.5 })).toBe(false)
    // 頂点の並びが逆回りでも同じ
    expect(containsPoint([...UPPER_LEFT].reverse(), { x: 0.5, y: 0.5 })).toBe(true)
  })
})

describe('canPlace・legalPositions', () => {
  it('枠の四隅には置け、はみ出す位置・マス目に合わない位置には置けない', () => {
    const empty = createEmptyBoard(QUESTION)
    for (const position of [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
      { x: 2, y: 2 },
    ]) {
      expect(canPlace(QUESTION, empty, 1, position)).toBe(true)
    }
    expect(canPlace(QUESTION, empty, 1, { x: 3, y: 0 })).toBe(false)
    expect(canPlace(QUESTION, empty, 1, { x: 0, y: -1 })).toBe(false)
    expect(canPlace(QUESTION, empty, 1, { x: 0.5, y: 0 })).toBe(false)
  })

  it('ほかのピースと重なる位置には置けない。自分の今の位置は無視する', () => {
    const placed = board([{ x: 0, y: 0 }, { x: 0, y: 2 }, null])
    expect(canPlace(QUESTION, placed, 2, { x: 0, y: 2 })).toBe(false)
    expect(canPlace(QUESTION, placed, 1, { x: 1, y: 2 })).toBe(true)
    expect(legalPositions(QUESTION, placed, 2)).toEqual([{ x: 2, y: 2 }])
  })
})

describe('selectPiece', () => {
  it('選ぶ・もう一度でやめる・別のピースに変える', () => {
    const selected = selectPiece(createEmptyBoard(QUESTION), 1)
    expect(selected.selected).toBe(1)
    expect(selectPiece(selected, 1).selected).toBeNull()
    expect(selectPiece(selected, 2).selected).toBe(2)
  })
})

describe('tapFrame', () => {
  it('選んだピースを、タップした点を覆ういちばん近い位置に置き、選ぶのをやめる', () => {
    const before = board([null, null, null], 1)
    const after = tapFrame(QUESTION, before, { x: 2.8, y: 3.1 })
    expect(after).toEqual(board([null, { x: 2, y: 2 }, null]))
    expect(before.placements).toEqual([null, null, null])
  })

  it('同じ近さの位置が 2 つあれば、上、次に左を選ぶ', () => {
    const after = tapFrame(QUESTION, board([null, null, null], 1), { x: 1.5, y: 1.5 })
    expect(after.placements[1]).toEqual({ x: 0, y: 0 })
  })

  it('枠の角をタップしても、枠の中に置く', () => {
    const after = tapFrame(QUESTION, board([null, null, null], 1), { x: 0.1, y: 0.1 })
    expect(after.placements[1]).toEqual({ x: 0, y: 0 })
  })

  it('枠の中のピースを選んでいれば、動かす', () => {
    const after = tapFrame(QUESTION, board([null, { x: 0, y: 0 }, null], 1), { x: 3, y: 3 })
    expect(after.placements[1]).toEqual({ x: 2, y: 2 })
  })

  it('入る所がない・何も選んでいないときは変えない（選んだまま）', () => {
    const noRoom = board([null, { x: 1, y: 1 }, null], 0)
    expect(tapFrame(QUESTION, noRoom, { x: 0.5, y: 3.5 })).toBe(noRoom)
    const unselected = createEmptyBoard(QUESTION)
    expect(tapFrame(QUESTION, unselected, { x: 1, y: 1 })).toBe(unselected)
  })
})

describe('dropPiece', () => {
  const at = (x: number, y: number) => ({ kind: 'frame', topLeft: { x, y } }) as const
  const empty = createEmptyBoard(QUESTION)

  it('少しずれて離しても、マス目にそろえて置く', () => {
    expect(dropPiece(QUESTION, empty, 1, at(1.7, 2.4)).placements[1]).toEqual({ x: 2, y: 2 })
    expect(dropPiece(QUESTION, empty, 1, at(-0.6, -0.4)).placements[1]).toEqual({ x: 0, y: 0 })
  })

  it('ほかのピースに重なる所では、近くの入る所に置く。遠ければ元のまま', () => {
    const placed = board([{ x: 0, y: 0 }, { x: 0, y: 2 }, null])
    expect(dropPiece(QUESTION, placed, 2, at(1, 2)).placements[2]).toEqual({ x: 2, y: 2 })
    expect(dropPiece(QUESTION, placed, 2, at(0, 2)).placements[2]).toBeNull()
  })

  it('離した位置からの距離が SNAP_DISTANCE までなら置く', () => {
    const placed = board([{ x: 0, y: 0 }, { x: 0, y: 2 }, null])
    const near = at(2 - SNAP_DISTANCE, 2)
    const far = at(2 - SNAP_DISTANCE - 0.01, 2)
    expect(dropPiece(QUESTION, placed, 2, near).placements[2]).toEqual({ x: 2, y: 2 })
    expect(dropPiece(QUESTION, placed, 2, far).placements[2]).toBeNull()
  })

  it('枠の外で離すと、枠の中のピースは置き場に戻り、置き場のピースは変わらない', () => {
    const placed = board([null, { x: 0, y: 0 }, null], 2)
    expect(dropPiece(QUESTION, placed, 1, { kind: 'outside' })).toEqual(board([null, null, null]))
    expect(dropPiece(QUESTION, placed, 0, { kind: 'outside' })).toEqual(
      board([null, { x: 0, y: 0 }, null]),
    )
  })
})

describe('置き場に戻す', () => {
  it('選んだピースが枠の中なら戻す。置き場のピース・選択なしなら変えない', () => {
    const placed = board([null, { x: 0, y: 0 }, null], 1)
    expect(returnSelected(placed)).toEqual(board([null, null, null]))
    const inTray = board([null, { x: 0, y: 0 }, null], 2)
    expect(returnSelected(inTray)).toBe(inTray)
    const unselected = board([null, { x: 0, y: 0 }, null])
    expect(returnSelected(unselected)).toBe(unselected)
  })

  it('ぜんぶ戻すと、枠の中に何もなくなる', () => {
    const placed = board([null, { x: 0, y: 0 }, null], 1)
    expect(hasPlaced(placed)).toBe(true)
    expect(returnAll(placed)).toEqual(board([null, null, null]))
    expect(hasPlaced(returnAll(placed))).toBe(false)
  })
})

describe('isComplete', () => {
  it('用意した答えの位置に全部置くと完成。1 枚足りなければ完成ではない', () => {
    const revealed = createRevealedBoard(QUESTION)
    expect(isComplete(revealed)).toBe(true)
    expect(isComplete(board([...revealed.placements.slice(0, 2), null]))).toBe(false)
  })

  it('用意した答えと違う置き方でも、枠がうまれば完成', () => {
    // 長方形を下に、正方形を入れかえて上に置く
    let state = createEmptyBoard(QUESTION)
    state = dropPiece(QUESTION, state, 0, { kind: 'frame', topLeft: { x: 0, y: 2 } })
    state = dropPiece(QUESTION, state, 1, { kind: 'frame', topLeft: { x: 2, y: 0 } })
    expect(isComplete(state)).toBe(false)
    state = dropPiece(QUESTION, state, 2, { kind: 'frame', topLeft: { x: 0, y: 0 } })
    expect(isComplete(state)).toBe(true)
  })
})
