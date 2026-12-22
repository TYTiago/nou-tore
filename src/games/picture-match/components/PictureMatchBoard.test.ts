import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import type { CardView, MatchCard } from '../types'
import PictureMatchBoard from './PictureMatchBoard.vue'

const APPLE = { id: 'apple', name: 'りんご', emoji: '🍎' }
const UMBRELLA = { id: 'umbrella', name: 'かさ', emoji: '☂️' }
const CARDS: readonly MatchCard[] = [APPLE, UMBRELLA, APPLE, UMBRELLA].map((item, id) => ({
  id,
  item,
}))

function mountBoard(views: readonly CardView[], interactive: boolean) {
  return mount(PictureMatchBoard, { props: { cards: CARDS, views, cols: 2, rows: 2, interactive } })
}

describe('PictureMatchBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('めくれるときは裏のカードだけがボタンで、押すと flip に ID が出る', async () => {
    const wrapper = mountBoard(['open', 'back', 'back', 'back'], true)
    expect(wrapper.findAll('.card')).toHaveLength(4)
    expect(wrapper.findAll('button')).toHaveLength(3)
    await wrapper.get('[data-card="2"]').trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(wrapper.emitted('flip')).toEqual([[2]])
  })

  it('めくれないときは、裏のカードもボタンにしない', () => {
    expect(mountBoard(['open', 'open', 'back', 'back'], false).findAll('button')).toHaveLength(0)
  })

  it.each([true, false])('裏のカードに絵と名前を出さない（めくれる：%s）', (interactive) => {
    const text = mountBoard(['back', 'back', 'back', 'back'], interactive).text()
    expect(text).toContain('1ばんめの カード、うらむき')
    for (const { name, emoji } of [APPLE, UMBRELLA]) {
      expect(text).not.toContain(name)
      expect(text).not.toContain(emoji)
    }
  })

  it('表のカードは絵と名前を出し、そろったカードは読み上げでも伝える', () => {
    const wrapper = mountBoard(['matched', 'open', 'matched', 'back'], true)
    const matched = wrapper.get('[data-card="0"]')
    expect(matched.classes()).toContain('card--matched')
    expect(matched.text()).toContain('🍎')
    expect(matched.text()).toContain('りんご')
    expect(matched.text()).toContain('そろいました')
    expect(wrapper.get('[data-card="1"]').text()).not.toContain('そろいました')
  })
})
