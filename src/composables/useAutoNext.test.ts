import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import BigButton from '@/components/BigButton.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS, useAutoNext } from './useAutoNext'
import { provideGameSession } from './useGameSession'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from './useTapGuard'

function setup() {
  const correct = ref(false)
  const paused = ref(false)
  const next = vi.fn<() => void>(() => {
    correct.value = false
  })
  const Child = defineComponent({
    setup() {
      useAutoNext(() => correct.value, next)
      return () => h(BigButton, { onPress: next }, () => '次へ')
    },
  })
  const Parent = defineComponent({
    setup() {
      provideGameSession({ requestQuit: () => {}, paused })
      return () => h(Child)
    },
  })
  return { correct, paused, next, wrapper: mount(Parent) }
}

describe('useAutoNext', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(async () => {
    // アプリ全体で共有しているタップのロックを、次のテストに残さない
    await vi.runAllTimersAsync()
    vi.useRealTimers()
  })

  it('正解してから決まった時間がたつと、1 回だけ次へ進む', async () => {
    const { correct, next } = setup()
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(next).not.toHaveBeenCalled()

    correct.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS - 1)
    expect(next).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(next).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('進んだあとも正解のまま（最後の問題）なら、くり返さない', async () => {
    const { correct, next } = setup()
    next.mockImplementation(() => {})
    correct.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 5)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('「やめる」の確認を出している間は進まず、閉じたら数え直す', async () => {
    const { correct, paused, next } = setup()
    correct.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS - 100)
    paused.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(next).not.toHaveBeenCalled()

    paused.value = false
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS - 1)
    expect(next).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('時間切れの直前に「次へ」を押しても、二重に進まない', async () => {
    const { correct, next, wrapper } = setup()
    correct.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS - 50)
    await wrapper.get('button').trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS + AUTO_NEXT_MS * 2)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('自動で進んだ直後のタップは受け付けず、少したつと受け付ける', async () => {
    const { correct, next, wrapper } = setup()
    correct.value = true
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    await wrapper.get('button').trigger('click')
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_LOCK_MS)
    expect(next).toHaveBeenCalledTimes(1)

    await wrapper.get('button').trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS)
    expect(next).toHaveBeenCalledTimes(2)
  })

  it('画面を離れたら進まない', async () => {
    const { correct, next, wrapper } = setup()
    correct.value = true
    await nextTick()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(next).not.toHaveBeenCalled()
  })
})
