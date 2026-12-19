<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { provideGameSession } from '@/composables/useGameSession'
import { resolvePlaySettings } from '@/games/playSettings'
import { useTodayResultsStore } from '@/stores/todayResults'

/**
 * 問題画面の共通部分。ゲームの問題画面コンポーネントを表示し、
 * 正答数の集計・「やめる」の確認・今日の成果への記録・結果画面への移動を行う。
 */
const route = useRoute()
const router = useRouter()
const store = useTodayResultsStore()

// ルーターで検証済み。この画面にいる間は変わらないので、最初に一度だけ取り出す
const settings = resolvePlaySettings(route.params.gameId, route.query.level, route.query.count)
const gameComponent = settings ? defineAsyncComponent(settings.game.component) : null

const answered = ref(0)
const correct = ref(0)
const quitDialogOpen = ref(false)
/** 結果画面などへ進むときに、離脱の確認を出さないためのフラグ */
let leaving = false

const quitDetail = computed(() =>
  answered.value > 0
    ? `ここまでの結果（${answered.value}問）を今日の成果に記録します`
    : 'トップ画面にもどります',
)

provideGameSession({
  requestQuit: () => {
    quitDialogOpen.value = true
  },
})

function onAnswer(isCorrect: boolean): void {
  if (!settings || answered.value >= settings.questionCount) return
  answered.value++
  if (isCorrect) correct.value++
}

function recordAndShowResult(quit: boolean): void {
  // 結果画面への移動中に「結果を見る」がもう一度押されても、二重に記録しない
  if (!settings || leaving) return
  store.addRecord({
    gameId: settings.game.id,
    gameTitle: settings.game.title,
    levelId: settings.level?.id ?? null,
    levelLabel: settings.level?.label ?? null,
    questionCount: settings.questionCount,
    answered: answered.value,
    correct: correct.value,
    quit,
  })
  leaving = true
  void router.replace({ name: 'result', params: { gameId: settings.game.id } })
}

function onFinish(): void {
  recordAndShowResult(false)
}

function confirmQuit(): void {
  quitDialogOpen.value = false
  if (answered.value === 0) {
    leaving = true
    void router.replace({ name: 'top' })
    return
  }
  recordAndShowResult(true)
}

// 端末の戻る操作でも「やめる」と同じ確認を出す
onBeforeRouteLeave(() => {
  if (leaving || !settings) return true
  quitDialogOpen.value = true
  return false
})
</script>

<template>
  <div v-if="settings && gameComponent" class="game-play">
    <component
      :is="gameComponent"
      :level="settings.level?.id ?? null"
      :question-count="settings.questionCount"
      @answer="onAnswer"
      @finish="onFinish"
    />
    <ConfirmDialog
      :open="quitDialogOpen"
      message="ここでおわりにしますか？"
      :detail="quitDetail"
      confirm-label="おわる"
      cancel-label="つづける"
      @confirm="confirmQuit"
      @cancel="quitDialogOpen = false"
    />
  </div>
</template>

<style scoped>
.game-play {
  height: 100%;
}
</style>
