<script setup lang="ts">
import { computed } from 'vue'

/**
 * 正解／不正解の表示。色だけでなく記号（○・△）と文字でも伝える。
 * 不正解でも否定的な言葉は使わない。
 */
const props = defineProps<{
  correct: boolean
  /** 不正解のときに見せる正解（省略時は「もう一度見てみましょう」） */
  correctAnswer?: string
  /** 不正解のときの補足文（指定すると correctAnswer より優先。例：「もう一度やってみましょう」） */
  detail?: string
  /** 正解のときの見出し（省略時は「正解です！」。例：「とどきました！」） */
  title?: string
}>()

const mark = computed(() => (props.correct ? '○' : '△'))
const heading = computed(() => (props.correct ? (props.title ?? '正解です！') : 'おしい！'))
const detailText = computed(() => {
  if (props.correct) return ''
  if (props.detail) return props.detail
  return props.correctAnswer ? `正解は「${props.correctAnswer}」です` : 'もう一度見てみましょう'
})
</script>

<template>
  <div
    class="answer-feedback"
    :class="correct ? 'answer-feedback--correct' : 'answer-feedback--retry'"
    role="status"
  >
    <span class="mark" aria-hidden="true">{{ mark }}</span>
    <span class="text">
      <span class="title">{{ heading }}</span>
      <span v-if="detailText" class="detail">{{ detailText }}</span>
    </span>
  </div>
</template>

<style scoped>
.answer-feedback {
  display: inline-flex;
  align-items: center;
  gap: var(--space-m);
  max-width: 100%;
  min-height: var(--button-min-height);
  padding: var(--space-xs) var(--space-l);
  border: var(--button-border-width) solid currentcolor;
  border-radius: var(--button-radius);
  font-weight: var(--font-weight-bold);
}

.answer-feedback--correct {
  background: var(--color-correct-bg);
  color: var(--color-correct);
}

.answer-feedback--retry {
  background: var(--color-retry-bg);
  color: var(--color-retry);
}

.mark {
  font-size: var(--font-size-result);
  line-height: 1;
}

.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  /* 幅が足りないときは折り返す。ことばの途中では折り返さない */
  word-break: auto-phrase;
}

.title {
  font-size: var(--font-size-heading);
  line-height: 1.2;
}

.detail {
  font-size: var(--font-size-body);
}

@media (max-width: 599px) {
  .answer-feedback {
    padding: var(--space-xs) var(--space-m);
  }
}
</style>
