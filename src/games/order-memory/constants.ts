import type { OrderMemoryLevelId, OrderMemoryLevelSetting } from './types'

/** レベルごとのマスの数の範囲と光る回数 */
export const LEVEL_SETTINGS: Readonly<Record<OrderMemoryLevelId, OrderMemoryLevelSetting>> = {
  easy: { minCells: 4, maxCells: 5, steps: 3 },
  normal: { minCells: 6, maxCells: 8, steps: 4 },
  hard: { minCells: 8, maxCells: 10, steps: 5 },
}

/**
 * 盤の形を囲む四角の大きさの上限。
 * 4 段にすると 1024×768 でマスが 80px を下回るため、3 段までにする
 */
export const BOARD_MAX_COLS = 4
export const BOARD_MAX_ROWS = 3

/** 1 問で答えられる回数 */
export const MAX_ATTEMPTS = 2

/** 問題が出てから 1 つ目が光るまで（ボタンを押さなくても光り始めるので、新しい盤に目を向ける間を長めに取る） */
export const FIRST_LEAD_IN_MS = 1500
/** 「もう一度見る」を押してから 1 つ目が光るまで（押した手を下ろして盤を見る間） */
export const LEAD_IN_MS = 500
/** 1 マスが光っている時間 */
export const LIT_MS = 1000
/** 消えてから次が光るまで */
export const GAP_MS = 500

/** 光る前・光っている間の指示文 */
export const INSTRUCTION_WATCH = 'ひかる じゅんばんを おぼえてください'
/** 答えるとき・正解・1 回目のまちがいのあとの指示文 */
export const INSTRUCTION_ANSWER = 'おなじ じゅんばんに おしてください'
/** 2 回目もちがったときの指示文 */
export const INSTRUCTION_REVEAL = '正しい じゅんばんは これです'

/** 光っているマスに出す印（色だけに頼らない） */
export const LIT_MARK = '★'
