import type { SpotLevelId } from './types'

/** 出題数の選択肢（各レベル 6 組しかなく、1 問に時間がかかるため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [1, 3, 5]

/** レベルごとのちがいの数の範囲（問題データの検査に使う） */
export const DIFFERENCE_COUNT_RANGE: Readonly<
  Record<SpotLevelId, { readonly min: number; readonly max: number }>
> = {
  easy: { min: 3, max: 5 },
  normal: { min: 5, max: 6 },
  hard: { min: 7, max: 12 },
}

// ---- 当たりの範囲（絵の幅・高さに対する割合） ----

/** ちがう物のまわりに広げる量（手が震える方でも当たるように） */
export const HIT_PADDING = { x: 0.02, y: 0.025 } as const
/**
 * 当たりの範囲の最小の大きさ。
 * 絵がいちばん小さく出る縦向きのタブレット（約 309×264px）・スマホの縦向き（幅 約 314px）でも、
 * 約 49×48px（盤の中のマスの下限 48px 前後）になる
 */
export const MIN_HIT_WIDTH = 0.16
export const MIN_HIT_HEIGHT = 0.18

/** ○ の印を、ちがう物の外側に広げる量（物に線がかからないように） */
export const MARK_PADDING = 0.01

/** ちがいの数を「○つ」と書く上限（10 からは「10こ」。「10つ」と言わないため） */
export const MAX_TSU_COUNT = 9

// ---- 文言 ----

/** 上の段の指示文 */
export const FRAME_INSTRUCTION = 'ちがう ところを タッチしよう'
export const COUNT_LABEL = 'ちがいは'
export const FOUND_LABEL = 'みつけた'
export const REVEAL_LABEL = 'こたえを 見る'
export const REVEAL_CONFIRM_MESSAGE = 'こたえを 見ますか？'
export const REVEAL_CONFIRM_LABEL = '見る'
export const REVEAL_CANCEL_LABEL = 'もどる'
