import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import { AUTO_NEXT_MS } from '@/composables/useAutoNext'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import AddSubPlay from './AddSubPlay.vue'
import AddSubEquation from './components/AddSubEquation.vue'
import type { AddSubQuestion } from './types'

function mountPlay(questionCount: number) {
  return mount(AddSubPlay, { props: { level: 'easy', questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const equationOf = (wrapper: Wrapper) => wrapper.findComponent(AddSubEquation)
const questionOf = (wrapper: Wrapper): AddSubQuestion => equationOf(wrapper).props('question')
const choiceButtons = (wrapper: Wrapper) => wrapper.findAll('button.choice')
const nextButton = (wrapper: Wrapper) => wrapper.get('button.next')

function wrongChoices(wrapper: Wrapper): number[] {
  const { answer, choices } = questionOf(wrapper)
  return choices.filter((c) => c !== answer)
}

function choiceButton(wrapper: Wrapper, choice: number) {
  const button = choiceButtons(wrapper)[questionOf(wrapper).choices.indexOf(choice)]
  if (!button) throw new Error(`選択肢が見つかりません：${choice}`)
  return button
}

/**
 * 表示中の正誤の記号（○：correct／選び直しの△：retry／正解を見せる△：revealed／なし：''）。
 * 「正解です」などの文字は画面に出さないので、AnswerFeedback の props で確かめる
 */
function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' | 'revealed' {
  const feedback = wrapper.findComponent(AnswerFeedback)
  if (!feedback.exists()) return ''
  if (feedback.props('correct')) return 'correct'
  return feedback.props('autoHide') ? 'retry' : 'revealed'
}

type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>

const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined

/** BigButton を押し、押下表示とロックの時間を進める */
async function pressButton(button: ButtonWrapper) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const pressChoice = (wrapper: Wrapper, choice: number) => pressButton(choiceButton(wrapper, choice))
const pressNext = (wrapper: Wrapper) => pressButton(nextButton(wrapper))

/** 押せない・見えないボタンにも press が届いた場合を試すため、BigButton から直接 press を出す */
async function emitPress(button: VueWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  button.vm.$emit('press')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const choiceComponent = (wrapper: Wrapper, choice: number) =>
  wrapper
    .findAllComponents(BigButton)
    .filter((c) => c.classes('choice'))
    .at(questionOf(wrapper).choices.indexOf(choice))
const nextComponent = (wrapper: Wrapper) =>
  wrapper.findAllComponents(BigButton).find((c) => c.classes('next'))

async function answerWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongChoices(wrapper)
  if (first === undefined || second === undefined) throw new Error('選択肢が足りません')
  await pressChoice(wrapper, first)
  await pressChoice(wrapper, second)
}

describe('AddSubPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('はじめは 3 つとも押せ、「？」を表示し、「次へ」は場所だけ取って見せない', () => {
    const wrapper = mountPlay(2)
    expect(choiceButtons(wrapper)).toHaveLength(3)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(equationOf(wrapper).text()).toContain('？')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
    expect(feedbackKind(wrapper)).toBe('')
  })

  it('1 回目で正解：answer(true) を 1 回、○を出し、「？」を答えに置きかえ、選択肢を「次へ」に入れかえる', async () => {
    const wrapper = mountPlay(2)
    const { answer } = questionOf(wrapper)
    await pressChoice(wrapper, answer)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(equationOf(wrapper).props('revealed')).toBe(true)
    expect(equationOf(wrapper).text()).toContain(String(answer))
    expect(equationOf(wrapper).text()).not.toContain('？')
    expect(wrapper.get('.choices').classes()).toContain('is-hidden')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('1 回目で不正解：answer(false) を 1 回、すぐ消える△を出し、押したボタンだけ押せなくし、「次へ」は出さない', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')
    await pressChoice(wrapper, wrong)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(isDisabled(choiceButton(wrapper, wrong))).toBe(true)
    const others = questionOf(wrapper).choices.filter((c) => c !== wrong)
    expect(others.every((c) => !isDisabled(choiceButton(wrapper, c)))).toBe(true)
    // 不正解のボタンに印は付けない
    expect(wrapper.get('.choices').classes()).not.toContain('is-hidden')
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
  })

  it('1 回目で不正解 → 2 回目で正解：answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')
    await pressChoice(wrapper, wrong)
    await pressChoice(wrapper, questionOf(wrapper).answer)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('2 回とも不正解：△を出し、「？」を正解に置きかえ、選択肢を「次へ」に入れかえる。answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const { answer } = questionOf(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('revealed')
    expect(equationOf(wrapper).props('revealed')).toBe(true)
    expect(equationOf(wrapper).text()).toContain(String(answer))
    expect(wrapper.get('.choices').classes()).toContain('is-hidden')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('「次へ」で次の問題に進み、押せないボタン・正誤の表示・回数がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    const first = questionOf(wrapper)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')
    await pressChoice(wrapper, wrong)
    await pressChoice(wrapper, first.answer)
    await pressNext(wrapper)

    expect(questionOf(wrapper)).not.toEqual(first)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(wrapper.get('.choices').classes()).not.toContain('is-hidden')
    expect(feedbackKind(wrapper)).toBe('')
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(nextButton(wrapper).classes()).toContain('is-hidden')

    // 回数ももとに戻っている：1 回目の不正解は「もう一度」になる（正解の表示にならない）
    const [nextWrong] = wrongChoices(wrapper)
    if (nextWrong === undefined) throw new Error('選択肢が足りません')
    await pressChoice(wrapper, nextWrong)
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、押すと finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    expect(nextButton(wrapper).text()).toBe('次へ')
    await pressChoice(wrapper, questionOf(wrapper).answer)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toBeUndefined()

    expect(nextButton(wrapper).text()).toBe('結果を見る')
    await answerWrongTwice(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('続けて 2 つの選択肢を押しても、判定するのは最初の 1 つだけ（連打・誤タップ防止）', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')
    // 押下表示の時間を進めないまま、正解のボタンも押す
    await choiceButton(wrapper, wrong).trigger('click')
    await choiceButton(wrapper, questionOf(wrapper).answer).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
  })

  it('正解すると、「次へ」を押さなくても次の問題へ進み、最後は finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    const first = questionOf(wrapper)
    await pressChoice(wrapper, first.answer)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    expect(questionOf(wrapper)).not.toEqual(first)
    expect(feedbackKind(wrapper)).toBe('')

    // 自動で進んだ直後のロックが終わるのを待つ
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    await pressChoice(wrapper, questionOf(wrapper).answer)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(wrapper.emitted('answer')).toEqual([[true], [true]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('不正解のあと・2 回とも不正解のあとは、自動では進まない', async () => {
    const wrapper = mountPlay(2)
    const first = questionOf(wrapper)
    await answerWrongTwice(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(questionOf(wrapper)).toEqual(first)
    expect(feedbackKind(wrapper)).toBe('revealed')
  })

  it('「結果を見る」をもう一度押しても、finish は 1 回だけ', async () => {
    const wrapper = mountPlay(1)
    await pressChoice(wrapper, questionOf(wrapper).answer)
    await pressNext(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('2 回とも不正解のあと、まだ押していない選択肢に press が届いても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const { answer } = questionOf(wrapper)
    await answerWrongTwice(wrapper)
    await emitPress(choiceComponent(wrapper, answer))

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('revealed')
  })

  it('判定のあとに選択肢を押しても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const { answer } = questionOf(wrapper)
    await pressChoice(wrapper, answer)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')

    await pressChoice(wrapper, wrong)
    // 押せない状態を通りこして press が届いた場合も受け付けない
    await emitPress(choiceComponent(wrapper, wrong))

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
  })

  it('1 回目の不正解で押せなくしたボタンは、もう一度押しても受け付けない', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongChoices(wrapper)
    if (wrong === undefined) throw new Error('選択肢が足りません')
    await pressChoice(wrapper, wrong)
    await emitPress(choiceComponent(wrapper, wrong))

    // 2 回目を使い切っていない（正解の表示にならない）
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(equationOf(wrapper).props('revealed')).toBe(false)
  })

  it('判定の前に「次へ」に press が届いても進まない', async () => {
    const wrapper = mountPlay(2)
    const first = questionOf(wrapper)
    await emitPress(nextComponent(wrapper))
    expect(questionOf(wrapper)).toEqual(first)
    expect(wrapper.emitted('finish')).toBeUndefined()
  })
})
