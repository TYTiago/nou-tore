import type { PictureMatchLevelId, PictureMatchLevelSetting } from './types'

/** レベルごとの絵の種類と、横向きのときの並び */
export const LEVEL_SETTINGS: Readonly<Record<PictureMatchLevelId, PictureMatchLevelSetting>> = {
  easy: { pairs: 3, cols: 3, rows: 2 },
  normal: { pairs: 4, cols: 4, rows: 2 },
  hard: { pairs: 6, cols: 4, rows: 3 },
}

/** 出題数の選択肢（1 問で何回もめくるため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [1, 3, 5]

/** ちがう絵の 2 まいを見せてから、裏に戻すまでの時間 */
export const MISMATCH_SHOW_MS = 2000

/**
 * 問題が出てから「おぼえた」を押せるようにするまでの時間。
 * 前の問題の「次へ」と同じ場所に出るので、2 回押しで絵を見ないまま裏に返るのを防ぐ
 */
export const MEMORIZE_LOCK_MS = 1500

/** 絵を見ておぼえるときの指示文 */
export const INSTRUCTION_MEMORIZE = 'えの ばしょを おぼえてください'
/** めくるときの指示文 */
export const INSTRUCTION_FLIP = 'おなじ えを 2まい めくってください'
