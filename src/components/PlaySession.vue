<script lang="ts">
/** 「何問とけるか」で用意する問題の数。1 問に約 0.5 秒はかかるので、1 分では使い切れない */
export const SPRINT_QUESTION_COUNT = 120
/** 時間が来たあと、タップを受け付けない時間（答えようとした指で「結果を見る」を押さないように） */
export const TIME_UP_LOCK_MS = 1000
</script>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import ConfirmDialog from './ConfirmDialog.vue'
import TimeUpDialog from './TimeUpDialog.vue'
import { provideGameSession } from '@/composables/useGameSession'
import { usePlayClock } from '@/composables/usePlayClock'
import { providePlayTiming } from '@/composables/usePlayTiming'
import { useTapGuard } from '@/composables/useTapGuard'
import { useWakeLock } from '@/composables/useWakeLock'
import type { PlaySettings } from '@/games/playSettings'
import { useTodayResultsStore } from '@/stores/todayResults'
import type { PlayTiming } from '@/types/playMode'
import { toWholeSeconds } from '@/utils/playTime'

/**
 * 1 回分のプレイ。ゲームの問題画面コンポーネントを表示し、正答数の集計・「やめる」の確認・
 * タイムアタックの時計・今日の成果への記録・結果画面への移動を行う。
 * 始め直すときは、部品ごと作り直す（GamePlayView が key を変える）。
 */
const props = defineProps<{ settings: PlaySettings }>()
const emit = defineEmits<{ restart: [] }>()

const router = useRouter()
const store = useTodayResultsStore()
const { locked, lockFor } = useTapGuard()
// ゆっくり考えている間に、画面が消えないようにする
useWakeLock()

// この画面にいる間は変わらないので、最初に一度だけ取り出す
const { game, level, questionCount, mode } = props.settings
const gameComponent = defineAsyncComponent(game.component)
/** ゲームに渡す出題数。「何問とけるか」は、時間が来るまでなくならない数にする */
const playCount = questionCount ?? SPRINT_QUESTION_COUNT

const answered = ref(0)
const correct = ref(0)
/** 1 回目に答えたが、まだ選び直している（正誤が決まっていない） */
const awaitingDecision = ref(false)
const quitDialogOpen = ref(false)
/** 時間が来て、答えの受け付けを終えた */
const timeUp = ref(false)
/** 結果画面などへ進むところ（二重に記録しない・離脱の確認を出さない） */
const leaving = ref(false)

// ---- 時計（止める条件は docs/design/time-attack.md の 4.4） ----
const frameCount = ref(0)
const holdCount = ref(0)
const decided = ref(false)
const pageVisible = ref(document.visibilityState === 'visible')

const { elapsedMs, remainingRatio, expired } = usePlayClock({
  limitMs: 'limitSeconds' in mode ? mode.limitSeconds * 1000 : null,
  running: computed(
    () =>
      mode.id !== 'normal' &&
      frameCount.value > 0 &&
      holdCount.value === 0 &&
      !decided.value &&
      pageVisible.value &&
      !quitDialogOpen.value &&
      !leaving.value,
  ),
})

/** 数を 1 つ増やす。返り値を呼ぶと 1 回だけもどす */
function countUp(count: { value: number }): () => void {
  count.value++
  let released = false
  return () => {
    if (released) return
    released = true
    count.value--
  }
}

providePlayTiming({
  remainingRatio,
  showsTotal: questionCount !== null,
  hold: () => countUp(holdCount),
  attachFrame: () => countUp(frameCount),
  setDecided: (value) => {
    decided.value = value
    if (value) awaitingDecision.value = false
  },
})

function onVisibilityChange(): void {
  pageVisible.value = document.visibilityState === 'visible'
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibilityChange))

// 時間が来たら終わりにする。時間内に押したボタンの処理が残っていれば、それを待つ
watch(
  () => expired.value && !locked.value,
  (isTimeUp) => {
    if (!isTimeUp || timeUp.value || leaving.value) return
    timeUp.value = true
    quitDialogOpen.value = false
    // 選び直しの途中の問題は、解いた数に入れない（1 回目が不正解なので、正答数は変わらない）
    if (awaitingDecision.value) answered.value--
    void lockFor(TIME_UP_LOCK_MS)
  },
  { flush: 'sync' },
)

// ---- 答え・終わり方 ----
const quitDetail = computed(() =>
  answered.value > 0
    ? `ここまでの結果（${answered.value}問）を今日の成果に記録します`
    : 'トップ画面にもどります',
)

provideGameSession({
  requestQuit: () => {
    if (!timeUp.value) quitDialogOpen.value = true
  },
  paused: computed(() => quitDialogOpen.value || timeUp.value),
})

function onAnswer(isCorrect: boolean): void {
  if (answered.value >= playCount) return
  answered.value++
  awaitingDecision.value = true
  if (isCorrect) correct.value++
}

function toTiming(quit: boolean): PlayTiming {
  if (mode.id !== 'measure') return mode
  return { id: 'measure', elapsedSeconds: quit ? null : toWholeSeconds(elapsedMs.value) }
}

function goTop(): void {
  if (leaving.value) return
  leaving.value = true
  void router.replace({ name: 'top' })
}

/** 終わりにする。1 問も答えていないときは、記録せずにトップへもどる */
function endPlay(quit: boolean): void {
  // 結果画面への移動中に「結果を見る」がもう一度押されても、二重に記録しない
  if (leaving.value) return
  if (answered.value === 0) {
    goTop()
    return
  }
  // 時計を止めてから、かかった時間を記録する
  leaving.value = true
  store.addRecord({
    gameId: game.id,
    gameTitle: game.title,
    levelId: level?.id ?? null,
    levelLabel: level?.label ?? null,
    questionCount,
    answered: answered.value,
    correct: correct.value,
    quit,
    timing: toTiming(quit),
  })
  void router.replace({ name: 'result', params: { gameId: game.id } })
}

function confirmQuit(): void {
  quitDialogOpen.value = false
  endPlay(true)
}

// 端末の戻る操作でも「やめる」と同じ確認を出す（時間が来たあとは、出ているボタンで進む）
onBeforeRouteLeave(() => {
  if (leaving.value) return true
  if (!timeUp.value) quitDialogOpen.value = true
  return false
})
</script>

<template>
  <div>
    <component
      :is="gameComponent"
      :level="level?.id ?? null"
      :question-count="playCount"
      @answer="onAnswer"
      @finish="endPlay(false)"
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
    <TimeUpDialog
      :open="timeUp"
      :has-result="answered > 0"
      @result="endPlay(false)"
      @retry="emit('restart')"
      @top="goTop"
    />
  </div>
</template>
