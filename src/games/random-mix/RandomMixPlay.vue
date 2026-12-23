<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import type { GameDefinition, GamePlayEmits, GamePlayProps } from '@/types/game'
import { provideQuestionProgress } from '@/composables/useQuestionProgress'
import { GAMES } from '@/games'
import { RANDOM_MIX_ID } from './constants'
import { createMix, toRandomMixLevel } from './logic'
import MixLoadError from './MixLoadError.vue'

/** 問題画面の読み込みに失敗したとき、やり直す回数 */
const MAX_LOAD_RETRIES = 2

/**
 * おまかせの問題画面。各ゲームの問題画面を「1 問だけのゲーム」として、順に入れかえて出す。
 * 問題番号と「次へ」の文言は、おまかせ全体のものを各ゲームに渡す。
 */
const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

/** 問題画面を読み込む部品。やり直しても読み込めなければ、先へ進める画面を代わりに出す */
function toPlayComponent(game: GameDefinition) {
  return defineAsyncComponent({
    loader: game.component,
    errorComponent: MixLoadError,
    onError: (_error, retry, fail, attempts) => {
      if (attempts <= MAX_LOAD_RETRIES) retry()
      else fail()
    },
  })
}

const questions = createMix(
  GAMES.filter((game) => game.id !== RANDOM_MIX_ID),
  toRandomMixLevel(props.level),
  props.questionCount,
).map((entry) => ({ ...entry, component: toPlayComponent(entry.game) }))
const index = ref(0)
const current = computed(() => questions[index.value])

provideQuestionProgress(
  computed(() => ({ current: index.value + 1, total: questions.length, skip: goNext })),
)

/** 次のゲームを先に読み込み、切りかわるときに画面が空にならないようにする */
function preloadNext(): void {
  // 失敗しても、実際に出すときにもう一度読み込むので、ここでは何もしない
  questions[index.value + 1]?.game.component().catch(() => undefined)
}

watch(index, () => {
  // 次の問題に進んだら、いちばん上から表示する（なめらかなスクロールにしない）
  window.scrollTo({ top: 0, behavior: 'instant' })
  preloadNext()
})
preloadNext()

/** 次の問題へ進む（問題が終わったとき・「とばす」が押されたとき） */
function goNext(): void {
  if (index.value >= questions.length - 1) emit('finish')
  else index.value++
}
</script>

<template>
  <!-- 同じゲームが続いても、問題ごとに作り直す -->
  <component
    :is="current.component"
    v-if="current"
    :key="index"
    :level="current.levelId"
    :question-count="1"
    @answer="(correct: boolean) => emit('answer', correct)"
    @finish="goNext"
  />
</template>
