import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import JankenHandIcon from './JankenHandIcon.vue'
import JankenHandPanel from './JankenHandPanel.vue'

describe('JankenHandPanel', () => {
  it('手がないときは「？」を出し、名前は場所だけ取って見せない', () => {
    const wrapper = mount(JankenHandPanel, { props: { label: 'あなた', hand: null } })
    expect(wrapper.get('.label').text()).toBe('あなた')
    expect(wrapper.get('.unknown').text()).toBe('？')
    expect(wrapper.get('.frame').classes()).toContain('is-empty')
    expect(wrapper.get('.name').classes()).toContain('is-hidden')
    expect(wrapper.findComponent(JankenHandIcon).exists()).toBe(false)
  })

  it('手があるときは、絵と名前を出す', () => {
    const wrapper = mount(JankenHandPanel, { props: { label: 'あいて', hand: 'paper' } })
    expect(wrapper.findComponent(JankenHandIcon).props('hand')).toBe('paper')
    expect(wrapper.get('.name').text()).toBe('パー')
    expect(wrapper.get('.name').classes()).not.toContain('is-hidden')
    expect(wrapper.find('.unknown').exists()).toBe(false)
  })
})
