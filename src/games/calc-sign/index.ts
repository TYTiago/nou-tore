import type { GameDefinition } from '@/types/game'

/** 計算のきごう：式のまん中の □ に入る記号（＋−×÷）をえらぶ */
export const calcSignGame: GameDefinition = {
  id: 'calc-sign',
  title: '計算のきごう',
  description: '□ に入る きごうを えらびます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '＋ −' },
    { id: 'normal', label: 'ふつう', description: '＋ − ×' },
    { id: 'hard', label: 'むずかしい', description: '＋ − × ÷' },
  ],
  component: () => import('./CalcSignPlay.vue'),
}
