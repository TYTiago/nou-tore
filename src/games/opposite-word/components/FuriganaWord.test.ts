import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FuriganaWord from './FuriganaWord.vue'

describe('FuriganaWord', () => {
  it('漢字の上にふりがなを出し、読み上げは読みを 1 回だけにする', () => {
    const wrapper = mount(FuriganaWord, { props: { word: { text: '寒い', reading: 'さむい' } } })
    expect(wrapper.get('.ruby').text()).toBe('さむ')
    expect(wrapper.get('.base').text()).toBe('寒')
    expect(wrapper.get('.okurigana').text()).toBe('い')
    expect(wrapper.get('.letters').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('.sr-only').text()).toBe('さむい')
  })

  it('漢字がないことばでも、ふりがなの行を残す（文字の下の線をそろえるため）', () => {
    const wrapper = mount(FuriganaWord, {
      props: { word: { text: 'ほどく', reading: 'ほどく' } },
    })
    expect(wrapper.get('.ruby').text()).toBe('')
    expect(wrapper.get('.okurigana').text()).toBe('ほどく')
    expect(wrapper.get('.sr-only').text()).toBe('ほどく')
  })
})
