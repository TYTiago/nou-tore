import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from '@/components/AnswerFeedback.vue'
import { AUTO_NEXT_LOCK_MS, AUTO_NEXT_MS } from '@/composables/useAutoNext'
import { DRAG_LIFT_PX, TAP_DEBOUNCE_MS } from '@/composables/usePointerDrag'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import BalanceScalePlay from './BalanceScalePlay.vue'
import BalanceBoard from './components/BalanceBoard.vue'
import { FIRST_TILT } from './logic'
import type { BalanceQuestion, BalanceSide } from './types'

/** 皿と置き場の、画面上の位置（jsdom は大きさを持たないので差し替える） */
const PAN_RECTS: Record<BalanceSide, DOMRect> = {
  left: new DOMRect(100, 100, 300, 200),
  right: new DOMRect(430, 100, 300, 200),
}
const TRAY_RECT = new DOMRect(300, 500, 170, 200)
const PAN_CENTERS = { left: { x: 250, y: 200 }, right: { x: 580, y: 200 } }
const TRAY_POINT = { x: 385, y: 600 }

/** jsdom には PointerEvent がないため、MouseEvent に pointerId を足して代用する */
function pointer(type: string, { x, y }: { x: number; y: number }): PointerEvent {
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === 'pointermove' ? 1 : 0,
    bubbles: true,
    cancelable: true,
  })
  Object.defineProperty(event, 'pointerId', { value: 1 })
  // テストで使うプロパティ（clientX/Y・button・buttons・pointerId）はそろえてある
  return event as PointerEvent
}

function mountPlay(questionCount: number, level = 'easy') {
  return mount(BalanceScalePlay, {
    props: { level, questionCount },
    attachTo: document.body,
  })
}

type Wrapper = ReturnType<typeof mountPlay>

const boardOf = (wrapper: Wrapper) => wrapper.findComponent(BalanceBoard)
const questionOf = (wrapper: Wrapper): BalanceQuestion => boardOf(wrapper).props('question')
const pansOf = (wrapper: Wrapper) => boardOf(wrapper).props('state').pans
const tiltOnScreen = (wrapper: Wrapper) =>
  Number(wrapper.get<HTMLElement>('.scale').element.style.getPropertyValue('--tilt'))
const guides = (wrapper: Wrapper) => wrapper.findAll('.guide').map((guide) => guide.text())
const markedNames = (wrapper: Wrapper) => wrapper.findAll('.is-marked .name').map((n) => n.text())
const nextButton = (wrapper: Wrapper) => wrapper.find('button.next')

function feedbackKind(wrapper: Wrapper): '' | 'correct' | 'retry' {
  const feedback = wrapper.findComponent(AnswerFeedback)
  if (!feedback.exists() || !feedback.find('.answer-feedback').exists()) return ''
  return feedback.props('correct') ? 'correct' : 'retry'
}

/** 今見えている所（皿または置き場）の物の要素 */
function pieceElement(wrapper: Wrapper, id: string): Element {
  const { left, right } = pansOf(wrapper)
  const place =
    left === id
      ? '[data-pan="left"]'
      : right === id
        ? '[data-pan="right"]'
        : `[data-tray-item="${id}"]`
  return wrapper.get(`${place} .balance-piece`).element
}

/** 同じ場所への続けてのタップとみなされないよう、時間をあけてタップする */
async function tapElement(element: Element) {
  await vi.advanceTimersByTimeAsync(TAP_DEBOUNCE_MS)
  element.dispatchEvent(pointer('pointerdown', TRAY_POINT))
  window.dispatchEvent(pointer('pointerup', TRAY_POINT))
  await nextTick()
}

const tapPiece = (wrapper: Wrapper, id: string) => tapElement(pieceElement(wrapper, id))
const tapPan = (wrapper: Wrapper, side: BalanceSide) =>
  tapElement(wrapper.get(`[data-pan="${side}"]`).element)

