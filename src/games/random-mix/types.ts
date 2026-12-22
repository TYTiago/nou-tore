import type { GameDefinition } from '@/types/game'

export type RandomMixLevelId = 'easy' | 'normal' | 'hard'

/** おまかせの 1 問（どのゲームを、どのレベルで出すか） */
export interface MixEntry {
  readonly game: GameDefinition
  /** そのゲームのレベルの ID。レベルのないゲームは null */
  readonly levelId: string | null
}
