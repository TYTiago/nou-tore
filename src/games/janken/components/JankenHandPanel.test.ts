import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import JankenHandIcon from './JankenHandIcon.vue'
import JankenHandPanel from './JankenHandPanel.vue'

describe('JankenHandPanel', () => {
  it('手がないときは「？」を出す', () => {
    const wrapper = mount(JankenHandPanel, { props: { label: 'あなた', hand: null } })
    expect(wrapper.get('.label').text()).toBe('あなた')
    expect(wrapper.get('.unknown').text()).toBe('？')
    expect(wrapper.get('.frame').classes()).toContain('is-empty')
    expect(wrapper.findComponent(JankenHandIcon).exists()).toBe(false)
  })

  it('手があるときは、絵を出し、名前は読み上げだけにする', () => {
    const wrapper = mount(JankenHandPanel, { props: { label: 'あいて', hand: 'paper' } })
    expect(wrapper.findComponent(JankenHandIcon).props('hand')).toBe('paper')
    expect(wrapper.get('.icon').attributes('aria-label')).toBe('パー')
    expect(wrapper.text()).not.toContain('パー')
    expect(wrapper.find('.unknown').exists()).toBe(false)
  })
})
