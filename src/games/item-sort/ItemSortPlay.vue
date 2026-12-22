<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback, { FEEDBACK_AUTO_HIDE_MS } from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { useTapGuard } from '@/composables/useTapGuard'
import ItemSortBoard from './components/ItemSortBoard.vue'
import { INSTRUCTIONS } from './constants'
import { ITEMS } from './data'
import {
  createInitialState,
  generateQuestions,
  putInBox,
  toItemSortLevel,
  toggleSelect,
} from './logic'
import type { SortState } from './types'

/**
 * - playing：仕分けている
 * - wrong：ちがう箱に入れて、△ を出している（操作できない）
 * - cleared：ぜんぶ入った
 */
type Phase = 'playing' | 'wrong' | 'cleared'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const level = toItemSortLevel(props.level)
const questions = generateQuestions(level, props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const state = ref<SortState>(createInitialState())
const phase = ref<Phase>('playing')
/** この問題でちがう箱に入れた回数。△ を毎回新しく出すためだけに使う（成績には出さない） */
const mistakeCount = ref(0)
/** 読み上げる文 */
const announcement = ref('')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
let wrongTimer: ReturnType<typeof setTimeout> | undefined

const { locked } = useTapGuard()
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const interactive = computed(() => phase.value === 'playing' && !locked.value)

function onTapPiece(pieceId: number): void {
  if (!interactive.value) return
  state.value = toggleSelect(state.value, pieceId)
}

function onTapBox(boxId: number): void {
  if (state.value.selected !== null) put(state.value.selected, boxId)
}

function put(pieceId: number, boxId: number): void {
  const question = current.value
  if (!question || !interactive.value) return
  const result = putInBox(question, state.value, pieceId, boxId)
  if (result.kind === 'ignored') return
  state.value = result.state

  if (result.kind === 'wrong') {
    phase.value = 'wrong'
    mistakeCount.value++
    announcement.value = ''
    wrongTimer = setTimeout(() => {
      phase.value = 'playing'
    }, FEEDBACK_AUTO_HIDE_MS)
    return
  }

  const piece = question.pieces.find(({ id }) => id === pieceId)
  announcement.value = piece ? `${ITEMS[piece.itemId].name}が はいりました` : ''
  if (result.kind === 'cleared') {
    phase.value = 'cleared'
    // クリアは 1 問につき 1 回だけ通知する（ちがう箱に入れた回数は数えない）
    emit('answer', true)
    // ○ と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
    void reveal(() => [feedbackElement.value, answerRowElement.value], { prefer: 'bottom' })
  }
}

function next(): void {
  if (phase.value !== 'cleared' || finished.value) return
  if (isLast.value) {
    finished.value = true
    emit('finish')
    return
  }
  index.value++
  state.value = createInitialState()
  phase.value = 'playing'
  mistakeCount.value = 0
  announcement.value = ''
}

// ぜんぶ入ったら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(() => phase.value === 'cleared', next)
onBeforeUnmount(() => clearTimeout(wrongTimer))
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="INSTRUCTIONS[level]"
    spaced
  >
    <!-- 問題ごとに作り直し、前の問題のドラッグ操作が残らないようにする -->
    <ItemSortBoard
      :key="index"
      :question="current"
      :state="state"
      :disabled="!interactive"
      @tap-piece="onTapPiece"
      @tap-box="onTapBox"
      @drop-piece="put"
    />
    <p class="sr-only" role="status">{{ announcement }}</p>

    <!-- △ は少しだけ出して消える。続けてちがう箱に入れても、毎回新しく出す -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'cleared'" :correct="true" />
        <AnswerFeedback
          v-else-if="mistakeCount > 0"
          :key="mistakeCount"
          :correct="false"
          auto-hide
        />
      </div>
    </template>

    <template #answer>
      <!-- ぜんぶ入るまでは何も出さない（answer スロットの高さは QuestionFrame が取っておく） -->
      <div v-if="phase === 'cleared'" ref="answerRowElement">
        <BigButton class="next" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
