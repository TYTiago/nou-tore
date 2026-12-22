import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper } from '@vue/test-utils'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import OppositeWordPlay from './OppositeWordPlay.vue'
import FuriganaWord from './components/FuriganaWord.vue'
import { OPPOSITE_WORD_LEVELS } from './data'
import type { WordEntry } from './types'

function mountPlay(questionCount: number, level: string | null = 'easy') {
  return mount(OppositeWordPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const ALL_PAIRS = Object.values(OPPOSITE_WORD_LEVELS).flatMap(({ pairs }) => pairs)

const promptOf = (wrapper: Wrapper): WordEntry =>
  wrapper.getComponent<typeof FuriganaWord>('.prompt').props('word')
const choiceButtons = (wrapper: Wrapper) => wrapper.findAll('button.choice')
/** ボタンの読み上げの名前（読み） */
const readingOf = (button: DOMWrapper<Element>) => button.get('.sr-only').text()

/** 問題のことばと、出ている選択肢から正解を探す */
function answerReading(wrapper: Wrapper): string {
  const prompt = promptOf(wrapper)
  const shown = choiceButtons(wrapper).map(readingOf)
  const answer = ALL_PAIRS.filter(({ words }) => words.some(({ text }) => text === prompt.text))
    .flatMap(({ words }) => words)
    .find(({ text, reading }) => text !== prompt.text && shown.includes(reading))
  if (!answer) throw new Error(`正解が見つかりません（${prompt.text}）`)
  return answer.reading
}

const correctButton = (wrapper: Wrapper) => {
  const answer = answerReading(wrapper)
  return choiceButtons(wrapper).filter((button) => readingOf(button) === answer)
}
const wrongButtons = (wrapper: Wrapper) => {
  const answer = answerReading(wrapper)
  return choiceButtons(wrapper).filter((button) => readingOf(button) !== answer)
}

type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>

const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined
const isNextShown = (wrapper: Wrapper) => !wrapper.get('button.next').classes('is-hidden')

/** BigButton を押し、押下表示とロックの時間を進める */
async function press(button: ButtonWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const pressCorrect = (wrapper: Wrapper) => press(correctButton(wrapper)[0])
const pressNext = (wrapper: Wrapper) => press(wrapper.get('button.next'))

async function pressWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongButtons(wrapper)
  await press(first)
  await press(second)
}

describe('OppositeWordPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // テスト環境には画面のスクロールがないため
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('問題のことば 1 つと、選択肢 3 つを出す（「次へ」はまだ出さない）', () => {
    for (const level of [null, 'easy', 'normal', 'hard']) {
      const wrapper = mountPlay(5, level)
      expect(choiceButtons(wrapper)).toHaveLength(3)
      expect(correctButton(wrapper)).toHaveLength(1)
      expect(choiceButtons(wrapper).some(isDisabled)).toBe(false)
      expect(isNextShown(wrapper)).toBe(false)
    }
  })

  it('1 回目で正解：answer(true) を 1 回出し、約 2 秒で次の問題へ進む', async () => {
    const wrapper = mountPlay(5)
    const before = promptOf(wrapper)
    await pressCorrect(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.getComponent(AnswerFeedback).props('correct')).toBe(true)
    expect(wrapper.get('.choices').classes('is-hidden')).toBe(true)
    expect(isNextShown(wrapper)).toBe(true)

    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    expect(promptOf(wrapper)).not.toBe(before)
    expect(isNextShown(wrapper)).toBe(false)
    expect(wrapper.findComponent(AnswerFeedback).exists()).toBe(false)
  })

  it('1 回目で不正解：answer(false) を出し、そのボタンだけ押せなくする。2 回目の正解は通知しない', async () => {
    const wrapper = mountPlay(5)
    await press(wrongButtons(wrapper)[0])
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(wrapper.getComponent(AnswerFeedback).props()).toMatchObject({
      correct: false,
      autoHide: true,
      answer: undefined,
    })
    expect(choiceButtons(wrapper).filter(isDisabled)).toHaveLength(1)
    expect(wrongButtons(wrapper).filter(isDisabled)).toHaveLength(1)
    expect(isNextShown(wrapper)).toBe(false)

    await pressCorrect(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(wrapper.getComponent(AnswerFeedback).props('correct')).toBe(true)
  })

  it('2 回とも不正解：正解のことばを出し、「次へ」を押すまで進まない', async () => {
    const wrapper = mountPlay(5)
    const before = promptOf(wrapper)
    const answer = answerReading(wrapper)
    await pressWrongTwice(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[false]])

    const feedback = wrapper.getComponent(AnswerFeedback)
    expect(feedback.props()).toMatchObject({ correct: false, autoHide: false, answer })
    expect(feedback.getComponent(FuriganaWord).props('word').reading).toBe(answer)
    expect(wrapper.get('.stage').classes('is-revealed')).toBe(true)

    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(promptOf(wrapper)).toBe(before)
    await pressNext(wrapper)
    expect(promptOf(wrapper)).not.toBe(before)
    expect(wrapper.get('.stage').classes('is-revealed')).toBe(false)
    expect(choiceButtons(wrapper).some(isDisabled)).toBe(false)
  })

  it('最後の問題に正解すると「結果を見る」を出し、finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay(1)
    await pressCorrect(wrapper)
    expect(wrapper.get('button.next').text()).toBe('結果を見る')
    expect(wrapper.emitted('finish')).toBeUndefined()
    await pressNext(wrapper)
    await pressNext(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 2)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('全問に答えると、answer は問題の数だけ出る', async () => {
    const wrapper = mountPlay(5, 'hard')
    for (let i = 0; i < 5; i++) {
      if (i % 2 === 0) await pressCorrect(wrapper)
      else await pressWrongTwice(wrapper)
      await pressNext(wrapper)
    }
    expect(wrapper.emitted('answer')).toEqual([[true], [false], [true], [false], [true]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
