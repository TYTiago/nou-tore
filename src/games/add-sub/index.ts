import type { GameDefinition } from '@/types/game'
import AddSubPicture from './AddSubPicture.vue'

/** 計算（足し算・引き算・掛け算・割り算）：計算をして、答えを 3 つの選択肢からえらぶ */
export const addSubGame: GameDefinition = {
  id: 'add-sub',
  title: '計算',
  description: '計算をして、答えを 3 つからえらびます',
  picture: AddSubPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '足し算・引き算\n10 までの計算' },
    // 言葉の途中で折り返さないよう、行を分ける
    { id: 'normal', label: 'ふつう', description: '足し算・引き算\n掛け算（九九）' },
    { id: 'hard', label: 'むずかしい', description: '2 けたの計算\n掛け算・割り算' },
  ],
  shortQuestions: true,
  component: () => import('./AddSubPlay.vue'),
}
