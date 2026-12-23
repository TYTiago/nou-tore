/** 遊び方（モード）の ID。URL と sessionStorage に使う */
export const PLAY_MODE_IDS = ['normal', 'sprint', 'limit', 'measure'] as const
export type PlayModeId = (typeof PLAY_MODE_IDS)[number]

/** トップ画面のボタンなどに出す名前 */
export const PLAY_MODE_LABELS: Readonly<Record<PlayModeId, string>> = {
  normal: 'ふつう',
  sprint: '何問とけるか',
  limit: '時間内にとく',
  measure: '時間を測る',
}

/** 「何問とけるか」の時間の選択肢（秒） */
export const SPRINT_SECONDS: readonly number[] = [30, 60]
/** 「時間内にとく」の制限時間の選択肢（秒） */
export const LIMIT_SECONDS: readonly number[] = [60, 180, 300]

/** 決まった時間の中でとく遊び方 */
interface TimeLimited {
  /** sprint：時間が来るまで問題を続ける／limit：選んだ出題数を時間の中でとく */
  readonly id: 'sprint' | 'limit'
  readonly limitSeconds: number
}

/** 遊び方の設定 */
export type PlayMode = { readonly id: 'normal' } | TimeLimited | { readonly id: 'measure' }

/** 成績と一緒に記録する、遊び方と時間 */
export type PlayTiming =
  | { readonly id: 'normal' }
  | TimeLimited
  /** 途中でやめたときの elapsedSeconds は null（全部といた時間とくらべられないため） */
  | { readonly id: 'measure'; readonly elapsedSeconds: number | null }

export function isPlayModeId(value: unknown): value is PlayModeId {
  return PLAY_MODE_IDS.some((id) => id === value)
}
