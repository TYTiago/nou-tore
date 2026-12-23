<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch, type ComponentPublicInstance } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useGameSession } from '@/composables/useGameSession'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import OrderMemoryBoard from './components/OrderMemoryBoard.vue'
import {
  FIRST_LEAD_IN_MS,
  INSTRUCTION_ANSWER,
  INSTRUCTION_REVEAL,
  INSTRUCTION_WATCH,
  LEAD_IN_MS,
} from './constants'
import { cellViews, evaluateTap, generateQuestions, outcomeOf, toOrderMemoryLevel } from './logic'
import { useLightSequence } from './useLightSequence'

/**
 * - showing：光る前の少しの間と、光っている間（問題が出たら自動で始まる）
 * - answering：答えている
 * - retry：1 回目にまちがえた（「もう一度見る」を待つ）
 * - correct：正解
 * - revealed：2 回目もまちがえ、正しい順番を見せている
 */
type Phase = 'showing' | 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toOrderMemoryLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const phase = ref<Phase>('showing')
/** 何回目の答えか（1 から） */
const attempt = ref(1)
/** 今の答えで正しく押した数 */
const tappedCount = ref(0)
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const light = useLightSequence()
const session = useGameSession()
const boardComponent = useTemplateRef<ComponentPublicInstance>('boardComponent')
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

/** 盤の要素（コンポーネントの外側の要素） */
function boardElement(): Element | null {
  const el: unknown = boardComponent.value?.$el
  return el instanceof Element ? el : null
}

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

const instruction = computed(() => {
  if (phase.value === 'showing') return INSTRUCTION_WATCH
  if (phase.value === 'revealed') return INSTRUCTION_REVEAL
  return INSTRUCTION_ANSWER
})

const views = computed(() => {
  const question = current.value
  if (!question) return []
  return cellViews(question, {
    litCellId: light.litCellId.value,
    tappedCount: tappedCount.value,
    revealed: phase.value === 'revealed',
  })
})

/** leadInMs 待ってから、今の問題を光らせる */
function startShowing(leadInMs: number): void {
  const question = current.value
  if (!question) return
  phase.value = 'showing'
  // 盤の上が画面の外にあると光るマスを見落とすので、光り始める前に盤全体を画面に入れる（スマホなど）
  void reveal(() => [boardElement()], { instant: true })
  light.start(
    question.sequence,
    () => {
      phase.value = 'answering'
    },
    leadInMs,
  )
}

/** 「もう一度見る」：同じ順番を光らせて、2 回目の答えに進む */
function showAgain(): void {
  if (phase.value !== 'retry') return
  attempt.value++
  tappedCount.value = 0
  startShowing(LEAD_IN_MS)
}

onMounted(() => startShowing(FIRST_LEAD_IN_MS))

// 「やめる」の確認の裏で光って見のがさないよう、出ている間は止め、閉じたら最初から光らせる
watch(
  () => session?.paused.value ?? false,
  (paused) => {
    if (phase.value !== 'showing') return
    if (paused) light.stop()
    else startShowing(FIRST_LEAD_IN_MS)
  },
)

function onTap(cellId: number): void {
  const question = current.value
  if (!question || phase.value !== 'answering') return
  const result = evaluateTap(question, tappedCount.value, cellId)
  if (result.kind === 'advanced') {
    tappedCount.value = result.tappedCount
    return
  }
  if (result.kind === 'completed') tappedCount.value = question.sequence.length
  // 正答数は 1 回目の答えで数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', result.kind === 'completed')

  const outcome = outcomeOf(result.kind, attempt.value)
  if (outcome.kind === 'correct') phase.value = 'correct'
  else if (outcome.kind === 'retry') phase.value = 'retry'
  else phase.value = 'revealed'
  // 正誤の記号とボタンが画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [feedbackElement.value, answerRowElement.value])
}

function next(): void {
  if (!decided.value || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  attempt.value = 1
  tappedCount.value = 0
  startShowing(FIRST_LEAD_IN_MS)
}

// 正解したら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(
  () => phase.value === 'correct',
  next,
  () => decided.value,
)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="instruction"
    spaced
  >
    <!-- 問題ごとに作り直す -->
    <OrderMemoryBoard
      ref="boardComponent"
      :key="index"
      :shape="current.shape"
      :views="views"
      :interactive="phase === 'answering'"
      @tap="onTap"
    />

    <!-- 正誤の記号。2 回ともまちがえたときも、盤に正しい順番が出るので記号だけにする -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback v-else-if="phase === 'revealed'" :correct="false" />
      </div>
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton v-if="phase === 'retry'" @press="showAgain">もう一度見る</BigButton>
        <BigButton v-else-if="decided" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.answer-row {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}
</style>
