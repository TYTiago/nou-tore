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

  it('reserveInstruction を渡すと、見えない文で高さを取っておく。省略すると何も足さない', () => {
    expect(mount(QuestionFrame, { props: PROPS }).find('.instruction-reserve').exists()).toBe(false)
    const wrapper = mount(QuestionFrame, { props: { ...PROPS, reserveInstruction: 'ながい ぶん' } })
    expect(wrapper.get('.instruction-text').text()).toBe(PROPS.instruction)
    expect(wrapper.get('.instruction-reserve').text()).toBe('ながい ぶん')
    expect(wrapper.get('.instruction-reserve').attributes('aria-hidden')).toBe('true')
  })

  it('actions スロットの中身を上の段に出し、answer スロットがなければ下の段を作らない', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { actions: '<button class="action">こたえを 見る</button>' },
    })
    expect(wrapper.find('.header .action').exists()).toBe(true)
    expect(wrapper.find('.answer').exists()).toBe(false)
    const withAnswer = mount(QuestionFrame, { props: PROPS, slots: { answer: '<p>こたえ</p>' } })
    expect(withAnswer.find('.answer').exists()).toBe(true)
    expect(withAnswer.find('.header .actions').exists()).toBe(false)
  })

  it('note スロットの中身を、上の段の指示文と同じ場所に出す', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { note: '<p class="note">みつけた 0 / 5</p>' },
    })
    expect(wrapper.find('.header .instruction-area .note').exists()).toBe(true)
    expect(wrapper.find('.question .note').exists()).toBe(false)
  })

  it('wide のときだけ、画面の幅いっぱいに見せる指定を付ける', () => {
    expect(mount(QuestionFrame, { props: PROPS }).classes()).not.toContain('question-frame--wide')
    expect(mount(QuestionFrame, { props: { ...PROPS, wide: true } }).classes()).toContain(
      'question-frame--wide',
    )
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
