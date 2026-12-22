import type { GameDefinition } from '@/types/game'
import WordSortPicture from './WordSortPicture.vue'

/** ことばにする（文字並び替え）：バラバラのひらがなを正しい順に並べて単語を作る */
export const wordSortGame: GameDefinition = {
  id: 'word-sort',
  title: 'ことばにする',
  description: 'ならべて、ことばを作ります',
  picture: WordSortPicture,
  levels: [
    { id: 'three', label: '3文字', description: 'みじかいことば' },
    { id: 'four', label: '4文字', description: 'ふつうのことば' },
    { id: 'five', label: '5文字', description: 'ながいことば' },
  ],
  component: () => import('./WordSortPlay.vue'),
}
