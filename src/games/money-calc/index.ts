import type { GameDefinition } from '@/types/game'

/** おかいもの けいさん：品物の値段を見て、合計やおつりをテンキーで入れて答える */
export const moneyCalcGame: GameDefinition = {
  id: 'money-calc',
  title: 'おかいもの けいさん',
  description: 'ねだんを たして ごうけいや おつりを こたえます',
  levels: [
    { id: 'easy', label: 'やさしい', description: '10円たんい\n100円まで' },
    { id: 'normal', label: 'ふつう', description: '10円たんい\n1000円まで' },
    { id: 'hard', label: 'むずかしい', description: '1円たんい\n1000円まで' },
  ],
  component: () => import('./MoneyCalcPlay.vue'),
}
