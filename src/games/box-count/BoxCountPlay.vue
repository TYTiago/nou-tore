<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import NumberAnswerBox from '@/components/NumberAnswerBox.vue'
import NumberKeypad from '@/components/NumberKeypad.vue'
import { STACKED_LAYOUT_QUERY, useMediaQuery } from '@/composables/useMediaQuery'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import { parseDigits } from '@/utils/numberInput'
import BoxCountExplanation from './components/BoxCountExplanation.vue'
import BoxStackFigure from './components/BoxStackFigure.vue'
import {
  ANSWER_UNIT,
  evaluateAttempt,
  generateQuestions,
  LEVEL_RULES,
  MAX_ANSWER_DIGITS,
  toBoxCountLevel,
} from './logic'

/**
 * - answering：1 回目を入れている
 * - retry：1 回目の不正解のあと、入れ直している
 * - correct：正解
 * - revealed：2 回目も不正解で、正解の数とかくれていた箱を見せている
 */
type Phase = 'answering' | 'retry' | 'correct' | 'revealed'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const level = toBoxCountLevel(props.level)
const rule = LEVEL_RULES[level]
const questions = generateQuestions(level, props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** こたえ欄の数字（空文字は未入力） */
const input = ref('')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
/** 縦向き・幅 949px 以下では、こたえ欄をテンキーの上に出す（横に並べるときは下の段に出す） */
const isStacked = useMediaQuery(STACKED_LAYOUT_QUERY)
const figureElement = useTemplateRef<HTMLElement>('figureElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)
/** 正誤が決まった（テンキーを押せなくし、「次へ」を出す） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')
const canSubmit = computed(() => !decided.value && parseDigits(input.value) !== null)

function submit(): void {
  const question = current.value
  const value = parseDigits(input.value)
  if (!question || decided.value || value === null) return
  const outcome = evaluateAttempt(question, value, attempt.value)
  // 正答数は 1 回目の回答で数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    // 入れ直せるよう、こたえ欄を空に戻す
    input.value = ''
  } else {
    phase.value = 'revealed'
  }
  // 箱の絵（正誤の記号）と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）。
  // 一緒に入らないときは、やり直しなら絵（上）を、正誤が決まったら「次へ」（下）を優先して見せる
  void reveal(() => [figureElement.value, answerRowElement.value], {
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
  input.value = ''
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
    instruction="はこは ぜんぶで いくつ ありますか？"
    spaced
  >
    <div class="stage">
      <div ref="figureElement" class="figure-area">
        <BoxStackFigure
          :heights="current.heights"
          :rule="rule"
          :hidden-boxes="current.hiddenBoxes"
          :show-hidden="phase === 'revealed'"
        />
      </div>

      <!-- 正誤が決まったら消すが、箱の絵の大きさが変わらないよう場所は残す -->
      <p
        v-if="rule.hidden === 'required'"
        class="note"
        :class="{ 'note--off': decided, 'note--revealed': phase === 'revealed' }"
      >
        下に かくれている はこも かぞえます
      </p>

      <NumberAnswerBox
        v-if="isStacked"
        class="answer-box"
        :value="input"
        :unit="ANSWER_UNIT"
        :max-digits="MAX_ANSWER_DIGITS"
      />

      <!-- 2 回とも不正解のときは、もう押さないテンキーの場所に説明を出す -->
      <BoxCountExplanation
        v-if="phase === 'revealed'"
        class="keypad"
        :answer="current.answer"
        :layer-counts="current.layerCounts"
        :has-hidden="current.hiddenBoxes.length > 0"
      />
      <NumberKeypad
        v-else
        v-model="input"
        class="keypad"
        :max-digits="MAX_ANSWER_DIGITS"
        :disabled="decided"
      />

      <!-- 正誤の記号。テンキーにかからないよう、箱の絵の真ん中に重ねる。
           2 回とも不正解のときも、点線の箱をじゃましないよう少しで消す（正解の数は説明に出す） -->
      <div class="feedback">
        <AnswerFeedback v-if="phase === 'retry'" key="retry" :correct="false" auto-hide />
        <AnswerFeedback v-else-if="phase === 'correct'" key="correct" :correct="true" />
        <AnswerFeedback
          v-else-if="phase === 'revealed'"
          key="revealed"
          :correct="false"
          auto-hide
        />
      </div>
    </div>

    <template #answer>
      <div ref="answerRowElement" class="answer-row">
        <NumberAnswerBox
          v-if="!isStacked"
          class="answer-box"
          :value="input"
          :unit="ANSWER_UNIT"
          :max-digits="MAX_ANSWER_DIGITS"
        />
        <BigButton v-if="decided" class="action" @press="next">{{ nextLabel }}</BigButton>
        <BigButton v-else variant="accent" class="action" :disabled="!canSubmit" @press="submit">
          こたえる
        </BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
/* 箱の絵と補足（左）、テンキー（右） */
.stage {
  display: grid;
  flex: 1;
  grid-template-areas:
    'figure keypad'
    'note keypad';
  grid-template-columns: minmax(0, 1fr) var(--keypad-width);
  grid-template-rows: minmax(var(--box-figure-min-height), 1fr) auto;
  align-self: stretch;
  gap: var(--space-s) var(--space-m);
}

.figure-area {
  display: grid;
  grid-area: figure;
  place-items: center;
  container-type: size;
}

.note {
  grid-area: note;
  color: var(--color-text);
  font-size: var(--font-size-body);
  line-height: 1.4;
  text-align: center;
  /* 分かち書きの空白の所だけで折り返す */
  word-break: keep-all;
}

.note--off {
  visibility: hidden;
}

/*
 * 箱の絵に重ねる。下の絵の色とかけ合わせて描くため z-index は付けず、position でテンキー（あとに置いた）より上に描く
 */
.feedback {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  grid-area: figure;
  /* 記号の大きさで絵の置き場所を広げない */
  contain: size;
  pointer-events: none;
}

.stage > .answer-box {
  grid-area: answer-box;
  justify-self: center;
}

.keypad {
  grid-area: keypad;
  align-self: center;
}

/* 下の段：中央の枠と同じ 2 列にし、こたえ欄（左の列の右寄せ）と「こたえる」（テンキーと同じ幅）を並べる */
.answer-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--keypad-width);
  align-items: center;
  gap: var(--space-m);
  width: 100%;
  /* 列を中央の枠の内側にそろえる */
  padding-inline: calc(var(--question-padding) + var(--button-border-width));
}

