import { computed, onScopeDispose, ref, watch, type ComputedRef, type Ref } from 'vue'
import { remainingRatio as toRemainingRatio } from '@/utils/playTime'

/** 残り時間の帯などのために、経過時間を更新する間隔（TimeBar の動きの長さと同じ） */
export const CLOCK_TICK_MS = 250

interface PlayClockOptions {
  /** 制限時間。測るだけなら null */
  readonly limitMs: number | null
  /** true の間だけ時計が進む */
  readonly running: Readonly<Ref<boolean>>
}

export interface PlayClock {
  /** 動いていた時間の合計 */
  readonly elapsedMs: Readonly<Ref<number>>
  /** 残り時間の割合（1 → 0）。制限時間がなければ null */
  readonly remainingRatio: ComputedRef<number | null>
  /** 時間が来た（一度 true になったらもどらない） */
  readonly expired: Readonly<Ref<boolean>>
}

/**
 * 止めたり動かしたりできる時計。端末の時刻の変更に影響されないよう、performance.now() の差を足す
 * （タイマーの回数では数えない）。
 */
export function usePlayClock({ limitMs, running }: PlayClockOptions): PlayClock {
  const elapsedMs = ref(0)
  const expired = ref(false)
  /** 最後に動かしはじめるまでの合計 */
  let total = 0
  let startedAt: number | null = null
  let tickTimer: ReturnType<typeof setInterval> | undefined
  let limitTimer: ReturnType<typeof setTimeout> | undefined

  function update(): void {
    if (startedAt === null) return
    const elapsed = total + performance.now() - startedAt
    elapsedMs.value = limitMs === null ? elapsed : Math.min(elapsed, limitMs)
  }

  function stop(): void {
    update()
    total = elapsedMs.value
    startedAt = null
    clearInterval(tickTimer)
    clearTimeout(limitTimer)
  }

  function expire(): void {
    stop()
    if (limitMs !== null) elapsedMs.value = limitMs
    expired.value = true
  }

  function start(): void {
    if (expired.value) return
    startedAt = performance.now()
    tickTimer = setInterval(update, CLOCK_TICK_MS)
    if (limitMs !== null) limitTimer = setTimeout(expire, limitMs - total)
  }

  // 止めた瞬間の時間を正しく測るため、描画を待たない
  watch(running, (value) => (value ? start() : stop()), { immediate: true, flush: 'sync' })
  onScopeDispose(stop)

  const remainingRatio = computed(() =>
    limitMs === null ? null : toRemainingRatio(elapsedMs.value, limitMs),
  )
  return { elapsedMs, remainingRatio, expired }
}
