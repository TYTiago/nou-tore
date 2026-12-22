import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import OddOneOutPlay from './OddOneOutPlay.vue'
import { WORD_GROUPS } from './data'
import { listPatterns } from './logic'
import type { OddOneOutLevelId } from './types'

function mountPlay(questionCount: number, level: string | null = 'easy') {
  return mount(OddOneOutPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>
type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>

const wordButtons = (wrapper: Wrapper) => wrapper.findAll('button.word')
const shownWords = (wrapper: Wrapper) =>
  wrapper.findAll('button.word .word-text').map((word) => word.text())
const nextButton = (wrapper: Wrapper) => wrapper.get('button.next')
const isNextShown = (wrapper: Wrapper) => !nextButton(wrapper).classes().includes('is-hidden')
const markedWords = (wrapper: Wrapper) =>
  wrapper.findAll('button.word.is-marked .word-text').map((word) => word.text())
const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined

/** 画面のことばから、正解と仲間の名前を求める（同じレベルのグループはことばが重ならず、1 つに決まる） */
function solve(
  wrapper: Wrapper,
  level: OddOneOutLevelId = 'easy',
): { answer: string; label: string } {
  const words = shownWords(wrapper)
  for (const { memberGroup, oddGroup } of listPatterns(level)) {
    const { label, words: members } = WORD_GROUPS[memberGroup]
    const others = words.filter((word) => !members.some(({ text }) => text === word))
    const [answer] = others
    if (
      answer !== undefined &&
      others.length === 1 &&
      WORD_GROUPS[oddGroup].words.some(({ text }) => text === answer)
    ) {
      return { answer, label }
    }
  }
  throw new Error(`正解が見つかりません（${words.join('・')}）`)
}

const wrongWords = (wrapper: Wrapper) => {
  const { answer } = solve(wrapper)
  return shownWords(wrapper).filter((word) => word !== answer)
}

function wordButton(wrapper: Wrapper, word: string | undefined) {
  const button = wordButtons(wrapper).find((b) => b.get('.word-text').text() === word)
  if (!button) throw new Error(`${word} のボタンが見つかりません`)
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

const pressWord = (wrapper: Wrapper, word: string | undefined) =>
  pressButton(wordButton(wrapper, word))

/** 押せない・見えないボタンにも press が届いた場合を試すため、BigButton から直接 press を出す */
async function emitPress(button: VueWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  button.vm.$emit('press')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const componentOf = (wrapper: Wrapper, text: string | undefined) =>
  wrapper.findAllComponents(BigButton).find((c) => text !== undefined && c.text().includes(text))

async function answerWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongWords(wrapper)
  await pressWord(wrapper, first)
  await pressWord(wrapper, second)
}

describe('OddOneOutPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('はじめは 4 つのことばがすべて押せ、仲間の名前・印・「次へ」は出さない', () => {
    const wrapper = mountPlay(2)
    expect(wordButtons(wrapper)).toHaveLength(4)
    expect(wordButtons(wrapper).some(isDisabled)).toBe(false)
    expect(wrapper.get('.group-name').text()).toBe('')
    expect(markedWords(wrapper)).toEqual([])
    expect(isNextShown(wrapper)).toBe(false)
    expect(feedbackKind(wrapper)).toBe('')
  })

  it('1 回目で正解：answer(true) を 1 回出し、○・仲間の名前・正解の印・「次へ」を出す', async () => {
    const wrapper = mountPlay(2)
    const { answer, label } = solve(wrapper)
    await pressWord(wrapper, answer)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.get('.group-name').text()).toBe(`のこりは ${label}`)
    expect(markedWords(wrapper)).toEqual([answer])
    expect(wordButtons(wrapper).every(isDisabled)).toBe(true)
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('ふつう・むずかしいは、そのレベルのことばと仲間の名前を出す', async () => {
    for (const level of ['normal', 'hard'] as const) {
      const wrapper = mountPlay(1, level)
      const { answer, label } = solve(wrapper, level)
      await pressWord(wrapper, answer)
      expect(wrapper.emitted('answer')).toEqual([[true]])
      expect(wrapper.get('.group-name').text()).toBe(`のこりは ${label}`)
      wrapper.unmount()
    }
  })

  it('1 回目で不正解：answer(false) を出し、押したことばだけ押せなくする。仲間の名前は出さない', async () => {
    const wrapper = mountPlay(2)
    const [wrong] = wrongWords(wrapper)
    await pressWord(wrapper, wrong)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wordButtons(wrapper).filter(isDisabled)).toHaveLength(1)
    expect(isDisabled(wordButton(wrapper, wrong))).toBe(true)
    expect(wrapper.get('.group-name').text()).toBe('')
    expect(markedWords(wrapper)).toEqual([])
    expect(isNextShown(wrapper)).toBe(false)
  })

  it('2 回目で正解しても、answer は 1 回目の false だけ', async () => {
    const wrapper = mountPlay(2)
    await pressWord(wrapper, wrongWords(wrapper)[0])
    await pressWord(wrapper, solve(wrapper).answer)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('2 回とも不正解：正解の印と仲間の名前を出し、ことばは 4 つ残す。△ は消え、自動では進まない', async () => {
    const wrapper = mountPlay(2)
    const words = shownWords(wrapper)
    const { answer, label } = solve(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(markedWords(wrapper)).toEqual([answer])
    expect(wrapper.get('.group-label').text()).toBe(`のこりは ${label}`)
    expect(wrapper.get('.group-name .sr-only').text()).toBe(`正解は「${answer}」です。`)
    expect(wordButtons(wrapper).every(isDisabled)).toBe(true)

    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS + AUTO_NEXT_MS * 2)
    expect(feedbackKind(wrapper)).toBe('')
    expect(shownWords(wrapper)).toEqual(words)
    expect(markedWords(wrapper)).toEqual([answer])
    expect(isNextShown(wrapper)).toBe(true)
  })

  it('正解したら自動で次の問題に進み、状態がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    const first = shownWords(wrapper)
    await pressWord(wrapper, wrongWords(wrapper)[0])
    await pressWord(wrapper, solve(wrapper).answer)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)

    expect(shownWords(wrapper)).not.toEqual(first)
    expect(wordButtons(wrapper).some(isDisabled)).toBe(false)
    expect(wrapper.get('.group-name').text()).toBe('')
    expect(isNextShown(wrapper)).toBe(false)

    // 回数ももとに戻っている：1 回目の不正解では正解を見せない
    await pressWord(wrapper, wrongWords(wrapper)[0])
    expect(markedWords(wrapper)).toEqual([])
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、くり返し押しても finish は 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    expect(nextButton(wrapper).text()).toBe('次へ')
    await pressWord(wrapper, solve(wrapper).answer)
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
    await pressWord(wrapper, solve(wrapper).answer)
    await vi.advanceTimersByTimeAsync((AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS) * 2)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('押せないことば・見えない「次へ」に press が届いても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const words = shownWords(wrapper)
    await emitPress(componentOf(wrapper, '次へ'))
    expect(shownWords(wrapper)).toEqual(words)

    // 不正解だったことばをもう一度押しても、2 回目を使い切らない
    const [wrong] = wrongWords(wrapper)
    await pressWord(wrapper, wrong)
    await emitPress(componentOf(wrapper, wrong))
    expect(markedWords(wrapper)).toEqual([])
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('続けて 2 つ押しても、判定するのは最初の 1 つだけ', async () => {
    const wrapper = mountPlay(2)
    const [first, second] = wrongWords(wrapper)
    await wordButton(wrapper, first).trigger('click')
    await wordButton(wrapper, second).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(wordButtons(wrapper).filter(isDisabled)).toHaveLength(1)
  })
})
