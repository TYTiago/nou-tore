import { createRouter, createWebHashHistory } from 'vue-router'
import TopView from '@/views/TopView.vue'
import { resolveGame, resolveLevel, resolvePlaySettings } from '@/games/playSettings'

/**
 * 画面の流れ：トップ → レベル選択 → 出題数選択 → 問題 → 結果 → 今日の成果
 * GitHub Pages で再読み込みしても 404 にならないよう、ハッシュモード（/#/...）を使う。
 * URL が正しくない場合（存在しないゲーム・選択肢にない出題数など）はトップに戻す。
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
      beforeEnter: (to) => {
        const game = resolveGame(to.params.gameId)
        if (!game) return { name: 'top' }
        // レベルのないゲームはレベル選択をとばす
        if (game.levels.length === 0) return { name: 'count', params: { gameId: game.id } }
        return true
      },
    },
    {
      path: '/game/:gameId/count',
      name: 'count',
      component: () => import('@/views/QuestionCountView.vue'),
      beforeEnter: (to) => {
        const game = resolveGame(to.params.gameId)
        if (!game) return { name: 'top' }
        if (resolveLevel(game, to.query.level) === undefined) {
          return { name: 'level', params: { gameId: game.id } }
        }
        return true
      },
    },
    {
      path: '/game/:gameId/play',
      name: 'play',
      component: () => import('@/views/GamePlayView.vue'),
      beforeEnter: (to) =>
        resolvePlaySettings(to.params.gameId, to.query.level, to.query.count)
          ? true
          : { name: 'top' },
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
