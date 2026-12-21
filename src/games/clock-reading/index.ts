import type { GameDefinition } from '@/types/game'

/** とけいよみ：針のある時計の絵を見て、時刻を 3 つの中からえらぶ */
export const clockReadingGame: GameDefinition = {
  id: 'clock-reading',
  title: 'とけいよみ',
  description: 'とけいを見て 時こくを えらびます',
  // レベルはない（5分きざみの時刻を出す）。レベル選択画面はとばす
  levels: [],
  component: () => import('./ClockReadingPlay.vue'),
}
