import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import WordSortPlay from './WordSortPlay.vue'
import WordSortBoard from './components/WordSortBoard.vue'
import type { BoardState, CardId, WordSortQuestion } from './types'

function mountPlay(questionCount: number) {
  return mount(WordSortPlay, { props: { level: 'three', questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const boardOf = (wrapper: Wrapper) => wrapper.findComponent(WordSortBoard)
const questionOf = (wrapper: Wrapper): WordSortQuestion => boardOf(wrapper).props('question')
const stateOf = (wrapper: Wrapper): BoardState => boardOf(wrapper).props('board')
const correctIds = (wrapper: Wrapper): CardId[] => questionOf(wrapper).cards.map((c) => c.id)

/** 表示中の正誤の記号（○：correct／選び直しの△：retry／正解を見せる△：revealed／なし：''） */
function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' | 'revealed' {
  const feedback = wrapper.findComponent(AnswerFeedback)
  if (!feedback.exists()) return ''
  if (feedback.props('correct')) return 'correct'
  return feedback.props('autoHide') ? 'retry' : 'revealed'
}

/** 盤面からの操作（タップ・ドラッグ）を、WordSortBoard のイベントとして送る */
async function drop(wrapper: Wrapper, cardId: CardId, index: number | 'pool') {
  boardOf(wrapper).vm.$emit(
    'dropCard',
    cardId,
    index === 'pool' ? { kind: 'pool' } : { kind: 'slot', index },
  )
  await nextTick()
}

async function tapCard(wrapper: Wrapper, cardId: CardId) {
  boardOf(wrapper).vm.$emit('tapCard', cardId)
  await nextTick()
}

async function placeInOrder(wrapper: Wrapper, ids: readonly CardId[]) {
  for (const [index, id] of ids.entries()) await drop(wrapper, id, index)
}

function findButton(wrapper: Wrapper, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text().includes(text))
  if (!button) throw new Error(`ボタンが見つかりません：${text}`)
  return button
}

/** BigButton を押し、押下表示とロックの時間を進める */
async function press(wrapper: Wrapper, text: string) {
  await findButton(wrapper, text).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

describe('WordSortPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('埋まるまで「こたえあわせ」は押せない', async () => {
    const wrapper = mountPlay(1)
    const ids = correctIds(wrapper)
    expect(findButton(wrapper, 'こたえあわせ').attributes('disabled')).toBeDefined()
    await placeInOrder(wrapper, ids.slice(0, -1))
    expect(findButton(wrapper, 'こたえあわせ').attributes('disabled')).toBeDefined()
    await placeInOrder(wrapper, ids)
    expect(findButton(wrapper, 'こたえあわせ').attributes('disabled')).toBeUndefined()
  })

  it('1 回目で正解：answer(true) を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await placeInOrder(wrapper, correctIds(wrapper))
    await press(wrapper, 'こたえあわせ')
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('1 回目で不正解 → 並べ直して 2 回目で正解：answer(false) の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const ids = correctIds(wrapper)
    await placeInOrder(wrapper, [...ids].reverse())
    await press(wrapper, 'こたえあわせ')
    expect(feedbackKind(wrapper)).toBe('retry')
    // 並べ直すまでは押せない
    expect(findButton(wrapper, 'こたえあわせ').attributes('disabled')).toBeDefined()

    await placeInOrder(wrapper, ids)
    await press(wrapper, 'こたえあわせ')
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('2 回とも不正解：△を出し、マスに正解のことばを並べる。answer(false) の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const ids = correctIds(wrapper)
    const reversed = [...ids].reverse()
    await placeInOrder(wrapper, reversed)
    await press(wrapper, 'こたえあわせ')
    // 先頭の 2 枚を入れかえる（3 文字なので、まだ不正解）
    const [a, b] = reversed
    if (a === undefined || b === undefined) throw new Error('カードが足りません')
    await placeInOrder(wrapper, [b, a, ...reversed.slice(2)])
    await press(wrapper, 'こたえあわせ')

    expect(feedbackKind(wrapper)).toBe('revealed')
    expect(stateOf(wrapper).slots).toEqual(ids)
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('「次へ」で次の問題に進み、盤面と回数がもとに戻る。最後は finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    const firstWord = questionOf(wrapper).word
    await placeInOrder(wrapper, correctIds(wrapper))
    await press(wrapper, 'こたえあわせ')
    expect(findButton(wrapper, '次へ').exists()).toBe(true)
    await press(wrapper, '次へ')

    expect(questionOf(wrapper).word).not.toBe(firstWord)
    expect(stateOf(wrapper).slots.every((id) => id === null)).toBe(true)
    expect(findButton(wrapper, 'こたえあわせ').attributes('disabled')).toBeDefined()
    expect(wrapper.emitted('finish')).toBeUndefined()

    // 2 問目は 1 回目で不正解にしても、answer は 1 問につき 1 回
    await placeInOrder(wrapper, [...correctIds(wrapper)].reverse())
    await press(wrapper, 'こたえあわせ')
    await placeInOrder(wrapper, correctIds(wrapper))
    await press(wrapper, 'こたえあわせ')
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])

    await press(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('カードを選んだまま、カードの入っているマスを押すと入れ替わる（前のカードは下に戻る）', async () => {
    const wrapper = mountPlay(1)
    const [first, second] = correctIds(wrapper)
    if (first === undefined || second === undefined) throw new Error('カードが足りません')
    await drop(wrapper, first, 0)
    await tapCard(wrapper, second) // カード置き場のカードを選ぶ
    expect(stateOf(wrapper).selected).toBe(second)
    await tapCard(wrapper, first) // マス 0 に入っているカードを押す
    expect(stateOf(wrapper).slots[0]).toBe(second)
    expect(stateOf(wrapper).slots).not.toContain(first)
    expect(stateOf(wrapper).selected).toBeNull()
  })

  it('何も選んでいないときにマスのカードを押すと、下に戻る', async () => {
    const wrapper = mountPlay(1)
    const [first] = correctIds(wrapper)
    if (first === undefined) throw new Error('カードが足りません')
    await drop(wrapper, first, 1)
    await tapCard(wrapper, first)
    expect(stateOf(wrapper).slots).not.toContain(first)
  })

  it('判定後は盤面を操作できない', async () => {
    const wrapper = mountPlay(1)
    const ids = correctIds(wrapper)
    await placeInOrder(wrapper, ids)
    await press(wrapper, 'こたえあわせ')
    expect(boardOf(wrapper).props('disabled')).toBe(true)
    const [first] = ids
    if (first === undefined) throw new Error('カードが足りません')
    await drop(wrapper, first, 'pool')
    expect(stateOf(wrapper).slots).toEqual(ids)
  })
})
