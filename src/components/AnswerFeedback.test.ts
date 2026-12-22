import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from './AnswerFeedback.vue'

describe('AnswerFeedback', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('正解は○を出し、「正解です」は画面に出さず読み上げだけにする', () => {
    const wrapper = mount(AnswerFeedback, { props: { correct: true } })
    expect(wrapper.find('circle').exists()).toBe(true)
    expect(wrapper.find('polygon').exists()).toBe(false)
    expect(wrapper.find('.answer').exists()).toBe(false)
    expect(wrapper.get('.sr-only').text()).toBe('正解です')
  })

  it('不正解は△を出し、「おしい！」は画面に出さず読み上げだけにする', () => {
    const wrapper = mount(AnswerFeedback, { props: { correct: false } })
    expect(wrapper.find('polygon').exists()).toBe(true)
    expect(wrapper.find('circle').exists()).toBe(false)
    expect(wrapper.find('.answer').exists()).toBe(false)
    expect(wrapper.get('.sr-only').text()).toBe('おしい！')
  })

  it('answer を渡すと、△の下に正解の値だけを出す（読み上げは「正解は〜です」）', () => {
    const wrapper = mount(AnswerFeedback, { props: { correct: false, answer: '3時15分' } })
    expect(wrapper.get('.answer').text()).toBe('3時15分')
    expect(wrapper.get('.sr-only').text()).toBe('おしい！ 正解は「3時15分」です')
  })

  it('スロットで正解の見た目を変えても、読み上げは answer を使う', () => {
    const wrapper = mount(AnswerFeedback, {
      props: { correct: false, answer: 'あつい' },
      slots: { default: '暑い' },
    })
    expect(wrapper.get('.answer').text()).toBe('暑い')
    expect(wrapper.get('.sr-only').text()).toBe('おしい！ 正解は「あつい」です')
  })

  it('autoHide のときは、少し見せてから消す', async () => {
    const wrapper = mount(AnswerFeedback, { props: { correct: false, autoHide: true } })
    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS - 1)
    expect(wrapper.find('.answer-feedback').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.find('.answer-feedback').exists()).toBe(false)
  })

  it('autoHide でなければ、時間がたっても消さない', async () => {
    const wrapper = mount(AnswerFeedback, { props: { correct: true } })
    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS * 2)
    expect(wrapper.find('.answer-feedback').exists()).toBe(true)
  })
})
