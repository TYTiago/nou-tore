import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import QuestionFrame from './QuestionFrame.vue'

const PROPS = { current: 1, total: 5, instruction: 'こたえを えらんでください' }

describe('QuestionFrame', () => {
  it('指示文の文字列を表示する', () => {
    const wrapper = mount(QuestionFrame, { props: PROPS })
    expect(wrapper.get('.instruction').text()).toBe('こたえを えらんでください')
  })

  it('spaced のときだけ、空白の所だけで改行する指定を付ける', () => {
    expect(mount(QuestionFrame, { props: PROPS }).get('.instruction').classes()).not.toContain(
      'instruction--spaced',
    )
    expect(
      mount(QuestionFrame, { props: { ...PROPS, spaced: true } })
        .get('.instruction')
        .classes(),
    ).toContain('instruction--spaced')
  })
})
