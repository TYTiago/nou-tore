import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import CalcSignPlay from './CalcSignPlay.vue'
import CalcSignEquation from './components/CalcSignEquation.vue'
import { OPERATORS, OPERATOR_READINGS, OPERATOR_SYMBOLS } from './logic'
import type { CalcSignQuestion, Operator } from './types'

function mountPlay(questionCount: number, level: string | null = 'hard') {
  return mount(CalcSignPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const equationOf = (wrapper: Wrapper) => wrapper.findComponent(CalcSignEquation)
const questionOf = (wrapper: Wrapper): CalcSignQuestion => equationOf(wrapper).props('question')
const choiceButtons = (wrapper: Wrapper) => wrapper.findAll('button.choice')
const nextButton = (wrapper: Wrapper) => wrapper.get('button.next')

/** ボタンに出ている記号（並び順のまま） */
const shownOperators = (wrapper: Wrapper) =>
  choiceButtons(wrapper).map((b) => b.attributes('data-operator'))

/** ボタンに出ている、正解ではない記号（並び順のまま） */
function wrongChoices(wrapper: Wrapper): Operator[] {
  const { operator } = questionOf(wrapper)
  const shown = shownOperators(wrapper)
  return OPERATORS.filter((op) => op !== operator && shown.includes(op))
}

function choiceButton(wrapper: Wrapper, choice: Operator) {
  return wrapper.get(`button.choice[data-operator="${choice}"]`)
}

/** 表示中の正誤（場所取り用の見えない表示は除く） */
function feedbackText(wrapper: Wrapper): string {
  return wrapper
    .findAllComponents(AnswerFeedback)
    .filter((c) => !c.classes('feedback-placeholder'))
    .map((c) => c.text())
    .join('')
}

type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>

const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined

/** BigButton を押し、押下表示とロックの時間を進める */
async function pressButton(button: ButtonWrapper) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const pressChoice = (wrapper: Wrapper, choice: Operator) =>
  pressButton(choiceButton(wrapper, choice))
const pressNext = (wrapper: Wrapper) => pressButton(nextButton(wrapper))

/** 押せない・見えないボタンにも press が届いた場合を試すため、BigButton から直接 press を出す */
async function emitPress(button: VueWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  button.vm.$emit('press')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const choiceComponent = (wrapper: Wrapper, choice: Operator) =>
  wrapper
    .findAllComponents(BigButton)
    .find((c) => c.classes('choice') && c.attributes('data-operator') === choice)
const nextComponent = (wrapper: Wrapper) =>
  wrapper.findAllComponents(BigButton).find((c) => c.classes('next'))

function firstWrong(wrapper: Wrapper): Operator {
  const [wrong] = wrongChoices(wrapper)
  if (wrong === undefined) throw new Error('選択肢が足りません')
  return wrong
}

async function answerWrongTwice(wrapper: Wrapper) {
  const [first, second] = wrongChoices(wrapper)
  if (first === undefined || second === undefined) throw new Error('選択肢が足りません')
  await pressChoice(wrapper, first)
  await pressChoice(wrapper, second)
}

describe('CalcSignPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('ボタンはレベルで使う記号だけを ＋・−・×・÷ の順に出す', () => {
    expect(shownOperators(mountPlay(1, 'easy'))).toEqual(['add', 'sub'])
    expect(shownOperators(mountPlay(1, 'normal'))).toEqual(['add', 'sub', 'mul'])
    expect(shownOperators(mountPlay(1, 'hard'))).toEqual(['add', 'sub', 'mul', 'div'])
  })

  it('レベルが null・不正な値ならやさしい（＋− の 2 つ）', () => {
    expect(shownOperators(mountPlay(1, null))).toEqual(['add', 'sub'])
    expect(shownOperators(mountPlay(1, 'expert'))).toEqual(['add', 'sub'])
  })

  it('ボタンの見た目は記号だけで、読み上げ用の読みを隠した文字で入れる', () => {
    const wrapper = mountPlay(1)
    const button = choiceButton(wrapper, 'mul')
    expect(button.get('.sign').text()).toBe('×')
    expect(button.get('.sign').attributes('aria-hidden')).toBe('true')
    expect(button.get('.sr-only').text()).toBe('かける')
    expect(button.attributes('aria-label')).toBeUndefined()
  })

  it('はじめはすべて押せ、□ は空で、「次へ」は場所だけ取って見せない', () => {
    const wrapper = mountPlay(2)
    expect(choiceButtons(wrapper)).toHaveLength(4)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(equationOf(wrapper).get('.sign-box').text()).toBe('')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
    expect(feedbackText(wrapper)).toBe('')
  })

  it('1 回目で正解：answer(true) を 1 回、□ を記号に置きかえ、正解のボタンに印を付ける', async () => {
    const wrapper = mountPlay(2)
    const { operator } = questionOf(wrapper)
    await pressChoice(wrapper, operator)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackText(wrapper)).toContain('正解です！')
    expect(equationOf(wrapper).props('revealed')).toBe(true)
    expect(equationOf(wrapper).get('.sign-box').text()).toBe(OPERATOR_SYMBOLS[operator])
    expect(choiceButton(wrapper, operator).classes()).toContain('is-marked')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('1 回目で不正解（むずかしい）：answer(false) を 1 回、押したボタンだけ押せなくし、「次へ」は出さない', async () => {
    const wrapper = mountPlay(2)
    const wrong = firstWrong(wrapper)
    await pressChoice(wrapper, wrong)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
    expect(feedbackText(wrapper)).not.toContain('正解は')
    expect(isDisabled(choiceButton(wrapper, wrong))).toBe(true)
    const others = choiceButtons(wrapper).filter((b) => b.attributes('data-operator') !== wrong)
    expect(others.every((b) => !isDisabled(b))).toBe(true)
    // 不正解のボタンに印は付けない
    expect(wrapper.findAll('button.is-marked')).toHaveLength(0)
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
  })

  it('ふつうも 1 回目の不正解では選び直せる', async () => {
    const wrapper = mountPlay(2, 'normal')
    await pressChoice(wrapper, firstWrong(wrapper))
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
    expect(nextButton(wrapper).classes()).toContain('is-hidden')
  })

  it('1 回目で不正解 → 2 回目で正解：answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    await pressChoice(wrapper, firstWrong(wrapper))
    await pressChoice(wrapper, questionOf(wrapper).operator)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain('正解です！')
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('2 回とも不正解：正解を表示して正解のボタンに印を付ける。answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const { operator } = questionOf(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain(`正解は「${OPERATOR_SYMBOLS[operator]}」です`)
    expect(equationOf(wrapper).props('revealed')).toBe(true)
    expect(choiceButton(wrapper, operator).classes()).toContain('is-marked')
    expect(choiceButton(wrapper, operator).text()).toContain('正解')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('ふつう（ボタン 3 つ）で 2 回とも不正解：正解を表示して正解のボタンに印を付ける', async () => {
    const wrapper = mountPlay(2, 'normal')
    const { operator } = questionOf(wrapper)
    await answerWrongTwice(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain(`正解は「${OPERATOR_SYMBOLS[operator]}」です`)
    expect(choiceButton(wrapper, operator).classes()).toContain('is-marked')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('式の読み上げ：判定前は記号を言わず、判定後は記号の読みを入れる', async () => {
    const wrapper = mountPlay(2)
    const { left, right, result, operator } = questionOf(wrapper)
    const label = () => equationOf(wrapper).get('[role="img"]').attributes('aria-label')
    expect(label()).toBe(`${left} と ${right} で ${result}`)

    await pressChoice(wrapper, operator)
    expect(label()).toBe(`${left} ${OPERATOR_READINGS[operator]} ${right} は ${result}`)
  })

  it('やさしいで 1 回目に不正解：選び直さず、すぐ正解を表示して「次へ」を出す', async () => {
    const wrapper = mountPlay(2, 'easy')
    const { operator } = questionOf(wrapper)
    await pressChoice(wrapper, firstWrong(wrapper))

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain(`正解は「${OPERATOR_SYMBOLS[operator]}」です`)
    expect(feedbackText(wrapper)).not.toContain('もう一度')
    expect(equationOf(wrapper).props('revealed')).toBe(true)
    expect(choiceButton(wrapper, operator).classes()).toContain('is-marked')
    expect(choiceButtons(wrapper).every(isDisabled)).toBe(true)
    expect(nextButton(wrapper).classes()).not.toContain('is-hidden')
  })

  it('「次へ」で次の問題に進み、押せないボタン・正誤の表示・回数がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    const first = questionOf(wrapper)
    await pressChoice(wrapper, firstWrong(wrapper))
    await pressChoice(wrapper, first.operator)
    await pressNext(wrapper)

    expect(questionOf(wrapper)).not.toEqual(first)
    expect(choiceButtons(wrapper).every((b) => !isDisabled(b))).toBe(true)
    expect(wrapper.findAll('button.is-marked')).toHaveLength(0)
    expect(feedbackText(wrapper)).toBe('')
    expect(equationOf(wrapper).props('revealed')).toBe(false)
    expect(nextButton(wrapper).classes()).toContain('is-hidden')

    // 回数ももとに戻っている：1 回目の不正解は「もう一度」になる（正解の表示にならない）
    await pressChoice(wrapper, firstWrong(wrapper))
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、押すと finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    expect(nextButton(wrapper).text()).toBe('次へ')
    await pressChoice(wrapper, questionOf(wrapper).operator)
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
    await pressChoice(wrapper, questionOf(wrapper).operator)
    await pressNext(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('続けて 2 つのボタンを押しても、判定するのは最初の 1 つだけ（連打・誤タップ防止）', async () => {
    const wrapper = mountPlay(2)
    // 押下表示の時間を進めないまま、正解のボタンも押す
    await choiceButton(wrapper, firstWrong(wrapper)).trigger('click')
    await choiceButton(wrapper, questionOf(wrapper).operator).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
  })

  it('判定のあとに記号を押しても何も起きない', async () => {
    const wrapper = mountPlay(2)
    await pressChoice(wrapper, questionOf(wrapper).operator)
    const wrong = firstWrong(wrapper)

    await pressChoice(wrapper, wrong)
    // 押せない状態を通りこして press が届いた場合も受け付けない
    await emitPress(choiceComponent(wrapper, wrong))

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackText(wrapper)).toContain('正解です！')
    expect(choiceButton(wrapper, wrong).classes()).not.toContain('is-marked')
  })

  it('2 回とも不正解のあと、まだ押していない記号に press が届いても何も起きない', async () => {
    const wrapper = mountPlay(2)
    const { operator } = questionOf(wrapper)
    await answerWrongTwice(wrapper)
    await emitPress(choiceComponent(wrapper, operator))

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackText(wrapper)).toContain('正解は')
    expect(feedbackText(wrapper)).not.toContain('正解です！')
  })

  it('1 回目の不正解で押せなくしたボタンは、もう一度押しても受け付けない', async () => {
    const wrapper = mountPlay(2)
    const wrong = firstWrong(wrapper)
    await pressChoice(wrapper, wrong)
    await emitPress(choiceComponent(wrapper, wrong))

    // 2 回目を使い切っていない（正解の表示にならない）
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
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
