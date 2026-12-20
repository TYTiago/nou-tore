import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'

/** すうじタッチ：ばらばらに並んだ数字を、1 から順にタップする */
export const numberTouchGame: GameDefinition = {
  id: 'number-touch',
  title: 'すうじタッチ',
  description: '1 から じゅんばんに すうじを おします',
  levels: [
    { id: 'easy', label: 'やさしい', description: '1 から 5 まで' },
    { id: 'normal', label: 'ふつう', description: '1 から 10 まで' },
    { id: 'hard', label: 'むずかしい', description: '1 から 12 まで' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./NumberTouchPlay.vue'),
}
