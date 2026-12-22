<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useTapGuard } from '@/composables/useTapGuard'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import DotCopyBoards from './components/DotCopyBoards.vue'
import { CLEAR_LABEL, FRAME_INSTRUCTION, UNDO_LABEL } from './constants'
import {
  addSegments,
  generateQuestions,
  isSameFigure,
  removeLastSegment,
  tapDot,
  toDotCopyLevel,
} from './logic'
import type { Dot, Segment } from './types'

/**
 * - drawing：線を描いている
 * - done：お手本と同じになった
 */
type Phase = 'drawing' | 'done'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toDotCopyLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 描いた線（引いた順） */
const lines = ref<Segment[]>([])
/** タップで選んでいる点 */
const selected = ref<Dot | null>(null)
const phase = ref<Phase>('drawing')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)

const { locked } = useTapGuard()
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
// ボタンを押してから処理されるまでの間（押下表示中）は盤を動かせないようにする
const interactive = computed(() => phase.value === 'drawing' && !locked.value)
const hasLines = computed(() => lines.value.length > 0)

/** 線を引いた・消したあとに、お手本と同じになったかを調べる */
function check(): void {
  const question = current.value
  if (!question || phase.value !== 'drawing') return
  if (!isSameFigure(lines.value, question.model)) return
  phase.value = 'done'
  selected.value = null
  // できたことは 1 問につき 1 回だけ通知する（点図形のまねには不正解がない）
  emit('answer', true)
  // 正解の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
}

function onDraw(segments: readonly Segment[]): void {
  if (!interactive.value) return
  lines.value = addSegments(lines.value, segments)
  selected.value = null
  check()
}

function onTapDot(dot: Dot): void {
  if (!interactive.value) return
  const result = tapDot(selected.value, dot)
  selected.value = result.selected
  if (result.segments.length === 0) return
  lines.value = addSegments(lines.value, result.segments)
  check()
}

function undo(): void {
  if (phase.value !== 'drawing') return
  lines.value = removeLastSegment(lines.value)
  selected.value = null
  // 余分な線を消して、お手本と同じになることがある
  check()
}

function clearAll(): void {
  if (phase.value !== 'drawing') return
  lines.value = []
  selected.value = null
}

function next(): void {
  if (phase.value === 'drawing' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  lines.value = []
  selected.value = null
  phase.value = 'drawing'
}

// お手本と同じになったら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(() => phase.value === 'done', next)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="FRAME_INSTRUCTION"
    spaced
  >
    <!-- 問題ごとに作り直し、前の問題のスワイプが残らないようにする -->
    <DotCopyBoards
      :key="index"
      :size="current.size"
      :model="current.model"
      :lines="lines"
      :selected="selected"
      :disabled="!interactive"
      :done="phase === 'done'"
      @draw="onDraw"
      @tap-dot="onTapDot"
    />

    <!-- 正解の記号（○） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'done'" :correct="true" />
      </div>
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <template v-if="phase === 'drawing'">
          <BigButton variant="secondary" :disabled="!hasLines" @press="undo">
            {{ UNDO_LABEL }}
          </BigButton>
          <BigButton variant="secondary" :disabled="!hasLines" @press="clearAll">
            {{ CLEAR_LABEL }}
          </BigButton>
        </template>
        <BigButton v-else @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}
</style>
