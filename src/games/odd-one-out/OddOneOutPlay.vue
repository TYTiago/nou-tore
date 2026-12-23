<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { WORD_GROUPS } from './data'
import { MAX_WORD_LENGTH, evaluateAttempt, generateRun, isCorrect, toOddOneOutLevel } from './logic'

/**
 * - answering：1 回目を選ぶ
 * - retry：1 回目の不正解のあと、選び直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解を表示している
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateRun(toOddOneOutLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だったことば（押せないようにする） */
const triedChoices = ref<readonly string[]>([])
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const boardElement = useTemplateRef<HTMLElement>('boardElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（仲間の名前・正解の印・「次へ」を出す。ことばは見くらべられるよう残す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

function isSelectable(choice: string): boolean {
  return canAnswer.value && !triedChoices.value.includes(choice)
}

function choose(choice: string): void {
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
  // 選び直しならことばを、正誤が決まったら「次へ」も、見える所までスクロールする（スマホなど）
  if (outcome.kind === 'retry') {
    void reveal(() => [boardElement.value])
  } else {
    void reveal(() => [boardElement.value, answerRowElement.value], { prefer: 'bottom' })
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
    instruction="なかまでは ない ものを 1つ えらんでください"
    spaced
  >
    <div ref="boardElement" class="board" :style="{ '--max-word-length': MAX_WORD_LENGTH }">
      <!-- 仲間の名前。出たときにことばが動かないよう、場所は最初から取っておく -->
      <p class="group-name" role="status">
        <template v-if="decided">
          <span v-if="phase === 'revealed'" class="sr-only">
            正解は「{{ current.answer }}」です。
          </span>
          <span class="group-label">のこりは {{ WORD_GROUPS[current.memberGroup].label }}</span>
        </template>
      </p>
      <div class="words">
        <BigButton
          v-for="choice in current.choices"
          :key="choice"
          variant="secondary"
          class="word"
          :disabled="!isSelectable(choice)"
          :marked="decided && isCorrect(current, choice)"
          @press="choose(choice)"
        >
          <span class="word-text">{{ choice }}</span>
        </BigButton>
      </div>
    </div>

    <!-- 正誤の記号。2 回とも不正解のときの△も、ことばと正解の印を見くらべられるよう少しで消す -->
    <template #feedback>
      <AnswerFeedback v-if="phase === 'retry'" :correct="false" auto-hide />
      <AnswerFeedback v-else-if="phase === 'correct'" :correct="true" />
      <AnswerFeedback v-else-if="phase === 'revealed'" :correct="false" auto-hide />
    </template>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <BigButton class="next" :class="{ 'is-hidden': !decided }" @press="next">
          {{ nextLabel }}
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/* 中の文字の大きさを、この幅から決める */
.board {
  --group-name-lines: 1;
  --group-name-font-size: var(--font-size-heading);
  --group-name-line-height: 1.3;

  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
  width: 100%;
}

.group-name {
  display: grid;
  place-items: center;
  min-height: calc(
    var(--group-name-font-size) * var(--group-name-line-height) * var(--group-name-lines)
  );
  font-size: var(--group-name-font-size);
  font-weight: var(--font-weight-bold);
  line-height: var(--group-name-line-height);
  text-align: center;
  /* 分かち書きの空白の所だけで改行する */
  word-break: keep-all;
}

.words {
  --columns: 2;
  --word-gap: var(--space-button-gap);
  --words-width: 100cqw;
  --column-width: calc(
    (var(--words-width) - var(--word-gap) * (var(--columns) - 1)) / var(--columns)
  );

  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: var(--word-gap);
  width: var(--words-width);
  margin-inline: auto;
}

/* BigButton の大きさ・余白・文字の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる）。
   文字は、いちばん長いことばが 1 行に入る大きさで、4 つとも同じにする */
.words > .word {
  min-width: auto;
  /* 高さの下限（80px）は --odd-word-height が持つ */
  min-height: auto;
  height: var(--odd-word-height);
  padding-inline: var(--space-s);
  font-size: max(
    var(--board-font-min),
    min(
      var(--font-size-odd-word),
      (var(--column-width) - (var(--space-s) + var(--button-border-width)) * 2) /
        var(--max-word-length)
    )
  );
  white-space: nowrap;
}

/* 縦向き・せまい画面：2 列では文字が小さくなりすぎるので 1 列にする */
@media (orientation: portrait), (max-width: 599px) {
  /* 長い名前が、幅 600px でも 1 行に入る大きさ */
  .board {
    --group-name-font-size: var(--font-size-body);
  }

  .words {
    --columns: 1;
    --words-width: min(100cqw, var(--odd-word-stacked-max-width));
  }
}

/* せまい画面：長い名前（「のこりは つちの なかの やさい」）が 2 行になる */
@media (max-width: 599px) {
  .board {
    --group-name-lines: 2;
  }

  .answer-row > .next {
    width: 100%;
  }
}

/* 低い画面：間隔を詰める */
@media (max-height: 559px) {
  .board {
    gap: var(--space-xs);
  }

  .words {
    --word-gap: var(--space-s);
  }
}

.answer-row {
  display: grid;
  place-items: center;
  width: 100%;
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
