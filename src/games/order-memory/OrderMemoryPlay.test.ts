import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { provideGameSession } from '@/composables/useGameSession'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import OrderMemoryPlay from './OrderMemoryPlay.vue'
import OrderMemoryBoard from './components/OrderMemoryBoard.vue'
import {
  FIRST_LEAD_IN_MS,
  GAP_MS,
  INSTRUCTION_ANSWER,
  INSTRUCTION_REVEAL,
  INSTRUCTION_WATCH,
  LEVEL_SETTINGS,
  LIT_MS,
} from './constants'
import type { OrderMemoryLevelId } from './types'

/** 光り始めるのを待つときの、時間を進める刻み */
const TICK_MS = 100
const PRESS_MS = PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS

function mountPlay(level: OrderMemoryLevelId | null, questionCount: number) {
  return mount(OrderMemoryPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const instruction = (wrapper: Wrapper) => wrapper.findComponent(QuestionFrame).props('instruction')
const cellButtons = (wrapper: Wrapper) => wrapper.findAll('button.cell')
const litCells = (wrapper: Wrapper) => wrapper.findAll('.cell--lit')

async function pressButton(wrapper: Wrapper, text: string) {
  const button = wrapper.findAll('button').find((b) => b.text() === text)
  if (!button) throw new Error(`ボタンが見つかりません：${text}`)
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_MS)
}

/** 光り始めるのを待ち、光ったマスの id を光った順に記録する。buttonText があれば、先にそのボタンを押す */
async function watchSequence(wrapper: Wrapper, buttonText?: string): Promise<number[]> {
  const steps = wrapper.findComponent(OrderMemoryBoard).props('views').length
  const sequence: number[] = []
  if (buttonText) await pressButton(wrapper, buttonText)
  for (let ms = 0; ms < FIRST_LEAD_IN_MS && litCells(wrapper).length === 0; ms += TICK_MS) {
    await vi.advanceTimersByTimeAsync(TICK_MS)
  }
  for (let i = 0; i < steps; i++) {
    const lit = litCells(wrapper)
    if (lit.length === 0) break
    expect(lit).toHaveLength(1)
    sequence.push(Number(lit[0]?.attributes('data-cell')))
    await vi.advanceTimersByTimeAsync(LIT_MS + GAP_MS)
  }
  return sequence
}

async function pressCell(wrapper: Wrapper, id: number) {
  await wrapper.get(`[data-cell="${id}"]`).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_MS)
}

/** 光ったマス以外のマス */
function otherCell(wrapper: Wrapper, sequence: readonly number[]): number {
  const id = cellButtons(wrapper)
    .map((b) => Number(b.attributes('data-cell')))
    .find((cellId) => !sequence.includes(cellId))
  if (id === undefined) throw new Error('光らなかったマスがありません')
  return id
}

