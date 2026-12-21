<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useRevealInView } from '@/composables/useRevealInView'
import CalcSignEquation from './components/CalcSignEquation.vue'
import {
  LEVEL_OPERATORS,
  OPERATOR_READINGS,
  OPERATOR_SYMBOLS,
  attemptLimit,
  evaluateAttempt,
  generateQuestions,
  isCorrect,
  toCalcSignLevel,
} from './logic'
import type { Operator } from './types'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：最後の回答も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const RETRY_DETAIL = 'もう一度やってみましょう'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const level = toCalcSignLevel(props.level)
/** ボタンに出す記号（レベルで決まり、全問で同じ） */
const choices = LEVEL_OPERATORS[level]
/** 1 問あたりの回答の回数（やさしいは 1、ほかは 2） */
const limit = attemptLimit(level)
const questions = generateQuestions(level, props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった記号（押せないようにする） */
const triedChoices = ref<readonly Operator[]>([])
/** 「結果を見る」を押した（結果画面に切り替わるまでに、もう一度押されても通知しない） */
const finished = ref(false)
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（式の「□」を記号に置きかえ、「次へ」を出す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

function isSelectable(choice: Operator): boolean {
  return canAnswer.value && !triedChoices.value.includes(choice)
}

function choose(choice: Operator): void {
  const question = current.value
  if (!question || !isSelectable(choice)) return
  const outcome = evaluateAttempt(question, choice, attempt.value, limit)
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
  // 正誤の表示と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）。
  // 一緒に入らないときは、やり直しなら正誤の表示（上）を、正誤が決まったら「次へ」（下）を優先して見せる
  void reveal(() => [feedbackElement.value, answerRowElement.value], {
    prefer: outcome.kind === 'retry' ? 'top' : 'bottom',
  })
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
    instruction="□ に入る きごうを えらんでください"
    spaced
  >
    <CalcSignEquation :question="current" :revealed="decided" />

    <!-- 正誤の表示。いちばん高い表示（2 行）で場所を取っておき、判定のたびに式が上下に動かないようにする -->
    <div ref="feedbackElement" class="feedback">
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
        :correct-answer="OPERATOR_SYMBOLS[current.operator]"
      />
    </div>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <div class="choices">
          <BigButton
            v-for="choice in choices"
            :key="choice"
            variant="secondary"
            class="choice"
            :data-operator="choice"
            :disabled="!isSelectable(choice)"
            :marked="decided && isCorrect(current, choice)"
            @press="choose(choice)"
          >
            <!-- 見た目は記号だけ。読み上げには読み（「たす」など）を使う -->
            <span class="sign" aria-hidden="true">{{ OPERATOR_SYMBOLS[choice] }}</span>
            <span class="sr-only">{{ OPERATOR_READINGS[choice] }}</span>
          </BigButton>
        </div>
        <!-- 判定前も場所だけ取っておき、判定のあとに記号のボタンの位置がずれないようにする -->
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
  /* 「次へ」は記号のボタンから離し、選んだ直後や「次へ」の直後の手の震えで隣を押さないようにする */
  gap: calc(var(--space-button-gap) + var(--space-xl));
  width: 100%;
}

.choices {
  display: flex;
  justify-content: center;
  gap: var(--space-button-gap);
}

/* BigButton の文字の大きさ・最小の幅を上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.choices > .choice {
  width: var(--sign-button-width);
  min-width: auto;
  font-size: var(--font-size-sign);
}

/* 縦向き・幅 999px 以下：記号と「次へ」は横 1 列に入らないので、「次へ」を記号の下の行に出す */
@media (orientation: portrait), (max-width: 999px) {
  .answer-row {
    flex-direction: column;
  }
}

/* せまい画面：記号を 2 × 2 に並べる（上の行：＋ −、下の行：× ÷） */
@media (max-width: 599px) {
  .choices {
    display: grid;
    grid-template-columns: repeat(2, var(--sign-button-width));
  }

  .answer-row > .next {
    width: 100%;
  }
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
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
