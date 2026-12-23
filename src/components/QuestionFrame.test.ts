import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { providePlayTiming } from '@/composables/usePlayTiming'
import QuestionFrame from './QuestionFrame.vue'

const PROPS = { current: 1, total: 5, instruction: 'こたえを えらんでください' }

describe('QuestionFrame', () => {
  it('指示文の文字列を表示する', () => {
    const wrapper = mount(QuestionFrame, { props: PROPS })
    expect(wrapper.get('.instruction').text()).toBe('こたえを えらんでください')
  })

  it('spaced のときだけ、空白の所だけで改行する指定を付ける', () => {
    expect(mount(QuestionFrame, { props: PROPS }).get('.instruction').classes()).not.toContain(
      'instruction--spaced',
    )
    expect(
      mount(QuestionFrame, { props: { ...PROPS, spaced: true } })
        .get('.instruction')
        .classes(),
    ).toContain('instruction--spaced')
  })

  it('reserveInstruction を渡すと、見えない文で高さを取っておく。省略すると何も足さない', () => {
    expect(mount(QuestionFrame, { props: PROPS }).find('.instruction-reserve').exists()).toBe(false)
    const wrapper = mount(QuestionFrame, { props: { ...PROPS, reserveInstruction: 'ながい ぶん' } })
    expect(wrapper.get('.instruction-text').text()).toBe(PROPS.instruction)
    expect(wrapper.get('.instruction-reserve').text()).toBe('ながい ぶん')
    expect(wrapper.get('.instruction-reserve').attributes('aria-hidden')).toBe('true')
  })

  it('actions スロットの中身を上の段に出し、answer スロットがなければ下の段を作らない', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { actions: '<button class="action">こたえを 見る</button>' },
    })
    expect(wrapper.find('.header .action').exists()).toBe(true)
    expect(wrapper.find('.answer').exists()).toBe(false)
    const withAnswer = mount(QuestionFrame, { props: PROPS, slots: { answer: '<p>こたえ</p>' } })
    expect(withAnswer.find('.answer').exists()).toBe(true)
    expect(withAnswer.find('.header .actions').exists()).toBe(false)
  })

  it('note スロットの中身を、上の段の指示文と同じ場所に出す', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { note: '<p class="note">みつけた 0 / 5</p>' },
    })
    expect(wrapper.find('.header .instruction-area .note').exists()).toBe(true)
    expect(wrapper.find('.question .note').exists()).toBe(false)
  })

  it('wide のときだけ、画面の幅いっぱいに見せる指定を付ける', () => {
    expect(mount(QuestionFrame, { props: PROPS }).classes()).not.toContain('question-frame--wide')
    expect(mount(QuestionFrame, { props: { ...PROPS, wide: true } }).classes()).toContain(
      'question-frame--wide',
    )
  })

  it('1 つのゲームだけのときは「とばす」を出さない', () => {
    expect(mount(QuestionFrame, { props: PROPS }).find('.skip').exists()).toBe(false)
  })

  it('hideInstruction のとき、指示文を画面に出さず読み上げ用に残す', () => {
    expect(mount(QuestionFrame, { props: PROPS }).get('h1').classes()).not.toContain('sr-only')
    const wrapper = mount(QuestionFrame, { props: { ...PROPS, hideInstruction: true } })
    expect(wrapper.get('h1').classes()).toContain('sr-only')
    expect(wrapper.get('h1').text()).toBe(PROPS.instruction)
  })

  it('feedback スロットの中身を、中央の枠（問題）の中に重ねて出す', () => {
    const wrapper = mount(QuestionFrame, {
      props: PROPS,
      slots: { default: '<p class="problem">問題</p>', feedback: '<span class="mark">○</span>' },
    })
    expect(wrapper.find('.question .feedback-layer .mark').exists()).toBe(true)
    expect(wrapper.find('.answer .mark').exists()).toBe(false)
  })
})

describe('QuestionFrame（タイムアタック）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function mountTimed(initialRatio: number | null, showsTotal: boolean) {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const remainingRatio = ref(initialRatio)
    const detach = vi.fn<() => void>()
    const attachFrame = vi.fn<() => () => void>(() => detach)
    const Parent = defineComponent({
      setup() {
        providePlayTiming({
          remainingRatio,
          showsTotal,
          hold: () => () => {},
          attachFrame,
          setDecided: () => {},
        })
        return () => h(QuestionFrame, PROPS)
      },
    })
    return { wrapper: mount(Parent), remainingRatio, attachFrame, detach }
  }

  it('時計がなければ帯を出さず、全部の問題数を出す', () => {
    const wrapper = mount(QuestionFrame, { props: PROPS })
    expect(wrapper.find('.time-bar').exists()).toBe(false)
    expect(wrapper.get('.number').text()).toContain('／ 5問')
  })

  it('残り時間の帯を割合に合わせて短くし、読み上げから外す', async () => {
    const { wrapper, remainingRatio } = mountTimed(1, true)
    const bar = wrapper.get('.time-bar')
    expect(bar.attributes('aria-hidden')).toBe('true')
    remainingRatio.value = 0.25
    await nextTick()
    expect(bar.get('.rest').attributes('style')).toContain('scaleX(0.25)')
  })

  it('全部の数が決まっていないモードでは「1問目」だけを出す', () => {
    const text = mountTimed(1, false).wrapper.get('.number').text()
    expect(text).toBe('1問目')
  })

  it('問題の枠が出たこと・消えたことを時計に知らせる', () => {
    const { wrapper, attachFrame, detach } = mountTimed(null, true)
    expect(wrapper.find('.time-bar').exists()).toBe(false)
    expect(attachFrame).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    expect(detach).toHaveBeenCalledTimes(1)
  })
})
