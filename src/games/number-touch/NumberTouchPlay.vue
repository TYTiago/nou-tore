<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { GamePlayEmits, GamePlayProps } from '@/types/game'
import QuestionFrame from '@/components/QuestionFrame.vue'
import BigButton from '@/components/BigButton.vue'
import AnswerFeedback from '@/components/AnswerFeedback.vue'
import { useAutoNext } from '@/composables/useAutoNext'
import { useNextLabel } from '@/composables/useQuestionProgress'
import { useRevealInView } from '@/composables/useRevealInView'
import NumberTouchBoard from './components/NumberTouchBoard.vue'
import { FIRST_NUMBER, FRAME_INSTRUCTION, NEXT_LABEL } from './constants'
import { evaluateTap, generateQuestions, toNumberTouchLevel } from './logic'

/**
 * - playing：数字を押している
 * - cleared：最後の数字まで押した
 */
type Phase = 'playing' | 'cleared'

const props = defineProps<GamePlayProps>()
const emit = defineEmits<GamePlayEmits>()

const questions = generateQuestions(toNumberTouchLevel(props.level), props.questionCount)
const index = ref(0)
const current = computed(() => questions[index.value])
const total = computed(() => current.value?.layout.items.length ?? 0)
/** 次に押す数字（クリアしたら total + 1） */
const nextNumber = ref(FIRST_NUMBER)
const phase = ref<Phase>('playing')
/** 「結果を見る」を押した・自動で進んだ（結果画面に切り替わるまでに、もう一度通知しない） */
const finished = ref(false)
const feedbackElement = useTemplateRef<HTMLElement>('feedbackElement')
const answerRowElement = useTemplateRef<HTMLElement>('answerRowElement')
const { reveal } = useRevealInView()

const isLast = computed(() => index.value >= questions.length - 1)
const nextLabel = useNextLabel(isLast)

function onTap(value: number): void {
  if (phase.value !== 'playing') return
  const result = evaluateTap(nextNumber.value, total.value, value)
  if (result.kind === 'advanced') {
    nextNumber.value = result.nextNumber
  } else if (result.kind === 'cleared') {
    nextNumber.value = total.value + 1
    phase.value = 'cleared'
    // クリアは 1 問につき 1 回だけ通知する（すうじタッチには不正解がない）
    emit('answer', true)
    // 正解の記号と「次へ」が画面の外なら、見える所までスクロールする（スマホなど）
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
  nextNumber.value = FIRST_NUMBER
  phase.value = 'playing'
}

// クリアしたら、「次へ」を押さなくても少し待って次へ進む
useAutoNext(() => phase.value === 'cleared', next)
</script>

<template>
  <QuestionFrame
    v-if="current"
    :current="index + 1"
    :total="questions.length"
    :instruction="FRAME_INSTRUCTION"
    spaced
  >
    <!-- 次に押す数字。数字の部分を枠で囲んで目立たせる。
         クリアしたら、押せない数字を指さないよう隠す（場所は残して、盤面を上下に動かさない） -->
    <p class="hint" :class="{ 'is-hidden': phase === 'cleared' }" aria-live="polite">
      {{ NEXT_LABEL }} <span class="hint-number">{{ nextNumber }}</span>
    </p>

    <!-- 問題ごとに作り直す -->
    <NumberTouchBoard
      :key="index"
      :layout="current.layout"
      :next-number="nextNumber"
      :disabled="phase === 'cleared'"
      @tap="onTap"
    />

    <!-- 正解の記号（○） -->
    <template #feedback>
      <div ref="feedbackElement">
        <AnswerFeedback v-if="phase === 'cleared'" :correct="true" />
      </div>
    </template>

    <template #answer>
      <!-- クリアするまでは何も出さない（answer スロットの高さは QuestionFrame が取っておく） -->
      <div v-if="phase === 'cleared'" ref="answerRowElement" class="answer-row">
        <BigButton class="next" @press="next">{{ nextLabel }}</BigButton>
      </div>
    </template>
  </QuestionFrame>
</template>

<style scoped>
.hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-s);
  font-size: var(--font-size-heading);
  font-weight: var(--font-weight-bold);
  line-height: 1.2;
}

/* 次に押す数字。大きさ・太さ・枠で目立たせる（色だけに頼らない）。
   押せるボタンと見間違えないよう、角ばった四角の囲み（影なし・うすい背景）にする。
   1 けたから 2 けたに変わっても行の幅が動かないよう、最小幅を 2 けた分にする */
.hint.is-hidden {
  visibility: hidden;
}

.hint-number {
  min-width: var(--number-touch-hint-min-width);
  padding: 0 var(--space-xs);
  border: var(--button-border-width) solid var(--color-text);
  border-radius: 0;
  background: var(--color-slot-bg);
  font-size: var(--font-size-question);
  line-height: 1.2;
  text-align: center;
}

.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-button-gap);
  width: 100%;
}
</style>
