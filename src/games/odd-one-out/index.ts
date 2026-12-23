import type { GameDefinition } from '@/types/game'
import OddOneOutPicture from './OddOneOutPicture.vue'

/** なかまはずれ：4 つのことばから、仲間ではないものを 1 つえらぶ */
export const oddOneOutGame: GameDefinition = {
  id: 'odd-one-out',
  title: 'なかまはずれ',
  description: 'ちがう なかまを 1つ えらびます',
  picture: OddOneOutPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'ぜんぜん ちがう なかま' },
    { id: 'normal', label: 'ふつう', description: 'すこし にている なかま' },
    { id: 'hard', label: 'むずかしい', description: 'きせつや ばしょで わける' },
  ],
  shortQuestions: true,
  component: () => import('./OddOneOutPlay.vue'),
}
