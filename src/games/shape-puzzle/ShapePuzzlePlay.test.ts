import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import ShapePuzzleBoard from './components/ShapePuzzleBoard.vue'
import { RETURN_ALL_LABEL, REVEAL_LABEL } from './constants'
import ShapePuzzlePlay from './ShapePuzzlePlay.vue'

function mountPlay(questionCount: number, level = 'normal') {
  return mount(ShapePuzzlePlay, {
    props: { level, questionCount },
    // jsdom では <dialog> の showModal が使えないため、確認ダイアログは差し替えてイベントを直接出す
    global: { stubs: { ConfirmDialog: true } },
  })
}
type Wrapper = ReturnType<typeof mountPlay>

const boardOf = (wrapper: Wrapper) => wrapper.getComponent(ShapePuzzleBoard)
const buttonOf = (wrapper: Wrapper, label: string) =>
  wrapper.findAll('button').find((button) => button.text() === label)
const placementsOf = (wrapper: Wrapper) => boardOf(wrapper).props('board').placements

async function press(wrapper: Wrapper, label: string) {
  const button = buttonOf(wrapper, label)
  if (!button) throw new Error(`ボタンが見つかりません：${label}`)
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

/** 用意した答えの位置に、最初から count 枚を置く */
async function place(wrapper: Wrapper, count = Infinity) {
  const board = boardOf(wrapper)
  for (const { id, answer } of board.props('question').pieces.slice(0, count)) {
    board.vm.$emit('dropPiece', id, { kind: 'frame', topLeft: answer })
    await wrapper.vm.$nextTick()
  }
}

async function revealAnswer(wrapper: Wrapper) {
  await press(wrapper, REVEAL_LABEL)
  wrapper.getComponent(ConfirmDialog).vm.$emit('confirm')
  await wrapper.vm.$nextTick()
}

describe('ShapePuzzlePlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('区切りの線は、やさしいだけで出す', () => {
    expect(boardOf(mountPlay(3, 'easy')).props('showGuide')).toBe(true)
    expect(boardOf(mountPlay(3, 'normal')).props('showGuide')).toBe(false)
    expect(boardOf(mountPlay(3, 'hard')).props('showGuide')).toBe(false)
  })

  it('ピースを選んで枠をタップすると置かれ、置き場をタップすると戻る', async () => {
    const wrapper = mountPlay(3)
    const board = boardOf(wrapper)
    board.vm.$emit('tapPiece', 0)
    await wrapper.vm.$nextTick()
    expect(board.props('board').selected).toBe(0)
    board.vm.$emit('tapFrame', { x: 2, y: 2 })
    await wrapper.vm.$nextTick()
    expect(placementsOf(wrapper)[0]).not.toBeNull()
    board.vm.$emit('tapPiece', 0)
    board.vm.$emit('tapTray')
    await wrapper.vm.$nextTick()
    expect(placementsOf(wrapper)[0]).toBeNull()
  })

  it('全部置くと answer(true) を 1 回だけ出し、○ と「次へ」に入れかわる', async () => {
    const wrapper = mountPlay(3)
    await place(wrapper, 3)
    expect(wrapper.emitted('answer')).toBeUndefined()
    await place(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.getComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(boardOf(wrapper).props('disabled')).toBe(true)
    expect(buttonOf(wrapper, '次へ')).toBeDefined()
    expect(buttonOf(wrapper, REVEAL_LABEL)).toBeUndefined()
    expect(buttonOf(wrapper, RETURN_ALL_LABEL)).toBeUndefined()
  })

  it('完成したあと・答えを見たあとは、盤を操作しても何も変わらない', async () => {
    for (const finish of [place, revealAnswer]) {
      const wrapper = mountPlay(3)
      await finish(wrapper)
      const before = placementsOf(wrapper)
      const board = boardOf(wrapper)
      board.vm.$emit('dropPiece', 0, { kind: 'outside' })
      board.vm.$emit('tapPiece', 0)
      board.vm.$emit('tapTray')
      board.vm.$emit('tapFrame', { x: 1, y: 1 })
      await wrapper.vm.$nextTick()
      expect(placementsOf(wrapper)).toEqual(before)
      expect(wrapper.emitted('answer')).toHaveLength(1)
      wrapper.unmount()
    }
  })

  it('完成したら、約 2 秒で自動で次の問題へ進み、盤が空に戻る', async () => {
    const wrapper = mountPlay(3)
    const first = boardOf(wrapper).props('question').puzzleId
    await place(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    expect(boardOf(wrapper).props('question').puzzleId).not.toBe(first)
    expect(placementsOf(wrapper).every((placement) => placement === null)).toBe(true)
    expect(boardOf(wrapper).props('disabled')).toBe(false)
  })

  it('「ぜんぶ もどす」は、1 枚も置いていないと押せず、押すと全部戻る', async () => {
    const wrapper = mountPlay(3)
    expect(buttonOf(wrapper, RETURN_ALL_LABEL)?.attributes('disabled')).toBeDefined()
    await place(wrapper, 2)
    expect(buttonOf(wrapper, RETURN_ALL_LABEL)?.attributes('disabled')).toBeUndefined()
    await press(wrapper, RETURN_ALL_LABEL)
    expect(placementsOf(wrapper).every((placement) => placement === null)).toBe(true)
  })

  it('「こたえを 見る」→「もどる」なら、置いたピースのまま続けられる', async () => {
    const wrapper = mountPlay(3)
    await place(wrapper, 2)
    await press(wrapper, REVEAL_LABEL)
    const dialog = wrapper.getComponent(ConfirmDialog)
    expect(dialog.props('open')).toBe(true)
    dialog.vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(dialog.props('open')).toBe(false)
    expect(wrapper.emitted('answer')).toBeUndefined()
    expect(placementsOf(wrapper).filter((placement) => placement !== null)).toHaveLength(2)
  })

  it('「こたえを 見る」→「見る」で answer(false) を 1 回出し、完成の形を見せて「次へ」を待つ', async () => {
    const wrapper = mountPlay(3)
    await revealAnswer(wrapper)
    const { pieces, puzzleId } = boardOf(wrapper).props('question')
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(placementsOf(wrapper)).toEqual(pieces.map(({ answer }) => answer))
    expect(wrapper.findComponent(AnswerFeedback).exists()).toBe(false)
    // 自動では進まない
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(boardOf(wrapper).props('question').puzzleId).toBe(puzzleId)
    await press(wrapper, '次へ')
    expect(boardOf(wrapper).props('question').puzzleId).not.toBe(puzzleId)
  })

  it('最後の問題では「結果を見る」になり、押すと finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay(1)
    await revealAnswer(wrapper)
    await press(wrapper, '結果を見る')
    await press(wrapper, '結果を見る')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('最後の問題が完成したときも、自動で finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay(1)
    await place(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })
})
