import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { useWakeLock, WAKE_LOCK_IDLE_MS } from './useWakeLock'

interface FakeSentinel {
  released: boolean
  release: () => Promise<void>
}

function createSentinel(): FakeSentinel {
  const sentinel: FakeSentinel = {
    released: false,
    release: async () => {
      sentinel.released = true
    },
  }
  return sentinel
}

let sentinels: FakeSentinel[] = []
let scope: EffectScope
let visibility: DocumentVisibilityState = 'visible'
const request = vi.fn<(type: string) => Promise<FakeSentinel>>()

/** 今、点けたままにしているものの数 */
const heldCount = () => sentinels.filter((sentinel) => !sentinel.released).length
/** 待っている Promise の処理を終わらせる */
const settle = () => vi.advanceTimersByTimeAsync(0)

async function start(): Promise<void> {
  scope.run(() => useWakeLock())
  await settle()
}

async function tap(): Promise<void> {
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  await settle()
}

async function setVisibility(value: DocumentVisibilityState): Promise<void> {
  visibility = value
  // ブラウザは、画面が見えなくなると自分で解除する
  if (value === 'hidden') for (const sentinel of sentinels) sentinel.released = true
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
}

describe('useWakeLock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    sentinels = []
    visibility = 'visible'
    scope = effectScope()
    request.mockReset().mockImplementation(async () => {
      const sentinel = createSentinel()
      sentinels.push(sentinel)
      return sentinel
    })
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
  })
  afterEach(() => {
    scope.stop()
    Reflect.deleteProperty(navigator, 'wakeLock')
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('始めたら、画面を点けたままにする', async () => {
    await start()
    expect(request).toHaveBeenCalledExactlyOnceWith('screen')
    expect(heldCount()).toBe(1)
  })

  it('タップがないまま15分たったら解除する', async () => {
    await start()
    await vi.advanceTimersByTimeAsync(WAKE_LOCK_IDLE_MS - 1)
    expect(heldCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(heldCount()).toBe(0)
  })

  it('タップしたら15分を数え直し、重ねて頼まない', async () => {
    await start()
    await vi.advanceTimersByTimeAsync(WAKE_LOCK_IDLE_MS - 1)
    await tap()
    await vi.advanceTimersByTimeAsync(WAKE_LOCK_IDLE_MS - 1)
    expect(heldCount()).toBe(1)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('ゲームの中でイベントが止められても、タップを数える', async () => {
    const stop = (event: Event) => event.stopPropagation()
    document.body.addEventListener('pointerdown', stop)
    await start()
    await vi.advanceTimersByTimeAsync(WAKE_LOCK_IDLE_MS)
    await tap()
    document.body.removeEventListener('pointerdown', stop)
    expect(heldCount()).toBe(1)
  })

  it('解除されたあとにタップしたら、また点けたままにする', async () => {
    await start()
    await vi.advanceTimersByTimeAsync(WAKE_LOCK_IDLE_MS)
    await tap()
    expect(heldCount()).toBe(1)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('ほかのタブから戻ったら、また点けたままにする', async () => {
    await start()
    await setVisibility('hidden')
    expect(heldCount()).toBe(0)
    expect(request).toHaveBeenCalledTimes(1)
    await setVisibility('visible')
    expect(heldCount()).toBe(1)
  })

  it('画面を離れたら解除し、そのあとのタップでは頼まない', async () => {
    await start()
    scope.stop()
    await tap()
    expect(heldCount()).toBe(0)
    expect(request).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('頼んでいる途中で画面を離れても、点けたままにしない', async () => {
    scope.run(() => useWakeLock())
    scope.stop()
    await settle()
    expect(sentinels).toHaveLength(1)
    expect(heldCount()).toBe(0)
  })

  it('断られてもエラーにせず、次のタップで頼み直す', async () => {
    request.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
    await start()
    expect(heldCount()).toBe(0)
    await tap()
    expect(heldCount()).toBe(1)
  })

  it('対応していないブラウザでは何もしない', async () => {
    Reflect.deleteProperty(navigator, 'wakeLock')
    await start()
    await tap()
    expect(request).not.toHaveBeenCalled()
  })
})
