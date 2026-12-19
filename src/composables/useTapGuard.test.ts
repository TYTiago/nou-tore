import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST_PRESS_LOCK_MS, PRESS_FEEDBACK_MS, useTapGuard } from './useTapGuard'

describe('useTapGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('押下表示を出してから少し待って処理を実行する', async () => {
    const { press } = useTapGuard()
    const onPressed = vi.fn<(pressed: boolean) => void>()
    const action = vi.fn<() => void>()

    const done = press(onPressed, action)
    expect(onPressed).toHaveBeenLastCalledWith(true)
    expect(action).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS)
    expect(onPressed).toHaveBeenLastCalledWith(false)
    expect(action).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(POST_PRESS_LOCK_MS)
    await expect(done).resolves.toBe(true)
  })

  it('処理中に押された別のボタンは無視する（連打防止）', async () => {
    const first = useTapGuard()
    const second = useTapGuard()
    const firstAction = vi.fn<() => void>()
    const secondAction = vi.fn<() => void>()

    const firstDone = first.press(() => {}, firstAction)
    const secondResult = await second.press(() => {}, secondAction)
    expect(secondResult).toBe(false)

    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    await firstDone
    expect(firstAction).toHaveBeenCalledTimes(1)
    expect(secondAction).not.toHaveBeenCalled()
  })

  it('ロック解除後は再び押せる', async () => {
    const { press, locked } = useTapGuard()
    const action = vi.fn<() => void>()

    const done = press(() => {}, action)
    expect(locked.value).toBe(true)
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    await done
    expect(locked.value).toBe(false)

    const again = press(() => {}, action)
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS + POST_PRESS_LOCK_MS)
    await expect(again).resolves.toBe(true)
    expect(action).toHaveBeenCalledTimes(2)
  })

  it('処理でエラーが起きてもロックが解除される', async () => {
    const { press, locked } = useTapGuard()
    const done = press(
      () => {},
      () => {
        throw new Error('テスト用のエラー')
      },
    )
    const settled = done.then(
      () => null,
      (error: unknown) => error,
    )
    await vi.advanceTimersByTimeAsync(PRESS_FEEDBACK_MS)
    expect(await settled).toBeInstanceOf(Error)
    expect(locked.value).toBe(false)
  })
})
