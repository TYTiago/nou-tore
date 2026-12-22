import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import RandomMixPlay from './RandomMixPlay.vue'

const { load } = vi.hoisted(() => ({ load: vi.fn<() => Promise<object>>() }))
vi.mock('@/games', () => ({
  GAMES: [{ id: 'dummy', title: '', description: '', picture: {}, levels: [], component: load }],
}))

const mountOne = () => mount(RandomMixPlay, { props: { level: 'easy', questionCount: 1 } })

describe('問題画面の読み込みに失敗したとき', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    load.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('もう一度読み込んで成功すれば、問題を出す', async () => {
    load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ render: () => '問題' })
    const wrapper = mountOne()
    await flushPromises()
    expect(wrapper.text()).toBe('問題')
  })

  it('失敗が続けば代わりの画面を出し、答えずに先へ進める', async () => {
    load.mockRejectedValue(new Error('offline'))
    const wrapper = mountOne()
    await flushPromises()
    await wrapper.get('button.next').trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(wrapper.emitted('answer')).toBeUndefined()
  })
})
