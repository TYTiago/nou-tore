import type { GameDefinition } from '@/types/game'
import ShiritoriPicture from './ShiritoriPicture.vue'

/** 三文字 しりとり：しりとりでつながった 3 つのことばの、まん中の文字をえらぶ */
export const shiritoriGame: GameDefinition = {
  id: 'shiritori',
  title: '三文字 しりとり',
  description: 'しりとりの まん中の 文字を えらびます',
  picture: ShiritoriPicture,
  levels: [],
  shortQuestions: true,
  component: () => import('./ShiritoriPlay.vue'),
}