describe('OrderMemoryPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('ボタンを押さなくても、少し待ってから光り始める。それまでマスは押せない', async () => {
    const wrapper = mountPlay('easy', 5)
    expect(instruction(wrapper)).toBe(INSTRUCTION_WATCH)
    expect(cellButtons(wrapper)).toHaveLength(0)
    expect(wrapper.findAll('button').map((b) => b.text())).not.toContain('見る')
    await vi.advanceTimersByTimeAsync(FIRST_LEAD_IN_MS - 1)
    expect(litCells(wrapper)).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(litCells(wrapper)).toHaveLength(1)
  })

  it('正解して自動で次の問題へ進んだときも、ボタンを押さずに光り始める', async () => {
    const wrapper = mountPlay('easy', 5)
    for (const id of await watchSequence(wrapper)) await pressCell(wrapper, id)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    expect(wrapper.findComponent(QuestionFrame).props('current')).toBe(2)
    expect(await watchSequence(wrapper)).toHaveLength(LEVEL_SETTINGS.easy.steps)
    expect(instruction(wrapper)).toBe(INSTRUCTION_ANSWER)
  })

  it('「やめる」の確認を出している間は光らず、閉じると最初から光る', async () => {
    const paused = ref(false)
    const Parent = defineComponent({
      setup() {
        provideGameSession({ requestQuit: () => {}, paused })
        return () => h(OrderMemoryPlay, { level: 'easy', questionCount: 5 })
      },
    })
    const wrapper = mount(Parent).findComponent(OrderMemoryPlay)
    const lit = () => wrapper.findAll('.cell--lit')
    await vi.advanceTimersByTimeAsync(FIRST_LEAD_IN_MS)
    const first = lit()[0]?.attributes('data-cell')
    // 2 つ目が光っているときに確認を出す
    await vi.advanceTimersByTimeAsync(LIT_MS + GAP_MS)
    paused.value = true
    await vi.advanceTimersByTimeAsync((LIT_MS + GAP_MS) * 10)
    expect(lit()).toHaveLength(0)
    expect(wrapper.findAll('button.cell')).toHaveLength(0)

    paused.value = false
    await vi.advanceTimersByTimeAsync(FIRST_LEAD_IN_MS)
    expect(lit().map((cell) => cell.attributes('data-cell'))).toEqual([first])
  })

  it.each(['easy', 'normal', 'hard'] as const)(
    'レベル %s では光る回数どおりに光り、光り終わるとマスが押せるようになる',
    async (level) => {
      const wrapper = mountPlay(level, 5)
      const sequence = await watchSequence(wrapper)
      expect(sequence).toHaveLength(LEVEL_SETTINGS[level].steps)
      expect(new Set(sequence).size).toBe(sequence.length)
      expect(instruction(wrapper)).toBe(INSTRUCTION_ANSWER)
      expect(cellButtons(wrapper).length).toBeGreaterThanOrEqual(LEVEL_SETTINGS[level].minCells)
    },
  )

  it('光っている間はマスが押せず、下の段にボタンが出ない', async () => {
    const wrapper = mountPlay('easy', 5)
    await vi.advanceTimersByTimeAsync(FIRST_LEAD_IN_MS)
    expect(litCells(wrapper)).toHaveLength(1)
    expect(wrapper.find('.answer-row button').exists()).toBe(false)
    expect(cellButtons(wrapper)).toHaveLength(0)
  })

  it('光った順に押すと○と「次へ」が出て、answer(true) が 1 回だけ出る', async () => {
    const wrapper = mountPlay('easy', 5)
    const sequence = await watchSequence(wrapper)
    for (const [i, id] of sequence.entries()) {
      await pressCell(wrapper, id)
      // 押したマスは押せない状態で、押した順番の番号が出る
      const tapped = wrapper.get(`[data-cell="${id}"]`)
      expect(tapped.attributes('disabled')).toBeDefined()
      expect(tapped.text()).toContain(String(i + 1))
    }
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    await pressButton(wrapper, '次へ')
    expect(wrapper.findComponent(QuestionFrame).props('current')).toBe(2)
    expect(instruction(wrapper)).toBe(INSTRUCTION_WATCH)
  })

  it('1 回目にまちがえると answer(false)、もう一度見て正解しても answer は増えない', async () => {
    const wrapper = mountPlay('easy', 5)
    const sequence = await watchSequence(wrapper)
    await pressCell(wrapper, otherCell(wrapper, sequence))
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(wrapper.text()).toContain('おしい！')
    expect(cellButtons(wrapper).some((b) => b.attributes('disabled') === undefined)).toBe(false)

    const again = await watchSequence(wrapper, 'もう一度見る')
    expect(again).toEqual(sequence)
    for (const id of again) await pressCell(wrapper, id)
    expect(wrapper.findComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('途中でまちがえると、押したところまでの番号を残し、「もう一度見る」で消える', async () => {
    const wrapper = mountPlay('easy', 5)
    const sequence = await watchSequence(wrapper)
    const first = sequence[0]
    if (first === undefined) throw new Error('光ったマスがありません')
    await pressCell(wrapper, first)
    await pressCell(wrapper, otherCell(wrapper, sequence))
    expect(wrapper.text()).toContain('もう一度見る')
    const kept = wrapper.get(`[data-cell="${first}"]`)
    expect(kept.attributes('disabled')).toBeDefined()
    expect(kept.text()).toContain('1')

    await watchSequence(wrapper, 'もう一度見る')
    // 光り終わったら、すべてのマスがまた押せる
    expect(cellButtons(wrapper).every((b) => b.attributes('disabled') === undefined)).toBe(true)
  })

  it('「次へ」で答えの回数が 1 回目に戻る（2 問目の 1 回目のまちがいは「もう一度見る」になる）', async () => {
    const wrapper = mountPlay('easy', 5)
    // 1 問目は 2 回まちがえる
    let sequence = await watchSequence(wrapper)
    await pressCell(wrapper, otherCell(wrapper, sequence))
    await watchSequence(wrapper, 'もう一度見る')
    await pressCell(wrapper, otherCell(wrapper, sequence))
    await pressButton(wrapper, '次へ')
    // 2 問目
    sequence = await watchSequence(wrapper)
    await pressCell(wrapper, otherCell(wrapper, sequence))
    expect(wrapper.findAll('button').map((b) => b.text())).toContain('もう一度見る')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('2 回目もまちがえると、正しい順番を番号で見せて「次へ」を出す', async () => {
    const wrapper = mountPlay('easy', 5)
    const sequence = await watchSequence(wrapper)
    await pressCell(wrapper, otherCell(wrapper, sequence))
    await watchSequence(wrapper, 'もう一度見る')
    const first = sequence[0]
    if (first === undefined) throw new Error('光ったマスがありません')
    await pressCell(wrapper, first)
    await pressCell(wrapper, otherCell(wrapper, sequence))

    expect(instruction(wrapper)).toBe(INSTRUCTION_REVEAL)
    for (const [i, id] of sequence.entries()) {
      const revealed = wrapper.get(`[data-cell="${id}"]`)
      expect(revealed.classes()).toContain('cell--revealed')
      expect(revealed.text()).toContain(String(i + 1))
    }
    expect(wrapper.findAll('button').map((b) => b.text())).toContain('次へ')
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('最後の問題では「結果を見る」で finish が 1 回だけ出る（連打しても 1 回）', async () => {
    const wrapper = mountPlay(null, 1)
    const sequence = await watchSequence(wrapper)
    for (const id of sequence) await pressCell(wrapper, id)
    const button = wrapper.findAll('button').find((b) => b.text() === '結果を見る')
    if (!button) throw new Error('「結果を見る」がありません')
    await button.trigger('click')
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_MS * 2)
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_MS)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
