import type { PlayTiming } from './playMode'

/** 1 回分のゲームの成績（今日の成果に記録する） */
export interface PlayRecord {
  readonly gameId: string
  /** 記録した時点のゲーム名（ゲームが後で削除されても表示できるように保存する） */
  readonly gameTitle: string
  readonly levelId: string | null
  readonly levelLabel: string | null
  /** 選んだ出題数。「何問とけるか」は決めないので null */
  readonly questionCount: number | null
  /** 解いた問題数（途中でやめた場合は questionCount より少ない） */
  readonly answered: number
  /** 正答数 */
  readonly correct: number
  /** 途中でやめたかどうか */
  readonly quit: boolean
  /** 遊び方（モード）と時間 */
  readonly timing: PlayTiming
}
