import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import ItemSortPicture from './ItemSortPicture.vue'

/** しわけ：品物を、貼り紙の合う箱に入れて仕分ける */
export const itemSortGame: GameDefinition = {
  id: 'item-sort',
  title: 'しわけ',
  description: 'しなものを あう はこに いれます',
  picture: ItemSortPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: 'おなじ ものの はこに いれる' },
    { id: 'normal', label: 'ふつう', description: 'なかまの はこに いれる' },
    { id: 'hard', label: 'むずかしい', description: 'にている なかまに わける' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./ItemSortPlay.vue'),
}
