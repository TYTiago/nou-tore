import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import BigButton from '@/components/BigButton.vue'
import NumberAnswerBox from '@/components/NumberAnswerBox.vue'
import MoneyCalcPlay from './MoneyCalcPlay.vue'
import MoneyBreakdown from './components/MoneyBreakdown.vue'
import PriceTag from './components/PriceTag.vue'
import { breakDownYen, formatPieces, LEVEL_RULES, toMoneyCalcLevel } from './logic'
import type { ShopItem } from './types'

function mountPlay(questionCount: number, level: string | null = 'easy') {
  return mount(MoneyCalcPlay, { props: { level, questionCount } })
}

type Wrapper = ReturnType<typeof mountPlay>

const itemsOf = (wrapper: Wrapper): ShopItem[] =>
  wrapper.findAllComponents(PriceTag).map((tag) => tag.props('item'))

/** 画面の値札から答えを計算する（値札 2 枚なら合計、1 枚ならおつり） */
function answerOf(wrapper: Wrapper, level: string | null = 'easy'): number {
  const items = itemsOf(wrapper)
  const [first, second] = items
  if (!first) throw new Error('値札がありません')
  if (second) return first.price + second.price
  return LEVEL_RULES[toMoneyCalcLevel(level)].paid - first.price
}

const wrongOf = (answer: number) => (answer === 1 ? 2 : answer - 1)

function keyButton(wrapper: Wrapper, label: string) {
  const button = wrapper.findAll('.number-keypad button').find((b) => b.text() === label)
  if (!button) throw new Error(`ボタンが見つかりません（${label}）`)
  return button
}

const actionButton = (wrapper: Wrapper) => wrapper.get('button.action')
const isDisabled = (button: { attributes: (name: string) => string | undefined }) =>
  button.attributes('disabled') !== undefined

/** 表示中のこたえ欄の数字 */
const shownInput = (wrapper: Wrapper) => wrapper.get('.number-answer-box .box').text()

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

