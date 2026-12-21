<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useRevealInView } from '@/composables/useRevealInView'
import ClockFace from './components/ClockFace.vue'
import { evaluateAttempt, formatTime, generateQuestions, isCorrect, isSameTime } from './logic'
import type { ClockTime } from './types'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

/** 正誤の表示の場所取りに使う、いちばん長い正解の時刻 */
const LONGEST_TIME_TEXT = '12時55分'

// レベルはないので props.level は使わない
const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった時刻（押せないようにする） */
const triedChoices = ref<readonly ClockTime[]>([])
/** 「結果を見る」を押した（結果画面に切り替わるまでに、もう一度押されても通知しない） */
const finished = ref(false)
const sideElement = useTemplateRef<HTMLElement>('sideElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（「次へ」を出す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

function isSelectable(choice: ClockTime): boolean {
  return canAnswer.value && !triedChoices.value.some((tried) => isSameTime(tried, choice))
}

function choose(choice: ClockTime): void {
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
  // 正誤の表示と「次へ」・選択肢が画面の外なら、見える所までスクロールする（スマホなど）。
  // 一緒に入らないときは、やり直しなら正誤の表示（上）を、正誤が決まったら下を優先して見せる
  void reveal(() => [sideElement.value, answerRowElement.value], {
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
    instruction="なんじ なんぷん ですか？"
    spaced
  >
    <div class="stage">
      <ClockFace class="clock" :time="current.time" />

      <div ref="sideElement" class="side">
        <!-- 正誤の表示。いちばん幅の広い 2 つで場所を取っておき、判定のたびに時計や「次へ」が動かないようにする -->
        <div class="feedback">
          <AnswerFeedback class="feedback-placeholder" :correct="false" aria-hidden="true" />
          <AnswerFeedback
            class="feedback-placeholder"
            :correct="false"
            :correct-answer="LONGEST_TIME_TEXT"
            aria-hidden="true"
          />
          <AnswerFeedback v-if="phase === 'retry'" :correct="false" />
          <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
          <AnswerFeedback
            v-else-if="phase === 'revealed'"
            :correct="false"
            :correct-answer="formatTime(current.time)"
          />
        </div>
        <!-- 判定前も場所だけ取っておく -->
        <BigButton class="next" :class="{ 'is-hidden': !decided }" @press="next">
          {{ nextLabel }}
        </BigButton>
      </div>
    </div>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton
          v-for="choice in current.choices"
          :key="formatTime(choice)"
          variant="secondary"
          class="choice"
          :disabled="!isSelectable(choice)"
          :marked="decided && isCorrect(current, choice)"
          @press="choose(choice)"
        >
          {{ formatTime(choice) }}
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/* 時計（左）と、正誤の表示・「次へ」（右）。時計は置き場所の幅と高さの小さいほうに合わせて大きく描く */
.stage {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: minmax(0, 1fr);
  align-self: stretch;
  gap: var(--space-m);
  /* 時計の大きさを置き場所から決める（内容の高さを持たない）ため、最小の高さを付ける */
  min-height: var(--clock-board-min-height);
}

.stage > .clock {
  width: 100%;
  height: 100%;
  max-width: var(--clock-max-size);
  max-height: var(--clock-max-size);
  place-self: center;
  /* 絵の大きさで置き場所を広げない（縦向きで、時計が上限まで大きくなってスクロールにならないように） */
  contain: size;
}

.side {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-m);
}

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

/* BigButton の文字の大きさ・最小の幅・左右の余白を上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.answer-row > .choice {
  width: var(--clock-choice-width);
  min-width: auto;
  padding-inline: var(--space-s);
  font-size: var(--font-size-clock-choice);
  white-space: nowrap;
}

/*
 * 縦向き・幅 999px 以下：時計（上）、正誤の表示と「次へ」（下）の順に並べる（右の列に押されて時計が小さくなるため）。
 * 時計の置き場所に最小の高さを付ける。選択肢 3 つも横 1 列に入らないので縦 1 列にし、文字が入るよう幅を広げる
 */
@media (orientation: portrait), (max-width: 999px) {
  .stage {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(var(--clock-board-min-height), 1fr) auto;
    min-height: auto;
  }

  .answer-row {
    flex-direction: column;
  }

  .answer-row > .choice {
    width: min(100%, var(--stacked-button-max-width));
  }
}

/* せまい画面：選択肢を幅いっぱいにする */
@media (max-width: 599px) {
  .answer-row > .choice,
  .side > .next {
    width: 100%;
  }
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
}
</style>
