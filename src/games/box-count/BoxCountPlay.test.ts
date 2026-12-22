import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import NumberAnswerBox from '@/components/NumberAnswerBox.vue'
import BoxCountPlay from './BoxCountPlay.vue'
import BoxStackFigure from './components/BoxStackFigure.vue'
import { countBoxes, LEVEL_RULES } from './logic'

const NOTE = '下に かくれている はこも かぞえます'
const HIDDEN_NOTE = 'てんせんの はこが かくれて いた はこ です'

function mountPlay(questionCount: number, level: string | null = 'normal') {
  return mount(BoxCountPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const answerOf = (wrapper: Wrapper) =>
  countBoxes(wrapper.getComponent(BoxStackFigure).props('heights'))

function keyButton(wrapper: Wrapper, label: string) {
  const button = wrapper.findAll('.number-keypad button').find((b) => b.text() === label)
  if (!button) throw new Error(`ボタンが見つかりません（${label}）`)
  return button
}

const actionButton = (wrapper: Wrapper) => wrapper.get('button.action')
const isDisabled = (button: { attributes: (name: string) => string | undefined }) =>
  button.attributes('disabled') !== undefined
const shownInput = (wrapper: Wrapper) => wrapper.get('.number-answer-box .box').text()

/** 表示中の正誤の記号（○：correct／少しで消える△：retry／なし：''） */
function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' {
  const feedback = wrapper.findComponent(AnswerFeedback)
  if (!feedback.exists()) return ''
  if (feedback.props('correct')) return 'correct'
  expect(feedback.props('autoHide')).toBe(true)
  return 'retry'
}

/** BigButton を押し、押下表示とロックの時間を進める */
async function pressButton(button: { trigger: (event: string) => Promise<void> }) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

async function answerWith(wrapper: Wrapper, count: number) {
  for (const digit of String(count)) await pressButton(keyButton(wrapper, digit))
  await pressButton(actionButton(wrapper))
}

const answerCorrect = (wrapper: Wrapper) => answerWith(wrapper, answerOf(wrapper))
const answerWrong = (wrapper: Wrapper) => answerWith(wrapper, answerOf(wrapper) + 1)

/** matchMedia の結果を固定する（こたえ欄の置き場所を試すため） */
function stubMatchMedia(matches: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => {
    const list: Pick<
      MediaQueryList,
      'matches' | 'media' | 'addEventListener' | 'removeEventListener'
    > = {
      matches,
      media,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }
    // useMediaQuery が使うのは上の項目だけなので、残りは省く
    return list as MediaQueryList
  })
}

