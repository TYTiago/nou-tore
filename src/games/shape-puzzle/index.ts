import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import ShapePuzzlePicture from './ShapePuzzlePicture.vue'

/** 図形パズル：三角や四角のピースを、枠の中にすき間なく置く */
export const shapePuzzleGame: GameDefinition = {
  id: 'shape-puzzle',
  title: '図形パズル',
  description: 'ピースを ならべて、わくを ピッタリ うめます',
  picture: ShapePuzzlePicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'ピースが\n2〜3まい\n線の\n手がかり あり' },
    { id: 'normal', label: 'ふつう', description: 'ピースが\n4まい' },
    { id: 'hard', label: 'むずかしい', description: 'ピースが\n5〜6まい' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./ShapePuzzlePlay.vue'),
}
