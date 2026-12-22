import type { GameDefinition } from '@/types/game'
import MoneyCalcPicture from './MoneyCalcPicture.vue'

/** お買い物計算：品物の値段を見て、合計やおつりをテンキーで入れて答える */
export const moneyCalcGame: GameDefinition = {
  id: 'money-calc',
  title: 'お買い物計算',
  description: 'ねだんを たして ごうけいや おつりを こたえます',
  picture: MoneyCalcPicture,
  levels: [
    { id: 'easy', label: 'やさしい', description: '10円たんい\n100円まで' },
    { id: 'normal', label: 'ふつう', description: '10円たんい\n1000円まで' },
    { id: 'hard', label: 'むずかしい', description: '1円たんい\n1000円まで' },
  ],
  component: () => import('./MoneyCalcPlay.vue'),
}
