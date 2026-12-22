import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper } from '@vue/test-utils'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import LetterBoard from './components/LetterBoard.vue'
import WordChain from './components/WordChain.vue'
import ShiritoriPlay from './ShiritoriPlay.vue'

function mountPlay(questionCount: number) {
  return mount(ShiritoriPlay, { props: { level: null, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>
type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>

const keys = (wrapper: Wrapper) => wrapper.findAll('button.key')
const word = (wrapper: Wrapper) => wrapper.getComponent(WordChain).props('word')
const answerOf = (wrapper: Wrapper) => word(wrapper).charAt(1)
const blankText = (wrapper: Wrapper) => wrapper.get('.blank').text()
const nextButton = (wrapper: Wrapper) => wrapper.get('button.next')
const isNextShown = (wrapper: Wrapper) => !wrapper.get('.next-row').classes().includes('is-hidden')
const isBoardShown = (wrapper: Wrapper) => !wrapper.get('.board').classes().includes('is-hidden')
const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined
const wrongLetters = (wrapper: Wrapper) =>
  keys(wrapper)
    .map((key) => key.text())
    .filter((letter) => letter !== answerOf(wrapper))

function key(wrapper: Wrapper, letter: string | undefined) {
  const button = keys(wrapper).find((k) => k.text() === letter)
  if (!button) throw new Error(`${letter} のボタンが見つかりません`)
  return button
}

function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' {
  const feedback = wrapper.findComponent(AnswerFeedback)
  if (!feedback.exists() || !feedback.find('.answer-feedback').exists()) return ''
  return feedback.props('correct') ? 'correct' : 'retry'
}

/** BigButton を押し、押下表示とロックの時間を進める */
async function pressButton(button: ButtonWrapper) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const pressLetter = (wrapper: Wrapper, letter: string | undefined) =>
  pressButton(key(wrapper, letter))

async function answerWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongLetters(wrapper)
  await pressLetter(wrapper, first)
  await pressLetter(wrapper, second)
}

describe('ShiritoriPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(async () => {
    // アプリ全体で共有しているタップのロックを、次のテストに残さない
    await vi.runAllTimersAsync()
    vi.useRealTimers()
  })

  it('はじめは 18 個の文字がすべて押せ、□ は空で「次へ」は見えない', () => {
    const wrapper = mountPlay(2)
    expect(keys(wrapper)).toHaveLength(18)
    expect(keys(wrapper).some(isDisabled)).toBe(false)
    expect(blankText(wrapper)).toBe('')
    expect(wrapper.getComponent(WordChain).text()).not.toContain(word(wrapper))
    expect(isBoardShown(wrapper)).toBe(true)
    expect(isNextShown(wrapper)).toBe(false)
    expect(feedbackKind(wrapper)).toBe('')
  })

  it('1 回目で正解：answer(true) を 1 回出し、□ に文字を入れ、文字の盤を「次へ」に入れかえる', async () => {
    const wrapper = mountPlay(2)
    const answer = answerOf(wrapper)
    await pressLetter(wrapper, answer)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(blankText(wrapper)).toBe(answer)
    expect(isBoardShown(wrapper)).toBe(false)
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('1 回目で不正解：answer(false) を出し、押した文字だけ灰色にする。正解は見せない', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongLetters(wrapper)
    await pressLetter(wrapper, wrong)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(keys(wrapper).filter(isDisabled)).toHaveLength(1)
    expect(isDisabled(key(wrapper, wrong))).toBe(true)
    expect(blankText(wrapper)).toBe('')
    expect(isBoardShown(wrapper)).toBe(true)
    expect(isNextShown(wrapper)).toBe(false)
  })

  it('2 回目で正解しても、answer は 1 回目の false だけ', async () => {
    const wrapper = mountPlay(2)
    await pressLetter(wrapper, wrongLetters(wrapper)[0])
    await pressLetter(wrapper, answerOf(wrapper))

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('2 回とも不正解：□ に正解を入れて読み上げる。△ は消え、自動では進まない', async () => {
    const wrapper = mountPlay(2)
    const shownWord = word(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(blankText(wrapper)).toBe(answerOf(wrapper))
    expect(wrapper.text()).toContain(`正解は「${shownWord}」です。`)

    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS + AUTO_NEXT_MS * 2)
    expect(feedbackKind(wrapper)).toBe('')
    expect(word(wrapper)).toBe(shownWord)
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('正解したら自動で次の問題に進み、状態がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    const first = word(wrapper)
    await pressLetter(wrapper, wrongLetters(wrapper)[0])
    await pressLetter(wrapper, answerOf(wrapper))
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)

    expect(word(wrapper)).not.toBe(first)
    expect(keys(wrapper).some(isDisabled)).toBe(false)
    expect(blankText(wrapper)).toBe('')
    expect(isNextShown(wrapper)).toBe(false)

    // 回数ももとに戻っている：1 回目の不正解では正解を見せない
    await pressLetter(wrapper, wrongLetters(wrapper)[0])
    expect(blankText(wrapper)).toBe('')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、くり返し押しても finish は 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    expect(nextButton(wrapper).text()).toBe('次へ')
    await pressLetter(wrapper, answerOf(wrapper))
    await pressButton(nextButton(wrapper))
    expect(wrapper.emitted('finish')).toBeUndefined()

    expect(nextButton(wrapper).text()).toBe('結果を見る')
    await answerWrongTwice(wrapper)
    await pressButton(nextButton(wrapper))
    await pressButton(nextButton(wrapper))
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('最後の問題で正解したら、自動で finish を 1 回だけ出す', async () => {
    const wrapper = mountPlay(1)
    await pressLetter(wrapper, answerOf(wrapper))
    await vi.advanceTimersByTimeAsync((AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS) * 2)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('選びずみの文字・見えない「次へ」・正誤が決まったあとの文字に press が届いても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const shownWord = word(wrapper)
    const board = wrapper.getComponent(LetterBoard)
    wrapper
      .findAllComponents(BigButton)
      .find((button) => button.text() === '次へ')
      ?.vm.$emit('press')
    expect(word(wrapper)).toBe(shownWord)

    // 不正解だった文字をもう一度押しても、2 回目を使い切らない
    const [wrong, another] = wrongLetters(wrapper)
    await pressLetter(wrapper, wrong)
    board.vm.$emit('select', wrong)
    await wrapper.vm.$nextTick()
    expect(blankText(wrapper)).toBe('')

    await pressLetter(wrapper, another)
    board.vm.$emit('select', answerOf(wrapper))
    await wrapper.vm.$nextTick()
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('続けて 2 つ押しても、判定するのは最初の 1 つだけ', async () => {
    const wrapper = mountPlay(2)
    const [first, second] = wrongLetters(wrapper)
    await key(wrapper, first).trigger('click')
    await key(wrapper, second).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(keys(wrapper).filter(isDisabled)).toHaveLength(1)
  })
})
