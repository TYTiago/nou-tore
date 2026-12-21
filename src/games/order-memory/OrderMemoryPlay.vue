<script setup lang="ts">
import { computed, ref, useTemplateRef, type ComponentPublicInstance } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useRevealInView } from '@/composables/useRevealInView'
import OrderMemoryBoard from './components/OrderMemoryBoard.vue'
import {
  INSTRUCTION_ANSWER,
  INSTRUCTION_REVEAL,
  INSTRUCTION_WATCH,
  REVEAL_DETAIL,
} from './constants'
import { cellViews, evaluateTap, generateQuestions, outcomeOf, toOrderMemoryLevel } from './logic'
import { useLightSequence } from './useLightSequence'

/**
 * - ready：見る前（「見る」を待つ）
 * - showing：光っている
 * - answering：答えている
 * - retry：1 回目にまちがえた（「もう一度見る」を待つ）
 * - correct：正解
 * - revealed：2 回目もまちがえ、正しい順番を見せている
 */
type Phase = 'ready' | 'showing' | 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toOrderMemoryLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const phase = ref<Phase>('ready')
/** 何回目の答えか（1 から） */
const attempt = ref(1)
/** 今の答えで正しく押した数 */
const tappedCount = ref(0)
/** 「結果を見る」を押した（結果画面に切り替わるまでに、もう一度押されても通知しない） */
const finished = ref(false)
const light = useLightSequence()
const boardComponent = useTemplateRef<ComponentPublicInstance>('boardComponent')
const answerAreaElement = useTemplateRef<HTMLElement>('answerAreaElement')
const { reveal } = useRevealInView()

/** 盤の要素（コンポーネントの外側の要素） */
function boardElement(): Element | null {
  const el: unknown = boardComponent.value?.$el
  return el instanceof Element ? el : null
}

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

const instruction = computed(() => {
  if (phase.value === 'ready' || phase.value === 'showing') return INSTRUCTION_WATCH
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

/** 光らせる（「見る」「もう一度見る」） */
function startShowing(): void {
  const question = current.value
  if (!question || (phase.value !== 'ready' && phase.value !== 'retry')) return
  if (phase.value === 'retry') {
    attempt.value++
    tappedCount.value = 0
  }
  phase.value = 'showing'
  // 盤の上が画面の外にあると光るマスを見落とすので、光り始める前に盤全体を画面に入れる（スマホなど）
  void reveal(() => [boardElement()], { instant: true })
  light.start(question.sequence, () => {
    phase.value = 'answering'
  })
}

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
  // 正誤の表示とボタンが画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [answerAreaElement.value])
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
  phase.value = 'ready'
}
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

    <template #answer>
      <!-- いちばん高い表示（2 行の「おしい！」）で高さを取っておき、段階が変わっても盤が上下に動かないようにする -->
      <div ref="answerAreaElement" class="answer-area">
        <AnswerFeedback
          class="placeholder"
          :correct="false"
          :detail="REVEAL_DETAIL"
          aria-hidden="true"
        />
        <div class="answer-row">
          <BigButton v-if="phase === 'ready'" variant="accent" @press="startShowing">
            見る
          </BigButton>
          <template v-else-if="phase === 'retry'">
            <AnswerFeedback :correct="false" />
            <BigButton @press="startShowing">もう一度見る</BigButton>
          </template>
          <template v-else-if="decided">
            <AnswerFeedback v-if="phase === 'correct'" :correct="true" />
            <AnswerFeedback v-else :correct="false" :detail="REVEAL_DETAIL" />
            <BigButton @press="next">{{ nextLabel }}</BigButton>
          </template>
        </div>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.answer-area {
  display: grid;
  place-items: center;
  width: 100%;
}

/* 場所取りと表示中のものを、同じ場所に重ねる */
.answer-area > * {
  grid-area: 1 / 1;
}

.placeholder {
  visibility: hidden;
}

.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-xl);
  width: 100%;
}
</style>
