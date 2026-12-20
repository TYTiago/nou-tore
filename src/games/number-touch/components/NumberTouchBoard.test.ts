import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import { createSeededRandom } from '@/utils/random'
import { LEVEL_SETTINGS } from '../constants'
import { generateLayout } from '../logic'
import NumberTouchBoard from './NumberTouchBoard.vue'

const layout = generateLayout(LEVEL_SETTINGS.normal, createSeededRandom(1))

function mountBoard(nextNumber: number, disabled = false) {
  return mount(NumberTouchBoard, { props: { layout, nextNumber, disabled } })
}

type Wrapper = ReturnType<typeof mountBoard>

/** 数字のボタン（✓・読み上げ用の文字を除いた数字で探す） */
function numberButton(wrapper: Wrapper, value: number) {
  const button = wrapper
    .findAll('button.number')
    .find((b) => b.text().replace('おしました', '').replace('✓', '').trim() === String(value))
  if (!button) throw new Error(`ボタンが見つかりません：${value}`)
  return button
}

async function press(wrapper: Wrapper, value: number) {
  await numberButton(wrapper, value).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

describe('NumberTouchBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('数字の数だけボタンが出て、マス目と置き場所を CSS の変数で渡す', () => {
    const wrapper = mountBoard(1)
    const buttons = wrapper.findAll('button.number')
    expect(buttons).toHaveLength(layout.items.length)
    const style = wrapper.get('.board').attributes('style') ?? ''
    expect(style).toContain(`--cols: ${layout.grid.cols}`)
    expect(style).toContain(`--rows: ${layout.grid.rows}`)
    const first = layout.items[0]
    if (!first) throw new Error('数字がありません')
    const buttonStyle = numberButton(wrapper, first.value).attributes('style') ?? ''
    expect(buttonStyle).toContain(`--col: ${first.col}`)
    expect(buttonStyle).toContain(`--row: ${first.row}`)
  })

  it('次に押す数字より小さい数字は押せない状態で ✓ が付き、それ以外は押せて ✓ がない', () => {
    const wrapper = mountBoard(4)
    for (const item of layout.items) {
      const button = numberButton(wrapper, item.value)
      const tapped = item.value < 4
      expect(button.attributes('disabled') !== undefined).toBe(tapped)
      expect(button.find('.check').exists()).toBe(tapped)
    }
  })

  it('押すと、正しいかどうかによらず押した数字を tap で知らせる', async () => {
    const wrapper = mountBoard(1)
    await press(wrapper, 5)
    await press(wrapper, 1)
    expect(wrapper.emitted('tap')).toEqual([[5], [1]])
  })

  it('disabled のときはすべて押せず、tap を出さない', async () => {
    const wrapper = mountBoard(1, true)
    for (const button of wrapper.findAll('button.number')) {
      expect(button.attributes('disabled')).toBeDefined()
    }
    await press(wrapper, 1)
    expect(wrapper.emitted('tap')).toBeUndefined()
  })
})
