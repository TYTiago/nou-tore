import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from '@/components/AnswerFeedback.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import ItemSortBoard from './components/ItemSortBoard.vue'
import { INSTRUCTIONS } from './constants'
import ItemSortPlay from './ItemSortPlay.vue'
import type { ItemSortLevelId, ItemSortQuestion, SortPieceData, SortState } from './types'

function mountPlay(level: ItemSortLevelId = 'easy', questionCount = 3) {
  return mount(ItemSortPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const boardOf = (wrapper: Wrapper) => wrapper.findComponent(ItemSortBoard)
const questionOf = (wrapper: Wrapper): ItemSortQuestion => boardOf(wrapper).props('question')
const stateOf = (wrapper: Wrapper): SortState => boardOf(wrapper).props('state')
const numberOf = (wrapper: Wrapper) => wrapper.findComponent(QuestionFrame).props('current')

/** 表示中の正誤の記号 */
function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' {
  if (!wrapper.find('.answer-feedback').exists()) return ''
  return wrapper.findComponent(AnswerFeedback).props('correct') ? 'correct' : 'retry'
}

function pieceAt(wrapper: Wrapper, position: number): SortPieceData {
  const piece = questionOf(wrapper).pieces[position]
  if (!piece) throw new Error(`品物がありません：${position}`)
  return piece
}

async function drop(wrapper: Wrapper, pieceId: number, boxId: number) {
  boardOf(wrapper).vm.$emit('dropPiece', pieceId, boxId)
  await nextTick()
}

/** タップで選んで、タップで入れる */
async function tapInto(wrapper: Wrapper, pieceId: number, boxId: number) {
  boardOf(wrapper).vm.$emit('tapPiece', pieceId)
  await nextTick()
  boardOf(wrapper).vm.$emit('tapBox', boxId)
  await nextTick()
}

async function clearCurrent(wrapper: Wrapper) {
  for (const { id, boxId } of questionOf(wrapper).pieces) await drop(wrapper, id, boxId)
}

async function pressNext(wrapper: Wrapper) {
  await wrapper.get('button.next').trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

/** ちがう箱（箱は 2 つ以上あるので、となりの番号にする） */
const wrongBox = (wrapper: Wrapper, piece: SortPieceData) =>
  (piece.boxId + 1) % questionOf(wrapper).boxes.length

describe('ItemSortPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('レベルに合った指示文を出す', () => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      expect(mountPlay(level).text()).toContain(INSTRUCTIONS[level])
    }
  })

  it('タップだけでぜんぶ入れると ○ と「次へ」が出て、約 2 秒で次の問題へ進む', async () => {
    const wrapper = mountPlay('hard')
    expect(wrapper.find('button.next').exists()).toBe(false)
    for (const { id, boxId } of questionOf(wrapper).pieces) await tapInto(wrapper, id, boxId)

    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.get('button.next').text()).toBe('次へ')

    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    expect(numberOf(wrapper)).toBe(2)
    expect(stateOf(wrapper)).toEqual({ placed: [], selected: null })
    expect(feedbackKind(wrapper)).toBe('')
    // 進んだ直後は、「次へ」を押そうとした指で品物を動かさないよう、操作を受け付けない
    expect(boardOf(wrapper).props('disabled')).toBe(true)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_LOCK_MS)
    expect(boardOf(wrapper).props('disabled')).toBe(false)
  })

  it('品物を選んでいないときに箱をタップしても、何も起きない', async () => {
    const wrapper = mountPlay()
    boardOf(wrapper).vm.$emit('tapBox', 0)
    await nextTick()
    expect(stateOf(wrapper).placed).toEqual([])
    expect(feedbackKind(wrapper)).toBe('')
  })

  it('ちがう箱に入れると △ が少しだけ出て、その間は操作できず、そのあと入れ直せる', async () => {
    const wrapper = mountPlay()
    const piece = pieceAt(wrapper, 0)
    await tapInto(wrapper, piece.id, wrongBox(wrapper, piece))
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(stateOf(wrapper)).toEqual({ placed: [], selected: null })
    expect(wrapper.emitted('answer')).toBeUndefined()

    await drop(wrapper, piece.id, piece.boxId)
    expect(stateOf(wrapper).placed).toEqual([])

    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS)
    expect(feedbackKind(wrapper)).toBe('')
    await drop(wrapper, piece.id, piece.boxId)
    expect(stateOf(wrapper).placed).toEqual([piece.id])
    expect(wrapper.get('[role="status"].sr-only').text()).toContain('はいりました')
  })

  it('△ を出している間に画面を離れたら、タイマーを残さない', async () => {
    const wrapper = mountPlay()
    const piece = pieceAt(wrapper, 0)
    await drop(wrapper, piece.id, wrongBox(wrapper, piece))
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('続けてちがう箱に入れても △ が毎回出て、ぜんぶ入れればクリアになる', async () => {
    const wrapper = mountPlay()
    const piece = pieceAt(wrapper, 0)
    for (let i = 0; i < 3; i++) {
      await drop(wrapper, piece.id, wrongBox(wrapper, piece))
      expect(feedbackKind(wrapper)).toBe('retry')
      await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS)
      expect(feedbackKind(wrapper)).toBe('')
    }
    await clearCurrent(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('最後の問題で「結果を見る」を押すと、finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay()
    for (let i = 0; i < 3; i++) {
      await clearCurrent(wrapper)
      expect(wrapper.get('button.next').text()).toBe(i === 2 ? '結果を見る' : '次へ')
      await pressNext(wrapper)
    }
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(wrapper.emitted('answer')).toHaveLength(3)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('最後の問題で待つと、自動で finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay()
    for (let i = 0; i < 3; i++) {
      await clearCurrent(wrapper)
      await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    }
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
