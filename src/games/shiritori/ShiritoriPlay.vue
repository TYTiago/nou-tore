<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import LetterBoard from './components/LetterBoard.vue'
import WordChain from './components/WordChain.vue'
import { evaluateAttempt, generateRun } from './logic'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateRun(props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった文字（押せないようにする） */
const triedLetters = ref<readonly string[]>([])
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const chainElement = useTemplateRef<HTMLElement>('chainElement')
const boardElement = useTemplateRef<HTMLElement>('boardElement')
const nextElement = useTemplateRef<HTMLElement>('nextElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
/** 正誤が決まった（□ に正解の文字を入れ、文字の盤を「次へ」に入れかえる） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

function choose(letter: string): void {
  const question = current.value
  if (!question || decided.value || triedLetters.value.includes(letter)) return
  const outcome = evaluateAttempt(question, letter, attempt.value)
  // 正答数は 1 回目の回答で数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    triedLetters.value = [...triedLetters.value, letter]
  } else {
    phase.value = 'revealed'
  }
  // しりとりと、次に押すもの（文字の盤・「次へ」）が見える所までスクロールする（スマホなど）
  const target = outcome.kind === 'retry' ? boardElement : nextElement
  void reveal(() => [chainElement.value, target.value])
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
  phase.value = 'answering'
  triedLetters.value = []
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
    instruction="しりとりの □に 入る 文字を えらんでください"
    spaced
  >
    <div ref="chainElement">
      <WordChain
        :previous="current.previous"
        :word="current.word"
        :next="current.next"
        :revealed="decided"
      />
    </div>
    <p class="sr-only" role="status">
      <template v-if="phase === 'revealed'">正解は「{{ current.word }}」です。</template>
    </p>

    <!-- 正誤の記号。2 回とも不正解のときの△も、正解のことばを読めるよう少しで消す -->
    <template #feedback>
      <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
      <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
      <AnswerFeedback v-else-if="phase === 'revealed'" :correct="false" auto-hide />
    </template>

    <template #answer>
      <!-- 文字の盤と「次へ」を同じ場所に重ね、使わないほうを隠す（ことばの位置が動かないように） -->
      <div class="answer-area">
        <div ref="boardElement" class="board" :class="{ 'is-hidden': decided }">
          <LetterBoard
            :letters="current.letters"
            :tried-letters="triedLetters"
            :disabled="decided"
            @select="choose"
          />
        </div>
        <div ref="nextElement" class="next-row" :class="{ 'is-hidden': !decided }">
          <BigButton class="next" @press="next">{{ nextLabel }}</BigButton>
        </div>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.answer-area {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
}

.board,
.next-row {
  grid-area: 1 / 1;
}

/* しりとりのすぐ下に出す */
.next-row {
  display: grid;
  place-items: center;
  align-self: start;
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
}

@media (max-width: 599px) {
  .next-row > .next {
    width: 100%;
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
