import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import NumberTouchPicture from './NumberTouchPicture.vue'

/** 数字タッチ：ばらばらに並んだ数字を、1 から順にタップする */
export const numberTouchGame: GameDefinition = {
  id: 'number-touch',
  title: '数字タッチ',
  description: '1 から じゅんばんに すうじを おします',
  picture: NumberTouchPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '1 から 5 まで' },
    { id: 'normal', label: 'ふつう', description: '1 から 10 まで' },
    { id: 'hard', label: 'むずかしい', description: '1 から 12 まで' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./NumberTouchPlay.vue'),
}
