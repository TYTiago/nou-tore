import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import JankenPlay from './JankenPlay.vue'
import JankenHandPanel from './components/JankenHandPanel.vue'
import { FRAME_INSTRUCTION, GOALS, HANDS, HAND_LABELS } from './constants'
import { answerFor, generateQuestions, instructionText } from './logic'
import type { Hand, JankenGoal, JankenQuestion } from './types'

// 問題を固定したいテストのために、generateQuestions だけ差し替えられるようにする（ふだんは本物を使う）
vi.mock('./logic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./logic')>()
  return {
    ...actual,
    generateQuestions: vi.fn<typeof actual.generateQuestions>(actual.generateQuestions),
  }
})

function mountPlay(questionCount: number) {
  return mount(JankenPlay, { props: { level: null, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const withoutSpaces = (text: string) => text.replace(/\s/g, '')

const panels = (wrapper: Wrapper) => wrapper.findAllComponents(JankenHandPanel)

function currentQuestion(wrapper: Wrapper): { opponent: Hand; goal: JankenGoal; answer: Hand } {
  const opponent: unknown = panels(wrapper)[0]?.props('hand')
  const task = withoutSpaces(wrapper.get('.task').text())
  const goal = GOALS.find((g) => withoutSpaces(instructionText(g)) === task)
  const hand = HANDS.find((h) => h === opponent)
  if (!goal || !hand) throw new Error('問題を読み取れません')
  return { opponent: hand, goal, answer: answerFor(hand, goal) }
}

const wrongHands = (wrapper: Wrapper): Hand[] =>
  HANDS.filter((h) => h !== currentQuestion(wrapper).answer)

function choiceButton(wrapper: Wrapper, hand: Hand) {
  const button = wrapper.findAll('button.choice')[HANDS.indexOf(hand)]
  if (!button) throw new Error(`ボタンが見つかりません：${hand}`)
  return button
}

/** 表示中の正誤（場所取り用の見えない表示は除く） */
function feedbackText(wrapper: Wrapper): string {
  return wrapper
    .findAllComponents(AnswerFeedback)
    .filter((c) => !c.classes('feedback-placeholder'))
    .map((c) => c.text())
    .join('')
}

/** 中央のやり直しの表示（場所取り用の見えない表示は除く） */
function retryText(wrapper: Wrapper): string {
  return wrapper
    .findAll('.retry-feedback > *')
    .filter((e) => !e.classes('feedback-placeholder'))
    .map((e) => e.text())
    .join('')
}

type ButtonWrapper = Pick<DOMWrapper<Element>, 'attributes' | 'trigger'>
const isDisabled = (button: ButtonWrapper) => button.attributes('disabled') !== undefined

async function pressButton(button: ButtonWrapper) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const pressHand = (wrapper: Wrapper, hand: Hand) => pressButton(choiceButton(wrapper, hand))
const pressNext = (wrapper: Wrapper) => pressButton(wrapper.get('button.next'))

function rightPanel(wrapper: Wrapper) {
  const panel = panels(wrapper)[1]
  if (!panel) throw new Error('右の枠がありません')
  return { label: panel.props('label'), hand: panel.props('hand') }
}

describe('JankenPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('上の段はどの問題でも同じ指示文で、問題ごとの指示は中央の枠の中に出す', () => {
    const wrapper = mountPlay(1)
    expect(wrapper.findComponent(QuestionFrame).props('instruction')).toBe(FRAME_INSTRUCTION)
    expect(wrapper.find('.question .task').exists()).toBe(true)
  })

  it('ボタンはいつも グー・チョキ・パー の順', () => {
    const wrapper = mountPlay(5)
    expect(wrapper.findAll('button.choice').map((b) => b.text())).toEqual([
      'グー',
      'チョキ',
      'パー',
    ])
  })

  it('かって・まけて・あいこ の 3 つの指示すべてで、強調する部分を枠で囲む', async () => {
    const fixed: JankenQuestion[] = (['win', 'lose', 'draw'] as const).map((goal) => ({
      opponent: 'rock',
      goal,
      answer: answerFor('rock', goal),
    }))
    vi.mocked(generateQuestions).mockReturnValueOnce(fixed)
    const wrapper = mountPlay(3)
    const expected = { win: 'かって', lose: 'まけて', draw: 'あいこ' }
    for (const question of fixed) {
      expect(wrapper.get('.task .emphasis').text()).toBe(expected[question.goal])
      expect(withoutSpaces(wrapper.get('.task').text())).toBe(
        withoutSpaces(instructionText(question.goal)),
      )
      await pressHand(wrapper, question.answer)
      if (question !== fixed.at(-1)) await pressNext(wrapper)
    }
  })

  it('答える前は「あなた」の枠が「？」で、「次へ」は出ない', () => {
    const wrapper = mountPlay(1)
    expect(rightPanel(wrapper)).toEqual({ label: 'あなた', hand: null })
    expect(wrapper.find('button.next').exists()).toBe(false)
    expect(feedbackText(wrapper)).toBe('')
  })

  it('1 回目で正解：answer(true) を 1 回だけ通知し、回答ボタンを「正誤の表示＋次へ」に入れ替える', async () => {
    const wrapper = mountPlay(2)
    const { answer } = currentQuestion(wrapper)
    await pressHand(wrapper, answer)
    expect(wrapper.get('.answer-row').text()).toContain('正解です！')
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(rightPanel(wrapper)).toEqual({ label: 'あなた', hand: answer })
    expect(wrapper.findAll('button.choice')).toHaveLength(0)
    expect(wrapper.get('button.next').text()).toBe('次へ')
  })

  it('1 回目で不正解 → 2 回目で正解：answer(false) の 1 回だけ。やり直しの表示は中央に出し、不正解の手は押せない', async () => {
    const wrapper = mountPlay(2)
    const { answer } = currentQuestion(wrapper)
    const [wrong] = wrongHands(wrapper)
    if (!wrong) throw new Error('不正解の手がありません')
    await pressHand(wrapper, wrong)
    expect(retryText(wrapper)).toContain('もう一度やってみましょう')
    expect(isDisabled(choiceButton(wrapper, wrong))).toBe(true)
    expect(rightPanel(wrapper)).toEqual({ label: 'あなた', hand: null })
    expect(wrapper.find('button.next').exists()).toBe(false)

    await pressHand(wrapper, answer)
    expect(wrapper.get('.answer-row').text()).toContain('正解です！')
    expect(retryText(wrapper)).not.toContain('もう一度')
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(rightPanel(wrapper)).toEqual({ label: 'あなた', hand: answer })
  })

  it('2 回とも不正解：正解を表示し、右の枠を「正解」にして正解の手を出す。answer(false) の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const { answer } = currentQuestion(wrapper)
    const [first, second] = wrongHands(wrapper)
    if (!first || !second) throw new Error('不正解の手が足りません')
    await pressHand(wrapper, first)
    await pressHand(wrapper, second)
    expect(wrapper.get('.answer-row').text()).toContain(`正解は「${HAND_LABELS[answer]}」です`)
    expect(rightPanel(wrapper)).toEqual({ label: '正解', hand: answer })
    expect(wrapper.emitted('answer')).toEqual([[false]])
  })

  it('続けて 2 つのボタンを押しても、回答は 1 回として数える（押下表示中は次の操作を受け付けない）', async () => {
    const wrapper = mountPlay(1)
    const [first, second] = wrongHands(wrapper)
    if (!first || !second) throw new Error('不正解の手が足りません')
    await choiceButton(wrapper, first).trigger('click')
    await choiceButton(wrapper, second).trigger('click')
    await vi.advanceTimersByTimeAsync((PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS) * 2)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    // 2 回目の回答にはなっていない（まだやり直しの途中）
    expect(feedbackText(wrapper)).toContain('もう一度やってみましょう')
    expect(isDisabled(choiceButton(wrapper, second))).toBe(false)
  })

  it('「次へ」で次の問題に進み、もとに戻る。最後は finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await pressHand(wrapper, currentQuestion(wrapper).answer)
    await pressNext(wrapper)

    expect(rightPanel(wrapper)).toEqual({ label: 'あなた', hand: null })
    expect(wrapper.findAll('button.choice')).toHaveLength(3)
    for (const hand of HANDS) expect(isDisabled(choiceButton(wrapper, hand))).toBe(false)
    expect(wrapper.emitted('finish')).toBeUndefined()

    const [wrong] = wrongHands(wrapper)
    if (!wrong) throw new Error('不正解の手がありません')
    await pressHand(wrapper, wrong)
    await pressHand(wrapper, currentQuestion(wrapper).answer)
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])

    expect(wrapper.get('button.next').text()).toContain('結果を見る')
    await pressNext(wrapper)
    await pressNext(wrapper)
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })
})
