import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { provideQuestionProgress } from '@/composables/useQuestionProgress'
import BigButton from '@/components/BigButton.vue'
import QuestionFrame from '@/components/QuestionFrame.vue'
import { GAMES } from '@/games'
import type { GameDefinition } from '@/types/game'
import { RANDOM_MIX_ID } from './constants'
import RandomMixPlay from './RandomMixPlay.vue'

const OTHER_GAMES = GAMES.filter((game) => game.id !== RANDOM_MIX_ID)

/** 問題画面の読み込み（動的 import）が終わり、問題の枠が出るまで待つ */
async function waitForFrame(wrapper: VueWrapper) {
  await vi.waitFor(() => expect(wrapper.findComponent(QuestionFrame).exists()).toBe(true), {
    timeout: 10_000,
  })
  return wrapper.getComponent(QuestionFrame)
}

/** 今出しているゲームの問題画面（QuestionFrame の親） */
async function currentGame(wrapper: VueWrapper) {
  const frame = await waitForFrame(wrapper)
  const game = frame.vm.$parent
  if (!game) throw new Error('ゲームの問題画面がありません')
  return game
}

const numberText = (wrapper: VueWrapper) => wrapper.get('.number').text()

describe('RandomMixPlay', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('1 問ずつ進み、全体の番号を出して、最後だけ finish を出す', async () => {
    const wrapper = mount(RandomMixPlay, { props: { level: 'easy', questionCount: 5 } })
    for (let i = 1; i <= 5; i++) {
      const game = await currentGame(wrapper)
      expect(numberText(wrapper)).toContain(`${i}問目`)
      expect(numberText(wrapper)).toContain('／ 5問')
      expect(game.$props).toMatchObject({ questionCount: 1 })
      game.$emit('answer', i % 2 === 0)
      expect(wrapper.emitted('finish')).toBeUndefined()
      game.$emit('finish')
      await flushPromises()
    }
    expect(wrapper.emitted('answer')).toEqual([[false], [true], [false], [true], [false]])
    expect(wrapper.emitted('finish')).toHaveLength(1)
    // 2 問目からは、いちばん上から表示する
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
    wrapper.unmount()
  }, 30_000)
})

describe('とばす', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('押すと答えずに次の問題へ進み、最後の問題では finish を出す', async () => {
    const wrapper = mount(RandomMixPlay, { props: { level: 'easy', questionCount: 2 } })
    for (const number of ['1問目', '2問目']) {
      const frame = await waitForFrame(wrapper)
      expect(numberText(wrapper)).toContain(number)
      const skip = frame.findAllComponents(BigButton).find((b) => b.classes('skip'))
      if (!skip) throw new Error('「とばす」がありません')
      skip.vm.$emit('press')
      await flushPromises()
    }
    expect(wrapper.emitted('answer')).toBeUndefined()
    expect(wrapper.emitted('finish')).toHaveLength(1)
    wrapper.unmount()
  }, 30_000)
})

describe('登録されているゲームを 1 問だけ出す', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function mountOne(game: GameDefinition, levelId: string | null) {
    const loaded: unknown = await game.component()
    const component =
      typeof loaded === 'object' && loaded !== null && 'default' in loaded ? loaded.default : null
    if (!component) throw new Error('問題画面を読み込めません')
    const Host = defineComponent({
      setup() {
        provideQuestionProgress(ref({ current: 3, total: 10 }))
        return { component, levelId }
      },
      template: '<component :is="component" :level="levelId" :question-count="1" />',
    })
    return mount(Host)
  }

  it.each(OTHER_GAMES.map((game) => [game.title, game] as const))(
    '%s：どのレベルでも表示でき、全体の番号を出す',
    async (_title, game) => {
      const levelIds = game.levels.length > 0 ? game.levels.map((level) => level.id) : [null]
      for (const levelId of levelIds) {
        const wrapper = await mountOne(game, levelId)
        expect(numberText(wrapper)).toContain('3問目')
        expect(numberText(wrapper)).toContain('／ 10問')
        expect(wrapper.text()).not.toContain('結果を見る')
        wrapper.unmount()
      }
    },
    30_000,
  )
})
