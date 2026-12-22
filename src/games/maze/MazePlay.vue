<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useTapGuard } from '@/composables/useTapGuard'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import MazeBoard from './components/MazeBoard.vue'
import {
  cellCenter,
  generateQuestions,
  isAtGoal,
  moveAlongPath,
  snapToCell,
  stepToCell,
  toMazeLevel,
} from './logic'
import type { Cell, MazePosition } from './types'

/**
 * - playing：くだものを動かしている
 * - reached：ゴールした
 */
type Phase = 'playing' | 'reached'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toMazeLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const position = ref<MazePosition>(
  questions[0] ? cellCenter(questions[0].maze.start) : { x: 0, y: 0 },
)
const phase = ref<Phase>('playing')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)

const { locked } = useTapGuard()
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

// ゴールしたら、正解の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
watch(phase, (value) => {
  if (value === 'reached') {
    void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
  }
})

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
// ボタンを押してから処理されるまでの間（押下表示中）は盤面を動かせないようにする
const interactive = computed(() => phase.value === 'playing' && !locked.value)
const instruction = computed(() =>
  current.value ? `${current.value.fruit.name}を おみせまで とどけてください` : '',
)
/** くだものがスタートにいる（「はじめから」を押しても何も変わらない） */
const atStart = computed(() => {
  const start = current.value?.maze.start
  return !start || (position.value.x === start.col && position.value.y === start.row)
})

function moveTo(next: MazePosition): void {
  const maze = current.value?.maze
  if (!maze || phase.value !== 'playing') return
  if (isAtGoal(maze, next)) {
    position.value = cellCenter(maze.goal)
    phase.value = 'reached'
    // ゴールは 1 問につき 1 回だけ通知する（めいろには不正解がない）
    emit('answer', true)
    return
  }
  position.value = next
}

function onDragTo(target: MazePosition): void {
  const maze = current.value?.maze
  if (!maze || !interactive.value) return
  moveTo(moveAlongPath(maze, position.value, target))
}

function onRelease(): void {
  const maze = current.value?.maze
  if (!maze || phase.value !== 'playing') return
  // 線の途中に残さず、近いほうのマスに合わせる（それがゴールならゴール）
  moveTo(snapToCell(maze, position.value))
}

function onTapCell(cell: Cell): void {
  const maze = current.value?.maze
  if (!maze || !interactive.value) return
  const next = stepToCell(maze, position.value, cell)
  if (next) moveTo(next)
}

function restart(): void {
  const maze = current.value?.maze
  if (!maze || phase.value !== 'playing') return
  position.value = cellCenter(maze.start)
}

function next(): void {
  if (phase.value === 'playing' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  const question = questions[index.value]
  if (!question) return
  position.value = cellCenter(question.maze.start)
  phase.value = 'playing'
}

// ゴールしたら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(() => phase.value === 'reached', next)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="instruction"
    spaced
  >
    <!-- 問題ごとに作り直し、前の問題のなぞる操作が残らないようにする -->
    <MazeBoard
      :key="index"
      :maze="current.maze"
      :fruit="current.fruit"
      :position="position"
      :disabled="!interactive"
      :reached="phase === 'reached'"
      @drag-to="onDragTo"
      @release="onRelease"
      @tap-cell="onTapCell"
    />

    <!-- 正解の記号（○） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'reached'" :correct="true" />
      </div>
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton
          v-if="phase === 'playing'"
          variant="secondary"
          :disabled="atStart"
          @press="restart"
        >
          はじめから
        </BigButton>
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
