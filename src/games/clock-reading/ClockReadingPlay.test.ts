import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import ClockReadingPlay from './ClockReadingPlay.vue'
import ClockFace from './components/ClockFace.vue'
import { formatTime, timeOrder } from './logic'
import type { ClockTime } from './types'

function mountPlay(questionCount: number, level: string | null = null) {
  return mount(ClockReadingPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const timeOf = (wrapper: Wrapper): ClockTime => wrapper.findComponent(ClockFace).props('time')
const answerText = (wrapper: Wrapper) => formatTime(timeOf(wrapper))
const choiceButtons = (wrapper: Wrapper) => wrapper.findAll('button.choice')
const nextButton = (wrapper: Wrapper) => wrapper.get('button.next')

/** ボタンの時刻の文字（正解の印の読み上げ用の「正解」は除く） */
const labelOf = (button: Pick<DOMWrapper<Element>, 'text'>) =>
  button.text().replace(/正解$/, '').trim()

/** 「3時」「3時25分」を時刻にもどす */
function parseLabel(label: string): ClockTime {
  const match = /^(\d+)時(?:(\d+)分)?$/.exec(label)
  if (!match) throw new Error(`時刻の文字ではありません（${label}）`)
  return { hour: Number(match[1]), minute: Number(match[2] ?? 0) }
}

/** ボタンに出ている時刻の文字（並び順のまま） */
const shownLabels = (wrapper: Wrapper) => choiceButtons(wrapper).map(labelOf)

function choiceButton(wrapper: Wrapper, label: string) {
  const button = choiceButtons(wrapper).find((b) => labelOf(b) === label)
  if (!button) throw new Error(`ボタンが見つかりません（${label}）`)
  return button
}

/** ボタンに出ている、正解ではない時刻の文字（並び順のまま） */
const wrongLabels = (wrapper: Wrapper) =>
  shownLabels(wrapper).filter((label) => label !== answerText(wrapper))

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

const pressChoice = (wrapper: Wrapper, label: string) => pressButton(choiceButton(wrapper, label))
const pressCorrect = (wrapper: Wrapper) => pressChoice(wrapper, answerText(wrapper))
const pressNext = (wrapper: Wrapper) => pressButton(nextButton(wrapper))

/** 押せない・見えないボタンにも press が届いた場合を試すため、BigButton から直接 press を出す */
async function emitPress(button: VueWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  button.vm.$emit('press')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const choiceComponent = (wrapper: Wrapper, label: string) =>
  wrapper.findAllComponents(BigButton).find((c) => c.classes('choice') && labelOf(c) === label)
const nextComponent = (wrapper: Wrapper) =>
  wrapper.findAllComponents(BigButton).find((c) => c.classes('next'))

function firstWrong(wrapper: Wrapper): string {
  const [wrong] = wrongLabels(wrapper)
  if (wrong === undefined) throw new Error('選択肢が足りません')
  return wrong
}

async function answerWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongLabels(wrapper)
  if (first === undefined || second === undefined) throw new Error('選択肢が足りません')
  await pressChoice(wrapper, first)
  await pressChoice(wrapper, second)
}

describe('ClockReadingPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('選択肢は 3 つで、正解を含む時刻の文字を早い順に出す（level が null でも動く）', () => {
    for (let i = 0; i < 20; i++) {
      const wrapper = mountPlay(1, null)
      const labels = shownLabels(wrapper)
      expect(labels).toHaveLength(3)
      expect(labels).toContain(answerText(wrapper))
      expect(new Set(labels).size).toBe(3)
      const orders = labels.map((label) => timeOrder(parseLabel(label)))
      expect(orders).toEqual([...orders].sort((a, b) => a - b))
      wrapper.unmount()
    }
  })

  it('はじめはすべて押せ、正誤は出さず、「次へ」は場所だけ取って見せない', () => {
    const wrapper = mountPlay(2)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(feedbackKind(wrapper)).toBe('')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
  })

  it('1 回目で正解：answer(true) を 1 回、○を出し、すべて押せなくし、選択肢を「次へ」に入れかえる', async () => {
    const wrapper = mountPlay(2)
    await pressCorrect(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.get('.choices').classes()).toContain('is-hidden')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('1 回目で不正解：answer(false) を 1 回、押したボタンだけ押せなくし、「次へ」は出さない', async () => {
    const wrapper = mountPlay(2)
    const wrong = firstWrong(wrapper)
    await pressChoice(wrapper, wrong)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(isDisabled(choiceButton(wrapper, wrong))).toBe(true)
    const others = choiceButtons(wrapper).filter((b) => labelOf(b) !== wrong)
    expect(others.every((b) => !isDisabled(b))).toBe(true)
    // 不正解のボタンに印は付けない
    expect(wrapper.get('.choices').classes()).not.toContain('is-hidden')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
  })

  it('1 回目で不正解 → 2 回目で正解：answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    await pressChoice(wrapper, firstWrong(wrapper))
    await pressCorrect(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('2 回とも不正解：△の下に正解の時刻を出し、選択肢を「次へ」に入れかえる。answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const answer = answerText(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('revealed')
    expect(wrapper.findComponent(AnswerFeedback).props('answer')).toBe(answer)
    expect(wrapper.get('.choices').classes()).toContain('is-hidden')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('判定のあとも時計の時刻は変えない', async () => {
    const wrapper = mountPlay(2)
    const time = timeOf(wrapper)
    await answerWrongTwice(wrapper)
    expect(timeOf(wrapper)).toEqual(time)
  })

  it('「次へ」で次の問題に進み、時計・押せないボタン・正誤の表示・回数がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    const first = timeOf(wrapper)
    await pressChoice(wrapper, firstWrong(wrapper))
    await pressCorrect(wrapper)
    await pressNext(wrapper)

    expect(timeOf(wrapper)).not.toEqual(first)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(wrapper.get('.choices').classes()).not.toContain('is-hidden')
    expect(feedbackKind(wrapper)).toBe('')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')

    // 回数ももとに戻っている：1 回目の不正解は「もう一度」になる（正解の表示にならない）
    await pressChoice(wrapper, firstWrong(wrapper))
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、押すと finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    expect(nextButton(wrapper).text()).toBe('次へ')
    await pressCorrect(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toBeUndefined()

    expect(nextButton(wrapper).text()).toBe('結果を見る')
    await answerWrongTwice(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('「結果を見る」をもう一度押しても、finish は 1 回だけ', async () => {
    const wrapper = mountPlay(1)
    await pressCorrect(wrapper)
    await pressNext(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('続けて 2 つのボタンを押しても、判定するのは最初の 1 つだけ（連打・誤タップ防止）', async () => {
    const wrapper = mountPlay(2)
    await choiceButton(wrapper, firstWrong(wrapper)).trigger('click')
    await choiceButton(wrapper, answerText(wrapper)).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
  })

  it('判定のあとに選択肢を押しても何も起きない', async () => {
    const wrapper = mountPlay(2)
    await pressCorrect(wrapper)
    const wrong = firstWrong(wrapper)

    await pressChoice(wrapper, wrong)
    // 押せない状態を通りこして press が届いた場合も受け付けない
    await emitPress(choiceComponent(wrapper, wrong))

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
  })

  it('2 回とも不正解のあと、正解の選択肢に press が届いても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const answer = answerText(wrapper)
    await answerWrongTwice(wrapper)
    await emitPress(choiceComponent(wrapper, answer))

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('revealed')
    expect(wrapper.findComponent(AnswerFeedback).props('answer')).toBe(answer)
  })

  it('1 回目の不正解で押せなくしたボタンは、もう一度押しても受け付けない', async () => {
    const wrapper = mountPlay(2)
    const wrong = firstWrong(wrapper)
    await pressChoice(wrapper, wrong)
    await emitPress(choiceComponent(wrapper, wrong))

    // 2 回目を使い切っていない（正解の表示にならない）。通知も増えない
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('判定の前に「次へ」に press が届いても進まない', async () => {
    const wrapper = mountPlay(2)
    const first = timeOf(wrapper)
    await emitPress(nextComponent(wrapper))
    expect(timeOf(wrapper)).toEqual(first)
    expect(wrapper.emitted('finish')).toBeUndefined()
  })
})
