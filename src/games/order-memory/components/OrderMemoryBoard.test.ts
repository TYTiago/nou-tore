import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import { LIT_MARK } from '../constants'
import { parseShape } from '../logic'
import type { CellView } from '../types'
import OrderMemoryBoard from './OrderMemoryBoard.vue'

/** T字（4 マス） */
const shape = parseShape({ name: 'T字', rows: ['###', '.#.'] })
const IDLE: CellView = { kind: 'idle' }

function mountBoard(views: readonly CellView[], interactive: boolean) {
  return mount(OrderMemoryBoard, { props: { shape, views, interactive } })
}

type Wrapper = ReturnType<typeof mountBoard>

const cell = (wrapper: Wrapper, id: number) => wrapper.get(`[data-cell="${id}"]`)

describe('OrderMemoryBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('形のマスの数だけマスが出て、位置を grid で指定する', () => {
    const wrapper = mountBoard([IDLE, IDLE, IDLE, IDLE], false)
    expect(wrapper.findAll('.cell')).toHaveLength(4)
    // T字の 4 つ目のマスは 2 段目・2 列目
    const element = cell(wrapper, 3).element
    if (!(element instanceof HTMLElement)) throw new Error('マスがありません')
    expect(element.style.gridColumn).toBe('2')
    expect(element.style.gridRow).toBe('2')
  })

  it('押せないときは、どのマスもボタンにしない', () => {
    const wrapper = mountBoard([IDLE, { kind: 'lit' }, IDLE, IDLE], false)
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('光っているマスは ★ と読み上げの文字を出す', () => {
    const wrapper = mountBoard([IDLE, { kind: 'lit' }, IDLE, IDLE], false)
    expect(cell(wrapper, 1).classes()).toContain('cell--lit')
    expect(cell(wrapper, 1).text()).toContain(LIT_MARK)
    expect(cell(wrapper, 1).text()).toContain('ひかっています')
    expect(cell(wrapper, 0).text()).not.toContain(LIT_MARK)
  })

  it('答えるときは、まだ押していないマスがボタンになり、押すと tap に id が出る', async () => {
    const wrapper = mountBoard([IDLE, IDLE, IDLE, IDLE], true)
    expect(wrapper.findAll('button')).toHaveLength(4)
    await cell(wrapper, 2).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(wrapper.emitted('tap')).toEqual([[2]])
  })

  it('押したマスは押せないボタンで、押した順番の番号を出す', async () => {
    const wrapper = mountBoard([{ kind: 'tapped', order: 2 }, IDLE, IDLE, IDLE], true)
    const tapped = cell(wrapper, 0)
    expect(tapped.attributes('disabled')).toBeDefined()
    expect(tapped.text()).toContain('2')
    expect(tapped.text()).toContain('2ばんめに おしました')
    await tapped.trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(wrapper.emitted('tap')).toBeUndefined()
  })

  it('正しい順番を見せるときは、番号と正解の見た目を出す', () => {
    const wrapper = mountBoard(
      [{ kind: 'revealed', order: 1 }, IDLE, { kind: 'revealed', order: 2 }, IDLE],
      false,
    )
    expect(cell(wrapper, 0).classes()).toContain('cell--revealed')
    expect(cell(wrapper, 0).text()).toContain('1')
    expect(cell(wrapper, 2).text()).toContain('2ばんめ')
    expect(cell(wrapper, 1).classes()).toContain('cell--idle')
  })
})
