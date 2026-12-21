import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { DRAG_THRESHOLD_PX } from '@/composables/usePointerDrag'
import { createSeededRandom } from '@/utils/random'
import { FRUITS } from '../data'
import { boardBox, cellCenter, generateMaze } from '../logic'
import type { MazePosition } from '../types'
import MazeBoard from './MazeBoard.vue'

/** 1 マスを何 px で描いたことにするか（盤面の枠を差し替える） */
const UNIT = 100

const maze = generateMaze(4, 3, 6, createSeededRandom(1))
const box = boardBox(maze)
const fruit = FRUITS[0]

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

/** めいろの座標 → 画面の位置（px） */
const toPx = (position: MazePosition) => ({
  x: (position.x - box.x) * UNIT,
  y: (position.y - box.y) * UNIT,
})

function mountBoard(disabled = false) {
  if (!fruit) throw new Error('くだものがありません')
  return mount(MazeBoard, {
    props: { maze, fruit, position: cellCenter(maze.start), disabled, reached: false },
    attachTo: document.body,
  })
}

describe('MazeBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, box.width * UNIT, box.height * UNIT),
    )
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('くだものをなぞると、指が動くたびに dragTo を出し、離すと release を 1 回出す', () => {
    const wrapper = mountBoard()
    const start = toPx(cellCenter(maze.start))
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + DRAG_THRESHOLD_PX + 1, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + 40, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + 50, start.y))
    expect(wrapper.emitted('dragTo')).toHaveLength(3)
    window.dispatchEvent(pointer('pointerup', start.x + 50, start.y))
    expect(wrapper.emitted('release')).toHaveLength(1)
  })

  it('くだものの端を掴んでも、掴んだ位置のずれを保ったまま動かす', () => {
    const wrapper = mountBoard()
    const start = toPx(cellCenter(maze.start))
    // 中心から右へ 30px（0.3 マス）の所を掴み、右へ 50px 動かす
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x + 30, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + 80, start.y))
    const [target] = wrapper.emitted<[MazePosition]>('dragTo')?.[0] ?? []
    expect(target?.x).toBeCloseTo(maze.start.col + 0.5)
    expect(target?.y).toBeCloseTo(maze.start.row)
  })

  it('取り消し（pointercancel）でも release を 1 回出す', () => {
    const wrapper = mountBoard()
    const start = toPx(cellCenter(maze.start))
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + 40, start.y))
    window.dispatchEvent(pointer('pointercancel', 0, 0))
    expect(wrapper.emitted('release')).toHaveLength(1)
  })

  it('マスのタップは tapCell、くだもののタップは何も出さない', () => {
    const wrapper = mountBoard()
    const start = toPx(cellCenter(maze.start))
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x, start.y))
    window.dispatchEvent(pointer('pointerup', start.x, start.y))
    expect(wrapper.emitted('tapCell')).toBeUndefined()
    expect(wrapper.emitted('dragTo')).toBeUndefined()

    const cells = wrapper.findAll('.cell-hit')
    const target = cells[1]
    if (!target) throw new Error('マスがありません')
    target.element.dispatchEvent(pointer('pointerdown', 300, 300))
    window.dispatchEvent(pointer('pointerup', 300, 300))
    expect(wrapper.emitted('tapCell')).toEqual([[{ col: 1, row: 0 }]])
  })

  it('くだものに指を置いた瞬間から、掴んだ見た目になる', async () => {
    const wrapper = mountBoard()
    const start = toPx(cellCenter(maze.start))
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x, start.y))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.fruit').classes()).toContain('is-grabbed')
    window.dispatchEvent(pointer('pointerup', start.x, start.y))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.fruit').classes()).not.toContain('is-grabbed')
  })

  it('disabled のときは何も出さない', () => {
    const wrapper = mountBoard(true)
    const start = toPx(cellCenter(maze.start))
    wrapper.find('.fruit').element.dispatchEvent(pointer('pointerdown', start.x, start.y))
    window.dispatchEvent(pointer('pointermove', start.x + 50, start.y))
    window.dispatchEvent(pointer('pointerup', start.x + 50, start.y))
    wrapper.findAll('.cell-hit')[1]?.element.dispatchEvent(pointer('pointerdown', 300, 300))
    window.dispatchEvent(pointer('pointerup', 300, 300))
    expect(wrapper.emitted('dragTo')).toBeUndefined()
    expect(wrapper.emitted('release')).toBeUndefined()
    expect(wrapper.emitted('tapCell')).toBeUndefined()
  })
})
