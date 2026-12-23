<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import FuriganaWord from './components/FuriganaWord.vue'
import { evaluateAttempt, generateRun, toOppositeWordLevel } from './logic'
import type { WordEntry } from './types'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateRun(toOppositeWordLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だったことば（押せないようにする） */
const triedChoices = ref<readonly WordEntry[]>([])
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

function isSelectable(choice: WordEntry): boolean {
  return canAnswer.value && !triedChoices.value.includes(choice)
}

function choose(choice: WordEntry): void {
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
    instruction="はんたいの ことばを えらんでください"
    spaced
  >
    <div class="stage" :class="{ 'is-revealed': phase === 'revealed' }">
      <FuriganaWord class="prompt" :word="current.prompt" />
    </div>

    <!-- 正誤の記号。2 回とも不正解のときは、選択肢を消すので記号の下に正解のことばを出す -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback
          v-else-if="phase === 'revealed'"
          :correct="false"
          :answer="current.answer.reading"
        >
          <FuriganaWord :word="current.answer" />
        </AnswerFeedback>
      </div>
    </template>

    <template #answer>
      <!-- 選択肢と「次へ」を同じ場所に重ね、正誤が決まったら入れかえる -->
      <div ref="answerRowElement" class="answer-row">
        <div class="choices" :class="{ 'is-hidden': decided }">
          <BigButton
            v-for="choice in current.choices"
            :key="choice.text"
            variant="secondary"
            class="choice"
            :disabled="!isSelectable(choice)"
            @press="choose(choice)"
          >
            <FuriganaWord :word="choice" />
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
.stage {
  display: grid;
  flex: 1;
  place-items: center;
  align-self: stretch;
}

/* 正解を見せるとき：△の下に出る正解と重ならないよう、問題のことばを上に寄せる（見くらべられるように） */
.stage.is-revealed {
  align-items: start;
  min-height: var(--opposite-revealed-min-height);
}

.prompt {
  font-size: var(--font-size-opposite-prompt);
  font-weight: var(--font-weight-bold);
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
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-button-gap);
  width: 100%;
}

/* BigButton の大きさ・余白・文字の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.choices > .choice {
  min-width: auto;
  height: var(--opposite-choice-height);
  padding-inline: var(--space-s);
  font-size: var(--font-size-opposite-choice);
}

/* 押せず、読み上げにも出ない（場所だけ取る） */
.is-hidden {
  visibility: hidden;
}

/* 縦向き・幅 949px 以下：選択肢を縦 1 列にする */
@media (orientation: portrait), (max-width: 949px) {
  .choices {
    grid-template-columns: min(100%, var(--stacked-button-max-width));
    justify-content: center;
  }

  /* 正誤が決まったら縦 3 つ分の場所を空け、問題のことば・記号・正解・「次へ」を 1 画面に入れる */
  .choices.is-hidden {
    display: none;
  }
}

/* せまい画面：選択肢と「次へ」を幅いっぱいにする */
@media (max-width: 599px) {
  .choices {
    grid-template-columns: 100%;
  }

  .answer-row > .next {
    width: 100%;
  }
}
</style>
