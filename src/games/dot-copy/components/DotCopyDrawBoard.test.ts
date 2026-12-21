import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { DRAG_THRESHOLD_PX } from '@/composables/usePointerDrag'
import { BOARD_MARGIN } from '../constants'
import { boardExtent, normalizeSegment } from '../logic'
import type { Dot } from '../types'
import DotCopyDrawBoard from './DotCopyDrawBoard.vue'

const SIZE = 3
/** 点の間かくを何 px で描いたことにするか（盤の枠を差し替える） */
const UNIT = 100

/** jsdom には PointerEvent がないため、MouseEvent に pointerId を足して代用する */
function pointer(type: string, x: number, y: number): PointerEvent {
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

/** 点 → 画面の位置（px） */
const toPx = (dot: Dot) => ({
  x: (dot.col + BOARD_MARGIN) * UNIT,
  y: (dot.row + BOARD_MARGIN) * UNIT,
})

function mountBoard(disabled = false) {
  return mount(DotCopyDrawBoard, {
    props: { size: SIZE, lines: [], selected: null, disabled, done: false },
    attachTo: document.body,
  })
}

type Wrapper = ReturnType<typeof mountBoard>

/** 点の当たり判定の上で指を置く */
function pressDot(wrapper: Wrapper, dot: Dot, offset = { x: 0, y: 0 }) {
  const hit = wrapper.findAll('.dot-hit')[dot.row * SIZE + dot.col]
  if (!hit) throw new Error('点がありません')
  const { x, y } = toPx(dot)
  hit.element.dispatchEvent(pointer('pointerdown', x + offset.x, y + offset.y))
}

describe('DotCopyDrawBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    const side = boardExtent(SIZE) * UNIT
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, side, side),
    )
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('点から点へスワイプすると、たどった順に draw を出す', () => {
    const wrapper = mountBoard()
    const start = toPx({ col: 0, row: 0 })
    pressDot(wrapper, { col: 0, row: 0 })
    window.dispatchEvent(pointer('pointermove', start.x + DRAG_THRESHOLD_PX + 1, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + UNIT, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + UNIT, start.y + UNIT))
    window.dispatchEvent(pointer('pointerup', start.x + UNIT, start.y + UNIT))
    expect(wrapper.emitted('draw')).toEqual([
      [[normalizeSegment({ col: 0, row: 0 }, { col: 1, row: 0 })]],
      [[normalizeSegment({ col: 1, row: 0 }, { col: 1, row: 1 })]],
    ])
    expect(wrapper.emitted('tapDot')).toBeUndefined()
  })

  it('最後の動きのあと、さらに先の点の上で離しても、最後の 1 本を引く', () => {
    const wrapper = mountBoard()
    const start = toPx({ col: 0, row: 0 })
    pressDot(wrapper, { col: 0, row: 0 })
    window.dispatchEvent(pointer('pointermove', start.x + UNIT, start.y))
    // pointermove が間引かれ、次の点 (2,0) の上でいきなり離した
    window.dispatchEvent(pointer('pointerup', start.x + UNIT * 2, start.y))
    expect(wrapper.emitted('draw')).toEqual([
      [[normalizeSegment({ col: 0, row: 0 }, { col: 1, row: 0 })]],
      [[normalizeSegment({ col: 1, row: 0 }, { col: 2, row: 0 })]],
    ])
    expect(wrapper.emitted('tapDot')).toBeUndefined()
  })

  it('スワイプの途中で disabled になったら、そのあとの動き・離した位置では何も出さない', async () => {
    const wrapper = mountBoard()
    const start = toPx({ col: 0, row: 0 })
    pressDot(wrapper, { col: 0, row: 0 })
    window.dispatchEvent(pointer('pointermove', start.x + UNIT, start.y))
    expect(wrapper.emitted('draw')).toHaveLength(1)
    await wrapper.setProps({ disabled: true })
    window.dispatchEvent(pointer('pointermove', start.x + UNIT * 2, start.y))
    window.dispatchEvent(pointer('pointerup', start.x + UNIT * 2, start.y))
    expect(wrapper.emitted('draw')).toHaveLength(1)
    expect(wrapper.emitted('tapDot')).toBeUndefined()
  })

  it('スワイプの途中は、最後にふれた点から指まで仮の線を出し、離すと消す', async () => {
    const wrapper = mountBoard()
    const start = toPx({ col: 0, row: 0 })
    pressDot(wrapper, { col: 0, row: 0 })
    window.dispatchEvent(pointer('pointermove', start.x + 50, start.y))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.preview').exists()).toBe(true)
    window.dispatchEvent(pointer('pointerup', start.x + 50, start.y))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.preview').exists()).toBe(false)
  })

  it('点をタップすると tapDot を出す', () => {
    const wrapper = mountBoard()
    const { x, y } = toPx({ col: 1, row: 1 })
    pressDot(wrapper, { col: 1, row: 1 })
    window.dispatchEvent(pointer('pointerup', x, y))
    expect(wrapper.emitted('tapDot')).toEqual([[{ col: 1, row: 1 }]])
  })

  it('点の中で少し動かして離しても、タップとして扱う', () => {
    const wrapper = mountBoard()
    const { x, y } = toPx({ col: 1, row: 1 })
    pressDot(wrapper, { col: 1, row: 1 })
    window.dispatchEvent(pointer('pointermove', x + 30, y))
    window.dispatchEvent(pointer('pointerup', x + 30, y))
    expect(wrapper.emitted('tapDot')).toEqual([[{ col: 1, row: 1 }]])
    expect(wrapper.emitted('draw')).toBeUndefined()
  })

  it('点の外まで動かして線を引かずに離したときは、何も出さない', () => {
    const wrapper = mountBoard()
    const { x, y } = toPx({ col: 1, row: 1 })
    pressDot(wrapper, { col: 1, row: 1 })
    window.dispatchEvent(pointer('pointermove', x + UNIT / 2, y))
    window.dispatchEvent(pointer('pointerup', x + UNIT / 2, y))
    expect(wrapper.emitted('tapDot')).toBeUndefined()
    expect(wrapper.emitted('draw')).toBeUndefined()
  })

  it('点の外から始めたスワイプは何も起きない', () => {
    const wrapper = mountBoard()
    const between = toPx({ col: 0, row: 0 })
    // 点 (0,0) と (1,0) の間（当たり判定の外）
    wrapper
      .find('svg')
      .element.dispatchEvent(pointer('pointerdown', between.x + UNIT / 2, between.y))
    window.dispatchEvent(pointer('pointermove', between.x + UNIT, between.y))
    window.dispatchEvent(pointer('pointerup', between.x + UNIT, between.y))
    expect(wrapper.emitted('draw')).toBeUndefined()
    expect(wrapper.emitted('tapDot')).toBeUndefined()
  })

  it('disabled のときは何も出さない', () => {
    const wrapper = mountBoard(true)
    const start = toPx({ col: 0, row: 0 })
    pressDot(wrapper, { col: 0, row: 0 })
    window.dispatchEvent(pointer('pointermove', start.x + UNIT, start.y))
    window.dispatchEvent(pointer('pointerup', start.x + UNIT, start.y))
    pressDot(wrapper, { col: 1, row: 1 })
    window.dispatchEvent(pointer('pointerup', 0, 0))
    expect(wrapper.emitted('draw')).toBeUndefined()
    expect(wrapper.emitted('tapDot')).toBeUndefined()
  })

  it('選んでいる点を、大きさと輪で目立たせる', async () => {
    const wrapper = mountBoard()
    expect(wrapper.find('.highlight').exists()).toBe(false)
    await wrapper.setProps({ selected: { col: 2, row: 0 } })
    expect(wrapper.find('.highlight-ring').attributes('cx')).toBe('2')
    expect(wrapper.find('.highlight-dot').attributes('cy')).toBe('0')
  })
})
