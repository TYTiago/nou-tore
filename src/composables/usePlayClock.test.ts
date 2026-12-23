import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { usePlayClock } from './usePlayClock'

function setup(limitMs: number | null) {
  const running = ref(false)
  const scope = effectScope()
  const clock = scope.run(() => usePlayClock({ limitMs, running }))
  if (!clock) throw new Error('時計を作れません')
  return { running, scope, clock }
}

describe('usePlayClock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('動かしている間だけ進み、くり返し止めても合計が正しい', () => {
    const { running, clock } = setup(null)
    vi.advanceTimersByTime(5000)
    for (const ms of [1234, 321, 45]) {
      running.value = true
      vi.advanceTimersByTime(ms)
      running.value = false
      vi.advanceTimersByTime(9999)
    }
    expect(clock.elapsedMs.value).toBeCloseTo(1600, 0)
    expect(clock.remainingRatio.value).toBeNull()
    expect(clock.expired.value).toBe(false)
  })

  it('止めた時間を除いて、ちょうど制限時間で時間切れになる', () => {
    const { running, clock } = setup(30_000)
    expect(clock.remainingRatio.value).toBe(1)
    running.value = true
    vi.advanceTimersByTime(15_000)
    expect(clock.remainingRatio.value).toBeCloseTo(0.5, 2)
    running.value = false
    vi.advanceTimersByTime(60_000)
    running.value = true
    vi.advanceTimersByTime(14_999)
    expect(clock.expired.value).toBe(false)
    vi.advanceTimersByTime(2)
    expect(clock.expired.value).toBe(true)
    expect(clock.remainingRatio.value).toBe(0)
  })

  it('時間切れのあとは、もどらず、進みもしない', () => {
    const { running, clock } = setup(1000)
    running.value = true
    vi.advanceTimersByTime(5000)
    running.value = false
    running.value = true
    vi.advanceTimersByTime(5000)
    expect(clock.expired.value).toBe(true)
    expect(clock.elapsedMs.value).toBe(1000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('画面を離れたら、タイマーを残さない', () => {
    const { running, scope } = setup(1000)
    running.value = true
    scope.stop()
    expect(vi.getTimerCount()).toBe(0)
  })
})
