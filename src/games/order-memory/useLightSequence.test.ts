import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { GAP_MS, LEAD_IN_MS, LIT_MS } from './constants'
import { useLightSequence } from './useLightSequence'

/** composable をコンポーネントの中で使う（外したときの後始末も確かめるため） */
function mountLight() {
  let light: ReturnType<typeof useLightSequence> | undefined
  const wrapper = mount(
    defineComponent({
      setup() {
        light = useLightSequence()
        return () => h('div')
      },
    }),
  )
  if (!light) throw new Error('composable が作られていません')
  return { wrapper, light }
}

describe('useLightSequence', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('少し待ってから順に光り、間は消え、最後のあとに onDone が 1 回だけ呼ばれる', () => {
    const { light } = mountLight()
    const onDone = vi.fn<() => void>()
    light.start([3, 1], onDone)

    expect(light.litCellId.value).toBeNull()
    vi.advanceTimersByTime(LEAD_IN_MS - 1)
    expect(light.litCellId.value).toBeNull()
    vi.advanceTimersByTime(1)
    expect(light.litCellId.value).toBe(3)

    vi.advanceTimersByTime(LIT_MS)
    expect(light.litCellId.value).toBeNull()
    vi.advanceTimersByTime(GAP_MS)
    expect(light.litCellId.value).toBe(1)

    vi.advanceTimersByTime(LIT_MS)
    expect(light.litCellId.value).toBeNull()
    expect(onDone).not.toHaveBeenCalled()
    vi.advanceTimersByTime(GAP_MS)
    expect(onDone).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(10_000)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('順番が空なら、少し待ってから onDone だけが 1 回呼ばれる', () => {
    const { light } = mountLight()
    const onDone = vi.fn<() => void>()
    light.start([], onDone)
    vi.advanceTimersByTime(LEAD_IN_MS)
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(light.litCellId.value).toBeNull()
  })

  it('stop のあとは光らず、onDone も呼ばれない', () => {
    const { light } = mountLight()
    const onDone = vi.fn<() => void>()
    light.start([0, 1, 2], onDone)
    vi.advanceTimersByTime(LEAD_IN_MS)
    expect(light.litCellId.value).toBe(0)
    light.stop()
    expect(light.litCellId.value).toBeNull()
    vi.advanceTimersByTime(10_000)
    expect(light.litCellId.value).toBeNull()
    expect(onDone).not.toHaveBeenCalled()
  })

  it('途中で start すると、前のものは取り消される', () => {
    const { light } = mountLight()
    const first = vi.fn<() => void>()
    const second = vi.fn<() => void>()
    light.start([0, 1], first)
    vi.advanceTimersByTime(LEAD_IN_MS)
    light.start([5], second)
    expect(light.litCellId.value).toBeNull()
    vi.advanceTimersByTime(LEAD_IN_MS)
    expect(light.litCellId.value).toBe(5)
    vi.advanceTimersByTime(10_000)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('コンポーネントを外すと止まる', () => {
    const { wrapper, light } = mountLight()
    const onDone = vi.fn<() => void>()
    light.start([0, 1], onDone)
    wrapper.unmount()
    vi.advanceTimersByTime(10_000)
    expect(onDone).not.toHaveBeenCalled()
  })
})
