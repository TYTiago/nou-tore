import type { GameDefinition } from '@/types/game'
import { RANDOM_MIX_ID } from './constants'
import RandomMixPicture from './RandomMixPicture.vue'

/** おまかせ：すべてのゲームの中から、ランダムに 1 問ずつ出す */
export const randomMixGame: GameDefinition = {
  id: RANDOM_MIX_ID,
  title: 'おまかせ',
  description: 'いろいろな 脳トレの 問題が 1問ずつ でます',
  picture: RandomMixPicture,
  levels: [
    { id: 'easy', label: 'やさしい' },
    { id: 'normal', label: 'ふつう' },
    { id: 'hard', label: 'むずかしい' },
  ],
  scoreLabel: 'できた',
  component: () => import('./RandomMixPlay.vue'),
}
