<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useRevealInView } from '@/composables/useRevealInView'
import JankenHandIcon from './components/JankenHandIcon.vue'
import JankenHandPanel from './components/JankenHandPanel.vue'
import { FRAME_INSTRUCTION, HANDS, HAND_LABELS, INSTRUCTION_PARTS } from './constants'
import { evaluateAttempt, generateQuestions } from './logic'
import type { Hand } from './types'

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

// レベルはない（props.level はいつも null）
const questions = generateQuestions(props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
/** 回答の回数（1 から） */
const attempt = ref(1)
const phase = ref<Phase>('answering')
/** 選んで不正解だった手（押せないようにする） */
const triedHands = ref<readonly Hand[]>([])
/** 「結果を見る」を押した（結果画面に切り替わるまでに、もう一度押されても通知しない） */
const finished = ref(false)
const retryFeedbackElement = useTemplateRef<HTMLElement>('retryFeedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = computed(() => (isLast.value ? '結果を見る' : '次へ'))
const canAnswer = computed(() => phase.value === 'answering' || phase.value === 'retry')
/** 正誤が決まった（下の段を「正誤の表示＋次へ」に入れ替える） */
const decided = computed(() => phase.value === 'correct' || phase.value === 'revealed')

const instructionParts = computed(() =>
  current.value ? INSTRUCTION_PARTS[current.value.goal] : null,
)

/** 右の枠：正解したら選んだ手（＝正解の手）、2 回とも不正解なら「正解」として正解の手。それまでは「？」 */
const rightPanel = computed(() => {
  const question = current.value
  if (!question || !decided.value) return { label: 'あなた', hand: null }
  return phase.value === 'correct'
    ? { label: 'あなた', hand: question.answer }
    : { label: '正解', hand: question.answer }
})

function isSelectable(hand: Hand): boolean {
  return canAnswer.value && !triedHands.value.includes(hand)
}

function choose(hand: Hand): void {
  const question = current.value
  if (!question || !isSelectable(hand)) return
  const outcome = evaluateAttempt(question, hand, attempt.value)
  // 正答数は 1 回目の回答で数える（1 問につき 1 回だけ通知する）
  if (attempt.value === 1) emit('answer', outcome.kind === 'correct')

  if (outcome.kind === 'correct') {
    phase.value = 'correct'
  } else if (outcome.kind === 'retry') {
    phase.value = 'retry'
    attempt.value++
    triedHands.value = [...triedHands.value, hand]
  } else {
    phase.value = 'revealed'
  }
  // やり直しの表示・「正誤の表示＋次へ」が画面の外なら、見える所までスクロールする（スマホなど）
  void reveal(() =>
    outcome.kind === 'retry'
      ? [retryFeedbackElement.value, answerRowElement.value]
      : [answerRowElement.value],
  )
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
  triedHands.value = []
}
</script>

<template>
  <QuestionFrame
    v-if="current && instructionParts"
    :current="index + 1"
    :total="questions.length"
    :instruction="FRAME_INSTRUCTION"
    spaced
  >
    <!-- 問題ごとの指示。「かって」「まけて」「あいこ」を枠で囲んで目立たせる -->
    <p class="task">
      {{ instructionParts.before }}<span class="emphasis">{{ instructionParts.emphasis }}</span
      >{{ instructionParts.after }}
    </p>

    <!-- 「あいて」「あなた」を中央に並べる。手の絵はこの置き場所に収まる大きさまで大きくする -->
    <div class="stage">
      <JankenHandPanel label="あいて" :hand="current.opponent" />
      <JankenHandPanel :label="rightPanel.label" :hand="rightPanel.hand" />
    </div>

    <!-- やり直しの表示（手の枠の下）。場所を取っておき、出たときに手の絵が上下に動かないようにする -->
    <div ref="retryFeedbackElement" class="retry-feedback">
      <AnswerFeedback
        class="feedback-placeholder"
        :correct="false"
        :detail="RETRY_DETAIL"
        aria-hidden="true"
      />
      <AnswerFeedback v-if="phase === 'retry'" :correct="false" :detail="RETRY_DETAIL" />
    </div>

    <template #answer>
      <!-- 答えが決まるまでは回答ボタン、決まったら「正誤の表示＋次へ」に入れ替える -->
      <div v-if="!decided" ref="answerRowElement" class="answer-row">
        <BigButton
          v-for="hand in HANDS"
          :key="hand"
          variant="secondary"
          class="choice"
          :disabled="!isSelectable(hand)"
          @press="choose(hand)"
        >
          <span class="choice-content">
            <JankenHandIcon :hand="hand" class="choice-icon" />
            <span>{{ HAND_LABELS[hand] }}</span>
          </span>
        </BigButton>
      </div>
      <div v-else ref="answerRowElement" class="answer-row">
        <AnswerFeedback v-if="phase === 'correct'" :correct="true" />
        <AnswerFeedback v-else :correct="false" :correct-answer="HAND_LABELS[current.answer]" />
        <BigButton class="next" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.task {
  /* 分かち書きの空白の所だけで改行する */
  word-break: keep-all;
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  text-align: center;
}

/* 指示の「かって」「まけて」「あいこ」。大きさ・太さ・枠で目立たせる（色だけに頼らない）。
   押せるボタンと見間違えないよう、角ばった四角の囲み（影なし・うすい背景）にする */
.emphasis {
  display: inline-block;
  margin: 0 calc(var(--space-xs) / 2);
  padding: 0 var(--space-xs);
  border: var(--button-border-width) solid var(--color-text);
  border-radius: 0;
  background: var(--color-slot-bg);
  font-size: var(--font-size-instruction-emphasis);
  line-height: 1.2;
}

/* 「あいて」「あなた」を中央に横に並べる。指示とやり直しの表示の間の高さをすべて使い、
   JankenHandPanel が、この大きさ（cqh・cqw）から手の絵の大きさを決める（足りなければ縮む） */
.stage {
  display: flex;
  flex: 1;
  align-self: stretch;
  align-items: center;
  justify-content: center;
  gap: var(--space-l);
  /* 手の絵の最小が入る高さ。画面が広ければ、残りの高さいっぱいに広がる */
  min-height: min(
    var(--janken-hand-min) + var(--space-xs) * 2 + var(--button-border-width) * 2,
    var(--board-max-height)
  );
  container-type: size;
}

.retry-feedback {
  display: grid;
  place-items: center;
}

/* 場所取りと表示中のやり直しの表示を、同じ場所に重ねる */
.retry-feedback > * {
  grid-area: 1 / 1;
}

.feedback-placeholder {
  visibility: hidden;
}

/* 回答ボタンと「正誤の表示＋次へ」は、どちらも同じ高さを取り、入れ替えで上の段が動かないようにする */
.answer-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
  min-height: var(--janken-choice-height);
}

/* BigButton の大きさ・文字の大きさを上書きする（CSS の読み込み順によらず効くよう、詳細度を上げる） */
.answer-row > .choice {
  width: var(--janken-choice-width);
  min-width: auto;
  height: var(--janken-choice-height);
  padding-inline: var(--space-xs);
  font-size: var(--font-size-choice);
  white-space: nowrap;
}

/* 手の絵（上）と名前（下）を縦に並べる */
.choice-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.1;
}

