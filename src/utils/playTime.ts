import { PLAY_MODE_LABELS, type PlayTiming } from '@/types/playMode'

const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
/** 動きを減らす設定のとき、帯を短くする段階の数 */
const RATIO_STEPS = 10

/** 秒数を「30秒」「1分」「1分25秒」のように書く */
export function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
  const rest = seconds % SECONDS_PER_MINUTE
  if (minutes === 0) return `${rest}秒`
  return rest === 0 ? `${minutes}分` : `${minutes}分${rest}秒`
}

/** 1 秒より細かい数は切り捨てる */
export function toWholeSeconds(ms: number): number {
  return Math.floor(ms / MS_PER_SECOND)
}

/** 残り時間の割合（1 → 0） */
export function remainingRatio(elapsedMs: number, limitMs: number): number {
  return Math.min(1, Math.max(0, 1 - elapsedMs / limitMs))
}

/** 割合を 10% きざみに切り上げる（動きを減らす設定のとき） */
export function steppedRatio(ratio: number): number {
  return Math.ceil(ratio * RATIO_STEPS) / RATIO_STEPS
}

/** 結果画面・今日の成果に出す時間。出すものがなければ空文字 */
export function formatTiming(timing: PlayTiming): string {
  switch (timing.id) {
    case 'normal':
      return ''
    case 'sprint':
      return formatSeconds(timing.limitSeconds)
    case 'limit':
      return `${PLAY_MODE_LABELS.limit} ${formatSeconds(timing.limitSeconds)}`
    case 'measure':
      return timing.elapsedSeconds === null ? '' : formatSeconds(timing.elapsedSeconds)
  }
}
