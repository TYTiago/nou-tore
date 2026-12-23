import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BigButton from '@/components/BigButton.vue'
import { useTodayResultsStore } from '@/stores/todayResults'
import type { PlayRecord } from '@/types/result'
import ResultView from './ResultView.vue'

const { push, route } = vi.hoisted(() => ({
  push: vi.fn<(to: unknown) => void>(),
  route: { params: { gameId: 'add-sub' } },
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push, replace: () => {} }),
  useRoute: () => route,
}))

const RECORD: PlayRecord = {
  gameId: 'add-sub',
  gameTitle: '計算',
  levelId: 'easy',
  levelLabel: 'やさしい',
  questionCount: 10,
  answered: 8,
  correct: 7,
  quit: false,
  timing: { id: 'normal' },
}

function mountResult(record: Partial<PlayRecord>) {
  useTodayResultsStore().addRecord({ ...RECORD, ...record })
  return mount(ResultView)
}

describe('ResultView', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    setActivePinia(createPinia())
    push.mockClear()
  })

  it('「もう一度やる」は、同じモード・レベル・出題数・時間で始める', () => {
    const cases: [Partial<PlayRecord>, Record<string, string>][] = [
      [{}, { level: 'easy', count: '10' }],
      [
        { questionCount: null, timing: { id: 'sprint', limitSeconds: 30 } },
        { mode: 'sprint', level: 'easy', time: '30' },
      ],
      [
        { timing: { id: 'limit', limitSeconds: 180 } },
        { mode: 'limit', level: 'easy', count: '10', time: '180' },
      ],
      [
        { timing: { id: 'measure', elapsedSeconds: 85 } },
        { mode: 'measure', level: 'easy', count: '10' },
      ],
    ]
    for (const [record, query] of cases) {
      const retry = mountResult(record)
        .findAllComponents(BigButton)
        .find((button) => button.text() === 'もう一度やる')
      retry?.vm.$emit('press')
      expect(push).toHaveBeenLastCalledWith({ name: 'play', params: { gameId: 'add-sub' }, query })
    }
  })

  it('モードと時間を出す。「時間を測る」は点数の下にかかった時間を出す', () => {
    const sprint = mountResult({ questionCount: null, timing: { id: 'sprint', limitSeconds: 30 } })
    expect(sprint.get('.subtitle').text()).toBe('計算（やさしい）　30秒')
    expect(sprint.find('.elapsed').exists()).toBe(false)

    const measure = mountResult({ timing: { id: 'measure', elapsedSeconds: 85 } })
    expect(measure.get('.subtitle').text()).toBe('計算（やさしい）')
    expect(measure.get('.elapsed').text()).toBe('かかった時間 1分25秒')
  })

  it('「時間を測る」を途中でやめたときは、時間を出さない', () => {
    const wrapper = mountResult({ quit: true, timing: { id: 'measure', elapsedSeconds: null } })
    expect(wrapper.find('.elapsed').exists()).toBe(false)
  })

  it('同じ条件の 2 回目からは「今日のベスト」を出し、いちばん良ければ知らせる', () => {
    const sprint = (correct: number) =>
      mountResult({ questionCount: null, correct, timing: { id: 'sprint', limitSeconds: 30 } })
    expect(sprint(5).find('.daily-best').exists()).toBe(false)

    const better = sprint(7)
    expect(better.get('.new-best').text()).toBe('今日いちばんです！')
    expect(better.get('.is-current').text()).toContain('7問 正解')

    const lower = sprint(6)
    expect(lower.find('.new-best').exists()).toBe(false)
    expect(lower.findAll('.entry')).toHaveLength(3)
    expect(lower.get('.is-current .rank').text()).toBe('2番')
  })

  it('「ふつう」では「今日のベスト」を出さない', () => {
    mountResult({})
    expect(mountResult({}).find('.daily-best').exists()).toBe(false)
  })
})
