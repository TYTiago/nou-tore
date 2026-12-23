import { ref } from 'vue'
import { defineStore } from 'pinia'
import { isPlayModeId, type PlayModeId } from '@/types/playMode'
import { readSessionJson, removeSessionItem, writeSessionJson } from '@/utils/storage'

/** sessionStorage のキー。形式を変えたら末尾の版を上げる */
export const PLAY_MODE_STORAGE_KEY = 'nou-tore:play-mode:v1'

const DEFAULT_MODE: PlayModeId = 'normal'

function parseMode(value: unknown): PlayModeId {
  return isPlayModeId(value) ? value : DEFAULT_MODE
}

/**
 * トップ画面で選んでいるモード（変えるまで続く）。
 * 読むのはトップ画面だけ。その先の画面は URL の mode を使う。
 */
export const usePlayModeStore = defineStore('playMode', () => {
  const mode = ref<PlayModeId>(parseMode(readSessionJson(PLAY_MODE_STORAGE_KEY)))

  function setMode(value: PlayModeId): void {
    mode.value = value
    writeSessionJson(PLAY_MODE_STORAGE_KEY, value)
  }

  /** 次の方に交代するときに、「ふつう」にもどす */
  function reset(): void {
    mode.value = DEFAULT_MODE
    removeSessionItem(PLAY_MODE_STORAGE_KEY)
  }

  return { mode, setMode, reset }
})
