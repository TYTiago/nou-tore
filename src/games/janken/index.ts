import type { GameDefinition } from '@/types/game'
import JankenPicture from './JankenPicture.vue'

/** じゃんけん：相手の手に対して、指示（かって・まけて・あいこに）どおりの手を選ぶ */
export const jankenGame: GameDefinition = {
  id: 'janken',
  title: 'じゃんけん',
  description: 'いわれたとおりに かったり まけたり します',
  picture: JankenPicture,
  // レベルはない（指示はいつも 3 種類を混ぜる）。レベル選択画面はとばす
  levels: [],
  shortQuestions: true,
  component: () => import('./JankenPlay.vue'),
}
