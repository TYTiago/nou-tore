import { readonly, ref } from 'vue'

/** ボタンを押してから処理を実行するまでの時間（押したことがわかる表示を見せる） */
export const PRESS_FEEDBACK_MS = 200
/** 処理を実行したあと、次のタップを受け付けるまでの時間（連打・誤タップ防止） */
export const POST_PRESS_LOCK_MS = 300

// アプリ全体で 1 つのロックを共有する。別のボタンを続けて押しても二重に処理されない
const locked = ref(false)

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 誤タップ・連打を防ぐ。
 * press(onPressed, action) は、ロック中なら何もせず false を返す。
 * ロックできたら onPressed（押下表示の開始）→ 少し待つ → action → 少し待ってロック解除。
 */
export function useTapGuard() {
  async function press(
    onPressed: (pressed: boolean) => void,
    action: () => void,
  ): Promise<boolean> {
    if (locked.value) return false
    locked.value = true
    try {
      onPressed(true)
      await wait(PRESS_FEEDBACK_MS)
      onPressed(false)
      action()
      await wait(POST_PRESS_LOCK_MS)
    } finally {
      locked.value = false
    }
    return true
  }

  /** 画面が自動で切り替わった直後など、ボタンを押していなくても少しの間タップを受け付けない */
  async function lockFor(ms: number): Promise<void> {
    if (locked.value) return
    locked.value = true
    await wait(ms)
    locked.value = false
  }

  return { press, lockFor, locked: readonly(locked) }
}
