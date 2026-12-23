import { onScopeDispose } from 'vue'

/** 最後のタップから、画面を点けたままにするのをやめるまでの時間（置き忘れたときの電池切れを防ぐ） */
export const WAKE_LOCK_IDLE_MS = 15 * 60 * 1000

/**
 * 使っている間、端末の画面が自動で消えないようにする（Screen Wake Lock API）。
 * ほかのタブに切り替えたときや電池が少ないときは、ブラウザが解除する。画面に戻ったとき・タップしたときに頼み直す。
 * 対応していないブラウザや、断られたときは何もしない（端末の設定どおりに消える）。
 */
export function useWakeLock(): void {
  let sentinel: WakeLockSentinel | null = null
  /** 点けたままにしたい（頼んでいる途中で要らなくなったら false になる） */
  let wanted = false
  let requesting = false
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  async function acquire(): Promise<void> {
    if (!('wakeLock' in navigator) || requesting) return
    if (sentinel !== null && !sentinel.released) return
    requesting = true
    try {
      const acquired = await navigator.wakeLock.request('screen')
      if (wanted) sentinel = acquired
      else await acquired.release()
    } catch {
      // 省電力モードなどで断られた。次のタップで頼み直す
    } finally {
      requesting = false
    }
  }

  function release(): void {
    clearTimeout(idleTimer)
    wanted = false
    sentinel?.release().catch(() => undefined)
    sentinel = null
  }

  /** 点けたままにし、時間を最初から数え直す */
  function keepAwake(): void {
    if (document.visibilityState !== 'visible') return
    clearTimeout(idleTimer)
    idleTimer = setTimeout(release, WAKE_LOCK_IDLE_MS)
    wanted = true
    void acquire()
  }

  // ゲームの中でイベントが止められても数えられるよう、キャプチャで受ける
  document.addEventListener('pointerdown', keepAwake, { capture: true })
  document.addEventListener('visibilitychange', keepAwake)
  keepAwake()

  onScopeDispose(() => {
    document.removeEventListener('pointerdown', keepAwake, { capture: true })
    document.removeEventListener('visibilitychange', keepAwake)
    release()
  })
}