describe('BoxCountPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stubMatchMedia(false)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('指示文を出し、補足はかくれる箱のあるレベルだけに出す', () => {
    expect(mountPlay(1, 'easy').text()).toContain('はこは ぜんぶで いくつ ありますか？')
    expect(mountPlay(1, 'easy').text()).not.toContain(NOTE)
    expect(mountPlay(1, 'normal').text()).toContain(NOTE)
    expect(mountPlay(1, 'hard').text()).toContain(NOTE)
  })

  it('こたえ欄が空のときは「こたえる」を押せない。3 けた目は入らない', async () => {
    const wrapper = mountPlay(1)
    expect(isDisabled(actionButton(wrapper))).toBe(true)
    for (const digit of ['1', '2', '3']) await pressButton(keyButton(wrapper, digit))
    expect(shownInput(wrapper)).toBe('12')
    expect(isDisabled(actionButton(wrapper))).toBe(false)
  })

  it('1 回目で正解：answer(true) を 1 回、○を出し、テンキーを押せなくし、補足を消す', async () => {
    const wrapper = mountPlay(2)
    expect(wrapper.get('.note').classes()).not.toContain('note--off')
    await answerCorrect(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(wrapper.findAll('.number-keypad button').every(isDisabled)).toBe(true)
    expect(wrapper.get('.note').classes()).toContain('note--off')
    expect(actionButton(wrapper).text()).toBe('次へ')
  })

  it('1 回目で不正解：answer(false) を 1 回、△を出し、こたえ欄を空に戻す。補足は残し、点線は出さない', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(shownInput(wrapper)).toBe('')
    expect(isDisabled(keyButton(wrapper, '5'))).toBe(false)
    expect(wrapper.get('.note').classes()).not.toContain('note--off')
    expect(wrapper.find('.hidden-edge').exists()).toBe(false)
  })

  it('1 回目で不正解 → 2 回目で正解：answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)
    await answerCorrect(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
  })

  it('2 回とも不正解：テンキーの代わりに正解の数・段ごとの数を出し、かくれた箱を点線で見せる', async () => {
    const wrapper = mountPlay(2)
    const answer = answerOf(wrapper)
    await answerWrong(wrapper)
    await answerWrong(wrapper)
    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wrapper.find('.number-keypad').exists()).toBe(false)
    const explanation = wrapper.get('.box-count-explanation').text()
    expect(explanation).toContain(`ぜんぶで ${answer}こ`)
    expect(explanation).toContain('1だんめ')
    expect(explanation).toContain('2だんめ')
    expect(explanation).toContain(HIDDEN_NOTE)
    expect(wrapper.find('.hidden-edge').exists()).toBe(true)
  })

  it('やさしいは、2 回とも不正解でも点線とその説明を出さない', async () => {
    const wrapper = mountPlay(1, 'easy')
    await answerWrong(wrapper)
    await answerWrong(wrapper)
    expect(wrapper.get('.box-count-explanation').text()).not.toContain(HIDDEN_NOTE)
    expect(wrapper.find('.hidden-edge').exists()).toBe(false)
  })

  it('正解したら自動で次へ進み、2 回とも不正解のときは「次へ」を押すまで進まない', async () => {
    const wrapper = mountPlay(2)
    await answerCorrect(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS + AUTO_NEXT_LOCK_MS)
    expect(wrapper.text()).toContain('2問目')

    await answerWrong(wrapper)
    await answerWrong(wrapper)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 5)
    expect(wrapper.emitted('finish')).toBeUndefined()
    expect(wrapper.find('.box-count-explanation').exists()).toBe(true)
  })

  it('「次へ」で次の問題に進み、表示と回数がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)
    await answerWrong(wrapper)
    await pressButton(actionButton(wrapper))
    expect(wrapper.text()).toContain('2問目')
    expect(shownInput(wrapper)).toBe('')
    expect(feedbackKind(wrapper)).toBe('')
    expect(wrapper.find('.hidden-edge').exists()).toBe(false)
    expect(wrapper.find('.number-keypad').exists()).toBe(true)
    await answerWrong(wrapper)
    expect(wrapper.find('.box-count-explanation').exists()).toBe(false)
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(1)
    await answerWrong(wrapper)
    await answerWrong(wrapper)
    expect(actionButton(wrapper).text()).toBe('結果を見る')
    await pressButton(actionButton(wrapper))
    wrapper
      .findAllComponents(BigButton)
      .find((c) => c.classes('action'))
      ?.vm.$emit('press')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('level が null でも動き、やさしいの問題になる', () => {
    const wrapper = mountPlay(1, null)
    expect(wrapper.getComponent(BoxStackFigure).props('rule')).toEqual(LEVEL_RULES.easy)
  })

  it.each([
    [false, '.answer-row'],
    [true, '.stage'],
  ])('こたえ欄を 1 つだけ出す（縦に並べる画面：%s → %s）', (stacked, place) => {
    stubMatchMedia(stacked)
    const wrapper = mountPlay(1)
    expect(wrapper.findAllComponents(NumberAnswerBox)).toHaveLength(1)
    expect(wrapper.get(place).findComponent(NumberAnswerBox).exists()).toBe(true)
  })
})
