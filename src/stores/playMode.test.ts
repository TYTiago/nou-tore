import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { PLAY_MODE_STORAGE_KEY, usePlayModeStore } from './playMode'

describe('usePlayModeStore', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('はじめは「ふつう」で、選ぶと保存され、次に開いたときも続く', () => {
    const store = usePlayModeStore()
    expect(store.mode).toBe('normal')
    store.setMode('sprint')
    expect(store.mode).toBe('sprint')

    setActivePinia(createPinia())
    expect(usePlayModeStore().mode).toBe('sprint')
  })

  it('保存された値が正しくなければ「ふつう」にする', () => {
    window.sessionStorage.setItem(PLAY_MODE_STORAGE_KEY, JSON.stringify('unknown'))
    expect(usePlayModeStore().mode).toBe('normal')
  })

  it('リセットすると「ふつう」にもどり、sessionStorage からも消える', () => {
    const store = usePlayModeStore()
    store.setMode('measure')
    store.reset()
    expect(store.mode).toBe('normal')
    expect(window.sessionStorage.getItem(PLAY_MODE_STORAGE_KEY)).toBeNull()
  })
})
