import type { GameDefinition } from '@/types/game'
import BoxCountPicture from './BoxCountPicture.vue'

/** はこを かぞえよう：積み重なった箱の絵を見て、箱の数をテンキーで入れて答える */
export const boxCountGame: GameDefinition = {
  id: 'box-count',
  title: 'はこを かぞえよう',
  description: 'つみかさなった はこの かずを かぞえます',
  picture: BoxCountPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '3〜6こ\nぜんぶ 見える' },
    { id: 'normal', label: 'ふつう', description: '5〜10こ\nかくれる はこも' },
    { id: 'hard', label: 'むずかしい', description: '8〜15こ\n3だんまで' },
  ],
  component: () => import('./BoxCountPlay.vue'),
}