.choice-icon {
  width: var(--janken-choice-icon-size);
  height: var(--janken-choice-icon-size);
}

/* 押せないボタン（1 回目に選んだ手）の中の手の絵も灰色にする */
.answer-row > .choice:disabled .choice-icon {
  --color-janken-hand-fill: var(--color-janken-hand-fill-disabled);
}

/* 縦向き：枠の中を縦に並べる（見出し・絵・名前）。その高さが入るようにする */
@media (orientation: portrait) {
  .stage {
    min-height: calc(
      var(--font-size-body) * 1.3 + var(--janken-hand-min-portrait) + var(--font-size-hand-name) *
        1.2 + var(--space-xs) * 4 + var(--button-border-width) * 2
    );
  }
}

/* せまい画面：「あいて」「あなた」を縦に並べる。回答ボタンも縦 1 列（ボタンの中は絵と名前を横に） */
@media (max-width: 599px) {
  .stage {
    flex-direction: column;
    min-height: calc(
      (
          var(--font-size-body) * 1.3 + var(--janken-hand-min-portrait) + var(--space-xs) * 3 +
            var(--button-border-width) * 2
        ) *
        2 + var(--space-l)
    );
  }

  /* 入れかえで下の段の高さが変わらないよう、回答ボタン 3 つ分の高さを取っておく */
  .answer-row {
    flex-direction: column;
    min-height: calc(var(--janken-choice-height) * 3 + var(--space-button-gap) * 2);
  }

  .choice-content {
    flex-direction: row;
    gap: var(--space-m);
  }

  .answer-row > .next {
    width: 100%;
  }
}
</style>
