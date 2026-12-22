import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import SpotTheDifferencePicture from './SpotTheDifferencePicture.vue'

/** まちがいさがし：2 まいの絵を見くらべて、ちがう所をタップして見つける */
export const spotTheDifferenceGame: GameDefinition = {
  id: 'spot-the-difference',
  title: 'まちがいさがし',
  description: '2まいの えの ちがう ところを さがします',
  picture: SpotTheDifferencePicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'ちがいは 3〜5つ' },
    { id: 'normal', label: 'ふつう', description: 'ちがいは 5〜6つ' },
    { id: 'hard', label: 'むずかしい', description: 'ちがいは 7〜12こ' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./SpotTheDifferencePlay.vue'),
}
