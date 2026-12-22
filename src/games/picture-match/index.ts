import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import PictureMatchPicture from './PictureMatchPicture.vue'

/** 絵あわせ：裏向きのカードを 2 まいずつめくり、同じ絵の組をそろえる */
export const pictureMatchGame: GameDefinition = {
  id: 'picture-match',
  title: '絵あわせ',
  description: 'おなじ えの カードを 2まいずつ そろえます',
  picture: PictureMatchPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'カード 6まい' },
    { id: 'normal', label: 'ふつう', description: 'カード 8まい' },
    { id: 'hard', label: 'むずかしい', description: 'カード 12まい' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./PictureMatchPlay.vue'),
}
