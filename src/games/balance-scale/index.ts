import type { GameDefinition } from '@/types/game'
import BalanceScalePicture from './BalanceScalePicture.vue'

/** てんびん：重い物を右、軽い物を左の皿にのせる */
export const balanceScaleGame: GameDefinition = {
  id: 'balance-scale',
  title: 'てんびん',
  description: 'おもい ものと かるい ものを てんびんに のせます',
  picture: BalanceScalePicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'おもさが ぜんぜん ちがう' },
    { id: 'normal', label: 'ふつう', description: 'おもさが かなり ちがう' },
    { id: 'hard', label: 'むずかしい', description: 'おもさが すこし ちかい' },
  ],
  shortQuestions: true,
  component: () => import('./BalanceScalePlay.vue'),
}
