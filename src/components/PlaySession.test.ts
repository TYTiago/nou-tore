import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, ref } from 'vue'
import { AUTO_NEXT_MS, useAutoNext } from '@/composables/useAutoNext'
import { useGameSession } from '@/composables/useGameSession'
import { PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import type { PlaySettings } from '@/games/playSettings'
import { useTodayResultsStore } from '@/stores/todayResults'
import type { GamePlayEmits } from '@/types/game'
import type { PlayMode } from '@/types/playMode'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from './AnswerFeedback.vue'
import BigButton from './BigButton.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import PlaySession, { SPRINT_QUESTION_COUNT, TIME_UP_LOCK_MS } from './PlaySession.vue'
import QuestionFrame from './QuestionFrame.vue'
import TimeUpDialog from './TimeUpDialog.vue'

const { replace, guard } = vi.hoisted(() => ({
  replace: vi.fn<(to: unknown) => void>(),
  /** 端末の戻る操作で呼ばれる関数 */
  guard: { leave: (): unknown => undefined },
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ replace }),
  onBeforeRouteLeave: (callback: () => unknown) => {
    guard.leave = callback
  },
}))

type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

/** 2 回まで選べるゲームの代わり。ほかのゲームと同じ順番で知らせる */
const phase = ref<Phase>('answering')
const FakeGame = defineComponent({
  props: { level: { type: String, default: null }, questionCount: { type: Number, default: 0 } },
  emits: { answer: (_correct: boolean) => true, finish: () => true } satisfies Record<
    keyof GamePlayEmits,
    unknown
  >,
  setup(props, { emit }) {
    const index = ref(0)
    function answer(correct: boolean): void {
      if (phase.value === 'answering') emit('answer', correct)
      if (correct) phase.value = 'correct'
      else phase.value = phase.value === 'answering' ? 'retry' : 'revealed'
    }
    function next(): void {
      if (index.value >= props.questionCount - 1) {
        emit('finish')
        return
      }
      index.value++
      phase.value = 'answering'
    }
    useAutoNext(
      () => phase.value === 'correct',
      next,
      () => phase.value === 'correct' || phase.value === 'revealed',
    )
    const session = useGameSession()
    return () =>
      h(
        QuestionFrame,
        { current: index.value + 1, total: props.questionCount, instruction: '' },
        {
          default: () => [
            h(BigButton, { class: 'right', onPress: () => answer(true) }),
            h(BigButton, { class: 'wrong', onPress: () => answer(false) }),
            h(BigButton, { class: 'next', onPress: next }),
            h('p', { class: 'paused' }, String(session?.paused.value)),
          ],
          feedback: () =>
            phase.value === 'answering'
              ? null
              : h(AnswerFeedback, {
                  key: phase.value,
                  correct: phase.value === 'correct',
                  // 正解を見せるときも△を消すゲーム（なかまはずれなど）に合わせる
                  autoHide: phase.value !== 'correct',
                }),
        },
      )
  },
})

const SPRINT: PlayMode = { id: 'sprint', limitSeconds: 30 }
const LIMIT_MS = 30_000

async function setup(mode: PlayMode, questionCount: number | null = null) {
  const settings: PlaySettings = {
    game: {
      id: 'fake',
      title: 'ためし',
      description: '',
      picture: {},
      levels: [],
      component: () => Promise.resolve(FakeGame),
    },
    level: null,
    questionCount,
    mode,
  }
  const wrapper = mount(PlaySession, { props: { settings } })
  await flushPromises()
  const press = async (name: string) => {
    await wrapper.get(`button.${name}`).trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS)
  }
  const isTimeUp = () => wrapper.getComponent(TimeUpDialog).props('open')
  return { wrapper, press, isTimeUp }
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)
const lastRecord = () => useTodayResultsStore().latestRecord

