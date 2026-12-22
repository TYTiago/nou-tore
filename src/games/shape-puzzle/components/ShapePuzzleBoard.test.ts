import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { DRAG_LIFT_PX, DRAG_THRESHOLD_PX } from '@/composables/usePointerDrag'
import { layoutBoard } from '../layout'
import { createEmptyBoard, toQuestion } from '../logic'
import type { BoardState, GridPoint, Puzzle } from '../types'
import ShapePuzzleBoard from './ShapePuzzleBoard.vue'

const AREA = { width: 900, height: 450 }
/** 盤の左上の、画面での位置 */
const ORIGIN = { x: 40, y: 100 }

/** 4×4：上に 4×2 の長方形、左下と右下に 2×2 の正方形 */
const PUZZLE: Puzzle = {
  id: 'test',
  size: 4,
  pieces: [
    [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
      { x: 0, y: 2 },
    ],
    [
      { x: 0, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 4 },
      { x: 0, y: 4 },
    ],
    [
      { x: 2, y: 2 },
      { x: 4, y: 2 },
      { x: 4, y: 4 },
      { x: 2, y: 4 },
    ],
  ],
}
const QUESTION = toQuestion(PUZZLE, () => 0)

function getLayout() {
  const layout = layoutBoard(QUESTION, AREA, 'side')
  if (!layout) throw new Error('並べられません')
  return layout
}
const LAYOUT = getLayout()

/** jsdom には PointerEvent がないため、MouseEvent に pointerId を足して代用する */
function pointer(type: string, { x, y }: { x: number; y: number }): PointerEvent {
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointermove' ? 1 : 0,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(event, 'pointerId', { value: 1 })
  // テストで使うプロパティ（clientX/Y・button・buttons・pointerId）はそろえてある
  return event as PointerEvent
}

/** 枠の中のマス目の座標 → 画面の位置 */
const onFrame = ({ x, y }: GridPoint) => ({
  x: ORIGIN.x + LAYOUT.frame.left + x * LAYOUT.cell,
  y: ORIGIN.y + LAYOUT.frame.top + y * LAYOUT.cell,
})
/** ピースの中心をその位置に合わせるときの、指の位置（ピースは指より上に出る） */
const fingerFor = (point: { x: number; y: number }) => ({ x: point.x, y: point.y + DRAG_LIFT_PX })

function mountBoard({
  board = createEmptyBoard(QUESTION),
  disabled = false,
  showGuide = false,
}: { board?: BoardState; disabled?: boolean; showGuide?: boolean } = {}) {
  return mount(ShapePuzzleBoard, {
    props: { question: QUESTION, board, showGuide, disabled },
    attachTo: document.body,
  })
}
type Wrapper = ReturnType<typeof mountBoard>

const START = { x: 700, y: 300 }

function tap(wrapper: Wrapper, selector: string, point = START) {
  wrapper.get(selector).element.dispatchEvent(pointer('pointerdown', point))
  window.dispatchEvent(pointer('pointerup', point))
}
const pieceAt = (wrapper: Wrapper, id: number) => {
  const piece = wrapper.findAll('.piece')[id]
  if (!piece) throw new Error(`ピースがありません：${id}`)
  return piece
}
function drag(wrapper: Wrapper, id: number, to: { x: number; y: number }) {
  pieceAt(wrapper, id).element.dispatchEvent(pointer('pointerdown', START))
  window.dispatchEvent(pointer('pointermove', to))
}

