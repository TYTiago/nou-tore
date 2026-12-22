import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import SpotTheDifferencePlay from './SpotTheDifferencePlay.vue'
import SpotPicture from './components/SpotPicture.vue'
import SpotPictures from './components/SpotPictures.vue'
import { FRAME_INSTRUCTION, REVEAL_LABEL } from './constants'
import { findDifferenceAt } from './logic'
import type { RelativePoint, SpotPuzzle } from './types'

/** テストでの絵の表示の大きさ（px）。割合 × この大きさがタップの位置になる */
const BOX_SIZE = 1000

function mountPlay(questionCount: number) {
  return mount(SpotTheDifferencePlay, {
    props: { level: 'easy', questionCount },
    // jsdom では <dialog> の showModal が使えないため、確認ダイアログは差し替えてイベントを直接出す
    global: { stubs: { ConfirmDialog: true } },
  })
}

type Wrapper = ReturnType<typeof mountPlay>

function currentPuzzle(wrapper: Wrapper): SpotPuzzle {
  return wrapper.getComponent(SpotPictures).props('puzzle')
}

/** 絵（A・B のどちらか）の、割合で表した位置をタップする */
async function tapPicture(wrapper: Wrapper, point: RelativePoint, side: 0 | 1 = 0) {
  const picture = wrapper.findAll('.spot-picture')[side]
  if (!picture) throw new Error('絵が見つかりません')
  await picture.trigger('click', { clientX: point.x * BOX_SIZE, clientY: point.y * BOX_SIZE })
}

function centerOf(puzzle: SpotPuzzle, index: number): RelativePoint {
  const difference = puzzle.differences[index]
  if (!difference) throw new Error(`ちがいがありません：${index}`)
  const { area } = difference
  return { x: area.x + area.width / 2, y: area.y + area.height / 2 }
}

/** どのちがいにも当たらない位置 */
function missPoint(puzzle: SpotPuzzle): RelativePoint {
  for (let y = 0.05; y < 1; y += 0.05) {
    for (let x = 0.05; x < 1; x += 0.05) {
      if (!findDifferenceAt(puzzle.differences, { x, y })) return { x, y }
    }
  }
  throw new Error('当たらない位置が見つかりません')
}

