import type { ItemSortLevelId, LevelSetting } from './types'

/** レベルごとの品物の数。箱の数は data.ts の組み合わせで決まる（やさしい 2・ほかは 3） */
export const LEVEL_SETTINGS: Readonly<Record<ItemSortLevelId, LevelSetting>> = {
  easy: { pieceCount: 4, minPerBox: 1, maxPerBox: 3 },
  normal: { pieceCount: 6, minPerBox: 1, maxPerBox: 3 },
  hard: { pieceCount: 8, minPerBox: 2, maxPerBox: 4 },
}

/** 出題数の選択肢（1 問で何回も操作するため、共通の 5・10・15 問より少なくする） */
export const QUESTION_COUNTS: readonly number[] = [3, 5, 10]

/** 上の段の指示文 */
export const INSTRUCTIONS: Readonly<Record<ItemSortLevelId, string>> = {
  easy: 'おなじ ものの はこに いれてください',
  normal: 'おなじ なかまの はこに いれてください',
  hard: 'おなじ なかまの はこに いれてください',
}

/** 箱の枠からこの距離までは、箱の上で離したことにする */
export const DROP_MARGIN_PX = 24
