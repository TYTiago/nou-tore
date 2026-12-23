import type { GameDefinition } from '@/types/game'
import ClockReadingPicture from './ClockReadingPicture.vue'

/** 時計読み：針のある時計の絵を見て、時刻を 3 つの中からえらぶ */
export const clockReadingGame: GameDefinition = {
  id: 'clock-reading',
  title: '時計読み',
  description: 'とけいを見て 時こくを えらびます',
  picture: ClockReadingPicture,
  // レベルはない（5分きざみの時刻を出す）。レベル選択画面はとばす
  levels: [],
  shortQuestions: true,
  component: () => import('./ClockReadingPlay.vue'),
}
