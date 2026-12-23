<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import ClockFace from './components/ClockFace.vue'
import { evaluateAttempt, formatTime, generateRun, isSameTime } from './logic'
import type { ClockTime } from './types'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

// レベルはないので props.level は使わない
const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateRun(props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった時刻（押せないようにする） */
const triedChoices = ref<readonly ClockTime[]>([])
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（選択肢を「次へ」に入れかえる） */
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
  // 正誤の記号と選択肢・「次へ」が画面の外なら、見える所までスクロールする（スマホなど）。
  // 一緒に入らないときは、やり直しなら正誤の記号（上）を、正誤が決まったら「次へ」（下）を優先して見せる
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
    instruction="なんじ なんぷん ですか？"
    spaced
  >
    <div class="stage">
      <ClockFace class="clock" :time="current.time" />
    </div>

    <!-- 正誤の記号。2 回とも不正解のときは、選択肢を消すので記号の下に正解の時刻を出す -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback
          v-else-if="phase === 'revealed'"
          :correct="false"
          :answer="formatTime(current.time)"
        />
      </div>
    </template>

    <template #answer>
      <!-- 選択肢と「次へ」を同じ場所に重ね、正誤が決まったら入れかえる（高さは高いほうに合わせ、入れかえで動かない） -->
      <div ref="answerRowElement" class="answer-row">
        <div class="choices" :class="{ 'is-hidden': decided }">
          <BigButton
            v-for="choice in current.choices"
            :key="formatTime(choice)"
            variant="secondary"
            class="choice"
            :disabled="!isSelectable(choice)"
            @press="choose(choice)"
          >
            {{ formatTime(choice) }}
          </BigButton>
        </div>
        <BigButton class="next" :class="{ 'is-hidden': !decided }" @press="next">
          {{ nextLabel }}
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/* 時計の置き場所。時計は置き場所の幅と高さの小さいほうに合わせて大きく描く */
.stage {
  display: grid;
  flex: 1;
  grid-template-rows: minmax(0, 1fr);
  align-self: stretch;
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

.answer-row {
  display: grid;
  place-items: center;
  width: 100%;
}

/* 選択肢と「次へ」を同じ場所に重ねる */
.answer-row > * {
  grid-area: 1 / 1;
}

.choices {
  display: flex;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}

/* BigButton の文字の大きさ・最小の幅・左右の余白を上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.choices > .choice {
  width: var(--clock-choice-width);
  min-width: auto;
  padding-inline: var(--space-s);
  font-size: var(--font-size-clock-choice);
  white-space: nowrap;
}

/* 縦向き・幅 949px 以下：選択肢 3 つは横 1 列に入らないので縦 1 列にし、文字が入るよう幅を広げる */
@media (orientation: portrait), (max-width: 949px) {
  .choices {
    flex-direction: column;
    align-items: center;
  }

  .choices > .choice {
    width: min(100%, var(--stacked-button-max-width));
  }
}

/* せまい画面：選択肢と「次へ」を幅いっぱいにする */
@media (max-width: 599px) {
  .choices > .choice,
  .answer-row > .next {
    width: 100%;
  }
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
}
</style>
