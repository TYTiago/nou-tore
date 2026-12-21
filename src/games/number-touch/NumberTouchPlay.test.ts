import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import NumberTouchPlay from './NumberTouchPlay.vue'
import NumberTouchBoard from './components/NumberTouchBoard.vue'
import { FRAME_INSTRUCTION, LEVEL_SETTINGS } from './constants'
import { isSameLayout } from './logic'
import type { NumberTouchLayout, NumberTouchLevelId } from './types'

function mountPlay(level: NumberTouchLevelId | null, questionCount: number) {
  return mount(NumberTouchPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

function numberButton(wrapper: Wrapper, value: number) {
  const button = wrapper
    .findAll('button.number')
    .find((b) => b.text().replace('おしました', '').replace('✓', '').trim() === String(value))
  if (!button) throw new Error(`ボタンが見つかりません：${value}`)
  return button
}

async function pressNumber(wrapper: Wrapper, value: number) {
  await numberButton(wrapper, value).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

async function pressNext(wrapper: Wrapper) {
  await wrapper.get('button.next').trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

function boardLayout(wrapper: Wrapper): NumberTouchLayout {
  const layout = wrapper.findComponent(NumberTouchBoard).props('layout')
  if (!layout) throw new Error('盤面がありません')
  return layout
}

const numberCount = (wrapper: Wrapper) => wrapper.findAll('button.number').length
const shownNext = (wrapper: Wrapper) => wrapper.get('.hint-number').text()

/** 今の問題を 1 から順にすべて押す */
async function clearCurrent(wrapper: Wrapper) {
  const count = numberCount(wrapper)
  for (let value = 1; value <= count; value++) await pressNumber(wrapper, value)
}

describe('NumberTouchPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('上の段の指示文はどの問題でも同じで、「つぎは 1」から始まる', () => {
    const wrapper = mountPlay('easy', 3)
    expect(wrapper.findComponent(QuestionFrame).props('instruction')).toBe(FRAME_INSTRUCTION)
    expect(wrapper.get('.hint').text()).toContain('つぎは')
    expect(shownNext(wrapper)).toBe('1')
  })

  it.each([
    ['easy', 5],
    ['normal', 10],
    ['hard', 12],
  ] as const)('レベル %s では数字が %i 個出る', (level, count) => {
    expect(LEVEL_SETTINGS[level].count).toBe(count)
    expect(numberCount(mountPlay(level, 3))).toBe(count)
  })

  it('レベルがわからないときは、やさしい（5 個）にする', () => {
    expect(numberCount(mountPlay(null, 3))).toBe(LEVEL_SETTINGS.easy.count)
  })

  it('次の数字を押すと「つぎは」が進み、押した数字は押せない状態になる', async () => {
    const wrapper = mountPlay('easy', 3)
    await pressNumber(wrapper, 1)
    expect(shownNext(wrapper)).toBe('2')
    expect(numberButton(wrapper, 1).attributes('disabled')).toBeDefined()
    expect(wrapper.emitted('answer')).toBeUndefined()
  })

  it('ちがう数字を押しても何も変わらず、answer も出さない', async () => {
    const wrapper = mountPlay('easy', 3)
    await pressNumber(wrapper, 3)
    expect(shownNext(wrapper)).toBe('1')
    expect(numberButton(wrapper, 3).attributes('disabled')).toBeUndefined()
    expect(wrapper.emitted('answer')).toBeUndefined()
    expect(wrapper.find('.answer-row').exists()).toBe(false)
  })

  it('続けて素早く押しても、押下表示の間に押した 2 つ目は受け付けない', async () => {
    const wrapper = mountPlay('easy', 3)
    await numberButton(wrapper, 1).trigger('click')
    await numberButton(wrapper, 2).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(shownNext(wrapper)).toBe('2')
  })

  it('クリアするまで下の段には何も出さない', async () => {
    const wrapper = mountPlay('easy', 3)
    expect(wrapper.find('.answer-row').exists()).toBe(false)
    await pressNumber(wrapper, 1)
    await pressNumber(wrapper, 2)
    expect(wrapper.find('.answer-row').exists()).toBe(false)
  })

  it('最後まで押すとクリア：answer(true) を 1 回だけ出し、○と「次へ」を出す', async () => {
    const wrapper = mountPlay('easy', 3)
    await pressNumber(wrapper, 2) // まちがえても数えない
    await clearCurrent(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(wrapper.get('button.next').text()).toBe('次へ')
    // クリアしたら数字はすべて押せない
    for (const button of wrapper.findAll('button.number')) {
      expect(button.attributes('disabled')).toBeDefined()
    }
    // 「つぎは」は押せない数字を指さないよう隠す（場所は残す）
    expect(wrapper.get('.hint').classes()).toContain('is-hidden')
  })

  it('「次へ」で次の問題に進み、「つぎは 1」に戻って盤面を作り直す', async () => {
    const wrapper = mountPlay('easy', 3)
    const firstLayout = boardLayout(wrapper)
    await clearCurrent(wrapper)
    await pressNext(wrapper)
    expect(wrapper.findComponent(QuestionFrame).props('current')).toBe(2)
    expect(shownNext(wrapper)).toBe('1')
    expect(wrapper.find('.answer-row').exists()).toBe(false)
    expect(wrapper.get('.hint').classes()).not.toContain('is-hidden')
    expect(isSameLayout(firstLayout, boardLayout(wrapper))).toBe(false)
    expect(wrapper.findAll('button.number:disabled')).toHaveLength(0)
  })

  it('最後の問題は「結果を見る」になり、押すと finish を 1 回だけ出す（連打しても 1 回）', async () => {
    const wrapper = mountPlay('easy', 3)
    for (let i = 0; i < 3; i++) {
      await clearCurrent(wrapper)
      if (i < 2) await pressNext(wrapper)
    }
    expect(wrapper.emitted('answer')).toEqual([[true], [true], [true]])
    expect(wrapper.get('button.next').text()).toBe('結果を見る')
    await pressNext(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
