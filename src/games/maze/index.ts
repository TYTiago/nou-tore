import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import MazePicture from './MazePicture.vue'

/** めいろ：くだものを指でなぞって動かし、おみせ（ゴール）まで届ける */
export const mazeGame: GameDefinition = {
  id: 'maze',
  title: 'めいろ',
  description: 'くだものを おみせまで とどけます',
  picture: MazePicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'ちいさい めいろ' },
    { id: 'normal', label: 'ふつう', description: 'すこし 大きい めいろ' },
    { id: 'hard', label: 'むずかしい', description: '大きい めいろ' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'ゴール',
  component: () => import('./MazePlay.vue'),
}
