import { describe, expect, it } from 'vitest'
import type { Rect } from '@/utils/pointer'
import { createSeededRandom } from '@/utils/random'
import { FRAME_LINE, LABEL_SIZE, MAX_CELL, MIN_PIECE_PX, TRAY_GAP } from './constants'
import { PUZZLES } from './data'
import { layoutBoard } from './layout'
import { toQuestion } from './logic'
import type { BoardArrangement, BoardLayout, ShapePuzzleQuestion } from './types'

/** 盤の中のものの最小（elderly-ui.md：スマートフォンなどで入らないとき） */
const BOARD_ITEM_MIN = 48

const SCREENS: readonly (readonly [string, number, number, BoardArrangement, number])[] = [
  ['960×517（Chrome で開いた基準の端末）', 890, 315, 'low', MIN_PIECE_PX],
  ['1280×689（Chrome で開いた基準の端末）', 1210, 475, 'side', MIN_PIECE_PX],
  ['1024×768', 898, 456, 'side', MIN_PIECE_PX],
  ['1280×800', 1130, 458, 'side', MIN_PIECE_PX],
  ['1024×768（ヘッダーで低いとき）', 898, 382, 'side', MIN_PIECE_PX],
  ['960×600', 850, 300, 'side', MIN_PIECE_PX],
  ['768×1024', 642, 690, 'stacked', MIN_PIECE_PX],
  ['600×960', 510, 640, 'stacked', MIN_PIECE_PX],
  ['360×800', 314, 674, 'stacked', BOARD_ITEM_MIN],
  ['360×640', 314, 514, 'stacked', BOARD_ITEM_MIN],
  ['800×360', 722, 242, 'low', BOARD_ITEM_MIN],
  ['640×360', 570, 252, 'low', BOARD_ITEM_MIN],
]

/** 置き場の順番（trayOrder）は毎回変わるので、問題ごとに何通りか試す */
const SEEDS = Array.from({ length: 10 }, (_, i) => i + 1)
const QUESTIONS = Object.values(PUZZLES)
  .flat()
  .flatMap((puzzle) => SEEDS.map((seed) => toQuestion(puzzle, createSeededRandom(seed))))

function pieceRects({ pieces }: ShapePuzzleQuestion, { homes, cell }: BoardLayout): Rect[] {
  return pieces.map(({ id, width, height }) => {
    const home = homes[id]
    if (!home) throw new Error(`置き場がありません：${id}`)
    return { left: home.x, top: home.y, width: width * cell, height: height * cell }
  })
}
const apart = (a: Rect, b: Rect) =>
  a.left + a.width <= b.left ||
  b.left + b.width <= a.left ||
  a.top + a.height <= b.top ||
  b.top + b.height <= a.top

function layout(
  question: ShapePuzzleQuestion,
  width: number,
  height: number,
  arrangement: BoardArrangement,
) {
  const result = layoutBoard(question, { width, height }, arrangement)
  if (!result) throw new Error('並べられません')
  return result
}

describe('layoutBoard', () => {
  it.each(SCREENS)(
    '%s：36 問とも、枠とピースがはみ出さず・重ならず・小さすぎない',
    (_name, width, height, arrangement, minPiece) => {
      for (const question of QUESTIONS) {
        const result = layout(question, width, height, arrangement)
        const rects = pieceRects(question, result)
        const { left, top, width: side, height: frameHeight } = result.frame
        const frame = {
          left: left - FRAME_LINE,
          top: top - FRAME_LINE,
          width: side + FRAME_LINE * 2,
          height: frameHeight + FRAME_LINE * 2,
        }
        expect(side).toBe(question.size * result.cell)
        expect(result.cell).toBeLessThanOrEqual(MAX_CELL)
        for (const rect of [frame, ...rects]) {
          expect(rect.left).toBeGreaterThanOrEqual(0)
          expect(rect.top).toBeGreaterThanOrEqual(0)
          expect(rect.left + rect.width).toBeLessThanOrEqual(width)
          expect(rect.top + rect.height).toBeLessThanOrEqual(height)
        }
        // ピースはすべて置き場の中にあり、置き場は枠と重ならない
        expect(apart(result.tray, frame)).toBe(true)
        for (const rect of rects) {
          expect(rect.left).toBeGreaterThanOrEqual(result.tray.left)
          expect(rect.top).toBeGreaterThanOrEqual(result.tray.top)
        }
        rects.forEach((a, i) => {
          for (const b of [frame, ...rects.slice(i + 1)]) expect(apart(a, b)).toBe(true)
          expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(minPiece)
        })
      }
    },
  )

  it('名前を書く場所を、枠と置き場の上（低い画面では左）に残す', () => {
    for (const question of QUESTIONS) {
      const side = layout(question, 898, 456, 'side')
      expect(side.frame.top - FRAME_LINE).toBeGreaterThanOrEqual(LABEL_SIZE)
      expect(side.group.top).toBeGreaterThanOrEqual(LABEL_SIZE)
      const stacked = layout(question, 642, 690, 'stacked')
      const frameBottom = stacked.frame.top + stacked.frame.height + FRAME_LINE
      expect(stacked.group.top - frameBottom).toBeGreaterThanOrEqual(LABEL_SIZE)
      const low = layout(question, 890, 315, 'low')
      const frameRight = low.frame.left + low.frame.width + FRAME_LINE
      expect(low.frame.left - FRAME_LINE).toBeGreaterThanOrEqual(LABEL_SIZE)
      expect(low.group.left - frameRight).toBeGreaterThanOrEqual(LABEL_SIZE)
    }
  })

  it('基準の端末では、ピースどうしを 24px 以上離す', () => {
    for (const question of QUESTIONS) {
      const rects = pieceRects(question, layout(question, 890, 315, 'low'))
      rects.forEach((a, i) => {
        const wide = {
          left: a.left - TRAY_GAP,
          top: a.top - TRAY_GAP,
          width: a.width + TRAY_GAP * 2,
          height: a.height + TRAY_GAP * 2,
        }
        for (const b of rects.slice(i + 1)) expect(apart(wide, b)).toBe(true)
      })
    }
  })

  it('広さがない（表示前）・狭すぎるときは null', () => {
    const question = QUESTIONS[0]
    if (!question) throw new Error('問題がありません')
    expect(layoutBoard(question, { width: 0, height: 0 }, 'side')).toBeNull()
    expect(layoutBoard(question, { width: 30, height: 30 }, 'side')).toBeNull()
  })
})
