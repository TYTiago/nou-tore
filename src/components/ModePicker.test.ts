import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import type { PlayModeId } from '@/types/playMode'
import ModePicker from './ModePicker.vue'

describe('ModePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  async function setup(modelValue: PlayModeId) {
    const wrapper = mount(ModePicker, { props: { modelValue }, attachTo: document.body })
    const press = async (selector: string, index = 0) => {
      await wrapper.findAll(selector)[index]?.trigger('click')
      await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    }
    return { wrapper, press }
  }

  it('はじめは閉じていて、今のモードをボタンに出す', async () => {
    const { wrapper } = await setup('limit')
    expect(wrapper.get('.trigger').text()).toContain('時間内にとく')
    expect(wrapper.get('.trigger').attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.panel').exists()).toBe(false)
  })

  it('押すと 4 つのモードが開き、選んでいるものだけに印を付ける', async () => {
    const { wrapper, press } = await setup('limit')
    await press('.trigger')
    expect(wrapper.get('.trigger').attributes('aria-expanded')).toBe('true')
    const buttons = wrapper.findAll('.panel button')
    expect(buttons.map((button) => button.text())).toEqual([
      'ふつう',
      '何問とけるか',
      '時間内にとく',
      '時間を測る',
    ])
    expect(buttons.map((button) => button.attributes('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
    ])
    expect(buttons.map((button) => button.find('.is-selected').exists())).toEqual([
      false,
      false,
      true,
      false,
    ])
  })

  it('選ぶと知らせて閉じ、開くボタンにフォーカスをもどす', async () => {
    const { wrapper, press } = await setup('normal')
    await press('.trigger')
    await press('.panel button', 3)
    expect(wrapper.emitted('update:modelValue')).toEqual([['measure']])
    expect(wrapper.find('.panel').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.trigger').element)
  })

  it('外側を押す・Esc では、選ばずに閉じる', async () => {
    const { wrapper, press } = await setup('normal')
    await press('.trigger')
    await wrapper.get('.backdrop').trigger('click')
    expect(wrapper.find('.panel').exists()).toBe(false)
    await press('.trigger')
    await wrapper.get('.panel').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('.panel').exists()).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})
