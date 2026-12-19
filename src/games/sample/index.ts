import type { GameDefinition } from '@/types/game'

/** 動作確認用のサンプルゲーム（共通基盤の確認用。本番の試用前に削除する） */
export const sampleGame: GameDefinition = {
  id: 'sample',
  title: '動作確認用サンプル',
  description: '同じ数字をえらびます',
  levels: [
    { id: 'small', label: '小さい数', description: '1 から 9 まで' },
    { id: 'large', label: '大きい数', description: '10 から 99 まで' },
  ],
  component: () => import('./SampleGamePlay.vue'),
}