describe('ShapePuzzleBoard', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(AREA.width)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(AREA.height)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(ORIGIN.x, ORIGIN.y, AREA.width, AREA.height),
    )
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function mountReady(options: Parameters<typeof mountBoard>[0] = {}) {
    const wrapper = mountBoard(options)
    await wrapper.vm.$nextTick()
    return wrapper
  }

  it('枠・名前・ピースを全部出す。置いたピースは枠の中の位置に出す', async () => {
    const wrapper = await mountReady({
      board: { placements: [null, { x: 2, y: 2 }, null], selected: null },
    })
    expect(wrapper.findAll('.label').map((label) => label.text())).toEqual(['わく', 'ピース'])
    expect(wrapper.findAll('.piece')).toHaveLength(3)
    const { frame, cell } = LAYOUT
    expect(pieceAt(wrapper, 1).attributes('style')).toContain(`left: ${frame.left + cell * 2}px`)
    expect(pieceAt(wrapper, 1).attributes('style')).toContain(`top: ${frame.top + cell * 2}px`)
  })

  it('区切りの線は showGuide のときだけ出す', async () => {
    const wrapper = await mountReady()
    expect(wrapper.findAll('.guide')).toHaveLength(0)
    await wrapper.setProps({ showGuide: true })
    expect(wrapper.findAll('.guide')).toHaveLength(3)
  })

  it('ピース・置き場のタップを伝える', async () => {
    const wrapper = await mountReady()
    tap(wrapper, '.piece')
    tap(wrapper, '.tray', { x: 800, y: 500 })
    expect(wrapper.emitted('tapPiece')).toEqual([[0]])
    expect(wrapper.emitted('tapTray')).toHaveLength(1)
  })

  it('枠のタップは、マス目の座標で伝える', async () => {
    const wrapper = await mountReady()
    tap(wrapper, '.frame', onFrame({ x: 1.5, y: 3 }))
    const [point] = wrapper.emitted<[GridPoint]>('tapFrame')?.[0] ?? []
    expect(point?.x).toBeCloseTo(1.5)
    expect(point?.y).toBeCloseTo(3)
  })

  it('ドラッグ中は置かれる位置を見せ、枠の中で離すと左上の位置を伝える', async () => {
    const wrapper = await mountReady()
    const finger = fingerFor(onFrame({ x: 1.2, y: 3 }))
    drag(wrapper, 1, finger)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.ghost').exists()).toBe(true)
    expect(wrapper.find('.preview').exists()).toBe(true)
    window.dispatchEvent(pointer('pointerup', finger))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.ghost').exists()).toBe(false)

    const [id, target] = wrapper.emitted('dropPiece')?.[0] ?? []
    expect(id).toBe(1)
    expect(target).toEqual({
      kind: 'frame',
      topLeft: { x: expect.closeTo(0.2), y: expect.closeTo(2) },
    })
  })

  it('枠の外で離すと outside を伝え、置かれる位置は見せない', async () => {
    const wrapper = await mountReady()
    const finger = fingerFor(onFrame({ x: 6, y: 1 }))
    drag(wrapper, 1, finger)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.preview').exists()).toBe(false)
    window.dispatchEvent(pointer('pointerup', finger))
    expect(wrapper.emitted('dropPiece')).toEqual([[1, { kind: 'outside' }]])
  })

  it('ピースの上で少し動いただけならタップ、それより動いたらドラッグになる', async () => {
    const wrapper = await mountReady()
    const small = { x: START.x + DRAG_THRESHOLD_PX, y: START.y }
    drag(wrapper, 1, small)
    window.dispatchEvent(pointer('pointerup', small))
    expect(wrapper.emitted('tapPiece')).toEqual([[1]])
    expect(wrapper.emitted('dropPiece')).toBeUndefined()

    const large = { x: START.x + DRAG_THRESHOLD_PX + 1, y: START.y }
    drag(wrapper, 2, large)
    window.dispatchEvent(pointer('pointerup', large))
    expect(wrapper.emitted('tapPiece')).toHaveLength(1)
    expect(wrapper.emitted('dropPiece')).toHaveLength(1)
  })

  it('枠の空いた所をなぞって離しても（スクロールのとき）、タップにしない', async () => {
    const wrapper = await mountReady()
    const start = onFrame({ x: 1, y: 1 })
    const end = { x: start.x, y: start.y + DRAG_THRESHOLD_PX + 1 }
    wrapper.get('.frame').element.dispatchEvent(pointer('pointerdown', start))
    window.dispatchEvent(pointer('pointermove', end))
    window.dispatchEvent(pointer('pointerup', end))
    expect(wrapper.emitted('tapFrame')).toBeUndefined()
  })

  it('枠の中のピースは、図形の上のタップを伝える', async () => {
    const wrapper = await mountReady({
      board: { placements: [null, { x: 2, y: 2 }, null], selected: null },
    })
    tap(wrapper, '.piece.is-placed .shape', onFrame({ x: 3, y: 3 }))
    expect(wrapper.emitted('tapPiece')).toEqual([[1]])
    expect(wrapper.emitted('tapFrame')).toBeUndefined()
  })

  it('disabled のときは何も伝えない。ドラッグの途中で disabled になったら取り消す', async () => {
    const wrapper = await mountReady()
    const finger = fingerFor(onFrame({ x: 1, y: 3 }))
    drag(wrapper, 1, finger)
    await wrapper.setProps({ disabled: true })
    window.dispatchEvent(pointer('pointerup', finger))
    tap(wrapper, '.piece')
    tap(wrapper, '.frame', onFrame({ x: 1, y: 1 }))
    tap(wrapper, '.tray')
    for (const event of ['tapPiece', 'tapFrame', 'tapTray', 'dropPiece']) {
      expect(wrapper.emitted(event)).toBeUndefined()
    }
  })
})