/** BigButton を押し、押下表示とロックの時間を進める */
async function pressButton(button: { trigger: (event: string) => Promise<void> }) {
  await button.trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

/** テンキーで金額を入れる */
async function typeAmount(wrapper: Wrapper, amount: number) {
  for (const digit of String(amount)) await pressButton(keyButton(wrapper, digit))
}

async function answerWith(wrapper: Wrapper, amount: number) {
  await typeAmount(wrapper, amount)
  await pressButton(actionButton(wrapper))
}

const answerCorrect = (wrapper: Wrapper) => answerWith(wrapper, answerOf(wrapper))
const answerWrong = (wrapper: Wrapper) => answerWith(wrapper, wrongOf(answerOf(wrapper)))

/** 押せないボタンを通りこして press が届いた場合を試すため、BigButton から直接 press を出す */
async function emitPress(button: VueWrapper | undefined) {
  if (!button) throw new Error('ボタンが見つかりません')
  button.vm.$emit('press')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

const actionComponent = (wrapper: Wrapper) =>
  wrapper.findAllComponents(BigButton).find((c) => c.classes('action'))

/**
 * matchMedia の結果を固定する（こたえ欄の置き場所を試すため）。
 * 返す関数を呼ぶと、画面の向きが変わったことにする
 */
function stubMatchMedia(matches: boolean): (next: boolean) => void {
  const listeners: EventListenerOrEventListenerObject[] = []
  const stub = (media: string): MediaQueryList => {
    const list: Pick<
      MediaQueryList,
      'matches' | 'media' | 'addEventListener' | 'removeEventListener'
    > = {
      matches,
      media,
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        listeners.push(listener)
      },
      removeEventListener: () => undefined,
    }
    // useMediaQuery が使うのは matches と addEventListener・removeEventListener だけなので、残りは省く
    return list as MediaQueryList
  }
  vi.spyOn(window, 'matchMedia').mockImplementation(stub)
  return (next) => {
    // useMediaQuery が読むのは matches だけなので、ほかのプロパティは省く
    const event = { matches: next } as MediaQueryListEvent
    for (const listener of listeners) {
      if (typeof listener === 'function') listener(event)
      else listener.handleEvent(event)
    }
  }
}

describe('MoneyCalcPlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stubMatchMedia(false)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('合計の問題は値札 2 枚と指示文、おつりの問題は値札 1 枚・出したお金・指示文を出す', async () => {
    /** 見た問題ごとの、値札の数・画面の文字・出したお金の文字（なければ null） */
    const seen: { tags: number; text: string; paid: string | null }[] = []
    for (let i = 0; i < 5; i++) {
      const wrapper = mountPlay(2)
      for (let q = 0; q < 2; q++) {
        const paid = wrapper.find('.paid')
        seen.push({
          tags: itemsOf(wrapper).length,
          text: wrapper.text(),
          paid: paid.exists() ? paid.text() : null,
        })
        await answerCorrect(wrapper)
        await pressButton(actionButton(wrapper))
      }
      wrapper.unmount()
    }
    const totals = seen.filter((s) => s.text.includes('あわせて いくら ですか？'))
    const changes = seen.filter((s) => s.text.includes('おつりは いくら ですか？'))
    expect(totals.length).toBeGreaterThan(0)
    expect(changes.length).toBeGreaterThan(0)
    expect(totals.length + changes.length).toBe(seen.length)
    for (const total of totals) {
      expect(total.tags).toBe(2)
      expect(total.paid).toBeNull()
    }
    for (const change of changes) {
      expect(change.tags).toBe(1)
      expect(change.paid).toContain('100円')
      expect(change.paid).toContain('を だしました')
    }
  })

  it('値札と出したお金に、その金額ぶんのお札・硬貨の絵を出し、1 問の中で並べる枚数をそろえる', async () => {
    const wrapper = mountPlay(15)
    for (let q = 0; q < 15; q++) {
      const breakdowns = wrapper.findAllComponents(MoneyBreakdown)
      const amounts = itemsOf(wrapper).map((item) => item.price)
      if (amounts.length === 1) amounts.push(LEVEL_RULES.easy.paid)
      expect(breakdowns.map((b) => b.props('amount'))).toEqual(amounts)
      expect(breakdowns.map((b) => b.attributes('aria-label'))).toEqual(
        amounts.map((amount) => formatPieces(breakDownYen(amount))),
      )
      expect(new Set(breakdowns.map((b) => b.props('columns'))).size).toBe(1)
      await answerCorrect(wrapper)
      await pressButton(actionButton(wrapper))
    }
  })

  it('こたえ欄が空のときは「こたえる」を押せず、数字を入れると押せる', async () => {
    const wrapper = mountPlay(1)
    expect(actionButton(wrapper).text()).toBe('こたえる')
    expect(isDisabled(actionButton(wrapper))).toBe(true)
    await pressButton(keyButton(wrapper, '5'))
    expect(shownInput(wrapper)).toBe('5')
    expect(isDisabled(actionButton(wrapper))).toBe(false)
  })

  it('1 回目で正解：answer(true) を 1 回、○を出し、テンキーを押せなくし、「次へ」を出す', async () => {
    const wrapper = mountPlay(2)
    const answer = answerOf(wrapper)
    await answerCorrect(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(shownInput(wrapper)).toBe(String(answer))
    expect(wrapper.findAll('.number-keypad button').every(isDisabled)).toBe(true)
    expect(actionButton(wrapper).text()).toBe('次へ')
    expect(isDisabled(actionButton(wrapper))).toBe(false)
  })

  it('1 回目で不正解：answer(false) を 1 回、すぐ消える△を出し、こたえ欄を空に戻し、テンキーは押せる', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(shownInput(wrapper)).toBe('')
    expect(isDisabled(keyButton(wrapper, '5'))).toBe(false)
    expect(actionButton(wrapper).text()).toBe('こたえる')
    expect(isDisabled(actionButton(wrapper))).toBe(true)
  })

  it('1 回目で不正解 → 2 回目で正解：answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)
    await answerCorrect(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(actionButton(wrapper).text()).toBe('次へ')
  })

  it('2 回とも不正解：△の下に正解の金額を出し、式も出す。answer は false の 1 回だけ', async () => {
    const wrapper = mountPlay(2)
    const answer = answerOf(wrapper)
    await answerWrong(wrapper)
    await answerWrong(wrapper)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('revealed')
    expect(wrapper.findComponent(AnswerFeedback).props('answer')).toBe(`${answer}円`)
    const formula = wrapper.get('.formula').text()
    expect(formula).toMatch(/^\d+円 [＋−] \d+円 ＝ \d+円$/)
    expect(formula.endsWith(`＝ ${answer}円`)).toBe(true)
    expect(wrapper.findAll('.number-keypad button').every(isDisabled)).toBe(true)
    expect(actionButton(wrapper).text()).toBe('次へ')
  })

  it('「次へ」で次の問題に進み、こたえ欄・正誤の表示・回数がもとに戻る', async () => {
    const wrapper = mountPlay(2)
    await answerWrong(wrapper)
    await answerCorrect(wrapper)
    await pressButton(actionButton(wrapper))

    expect(wrapper.text()).toContain('2問目')
    expect(shownInput(wrapper)).toBe('')
    expect(feedbackKind(wrapper)).toBe('')
    expect(wrapper.find('.formula').exists()).toBe(false)
    expect(actionButton(wrapper).text()).toBe('こたえる')

    // 回数ももとに戻っている：1 回目の不正解は「もう一度」になる
    await answerWrong(wrapper)
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(wrapper.emitted('answer')).toEqual([[false], [false]])
  })

  it('最後の問題は「結果を見る」になり、押すと finish を 1 回だけ通知する', async () => {
    const wrapper = mountPlay(2)
    await answerCorrect(wrapper)
    expect(actionButton(wrapper).text()).toBe('次へ')
    await pressButton(actionButton(wrapper))
    expect(wrapper.emitted('finish')).toBeUndefined()

    await answerWrong(wrapper)
    await answerWrong(wrapper)
    expect(actionButton(wrapper).text()).toBe('結果を見る')
    await pressButton(actionButton(wrapper))
    await emitPress(actionComponent(wrapper))
    expect(wrapper.emitted('answer')).toEqual([[true], [false]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('「こたえる」を続けて 2 回押しても、次の問題には進まない（連打・誤タップ防止）', async () => {
    const wrapper = mountPlay(2)
    await typeAmount(wrapper, answerOf(wrapper))
    await actionButton(wrapper).trigger('click')
    await actionButton(wrapper).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(wrapper.text()).toContain('1問目')
    expect(actionButton(wrapper).text()).toBe('次へ')
  })

  it('空のまま「こたえる」に press が届いても判定しない', async () => {
    const wrapper = mountPlay(2)
    await emitPress(actionComponent(wrapper))
    expect(wrapper.emitted('answer')).toBeUndefined()
    expect(feedbackKind(wrapper)).toBe('')
  })

  it('level が null でも動き、やさしいの問題になる', async () => {
    const wrapper = mountPlay(1, null)
    for (const item of itemsOf(wrapper)) expect(item.price).toBeLessThanOrEqual(90)
    await answerWith(wrapper, answerOf(wrapper, null))
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('横に並べる画面では、こたえ欄を下の段に 1 つだけ出す', () => {
    const wrapper = mountPlay(1)
    const boxes = wrapper.findAllComponents(NumberAnswerBox)
    expect(boxes).toHaveLength(1)
    expect(wrapper.get('.answer-row').findComponent(NumberAnswerBox).exists()).toBe(true)
  })

  it('縦向き・幅 949px 以下では、こたえ欄をテンキーの上（中央の枠の中）に 1 つだけ出す', () => {
    stubMatchMedia(true)
    const wrapper = mountPlay(1)
    const boxes = wrapper.findAllComponents(NumberAnswerBox)
    expect(boxes).toHaveLength(1)
    expect(wrapper.get('.stage').findComponent(NumberAnswerBox).exists()).toBe(true)
    expect(wrapper.get('.answer-row').findComponent(NumberAnswerBox).exists()).toBe(false)
  })

  it('画面の向きが変わってこたえ欄の置き場所が変わっても、入れた数字は消えない', async () => {
    const rotate = stubMatchMedia(false)
    const wrapper = mountPlay(1)
    await typeAmount(wrapper, 27)
    rotate(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.stage').findComponent(NumberAnswerBox).exists()).toBe(true)
    expect(shownInput(wrapper)).toBe('27')
  })
})
