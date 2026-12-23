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
import WordSortBoard from './components/WordSortBoard.vue'
import {
  CATEGORY_LABELS,
  applyDrop,
  createEmptyBoard,
  createRevealedBoard,
  evaluateAttempt,
  generateQuestions,
  isBoardFull,
  isInPool,
  placeCard,
  returnToPool,
  toWordSortLevel,
  toggleSelect,
} from './logic'
import type { BoardState, CardId, DropTarget } from './types'

/**
 * - placing：並べている（1 回目）
 * - retry：1 回目の不正解のあと、並べ直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'placing' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toWordSortLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const board = ref<BoardState>(
  questions[0] ? createEmptyBoard(questions[0]) : { slots: [], selected: null },
)
/** こたえあわせの回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('placing')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
/** やり直しに入ってから、まだマスのカードを動かしていない */
const retryUntouched = ref(false)

const { locked } = useTapGuard()
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const canOperate = computed(() => phase.value === 'placing' || phase.value === 'retry')
// ボタンを押してから処理されるまでの間（押下表示中）は盤面を動かせないようにする
const interactive = computed(() => canOperate.value && !locked.value)
// やり直しでは、並べ直すまで押せない（同じ並びのまま押して 2 回目を使い切らないように）
const canCheck = computed(
  () => canOperate.value && isBoardFull(board.value) && !retryUntouched.value,
)

function update(next: BoardState): void {
  if (next.slots.some((id, i) => id !== board.value.slots[i])) retryUntouched.value = false
  board.value = next
}

function onTapCard(cardId: CardId): void {
  if (!interactive.value) return
  const { selected, slots } = board.value
  if (isInPool(board.value, cardId)) {
    update(toggleSelect(board.value, cardId))
  } else if (selected !== null) {
    // カードを選んだまま、カードの入っているマスを押した：選んだカードと入れ替える（前のカードは下に戻る）
    update(placeCard(board.value, selected, slots.indexOf(cardId)))
  } else {
    update(returnToPool(board.value, cardId))
  }
}

function onTapSlot(slotIndex: number): void {
  const selected = board.value.selected
  if (!interactive.value || selected === null) return
  update(placeCard(board.value, selected, slotIndex))
}

function onDropCard(cardId: CardId, target: DropTarget): void {
  if (!interactive.value) return
  update(applyDrop(board.value, cardId, target))
}

function check(): void {
  const question = current.value
  if (!question || !canCheck.value) return
  const outcome = evaluateAttempt(question, board.value, attempt.value)
  // 正答数は 1 回目のこたえあわせで数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    retryUntouched.value = true
  } else {
    phase.value = 'revealed'
    board.value = createRevealedBoard(question)
  }
  // 正誤の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() => [feedbackElement.value, answerRowElement.value], {
    prefer: outcome.kind === 'retry' ? 'top' : 'bottom',
  })
}

function next(): void {
  if (canOperate.value || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  const question = questions[index.value]
  if (!question) return
  board.value = createEmptyBoard(question)
  attempt.value = 1
  phase.value = 'placing'
  retryUntouched.value = false
}

// 正解したら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(
  () => phase.value === 'correct',
  next,
  () => phase.value === 'correct' || phase.value === 'revealed',
)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    instruction="ばらばらの文字をならべて、ことばを作ってください"
  >
    <p class="category">【 {{ CATEGORY_LABELS[current.category] }} 】</p>
    <!-- 問題ごとに作り直し、前の問題のドラッグ操作が残らないようにする -->
    <WordSortBoard
      :key="index"
      :question="current"
      :board="board"
      :disabled="!interactive"
      @tap-card="onTapCard"
      @tap-slot="onTapSlot"
      @drop-card="onDropCard"
    />

    <!-- 正誤の記号。2 回とも不正解のときも、マスに正解のことばが並ぶので記号だけにする -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback v-else-if="phase === 'revealed'" :correct="false" />
      </div>
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton v-if="canOperate" variant="accent" :disabled="!canCheck" @press="check">
          こたえあわせ
        </BigButton>
        <BigButton v-else @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/* 種類のヒント。押せるボタンと見間違えないよう、枠線なし・控えめな背景にする */
.category {
  padding: calc(var(--space-xs) / 2) var(--space-l);
  border-radius: var(--button-radius);
  background: var(--color-slot-bg);
  color: var(--color-text);
  font-size: var(--font-size-body);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}
</style>