describe('PlaySession', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    // jsdom の dialog には showModal・close がない版がある
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function close() {
      this.open = false
    }
    window.sessionStorage.clear()
    setActivePinia(createPinia())
    replace.mockClear()
    phase.value = 'answering'
  })
  afterEach(async () => {
    // アプリ全体で共有しているタップのロックを、次のテストに残さない
    await wait(5000)
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('ふつう：時間がたっても終わらず、時間なしで記録する', async () => {
    const { wrapper, press, isTimeUp } = await setup({ id: 'normal' }, 1)
    expect(wrapper.find('.time-bar').exists()).toBe(false)
    await wait(600_000)
    expect(isTimeUp()).toBe(false)
    await press('right')
    await wait(AUTO_NEXT_MS * 2)
    expect(lastRecord()).toMatchObject({
      questionCount: 1,
      answered: 1,
      correct: 1,
      quit: false,
      timing: { id: 'normal' },
    })
    expect(replace).toHaveBeenCalledExactlyOnceWith({ name: 'result', params: { gameId: 'fake' } })
  })

  it('何問とけるか：時間が来たら終わり、「結果を見る」で記録する', async () => {
    const { wrapper, press, isTimeUp } = await setup(SPRINT)
    expect(wrapper.getComponent(FakeGame).props('questionCount')).toBe(SPRINT_QUESTION_COUNT)
    await press('right')
    await wait(LIMIT_MS + AUTO_NEXT_MS * 2)
    expect(isTimeUp()).toBe(true)
    expect(wrapper.get('.paused').text()).toBe('true')
    expect(replace).not.toHaveBeenCalled()

    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    expect(useTodayResultsStore().records).toHaveLength(1)
    expect(lastRecord()).toMatchObject({
      questionCount: null,
      answered: 1,
      correct: 1,
      quit: false,
      timing: SPRINT,
    })
  })

  it('○ を見せている間は時計が止まる', async () => {
    const { press, isTimeUp } = await setup(SPRINT)
    await wait(LIMIT_MS - 1000)
    await press('right')
    await wait(AUTO_NEXT_MS)
    expect(isTimeUp()).toBe(false)
    // 次の問題に進むと、残りの約 0.8 秒が進む
    await wait(AUTO_NEXT_MS)
    expect(isTimeUp()).toBe(true)
  })

  it('選び直しの△が見えている間だけ時計が止まる', async () => {
    const { press, isTimeUp } = await setup(SPRINT)
    await wait(LIMIT_MS - 1000)
    await press('wrong')
    await wait(FEEDBACK_AUTO_HIDE_MS)
    expect(isTimeUp()).toBe(false)
    await wait(1000)
    expect(isTimeUp()).toBe(true)
  })

  it('正解を見せている間は、△が消えたあとも「次へ」まで止まる', async () => {
    const { press, isTimeUp } = await setup(SPRINT)
    await press('wrong')
    await wait(FEEDBACK_AUTO_HIDE_MS)
    await press('wrong')
    await wait(LIMIT_MS * 3)
    expect(isTimeUp()).toBe(false)
    await press('next')
    await wait(LIMIT_MS)
    expect(isTimeUp()).toBe(true)
  })

  it('「やめる」の確認中と、画面が見えていない間は止まる', async () => {
    const { wrapper, isTimeUp } = await setup(SPRINT)
    await wrapper.get('button.quit').trigger('click')
    await wait(LIMIT_MS * 2)
    expect(wrapper.getComponent(ConfirmDialog).props('open')).toBe(true)
    expect(isTimeUp()).toBe(false)
    wrapper.getComponent(ConfirmDialog).vm.$emit('cancel')

    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await wait(LIMIT_MS * 2)
    expect(isTimeUp()).toBe(false)
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await wait(LIMIT_MS)
    expect(isTimeUp()).toBe(true)
  })

  it('選び直しの途中で時間が来た問題は、解いた数に入れない', async () => {
    const { wrapper, press } = await setup(SPRINT)
    await press('right')
    await wait(AUTO_NEXT_MS * 2)
    await press('wrong')
    await wait(LIMIT_MS * 2)
    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    expect(lastRecord()).toMatchObject({ answered: 1, correct: 1 })
  })

  it('1 問もとき終わっていなければ記録せず、もう一度やるか、トップへもどれる', async () => {
    const { wrapper, press } = await setup(SPRINT)
    await press('wrong')
    await wait(LIMIT_MS * 2)
    const dialog = wrapper.getComponent(TimeUpDialog)
    expect(dialog.props('hasResult')).toBe(false)
    expect(dialog.text()).not.toContain('結果を見る')
    dialog.vm.$emit('retry')
    expect(wrapper.emitted('restart')).toHaveLength(1)
    dialog.vm.$emit('top')
    expect(replace).toHaveBeenCalledExactlyOnceWith({ name: 'top' })
    expect(lastRecord()).toBeNull()
  })

  it('時間が来る直前に押した答えは数える', async () => {
    const { wrapper, press, isTimeUp } = await setup(SPRINT)
    await wait(LIMIT_MS - PRESS_FEEDBACK_MS / 2)
    await press('right')
    await wait(1000)
    expect(isTimeUp()).toBe(true)
    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    expect(lastRecord()).toMatchObject({ answered: 1, correct: 1 })
  })

  it('時間が来た直後のタップは受け付けず、少したつと受け付ける', async () => {
    const { wrapper, press } = await setup(SPRINT)
    await press('right')
    await wait(AUTO_NEXT_MS * 2)
    // 時間が来た直後（タップを受け付けない間）で止める
    while (!wrapper.getComponent(TimeUpDialog).props('open')) await wait(200)
    const button = wrapper.get('.time-up button')
    await button.trigger('click')
    await wait(PRESS_FEEDBACK_MS)
    expect(replace).not.toHaveBeenCalled()
    await wait(TIME_UP_LOCK_MS)
    await button.trigger('click')
    await wait(PRESS_FEEDBACK_MS)
    expect(replace).toHaveBeenCalledTimes(1)
  })

  it('端末の戻る操作では「やめる」の確認を出し、時間が来たあとは何も出さずにとどまる', async () => {
    const { wrapper, press, isTimeUp } = await setup(SPRINT)
    const quitDialog = wrapper.getComponent(ConfirmDialog)
    await press('right')
    expect(guard.leave()).toBe(false)
    await wait(0)
    expect(quitDialog.props('open')).toBe(true)
    quitDialog.vm.$emit('cancel')

    await wait(LIMIT_MS + AUTO_NEXT_MS * 2)
    expect(isTimeUp()).toBe(true)
    expect(guard.leave()).toBe(false)
    await wait(0)
    expect(quitDialog.props('open')).toBe(false)

    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    expect(guard.leave()).toBe(true)
  })

  it('「やめる」を押した直後に時間が来たら、確認は閉じて時間が来た表示だけにする', async () => {
    const { wrapper, isTimeUp } = await setup(SPRINT)
    await wait(LIMIT_MS - PRESS_FEEDBACK_MS / 2)
    await wrapper.get('button.quit').trigger('click')
    await wait(1000)
    expect(isTimeUp()).toBe(true)
    expect(wrapper.getComponent(ConfirmDialog).props('open')).toBe(false)
  })

  it('最後の問題を時間ぎりぎりで正解しても、記録は 1 回だけ', async () => {
    const { wrapper, press } = await setup({ id: 'limit', limitSeconds: 60 }, 1)
    await wait(60_000 - PRESS_FEEDBACK_MS / 2)
    await press('right')
    await wait(AUTO_NEXT_MS * 2)
    wrapper.getComponent(TimeUpDialog).vm.$emit('result')
    expect(useTodayResultsStore().records).toHaveLength(1)
    expect(lastRecord()).toMatchObject({ answered: 1, correct: 1, quit: false })
  })

  it('時間内にとく：全部とけたら、時間が残っていても結果へ進む', async () => {
    const { press, isTimeUp } = await setup({ id: 'limit', limitSeconds: 60 }, 1)
    await press('right')
    await wait(AUTO_NEXT_MS * 2)
    expect(isTimeUp()).toBe(false)
    expect(lastRecord()).toMatchObject({
      questionCount: 1,
      timing: { id: 'limit', limitSeconds: 60 },
    })
  })

  it('時間を測る：○ の時間を除いて記録し、途中でやめたら時間は記録しない', async () => {
    const first = await setup({ id: 'measure' }, 1)
    expect(first.wrapper.find('.time-bar').exists()).toBe(false)
    await wait(12_000)
    await first.press('right')
    await wait(AUTO_NEXT_MS * 2)
    expect(lastRecord()?.timing).toEqual({ id: 'measure', elapsedSeconds: 12 })
    first.wrapper.unmount()

    phase.value = 'answering'
    const second = await setup({ id: 'measure' }, 5)
    await second.press('right')
    second.wrapper.getComponent(ConfirmDialog).vm.$emit('confirm')
    expect(lastRecord()).toMatchObject({
      quit: true,
      timing: { id: 'measure', elapsedSeconds: null },
    })
  })
})
