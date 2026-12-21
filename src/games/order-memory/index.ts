import type { GameDefinition } from '@/types/game'
import { LEVEL_SETTINGS } from './constants'

/** 順番おぼえ：光ったマスを同じ順にタップする */
export const orderMemoryGame: GameDefinition = {
  id: 'order-memory',
  title: '順番おぼえ',
  description: 'ひかった マスを おなじ じゅんばんに おします',
  levels: [
    { id: 'easy', label: 'やさしい', description: `${LEVEL_SETTINGS.easy.steps} 回 ひかる` },
    { id: 'normal', label: 'ふつう', description: `${LEVEL_SETTINGS.normal.steps} 回 ひかる` },
    { id: 'hard', label: 'むずかしい', description: `${LEVEL_SETTINGS.hard.steps} 回 ひかる` },
  ],
  component: () => import('./OrderMemoryPlay.vue'),
}