async function pressButton(wrapper: Wrapper, label: string) {
  const button = wrapper.findAll('button').find((b) => b.text() === label)
  if (!button) throw new Error(`ボタンが見つかりません：${label}`)
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const hasButton = (wrapper: Wrapper, label: string) =>
  wrapper.findAll('button').some((b) => b.text() === label)
const countText = (wrapper: Wrapper) => wrapper.get('.count').text().replace(/\s+/g, ' ')
const foundMarks = (wrapper: Wrapper) =>
  wrapper.findAllComponents(SpotPicture).map((p) => p.props('found').length)
const missedMarks = (wrapper: Wrapper) =>
  wrapper.findAllComponents(SpotPicture).map((p) => p.props('missed').length)

async function findAll(wrapper: Wrapper) {
  const puzzle = currentPuzzle(wrapper)
  for (let i = 0; i < puzzle.differences.length; i++) {
    await tapPicture(wrapper, centerOf(puzzle, i), (i % 2) as 0 | 1)
  }
}

describe('SpotTheDifferencePlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.3)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: BOX_SIZE, height: BOX_SIZE }),
    )
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('指示文と、ちがいの数・見つけた数（0）を出す', () => {
    const wrapper = mountPlay(3)
    const total = currentPuzzle(wrapper).differences.length
    expect(wrapper.getComponent(QuestionFrame).props('instruction')).toBe(FRAME_INSTRUCTION)
    expect(countText(wrapper)).toContain(`ちがいは ${total}つ`)
    expect(countText(wrapper)).toContain(`みつけた 0 / ${total}`)
    expect(hasButton(wrapper, REVEAL_LABEL)).toBe(true)
  })

  it('ちがいをタップすると見つけた数が 1 増え、A・B の両方に印が出る', async () => {
    const wrapper = mountPlay(3)
    const puzzle = currentPuzzle(wrapper)
    await tapPicture(wrapper, centerOf(puzzle, 0), 1)
    expect(countText(wrapper)).toContain(`みつけた 1 / ${puzzle.differences.length}`)
    expect(foundMarks(wrapper)).toEqual([1, 1])
  })

  it('ちがいではない所・見つけたちがいをもう一度タップしても何も変わらない', async () => {
    const wrapper = mountPlay(3)
    const puzzle = currentPuzzle(wrapper)
    await tapPicture(wrapper, missPoint(puzzle))
    expect(countText(wrapper)).toContain('みつけた 0 /')
    await tapPicture(wrapper, centerOf(puzzle, 0))
    await tapPicture(wrapper, centerOf(puzzle, 0), 1)
    expect(countText(wrapper)).toContain('みつけた 1 /')
    expect(wrapper.emitted('answer')).toBeUndefined()
  })

  it('ぜんぶ見つけると answer(true) を 1 回だけ出し、○ と「次へ」に入れかわる', async () => {
    const wrapper = mountPlay(3)
    await findAll(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.getComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(hasButton(wrapper, '次へ')).toBe(true)
    expect(hasButton(wrapper, REVEAL_LABEL)).toBe(false)
    // そのあと絵をタップしても何も変わらない
    await tapPicture(wrapper, centerOf(currentPuzzle(wrapper), 0))
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('「こたえを 見る」→「見る」で answer(false) を 1 回だけ出し、残りに点線の印と「次へ」を出す（△ は出さない）', async () => {
    const wrapper = mountPlay(3)
    const total = currentPuzzle(wrapper).differences.length
    await tapPicture(wrapper, centerOf(currentPuzzle(wrapper), 0))
    await pressButton(wrapper, REVEAL_LABEL)
    const dialog = wrapper.getComponent(ConfirmDialog)
    expect(dialog.props('open')).toBe(true)
    dialog.vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(dialog.props('open')).toBe(false)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(missedMarks(wrapper)).toEqual([total - 1, total - 1])
    expect(foundMarks(wrapper)).toEqual([1, 1])
    expect(wrapper.findComponent(AnswerFeedback).exists()).toBe(false)
    expect(hasButton(wrapper, '次へ')).toBe(true)
    // そのあと絵をタップしても何も変わらない
    await tapPicture(wrapper, centerOf(currentPuzzle(wrapper), 1))
    expect(foundMarks(wrapper)).toEqual([1, 1])
  })

  it('確認ダイアログで「もどる」を選ぶと、さがす続きになる', async () => {
    const wrapper = mountPlay(3)
    await pressButton(wrapper, REVEAL_LABEL)
    const dialog = wrapper.getComponent(ConfirmDialog)
    dialog.vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(dialog.props('open')).toBe(false)
    expect(wrapper.emitted('answer')).toBeUndefined()
    expect(missedMarks(wrapper)).toEqual([0, 0])
    expect(hasButton(wrapper, REVEAL_LABEL)).toBe(true)
  })

  it('「次へ」で次の組に進み、見つけた数が 0 に戻る', async () => {
    const wrapper = mountPlay(3)
    const first = currentPuzzle(wrapper).id
    await findAll(wrapper)
    await pressButton(wrapper, '次へ')
    expect(currentPuzzle(wrapper).id).not.toBe(first)
    expect(countText(wrapper)).toContain('みつけた 0 /')
    expect(foundMarks(wrapper)).toEqual([0, 0])
    expect(hasButton(wrapper, REVEAL_LABEL)).toBe(true)
  })

  it('こたえを見たあと「次へ」を押すと、点線の印が消えて見つけた数も 0 に戻る', async () => {
    const wrapper = mountPlay(3)
    await pressButton(wrapper, REVEAL_LABEL)
    wrapper.getComponent(ConfirmDialog).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    await pressButton(wrapper, '次へ')
    expect(missedMarks(wrapper)).toEqual([0, 0])
    expect(foundMarks(wrapper)).toEqual([0, 0])
    expect(countText(wrapper)).toContain('みつけた 0 /')
  })

  it('2 問のとき：1 問目はクリア・2 問目はこたえを見て、answer は問題の数だけ、finish は 1 回', async () => {
    const wrapper = mountPlay(2)
    await findAll(wrapper)
    await pressButton(wrapper, '次へ')
    await pressButton(wrapper, REVEAL_LABEL)
    wrapper.getComponent(ConfirmDialog).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])
    expect(hasButton(wrapper, '結果を見る')).toBe(true)
    await pressButton(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('最後の問題では「結果を見る」になり、押すと finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay(1)
    await findAll(wrapper)
    expect(hasButton(wrapper, '結果を見る')).toBe(true)
    await pressButton(wrapper, '結果を見る')
    await pressButton(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
