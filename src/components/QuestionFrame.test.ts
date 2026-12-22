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

  it('feedback スロットの中身を、中央の枠（問題）の中に重ねて出す', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { default: '<p class="problem">問題</p>', feedback: '<span class="mark">○</span>' },
    })
    expect(wrapper.find('.question .feedback-layer .mark').exists()).toBe(true)
    expect(wrapper.find('.answer .mark').exists()).toBe(false)
  })
})
