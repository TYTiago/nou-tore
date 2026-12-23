import type { GameDefinition } from '@/types/game'
import OppositeWordPicture from './OppositeWordPicture.vue'

/** はんたい ことば：1 つのことばを見て、反対の意味のことばを 3 つの中からえらぶ */
export const oppositeWordGame: GameDefinition = {
  id: 'opposite-word',
  title: 'はんたい ことば',
  description: 'はんたいの いみの ことばを えらびます',
  picture: OppositeWordPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'みじかい ことば' },
    { id: 'normal', label: 'ふつう', description: 'うごきの ことばも でます' },
    { id: 'hard', label: 'むずかしい', description: 'にた ことばが まざります' },
  ],
  shortQuestions: true,
  component: () => import('./OppositeWordPlay.vue'),
}
