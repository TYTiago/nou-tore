import { createRouter, createWebHashHistory } from 'vue-router'
import TopView from '@/views/TopView.vue'
import { guardStep } from '@/games/playFlow'

/**
 * 画面の流れ：トップ → レベル選択 → 出題数選択 → 問題 → 結果 → 今日の成果
 * （タイムアタックでは時間の選択が加わる。モードごとの順番は src/games/playFlow.ts）
 * GitHub Pages で再読み込みしても 404 にならないよう、ハッシュモード（/#/...）を使う。
 * URL が正しくない場合は、存在しないゲーム・使えないモードならトップに、レベル・出題数などが足りなければそれを選ぶ画面に移す。
 * 画面が変わったら、いちばん上から表示する（なめらかなスクロールにしない）。
 */
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0, behavior: 'instant' }),
  routes: [
    { path: '/', name: 'top', component: TopView },
    {
      path: '/game/:gameId/level',
      name: 'level',
      component: () => import('@/views/LevelSelectView.vue'),
      beforeEnter: (to) => guardStep('level', to.params.gameId, to.query),
    },
    {
      path: '/game/:gameId/count',
      name: 'count',
      component: () => import('@/views/QuestionCountView.vue'),
      beforeEnter: (to) => guardStep('count', to.params.gameId, to.query),
    },
    {
      path: '/game/:gameId/time',
      name: 'time',
      component: () => import('@/views/TimeSelectView.vue'),
      beforeEnter: (to) => guardStep('time', to.params.gameId, to.query),
    },
    {
      path: '/game/:gameId/play',
      name: 'play',
      component: () => import('@/views/GamePlayView.vue'),
      beforeEnter: (to) => guardStep('play', to.params.gameId, to.query),
    },
    {
      path: '/game/:gameId/result',
      name: 'result',
      component: () => import('@/views/ResultView.vue'),
    },
    {
      path: '/today',
      name: 'today',
      component: () => import('@/views/TodayView.vue'),
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'top' } },
  ],
})

export default router