.answer-row > .answer-box {
  justify-self: end;
}

.answer-row > .action {
  grid-column: 2;
  width: 100%;
  min-width: auto;
}

/*
 * 縦向き・幅 949px 以下：上から「箱の絵 → 補足 → こたえ欄 → テンキー」の 1 列にする。
 * こたえ欄の置き場所は STACKED_LAYOUT_QUERY（useMediaQuery.ts）で切りかえるので、条件を変えるときは両方を直す
 */
@media (orientation: portrait), (max-width: 949px) {
  .stage {
    grid-template-areas:
      'figure'
      'note'
      'answer-box'
      'keypad';
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--box-figure-stacked-height);
    justify-items: center;
    row-gap: var(--space-m);
  }

  .figure-area,
  .feedback {
    justify-self: stretch;
  }

  /* 補足は絵の下にあり、詰めても絵は動かない。絵と説明を近づけて、一緒に見えるようにする */
  .note--revealed {
    display: none;
  }

  .answer-row {
    display: flex;
    justify-content: center;
    padding-inline: 0;
  }

  .answer-row > .action {
    width: min(100%, var(--stacked-button-max-width));
  }
}

/* ヘッダーで低くなったタブレットの横向き：箱の絵を少しでも大きくする */
@media (orientation: landscape) and (min-width: 950px) and (max-height: 719px) {
  .stage {
    row-gap: 0;
  }
}
</style>