async function grab(wrapper: Wrapper, id: string, to: { x: number; y: number }) {
  pieceElement(wrapper, id).dispatchEvent(pointer('pointerdown', TRAY_POINT))
  window.dispatchEvent(pointer('pointermove', to))
  await nextTick()
}

async function release(at: { x: number; y: number }) {
  window.dispatchEvent(pointer('pointerup', at))
  await nextTick()
}

/** 物を皿の真ん中まで指ですべらせて離す（物は指より上に出る） */
async function dragTo(wrapper: Wrapper, id: string, side: BalanceSide) {
  const finger = { x: PAN_CENTERS[side].x, y: PAN_CENTERS[side].y + DRAG_LIFT_PX }
  await grab(wrapper, id, finger)
  await release(finger)
}

async function answer(wrapper: Wrapper, correct: boolean) {
  const { heavier, lighter } = questionOf(wrapper)
  await dragTo(wrapper, heavier.id, correct ? 'right' : 'left')
  await dragTo(wrapper, lighter.id, correct ? 'left' : 'right')
}

async function pressNext(wrapper: Wrapper) {
  await nextButton(wrapper).trigger('click')
  await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
}

describe('BalanceScalePlay', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const side = this.getAttribute('data-pan')
      if (side === 'left' || side === 'right') return PAN_RECTS[side]
      return this.hasAttribute('data-tray-item') ? TRAY_RECT : new DOMRect()
    })
  })
  afterEach(async () => {
    // 共通のロック（useTapGuard）を次のテストに残さない
    await vi.runAllTimersAsync()
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('指ですべらせて、重い物を右・軽い物を左に置くと正解になる', async () => {
    const wrapper = mountPlay(2)
    const { heavier } = questionOf(wrapper)
    expect(tiltOnScreen(wrapper)).toBe(0)
    await answer(wrapper, true)

    expect(wrapper.emitted('answer')).toEqual([[true]])
    expect(feedbackKind(wrapper)).toBe('correct')
    expect(tiltOnScreen(wrapper)).toBe(1)
    expect(markedNames(wrapper)).toEqual([heavier.name])
    expect(wrapper.get('[role="status"]').text()).toBe(`おもいのは「${heavier.name}」です`)
    expect(nextButton(wrapper).exists()).toBe(true)
  })

  it('タップだけでも、2 つ置いて正解できる', async () => {
    const wrapper = mountPlay(1)
    const { heavier, lighter } = questionOf(wrapper)
    await tapPiece(wrapper, lighter.id)
    await tapPan(wrapper, 'left')
    await tapPiece(wrapper, heavier.id)
    await tapPan(wrapper, 'right')
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('左右が逆なら、重いほうへ傾けて見せ、動かせず、自動では進まない', async () => {
    const wrapper = mountPlay(2)
    const { heavier, lighter } = questionOf(wrapper)
    await answer(wrapper, false)

    expect(wrapper.emitted('answer')).toEqual([[false]])
    expect(feedbackKind(wrapper)).toBe('retry')
    expect(tiltOnScreen(wrapper)).toBe(-1)
    expect(markedNames(wrapper)).toEqual([heavier.name])

    await vi.advanceTimersByTimeAsync(FEEDBACK_AUTO_HIDE_MS + AUTO_NEXT_MS * 2)
    expect(feedbackKind(wrapper)).toBe('')
    expect(wrapper.text()).toContain('1問目')

    await dragTo(wrapper, lighter.id, 'left')
    expect(pansOf(wrapper)).toEqual({ left: heavier.id, right: lighter.id })
    expect(wrapper.emitted('answer')).toHaveLength(1)
  })

  it('掴んでいる間だけ、両方の皿に案内を出す。どちらの物でも同じ', async () => {
    const wrapper = mountPlay(1)
    const { heavier, lighter } = questionOf(wrapper)
    expect(guides(wrapper)).toEqual([])
    for (const { id } of [heavier, lighter]) {
      await grab(wrapper, id, { x: 385, y: 450 })
      expect(guides(wrapper)).toEqual(['かるいのはここ', 'おもいのはここ'])
      expect(wrapper.find('.ghost').exists()).toBe(true)
      await release({ x: 385, y: 450 })
      expect(guides(wrapper)).toEqual([])
      expect(wrapper.find('.ghost').exists()).toBe(false)
    }
  })

  it('タップで選んでいる間も案内を出し、もう一度タップすると消える', async () => {
    const wrapper = mountPlay(1)
    const { id } = questionOf(wrapper).lighter
    await tapPiece(wrapper, id)
    expect(guides(wrapper)).toHaveLength(2)
    await tapPiece(wrapper, id)
    expect(guides(wrapper)).toEqual([])
  })

  it('皿の上に来たら、その皿の案内を目立たせる', async () => {
    const wrapper = mountPlay(1)
    await grab(wrapper, questionOf(wrapper).lighter.id, PAN_CENTERS.right)
    expect(wrapper.findAll('.guide.is-hovered').map((g) => g.text())).toEqual(['おもいのはここ'])
    await release(PAN_CENTERS.right)
  })

  it('1 つ置くと少し傾き、置き直しや取り外しができる。まだ判定しない', async () => {
    const wrapper = mountPlay(1)
    const { id, name } = questionOf(wrapper).heavier
    await dragTo(wrapper, id, 'left')
    expect(tiltOnScreen(wrapper)).toBe(-FIRST_TILT)
    expect(wrapper.get('[role="status"]').text()).toBe(`${name}を のせました`)

    await dragTo(wrapper, id, 'right')
    expect(pansOf(wrapper)).toEqual({ left: null, right: id })
    expect(tiltOnScreen(wrapper)).toBe(FIRST_TILT)

    await grab(wrapper, id, { x: 385, y: 700 })
    await release({ x: 385, y: 700 })
    expect(pansOf(wrapper)).toEqual({ left: null, right: null })
    expect(tiltOnScreen(wrapper)).toBe(0)
    expect(wrapper.emitted('answer')).toBeUndefined()
  })

  it('タップでも、皿の物を置き場に戻せる', async () => {
    const wrapper = mountPlay(1)
    const { id } = questionOf(wrapper).heavier
    await dragTo(wrapper, id, 'left')
    await tapPiece(wrapper, id)
    await tapElement(wrapper.get('.tray').element)
    expect(pansOf(wrapper)).toEqual({ left: null, right: null })
  })

  it('ふさがっている皿には置けず、置き場に戻る', async () => {
    const wrapper = mountPlay(1)
    const { heavier, lighter } = questionOf(wrapper)
    await dragTo(wrapper, heavier.id, 'right')
    await dragTo(wrapper, lighter.id, 'right')
    expect(pansOf(wrapper)).toEqual({ left: null, right: heavier.id })
    expect(wrapper.emitted('answer')).toBeUndefined()
  })

  it('1 つ置いたあと、2 つの皿の間で離すと、あいている皿に入る', async () => {
    const wrapper = mountPlay(1)
    const { heavier, lighter } = questionOf(wrapper)
    await dragTo(wrapper, heavier.id, 'right')
    // 右の皿（ふさがっている）のほうに近いが、左の皿の余裕の中でもある
    const between = { x: 420, y: PAN_CENTERS.left.y + DRAG_LIFT_PX }
    await grab(wrapper, lighter.id, between)
    expect(wrapper.findAll('.guide.is-hovered').map((g) => g.text())).toEqual(['かるいのはここ'])
    await release(between)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('指が元の場所の上のまま離すと、皿が近くても置かない', async () => {
    const wrapper = mountPlay(1)
    const { id } = questionOf(wrapper).lighter
    // 置き場を皿のすぐ下に寄せる（せまい画面）。中心は皿の余裕の中、指は置き場の中
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
      if (this.getAttribute('data-pan') === 'left') return PAN_RECTS.left
      return this.hasAttribute('data-tray-item') ? new DOMRect(150, 320, 170, 200) : new DOMRect()
    })
    const finger = { x: 250, y: 360 }
    await grab(wrapper, id, finger)
    expect(wrapper.find('.guide.is-hovered').exists()).toBe(false)
    await release(finger)
    expect(pansOf(wrapper)).toEqual({ left: null, right: null })
  })

  it('動かしている途中で操作が取り消されたら、置かずに元へ戻る', async () => {
    const wrapper = mountPlay(1)
    await grab(wrapper, questionOf(wrapper).lighter.id, PAN_CENTERS.left)
    window.dispatchEvent(pointer('pointercancel', PAN_CENTERS.left))
    await nextTick()
    expect(wrapper.find('.ghost').exists()).toBe(false)
    expect(guides(wrapper)).toEqual([])
    expect(pansOf(wrapper)).toEqual({ left: null, right: null })
  })

  it('皿の物をタップで選ぶと戻せる場所を示し、もう一方の皿へも移せる', async () => {
    const wrapper = mountPlay(1)
    const { id } = questionOf(wrapper).heavier
    await tapPiece(wrapper, id)
    expect(wrapper.find('.is-returnable').exists()).toBe(false)
    await tapPan(wrapper, 'left')
    await tapPiece(wrapper, id)
    expect(wrapper.get('.is-returnable').attributes('data-tray-item')).toBe(id)
    await tapPan(wrapper, 'right')
    expect(pansOf(wrapper)).toEqual({ left: null, right: id })
    expect(wrapper.find('.is-returnable').exists()).toBe(false)
  })

  it('置き場のすき間をタップしても、選んだ状態は消えない', async () => {
    const wrapper = mountPlay(1)
    await tapPiece(wrapper, questionOf(wrapper).heavier.id)
    await tapElement(wrapper.get('.tray').element)
    expect(guides(wrapper)).toHaveLength(2)
  })

  it.each(['normal', 'hard'])('レベル %s でも遊べる', async (level) => {
    const wrapper = mountPlay(15, level)
    await answer(wrapper, true)
    expect(wrapper.emitted('answer')).toEqual([[true]])
  })

  it('正解すると自動で次へ進み、水平で始まる。進んだ直後のタップは受け付けない', async () => {
    const wrapper = mountPlay(2)
    await answer(wrapper, true)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS)
    expect(wrapper.text()).toContain('2問目')
    expect(tiltOnScreen(wrapper)).toBe(0)
    expect(pansOf(wrapper)).toEqual({ left: null, right: null })
    expect(wrapper.findAll('.tray .balance-piece')).toHaveLength(2)

    const { id } = questionOf(wrapper).lighter
    pieceElement(wrapper, id).dispatchEvent(pointer('pointerdown', TRAY_POINT))
    window.dispatchEvent(pointer('pointerup', TRAY_POINT))
    await nextTick()
    expect(guides(wrapper)).toEqual([])

    await vi.advanceTimersByTimeAsync(AUTO_NEXT_LOCK_MS)
    await tapPiece(wrapper, id)
    expect(guides(wrapper)).toHaveLength(2)
  })

  it('最後の問題のあと、finish を 1 回だけ出す（自動・ボタンのどちらでも）', async () => {
    const auto = mountPlay(1)
    await answer(auto, true)
    await vi.advanceTimersByTimeAsync(AUTO_NEXT_MS * 3)
    expect(auto.emitted('finish')).toHaveLength(1)

    const pressed = mountPlay(1)
    await answer(pressed, false)
    expect(nextButton(pressed).text()).toBe('結果を見る')
    await pressNext(pressed)
    await pressNext(pressed)
    expect(pressed.emitted('finish')).toHaveLength(1)
  })
})
