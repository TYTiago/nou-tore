import type { NumberTouchLevelId, NumberTouchLevelSetting } from './types'

/**
 * レベルごとの数字の数とマス目。
 * 「つぎは」の下に 80px 以上のボタンを 24px 以上あけて並べると 2 段までしか収まらないため、マスは 2 段にする。
 * やさしいはマスを少なくして 1 マスを大きくする（ボタンが大きく、ずらしも大きくなる）
 */
export const LEVEL_SETTINGS: Readonly<Record<NumberTouchLevelId, NumberTouchLevelSetting>> = {
  easy: { count: 5, grid: { cols: 4, rows: 2 } },
  normal: { count: 10, grid: { cols: 6, rows: 2 } },
  hard: { count: 12, grid: { cols: 6, rows: 2 } },
}

/** 出題数の選択肢（1 問で何回もタップするため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [3, 5, 10]

/** 最初に押す数字 */
export const FIRST_NUMBER = 1

/** 前の問題と同じ配置になったときに作り直す上限 */
export const MAX_GENERATION_ATTEMPTS = 50

/** 上の段の指示文（どの問題でも同じ） */
export const FRAME_INSTRUCTION = '1 から じゅんばんに おしてください'

/** 「つぎは ［3］」の前の文字 */
export const NEXT_LABEL = 'つぎは'

/** クリアしたときの見出し */
export const CLEAR_TITLE = 'できました！'
