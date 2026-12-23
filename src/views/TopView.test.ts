import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS } from '@/composables/useTapGuard'
import { GAMES } from '@/games'
import { gamesForMode } from '@/games/playSettings'
import { usePlayModeStore } from '@/stores/playMode'
import TopView from './TopView.vue'

const { push } = vi.hoisted(() => ({ push: vi.fn<(to: unknown) => void>() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const mountTop = () => mount(TopView)
const gameButtons = (wrapper: ReturnType<typeof mountTop>) => wrapper.findAll('.game-list button')

describe('TopView', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    setActivePinia(createPinia())
    vi.useFakeTimers()
    push.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('すべてのゲームのタイトルを、登録の順にボタンに出す', () => {
    const titles = mountTop()
      .findAll('.game-title')
      .map((title) => title.text())
    expect(titles).toEqual(GAMES.map((game) => game.title))
  })

  it('ゲームの説明文は画面に出さない', () => {
    const text = mountTop().text()
    const descriptions = GAMES.map((game) => game.description).filter((d) => d !== '')
    for (const description of descriptions) expect(text).not.toContain(description)
  })

  it('各ボタンに絵の枠があり、読み上げから外している', () => {
    const buttons = gameButtons(mountTop())
    expect(buttons).toHaveLength(GAMES.length)
    for (const button of buttons) {
      const picture = button.get('.game-picture')
      expect(picture.attributes('aria-hidden')).toBe('true')
      expect(picture.element.children).toHaveLength(1)
    }
  })

  it('ゲームのボタンを押すと、そのゲームのレベル選択へ進む', async () => {
    const wrapper = mountTop()
    const [first] = GAMES
    const [button] = gameButtons(wrapper)
    if (!first || !button) throw new Error('ゲームがありません')
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    expect(push).toHaveBeenCalledWith({ name: 'level', params: { gameId: first.id } })
  })

  it('モードを選ぶと、使えるゲームだけを出し、そのモードで次の画面へ進む', async () => {
    const wrapper = mountTop()
    const press = async (button: ReturnType<typeof wrapper.findAll>[number] | undefined) => {
      if (!button) throw new Error('ボタンがありません')
      await button.trigger('click')
      await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    }
    await press(wrapper.find('.mode-picker .trigger'))
    await press(wrapper.findAll('.mode-picker .panel button')[1])

    expect(usePlayModeStore().mode).toBe('sprint')
    const games = gamesForMode('sprint')
    expect(wrapper.findAll('.game-title').map((title) => title.text())).toEqual(
      games.map((game) => game.title),
    )
    await press(gameButtons(wrapper)[0])
    expect(push).toHaveBeenCalledWith({
      name: 'level',
      params: { gameId: games[0]?.id },
      query: { mode: 'sprint' },
    })
  })
})
