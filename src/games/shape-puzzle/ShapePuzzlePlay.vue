<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { useTapGuard } from '@/composables/useTapGuard'
import ShapePuzzleBoard from './components/ShapePuzzleBoard.vue'
import {
  FRAME_INSTRUCTION,
  RETURN_ALL_LABEL,
  REVEAL_CANCEL_LABEL,
  REVEAL_CONFIRM_LABEL,
  REVEAL_CONFIRM_MESSAGE,
  REVEAL_LABEL,
} from './constants'
import {
  createEmptyBoard,
  createRevealedBoard,
  dropPiece,
  generateQuestions,
  hasPlaced,
  isComplete,
  returnAll,
  returnSelected,
  selectPiece,
  tapFrame,
  toShapePuzzleLevel,
} from './logic'
import type { BoardState, DropTarget, GridPoint, PieceId } from './types'

/**
 * - placing：ピースを置いている
 * - cleared：枠がうまった
 * - revealed：「こたえを 見る」で答えを見た
 */
type Phase = 'placing' | 'cleared' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const level = toShapePuzzleLevel(props.level)
const questions = generateQuestions(level, props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const board = ref<BoardState>(
  questions[0] ? createEmptyBoard(questions[0]) : { placements: [], selected: null },
)
const phase = ref<Phase>('placing')
const confirmOpen = ref(false)
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)

const { locked } = useTapGuard()
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
// ボタンを押してから処理されるまでの間（押下表示中）も、ピースを動かせないようにする
const interactive = computed(() => phase.value === 'placing' && !locked.value)

/** 正誤の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど） */
function revealResult(): void {
  void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
}

function update(next: BoardState): void {
  board.value = next
  if (!isComplete(next)) return
  phase.value = 'cleared'
  // 1 問につき 1 回だけ通知する（枠がうまったらクリア）
  emit('answer', true)
  revealResult()
}

function onTapPiece(id: PieceId): void {
  if (interactive.value) update(selectPiece(board.value, id))
}

function onTapFrame(point: GridPoint): void {
  if (current.value && interactive.value) update(tapFrame(current.value, board.value, point))
}

function onTapTray(): void {
  if (interactive.value) update(returnSelected(board.value))
}

function onDropPiece(id: PieceId, target: DropTarget): void {
  if (current.value && interactive.value) {
    update(dropPiece(current.value, board.value, id, target))
  }
}

function clearBoard(): void {
  if (phase.value === 'placing') update(returnAll(board.value))
}

function confirmReveal(): void {
  confirmOpen.value = false
  if (!current.value || phase.value !== 'placing') return
  phase.value = 'revealed'
  board.value = createRevealedBoard(current.value)
  // 答えを見た問題はクリアに入れない
  emit('answer', false)
  revealResult()
}

function next(): void {
  if (phase.value === 'placing' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  if (!current.value) return
  board.value = createEmptyBoard(current.value)
  phase.value = 'placing'
}

// 枠がうまったら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(
  () => phase.value === 'cleared',
  next,
  () => phase.value === 'cleared' || phase.value === 'revealed',
)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="FRAME_INSTRUCTION"
    spaced
  >
    <!-- 問題ごとに作り直し、前の問題のドラッグ操作が残らないようにする -->
    <ShapePuzzleBoard
      :key="index"
      :question="current"
      :board="board"
      :show-guide="level === 'easy'"
      :disabled="!interactive"
      @tap-piece="onTapPiece"
      @tap-frame="onTapFrame"
      @tap-tray="onTapTray"
      @drop-piece="onDropPiece"
    />

    <!-- 答えを見たときは △ を出さない（完成の形が見にくくなるため。まちがいさがしと同じ） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'cleared'" :correct="true" />
      </div>
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <template v-if="phase === 'placing'">
          <BigButton variant="secondary" :disabled="!hasPlaced(board)" @press="clearBoard">
            {{ RETURN_ALL_LABEL }}
          </BigButton>
          <BigButton variant="secondary" @press="confirmOpen = true">{{ REVEAL_LABEL }}</BigButton>
        </template>
        <BigButton v-else @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>

  <ConfirmDialog
    :open="confirmOpen"
    :message="REVEAL_CONFIRM_MESSAGE"
    :confirm-label="REVEAL_CONFIRM_LABEL"
    :cancel-label="REVEAL_CANCEL_LABEL"
    @confirm="confirmReveal"
    @cancel="confirmOpen = false"
  />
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
