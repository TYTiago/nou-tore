<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import AddSubEquation from './components/AddSubEquation.vue'
import { evaluateAttempt, generateQuestions, isCorrect, toAddSubLevel } from './logic'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const RETRY_DETAIL = 'もう一度やってみましょう'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toAddSubLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった数（押せないようにする） */
const triedChoices = ref<readonly number[]>([])
/** 「結果を見る」を押した（結果画面に切り替わるまでに、もう一度押されても通知しない） */
const finished = ref(false)

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（式の「？」を答えに置きかえ、「次へ」を出す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

function isSelectable(choice: number): boolean {
  return canAnswer.value && !triedChoices.value.includes(choice)
}

function choose(choice: number): void {
  const question = current.value
  if (!question || !isSelectable(choice)) return
  const outcome = evaluateAttempt(question, choice, attempt.value)
  // 正答数は 1 回目の回答で数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    triedChoices.value = [...triedChoices.value, choice]
  } else {
    phase.value = 'revealed'
  }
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
  triedChoices.value = []
}
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    instruction="計算をして、答えをえらんでください"
  >
    <AddSubEquation :question="current" :revealed="decided" />

    <!-- 正誤の表示。いちばん高い表示（2 行）で場所を取っておき、判定のたびに式が上下に動かないようにする -->
    <div class="feedback">
      <AnswerFeedback
        class="feedback-placeholder"
        :correct="false"
        :detail="RETRY_DETAIL"
        aria-hidden="true"
      />
      <AnswerFeedback v-if="phase === 'retry'" :correct="false" :detail="RETRY_DETAIL" />
      <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
      <AnswerFeedback
        v-else-if="phase === 'revealed'"
        :correct="false"
        :correct-answer="String(current.answer)"
      />
    </div>

    <template #answer>
      <div class="answer-row">
        <BigButton
          v-for="choice in current.choices"
          :key="choice"
          variant="secondary"
          class="choice"
          :disabled="!isSelectable(choice)"
          :marked="decided && isCorrect(current, choice)"
          @press="choose(choice)"
        >
          {{ choice }}
        </BigButton>
        <!-- 判定前も場所だけ取っておき、判定のあとに選択肢の位置が横にずれないようにする -->
        <BigButton class="next" :class="{ 'is-hidden': !decided }" @press="next">
          {{ nextLabel }}
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.feedback {
  display: grid;
  place-items: center;
}

/* 場所取りと表示中の正誤を、同じ場所に重ねる */
.feedback > * {
  grid-area: 1 / 1;
}

.feedback-placeholder {
  visibility: hidden;
}

.answer-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}

/* BigButton の文字の大きさ・最小の幅を上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.answer-row > .choice {
  width: var(--choice-button-width);
  min-width: auto;
  font-size: var(--font-size-choice);
}

/* 「次へ」は選択肢から離し、選んだ直後や「次へ」の直後の手の震えで隣を押さないようにする */
.answer-row > .next {
  margin-left: var(--space-xl);
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
}
</style>
