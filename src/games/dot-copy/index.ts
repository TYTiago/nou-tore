import type { GameDefinition } from '@/types/game'
import { QUESTION_COUNTS } from './constants'
import DotCopyPicture from './DotCopyPicture.vue'

/** 点図形のまね：点を線でつないだお手本を見て、となりの盤に同じ形を描く */
export const dotCopyGame: GameDefinition = {
  id: 'dot-copy',
  title: '点図形のまね',
  description: '点を 線で つないで おてほんと 同じ 形を かきます',
  picture: DotCopyPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '点が 9こ' },
    { id: 'normal', label: 'ふつう', description: '点が 16こ\nななめの 線も あり' },
    { id: 'hard', label: 'むずかしい', description: '点が 25こ\nななめの 線も あり' },
  ],
  questionCounts: QUESTION_COUNTS,
  scoreLabel: 'クリア',
  component: () => import('./DotCopyPlay.vue'),
}
