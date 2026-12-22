import type { GameDefinition } from '@/types/game'
import AddSubPicture from './AddSubPicture.vue'

/** 足し算・引き算：計算をして、答えを 3 つの選択肢からえらぶ */
export const addSubGame: GameDefinition = {
  id: 'add-sub',
  title: '足し算・引き算',
  description: '計算をして、答えを 3 つからえらびます',
  picture: AddSubPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '10 までの計算' },
    // 1 行だと「くり上がりあ／り」のように折り返すため、2 行に分ける
    { id: 'normal', label: 'ふつう', description: '20 までの計算\nくり上がりあり' },
    { id: 'hard', label: 'むずかしい', description: '2 けたの計算' },
  ],
  component: () => import('./AddSubPlay.vue'),
}
